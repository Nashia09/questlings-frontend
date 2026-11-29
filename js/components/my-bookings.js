// "My bookings": a signed-in parent's confirmed bookings (GET /account/orders), newest first,
// their weekly streak, Pay now for unpaid bookings (Stripe test mode), and a form to add a
// booking they made as a guest (POST /account/orders/claim).
const MyBookings = {
  components: { StatusPanel },

  props: {
    user: { type: Object, required: true },
    orders: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    error: { type: String, default: '' },
    lessonsById: { type: Object, default: () => ({}) },
    // Root app methods that return promises: claim a guest booking; open Stripe to pay.
    claim: { type: Function, required: true },
    pay: { type: Function, required: true },
    streak: { type: Object, default: null },
  },

  emits: ['browse', 'retry', 'sign-out', 'details', 'edit-profile'],

  data() {
    return {
      reference: '',
      phone: '',
      claiming: false,
      claimError: '',
      claimed: '',
      paying: null, // id of the booking whose payment page is opening
      payErrors: {}, // booking id → message
    };
  },

  computed: {
    firstName() {
      return this.user.name.split(/\s+/)[0];
    },

    spaces() {
      return this.orders.reduce((sum, order) => sum + order.items.reduce((total, item) => total + item.quantity, 0), 0);
    },

    spent() {
      return this.orders.reduce((sum, order) => sum + order.total, 0);
    },

    claimReady() {
      return /^[A-Fa-f0-9]{6}$/.test(this.reference.trim()) && PHONE_PATTERN.test(this.phone.trim()) && !this.claiming;
    },
  },

  methods: {
    formatPrice,
    plural,
    icon3d,
    interestLabel,

    reference6(order) {
      return order._id.slice(-6).toUpperCase();
    },

    bookedOn(order) {
      return new Date(order.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    },

    iconFor(item) {
      const lesson = this.lessonsById[item.lessonId];
      return lesson ? lessonIcon(lesson) : icon3d('star');
    },

    startPayment(order) {
      this.paying = order._id;
      this.payErrors = { ...this.payErrors, [order._id]: '' };
      this.pay(order).catch((error) => {
        this.payErrors = { ...this.payErrors, [order._id]: error.status ? error.message : "We couldn't open the payment page. Please try again." };
        this.paying = null;
      });
    },

    weekLabel(week) {
      return new Date(week.start).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    },

    submitClaim() {
      if (!this.claimReady) return;
      this.claiming = true;
      this.claimError = '';
      this.claimed = '';
      this.claim({ reference: this.reference.trim(), phone: this.phone.trim() })
        .then((order) => {
          this.claimed = `Booking ${this.reference6(order)} is now on your account.`;
          this.reference = '';
          this.phone = '';
        })
        .catch((error) => {
          this.claimError = error.status ? error.message : "We couldn't reach Questlings. Please try again.";
        })
        .finally(() => {
          this.claiming = false;
        });
    },
  },

  template: /* html */ `
    <section class="page container" aria-labelledby="bookings-heading">
      <div class="page-head">
        <button type="button" class="text-btn" @click="$emit('browse')"><i class="ph ph-arrow-left" aria-hidden="true"></i> Back to the classes</button>
        <h1 id="bookings-heading">Your <span class="volt">bookings</span></h1>
        <div class="account-line">
          <span class="avatar" aria-hidden="true">{{ firstName.charAt(0).toUpperCase() }}</span>
          <p class="mono">{{ user.name }} · {{ user.email }}</p>
          <button type="button" class="btn btn-small" @click="$emit('sign-out')">
            <i class="ph ph-sign-out" aria-hidden="true"></i> Sign out
          </button>
        </div>
      </div>

      <!-- Weekly streak -->
      <article v-if="streak" class="streak card" :class="{ 'is-live': streak.current > 0 }" aria-labelledby="streak-title">
        <div class="streak-main">
          <span class="streak-flame" aria-hidden="true"><i class="ph-fill ph-fire"></i></span>
          <div>
            <h2 id="streak-title"><span class="mono">{{ streak.current }}</span>-week streak</h2>
            <p>{{ streak.sentence }}</p>
          </div>
        </div>
        <ol class="streak-weeks" aria-label="The last 8 weeks">
          <li v-for="week in streak.weeks" :key="week.start" :class="{ 'is-booked': week.bookings, 'is-now': week.current }">
            <span class="streak-dot" aria-hidden="true"><i v-if="week.bookings" class="ph-fill ph-check"></i></span>
            <span class="streak-week">{{ week.current ? 'This week' : weekLabel(week) }}</span>
            <span class="visually-hidden">{{ week.bookings ? 'booked' : 'no booking' }}</span>
          </li>
        </ol>
        <div class="streak-foot">
          <span class="mono">Best: {{ plural(streak.best, 'week') }}</span>
          <ul class="streak-badges" aria-label="Badges earned">
            <li v-for="badge in streak.badges" :key="badge.name" class="tag"><img :src="icon3d(badge.icon)" alt="" width="400" height="400"> {{ badge.name }}</li>
            <li v-if="streak.next" class="tag is-locked">
              <i class="ph ph-lock-simple" aria-hidden="true"></i> {{ streak.next.name }} · {{ streak.next.weeks }} weeks
            </li>
          </ul>
        </div>
      </article>

      <!-- What onboarding found out, editable -->
      <div v-if="user.profile" class="family card">
        <div class="family-head">
          <h2>Your family</h2>
          <button type="button" class="btn btn-small" @click="$emit('edit-profile')">
            <i class="ph ph-pencil-simple" aria-hidden="true"></i> Edit
          </button>
        </div>
        <ul class="family-list">
          <li v-for="(child, i) in user.profile.children" :key="i">
            <span class="avatar" aria-hidden="true">{{ (child.name || String(i + 1)).charAt(0).toUpperCase() }}</span>
            <div>
              <strong>{{ child.name || 'Child ' + (i + 1) }}</strong>
              <span class="family-tags"><span v-for="topic in child.interests" :key="topic" class="tag">{{ interestLabel(topic) }}</span></span>
            </div>
          </li>
        </ul>
        <p class="family-prefs">
          <i class="ph ph-map-pin" aria-hidden="true"></i> {{ user.profile.stops.length ? user.profile.stops.join(', ') : 'Any stop' }}
          · <i class="ph ph-tag" aria-hidden="true"></i> {{ user.profile.maxPrice ? 'Up to ' + formatPrice(user.profile.maxPrice) + ' a class' : 'Any price' }}
        </p>
      </div>
      <div v-else class="family card glass family-empty">
        <img :src="icon3d('bulb')" alt="" width="400" height="400">
        <div>
          <h2>Get suggestions for your children</h2>
          <p>Tell us what they enjoy and where you are. It takes about a minute.</p>
        </div>
        <button type="button" class="btn btn-volt" @click="$emit('edit-profile')">Personalise</button>
      </div>

      <ul v-if="loading" class="booking-list" aria-label="Loading your bookings">
        <li v-for="n in 2" :key="n" class="booking card"><div class="skeleton line wide"></div><div class="skeleton line short"></div></li>
      </ul>

      <status-panel v-else-if="error" tone="error" title="We couldn't load your bookings">
        <p>{{ error }}</p>
        <button type="button" class="btn btn-volt" @click="$emit('retry')">Try again</button>
      </status-panel>

      <template v-else>
        <dl v-if="orders.length" class="booking-stats">
          <div class="glass"><dt class="label">bookings</dt><dd>{{ orders.length }}</dd></div>
          <div class="glass"><dt class="label">spaces</dt><dd>{{ spaces }}</dd></div>
          <div class="glass"><dt class="label">total</dt><dd class="volt">{{ formatPrice(spent) }}</dd></div>
        </dl>

        <status-panel v-else icon="calender" title="No bookings yet">
          <p>Classes you book while signed in will appear here. Booked as a guest? Add it below.</p>
          <button type="button" class="btn btn-volt" @click="$emit('browse')">Find a class</button>
        </status-panel>

        <transition-group tag="ul" name="list" v-if="orders.length" class="booking-list">
          <li v-for="order in orders" :key="order._id" class="booking card">
            <header class="booking-head">
              <div>
                <p class="booking-ref mono">#{{ reference6(order) }}</p>
                <p class="booking-date">Booked {{ bookedOn(order) }}</p>
              </div>
              <div class="booking-tags">
                <span class="tag tag-ok"><i class="ph-fill ph-check-circle" aria-hidden="true"></i> Confirmed</span>
                <span class="tag" :class="order.paymentStatus === 'paid' ? 'tag-ok' : 'tag-wait'">
                  <i class="ph" :class="order.paymentStatus === 'paid' ? 'ph-credit-card' : 'ph-clock'" aria-hidden="true"></i>
                  {{ order.paymentStatus === 'paid' ? 'Paid' : 'Not paid yet' }}
                </span>
              </div>
            </header>

            <ul class="booking-items">
              <li v-for="item in order.items" :key="item.lessonId">
                <img :src="iconFor(item)" alt="" width="400" height="400">
                <div>
                  <button v-if="lessonsById[item.lessonId]" type="button" class="booking-title" @click="$emit('details', lessonsById[item.lessonId])">
                    {{ item.title }}
                  </button>
                  <span v-else class="booking-title">{{ item.title }}</span>
                  <span class="booking-meta">
                    {{ plural(item.quantity, 'space') }}<template v-if="lessonsById[item.lessonId]"> · {{ lessonsById[item.lessonId].location }}</template>
                  </span>
                </div>
                <span class="mono">{{ formatPrice(item.price * item.quantity) }}</span>
              </li>
            </ul>

            <footer class="booking-foot">
              <span>Booked for {{ order.name }}</span>
              <span class="booking-pay">
                <strong class="mono">{{ formatPrice(order.total) }}</strong>
                <button v-if="order.paymentStatus !== 'paid'" type="button" class="btn btn-small btn-volt" :disabled="paying === order._id" @click="startPayment(order)">
                  <i :class="paying === order._id ? 'ph ph-circle-notch ph-spin' : 'ph ph-credit-card'" aria-hidden="true"></i>
                  Pay now<span class="visually-hidden"> for booking {{ reference6(order) }}</span>
                </button>
              </span>
            </footer>
            <p v-if="payErrors[order._id]" class="form-error" role="alert">{{ payErrors[order._id] }}</p>
          </li>
        </transition-group>

        <form class="claim card glass" novalidate @submit.prevent="submitClaim" aria-labelledby="claim-heading">
          <div class="claim-copy">
            <h2 id="claim-heading">Booked as a guest?</h2>
            <p>Enter the booking reference from your confirmation and the phone number you used.</p>
          </div>
          <div class="claim-fields">
            <label class="visually-hidden" for="claim-reference">Booking reference</label>
            <input id="claim-reference" v-model="reference" class="input mono" type="text" maxlength="6"
                   placeholder="Reference, e.g. 918C38" autocomplete="off" spellcheck="false">
            <label class="visually-hidden" for="claim-phone">Phone</label>
            <input id="claim-phone" v-model="phone" class="input" type="tel" inputmode="numeric" maxlength="15"
                   placeholder="Phone" autocomplete="tel">
            <button type="submit" class="btn btn-outline-volt" :disabled="!claimReady">
              <i :class="claiming ? 'ph ph-circle-notch ph-spin' : 'ph ph-link'" aria-hidden="true"></i> Add booking
            </button>
          </div>
          <p v-if="claimError" class="form-error" role="alert">{{ claimError }}</p>
          <p v-if="claimed" class="claim-ok" role="status"><i class="ph-fill ph-check-circle" aria-hidden="true"></i> {{ claimed }}</p>
        </form>
      </template>
    </section>
  `,
};
