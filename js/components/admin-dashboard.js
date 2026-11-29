// The admin dashboard: Overview (totals, how full each class is, interests, recent bookings),
// Classes (edit or add) and Bookings (search, filter, cancel). Only shown to admins; the API
// checks the role again on every request.
const AdminDashboard = {
  components: { LessonEditor, StatusPanel },

  props: {
    lessons: { type: Array, default: () => [] },
    teachers: { type: Array, default: () => [] },
  },

  // changed: classes or spaces changed, so the root app reloads the lessons
  emits: ['changed', 'browse'],

  data() {
    return {
      tab: 'overview',
      overview: null,
      overviewError: '',
      orders: [],
      ordersLoading: false,
      ordersError: '',
      status: 'confirmed',
      query: '',
      confirming: null, // booking id waiting for "Yes, cancel"
      notice: '',
      editing: undefined, // a lesson, null for a new class, undefined when closed
      statuses: [
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'pending', label: 'Pending' },
        { value: 'cancelled', label: 'Cancelled' },
        { value: 'all', label: 'All' },
      ],
    };
  },

  computed: {
    totals() {
      return this.overview?.totals;
    },

    // Fullest classes first.
    classesByFill() {
      return [...(this.overview?.classes || [])].sort((a, b) => b.spacesSold / b.capacity - a.spacesSold / a.capacity || a.title.localeCompare(b.title));
    },

    maxInterest() {
      return Math.max(1, ...(this.overview?.interests || []).map((row) => row.children));
    },

    maxStop() {
      return Math.max(1, ...(this.overview?.byStop || []).map((row) => row.spaces));
    },

    stopsInOrder() {
      const rows = this.overview?.byStop || [];
      return STOPS.map((stop) => rows.find((row) => row.stop === stop) || { stop, spaces: 0 });
    },

    images() {
      return [...new Set(this.lessons.map((lesson) => lesson.image))].sort();
    },

    teacherNames() {
      return Object.fromEntries(this.teachers.map((teacher) => [teacher._id, teacherFullName(teacher)]));
    },

    soldById() {
      return Object.fromEntries((this.overview?.classes || []).map((row) => [row._id, row.spacesSold]));
    },
  },

  watch: {
    tab(tab) {
      this.notice = '';
      if (tab === 'bookings' && !this.orders.length) this.loadOrders();
    },
    status() {
      this.loadOrders();
    },
    // Search as you type, once typing pauses.
    query() {
      clearTimeout(this.searchTimer);
      this.searchTimer = setTimeout(() => this.loadOrders(), 250);
    },
  },

  methods: {
    formatPrice,
    interestLabel,
    lessonIcon,
    plural,

    loadOverview() {
      this.overviewError = '';
      return apiRequest('/admin/overview')
        .then((overview) => (this.overview = overview))
        .catch((error) => (this.overviewError = error.status === 403 ? error.message : "We couldn't load the dashboard. Please try again."));
    },

    loadOrders() {
      this.ordersLoading = true;
      this.ordersError = '';
      const params = new URLSearchParams({ status: this.status });
      if (this.query.trim()) params.set('q', this.query.trim());
      const asked = params.toString();
      this.lastAsked = asked;
      return apiRequest(`/admin/orders?${params}`)
        .then((orders) => {
          if (asked === this.lastAsked) this.orders = orders; // ignore answers to older searches
        })
        .catch(() => (this.ordersError = "We couldn't load the bookings. Please try again."))
        .finally(() => {
          this.ordersLoading = false;
        });
    },

    cancel(order) {
      apiRequest(`/admin/orders/${order._id}/cancel`, 'PUT')
        .then(({ spacesReturned }) => {
          this.notice = `Booking #${this.reference(order)} cancelled.${spacesReturned ? ` ${plural(spacesReturned, 'space')} returned to the classes.` : ''}`;
          this.confirming = null;
          this.$emit('changed');
          return Promise.all([this.loadOrders(), this.loadOverview()]);
        })
        .catch((error) => {
          this.notice = error.status ? error.message : "We couldn't cancel that booking. Please try again.";
          this.confirming = null;
        });
    },

    lessonSaved(lesson) {
      this.notice = `${lesson.title} saved.`;
      this.$emit('changed');
      this.loadOverview();
    },

    reference(order) {
      return order._id.slice(-6).toUpperCase();
    },

    when(date) {
      return new Date(date).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    },

    percent(part, whole) {
      return whole ? Math.round((part / whole) * 100) : 0;
    },
  },

  mounted() {
    this.loadOverview();
  },

  template: /* html */ `
    <section class="page container admin" aria-labelledby="admin-heading">
      <div class="page-head">
        <button type="button" class="text-btn" @click="$emit('browse')"><i class="ph ph-arrow-left" aria-hidden="true"></i> Back to the site</button>
        <span class="label">Admin</span>
        <h1 id="admin-heading">Dash<span class="volt">board</span></h1>
      </div>

      <div class="segmented admin-tabs" role="tablist" aria-label="Dashboard sections" v-indicator="tab">
        <span class="seg-indicator" data-indicator aria-hidden="true"></span>
        <button type="button" role="tab" :aria-selected="tab === 'overview'" :aria-pressed="tab === 'overview'" @click="tab = 'overview'">
          <i class="ph ph-chart-bar" aria-hidden="true"></i> Overview
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'classes'" :aria-pressed="tab === 'classes'" @click="tab = 'classes'">
          <i class="ph ph-shapes" aria-hidden="true"></i> Classes
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'bookings'" :aria-pressed="tab === 'bookings'" @click="tab = 'bookings'">
          <i class="ph ph-receipt" aria-hidden="true"></i> Bookings
        </button>
      </div>

      <p v-if="notice" class="admin-notice" role="status"><i class="ph-fill ph-info" aria-hidden="true"></i> {{ notice }}</p>

      <status-panel v-if="overviewError" tone="error" title="Dashboard unavailable">
        <p>{{ overviewError }}</p>
        <button type="button" class="btn btn-volt" @click="loadOverview">Try again</button>
      </status-panel>

      <!-- ===== Overview ===== -->
      <div v-else-if="tab === 'overview'" role="tabpanel" aria-label="Overview">
        <div v-if="!overview" class="kpi-grid">
          <div v-for="n in 4" :key="n" class="kpi card"><div class="skeleton line short"></div><div class="skeleton line wide"></div></div>
        </div>

        <template v-else>
          <dl class="kpi-grid">
            <div class="kpi card">
              <dt class="label">Bookings</dt>
              <dd>{{ totals.bookings }}</dd>
              <p>{{ totals.bookingsWithAccount }} with an account</p>
            </div>
            <div class="kpi card">
              <dt class="label">Spaces sold</dt>
              <dd>{{ totals.spacesSold }}</dd>
              <p>{{ percent(totals.spacesSold, totals.spacesSold + totals.spacesLeft) }}% of all spaces</p>
            </div>
            <div class="kpi card kpi-volt">
              <dt class="label">Revenue</dt>
              <dd>{{ formatPrice(totals.revenue) }}</dd>
              <p>{{ formatPrice(totals.paid) }} paid so far</p>
            </div>
            <div class="kpi card">
              <dt class="label">Families onboarded</dt>
              <dd>{{ totals.families }}</dd>
              <p>of {{ plural(totals.accounts, 'account') }}</p>
            </div>
          </dl>

          <div class="admin-grid">
            <article class="admin-panel card">
              <h2>How full each class is</h2>
              <ul class="fill-list">
                <li v-for="row in classesByFill" :key="row._id" :class="{ 'is-full': row.spacesLeft === 0 }">
                  <div class="fill-label">
                    <strong>{{ row.title }}</strong>
                    <span>{{ row.location }} · {{ formatPrice(row.revenue) }}</span>
                  </div>
                  <div class="bar" role="img" :aria-label="row.spacesSold + ' of ' + row.capacity + ' spaces sold'">
                    <span :style="{ transform: 'scaleX(' + percent(row.spacesSold, row.capacity) / 100 + ')' }"></span>
                  </div>
                  <span class="mono fill-count">{{ row.spacesSold }}/{{ row.capacity }}</span>
                </li>
              </ul>
            </article>

            <div class="admin-stack">
              <article class="admin-panel card">
                <h2>Spaces sold by stop</h2>
                <ul class="stop-bars">
                  <li v-for="row in stopsInOrder" :key="row.stop">
                    <span class="stop-bar"><span :style="{ transform: 'scaleY(' + percent(row.spaces, maxStop) / 100 + ')' }"></span></span>
                    <strong class="mono">{{ row.spaces }}</strong>
                    <span>{{ row.stop }}</span>
                  </li>
                </ul>
              </article>

              <article class="admin-panel card">
                <h2>What children enjoy</h2>
                <p v-if="!overview.interests.length" class="muted">No families have done onboarding yet.</p>
                <ul v-else class="interest-bars">
                  <li v-for="row in overview.interests" :key="row.topic">
                    <span>{{ interestLabel(row.topic) }}</span>
                    <span class="bar"><span :style="{ transform: 'scaleX(' + percent(row.children, maxInterest) / 100 + ')' }"></span></span>
                    <span class="mono">{{ row.children }}</span>
                  </li>
                </ul>
              </article>
            </div>
          </div>

          <article class="admin-panel card">
            <div class="panel-head">
              <h2>Recent bookings</h2>
              <button type="button" class="text-btn" @click="tab = 'bookings'">All bookings <i class="ph ph-arrow-right" aria-hidden="true"></i></button>
            </div>
            <ul class="recent-list">
              <li v-for="order in overview.recent" :key="order._id">
                <span class="mono ref">#{{ reference(order) }}</span>
                <span>{{ order.name }} · {{ order.items.map((item) => item.title).join(', ') }}</span>
                <span class="muted">{{ when(order.createdAt) }}</span>
                <strong class="mono">{{ formatPrice(order.total) }}</strong>
              </li>
            </ul>
          </article>
        </template>
      </div>

      <!-- ===== Classes ===== -->
      <div v-else-if="tab === 'classes'" role="tabpanel" aria-label="Classes">
        <div class="admin-toolbar">
          <p class="mono">{{ plural(lessons.length, 'class', 'classes') }}</p>
          <button type="button" class="btn btn-volt" @click="editing = null"><i class="ph ph-plus" aria-hidden="true"></i> Add a class</button>
        </div>
        <div class="admin-table card" role="table" aria-label="Classes">
          <div class="admin-row admin-row-head" role="row">
            <span role="columnheader">Class</span><span role="columnheader">Stop</span><span role="columnheader">Guide</span>
            <span role="columnheader">Price</span><span role="columnheader">Left</span><span role="columnheader">Sold</span>
            <span role="columnheader"><span class="visually-hidden">Actions</span></span>
          </div>
          <div v-for="lesson in lessons" :key="lesson._id" class="admin-row" role="row">
            <span role="cell" class="class-cell">
              <img :src="lessonIcon(lesson)" alt="" width="400" height="400">
              <span><strong>{{ lesson.title }}</strong><small>{{ lesson.topic }}</small></span>
            </span>
            <span role="cell"><span class="cell-label">Stop</span>{{ lesson.location }}</span>
            <span role="cell"><span class="cell-label">Guide</span>{{ teacherNames[lesson.teacherId] || '—' }}</span>
            <span role="cell" class="mono"><span class="cell-label">Price</span>{{ formatPrice(lesson.price) }}</span>
            <span role="cell" class="mono" :class="{ 'is-none': lesson.space === 0 }"><span class="cell-label">Left</span>{{ lesson.space }}</span>
            <span role="cell" class="mono"><span class="cell-label">Sold</span>{{ soldById[lesson._id] ?? '—' }}</span>
            <span role="cell">
              <button type="button" class="btn btn-small" @click="editing = lesson">
                <i class="ph ph-pencil-simple" aria-hidden="true"></i> Edit<span class="visually-hidden"> {{ lesson.title }}</span>
              </button>
            </span>
          </div>
        </div>
      </div>

      <!-- ===== Bookings ===== -->
      <div v-else role="tabpanel" aria-label="Bookings">
        <div class="admin-toolbar">
          <div class="segmented status-filter" role="group" aria-label="Booking status" v-indicator="status">
            <span class="seg-indicator" data-indicator aria-hidden="true"></span>
            <button v-for="item in statuses" :key="item.value" type="button" :aria-pressed="status === item.value" @click="status = item.value">{{ item.label }}</button>
          </div>
          <div class="search-field admin-search">
            <i class="ph ph-magnifying-glass" aria-hidden="true"></i>
            <label class="visually-hidden" for="admin-search">Search bookings</label>
            <input id="admin-search" v-model="query" class="input" type="search" placeholder="Name, phone, reference or class">
          </div>
        </div>

        <p v-if="ordersError" class="form-error" role="alert">{{ ordersError }}</p>
        <p v-else-if="!ordersLoading && !orders.length" class="muted">No bookings match.</p>

        <transition-group tag="ul" name="list" class="admin-orders" :aria-busy="ordersLoading ? 'true' : 'false'">
          <li v-for="order in orders" :key="order._id" class="admin-order card" :class="{ 'is-cancelled': order.status === 'cancelled' }">
            <div class="order-main">
              <p><span class="mono ref">#{{ reference(order) }}</span> <span class="muted">{{ when(order.createdAt) }}</span></p>
              <p class="order-who"><strong>{{ order.name }}</strong> <span class="mono muted">{{ order.phone }}</span>
                <span v-if="order.userId" class="tag"><i class="ph ph-user" aria-hidden="true"></i> Account</span></p>
              <p class="order-items">{{ order.items.map((item) => item.title + (item.quantity > 1 ? ' ×' + item.quantity : '')).join(', ') }}</p>
            </div>
            <div class="order-side">
              <strong class="mono">{{ formatPrice(order.total) }}</strong>
              <span class="tag" :class="{ 'tag-ok': order.status === 'confirmed', 'tag-wait': order.status === 'pending' }">{{ order.status }}</span>
              <span v-if="order.status !== 'cancelled'" class="tag" :class="order.paymentStatus === 'paid' ? 'tag-ok' : ''">{{ order.paymentStatus === 'paid' ? 'paid' : 'not paid' }}</span>
              <template v-if="order.status !== 'cancelled'">
                <div v-if="confirming === order._id" class="confirm-cancel" role="group" :aria-label="'Cancel booking ' + reference(order) + '?'">
                  <span>Cancel it?</span>
                  <button type="button" class="btn btn-small btn-danger" @click="cancel(order)">Yes, cancel</button>
                  <button type="button" class="text-btn" @click="confirming = null">Keep</button>
                </div>
                <button v-else type="button" class="btn btn-small" @click="confirming = order._id">
                  Cancel<span class="visually-hidden"> booking {{ reference(order) }}</span>
                </button>
              </template>
            </div>
          </li>
        </transition-group>
      </div>

      <lesson-editor
        v-if="editing !== undefined"
        :key="editing ? editing._id : 'new'"
        :lesson="editing"
        :teachers="teachers"
        :images="images"
        @saved="lessonSaved"
        @close="editing = undefined"
      ></lesson-editor>
    </section>
  `,
};
