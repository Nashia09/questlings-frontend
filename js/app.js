const app = Vue.createApp({
  components: {
    HeroSection,
    StopPicker,
    WorldRail,
    LessonCard,
    LessonDetails,
    WorldSelector,
    GuideRow,
    CartItem,
    CheckoutForm,
    OrderConfirmation,
    StatusPanel,
    VoiceAssistant,
    AccountDialog,
    MyBookings,
    OnboardingFlow,
    ForYou,
    AdminDashboard,
  },

  data() {
    return {
      page: 'lessons',
      theme: 'dark',
      STOPS,
      activeSection: '',
      navItems: [
        { id: 'stops', label: 'Stops' },
        { id: 'worlds', label: 'Worlds' },
        { id: 'classes', label: 'Classes' },
        { id: 'how', label: 'How it works' },
        { id: 'guides', label: 'Guides' },
      ],

      lessons: [],
      teachers: [],
      loading: true,
      slowLoad: false,
      loadError: '',

      searchTerm: '',
      teacherFilter: '',
      worldFilter: '',
      matches: null,
      searching: false,
      searchError: '',

      detailsLessonId: null,

      cart: {},

      sortBy: 'topic',
      sortOrder: 'asc',
      sortOptions: [
        { value: 'topic', label: 'Subject' },
        { value: 'location', label: 'Location' },
        { value: 'price', label: 'Price' },
        { value: 'spaces', label: 'Spaces' },
      ],

      submitting: false,
      submitError: '',
      pendingOrder: null,
      confirmedOrder: null,

      announcement: '',

      user: null,
      accountMode: null,
      afterSignIn: null,
      bookings: [],
      bookingsLoading: false,
      bookingsError: '',
      onboardingOpen: false,
      recommendations: null,
      streak: null,
      banner: null,
    };
  },

  computed: {
    lessonsById() {
      const byId = {};
      for (const lesson of this.lessons) byId[lesson._id] = lesson;
      return byId;
    },

    teachersById() {
      const byId = {};
      for (const teacher of this.teachers) byId[teacher._id] = teacher;
      return byId;
    },

    sortedTeachers() {
      return [...this.teachers].sort((a, b) => a.firstName.localeCompare(b.firstName));
    },

    teacherSummaries() {
      return this.sortedTeachers.map((teacher) => ({
        teacher,
        lessons: this.lessons.filter((lesson) => lesson.teacherId === teacher._id),
      }));
    },

    matchQuery() {
      const params = new URLSearchParams();
      if (this.searchTerm.trim()) params.set('search', this.searchTerm.trim());
      if (this.teacherFilter) params.set('teacherId', this.teacherFilter);
      return params.toString();
    },

    resultsPending() {
      return this.matchQuery !== '' && !this.matches && !this.searchError;
    },

    matchingLessons() {
      if (!this.matchQuery || !this.matches) return this.lessons;
      const ids = new Set(this.matches.ids);
      return this.lessons.filter((lesson) => ids.has(lesson._id));
    },

    worldCounts() {
      const counts = {};
      for (const lesson of this.matchingLessons) counts[lesson.world] = (counts[lesson.world] || 0) + 1;
      return counts;
    },

    hasFilters() {
      return Boolean(this.searchTerm.trim() || this.teacherFilter || this.worldFilter);
    },

    teacherFilterName() {
      return teacherFullName(this.teachersById[this.teacherFilter]);
    },

    visibleLessons() {
      const direction = this.sortOrder === 'asc' ? 1 : -1;
      const inWorld = this.worldFilter
        ? this.matchingLessons.filter((lesson) => lesson.world === this.worldFilter)
        : this.matchingLessons;

      return [...inWorld].sort((a, b) => {
        let result;
        if (this.sortBy === 'price') {
          result = a.price - b.price;
        } else if (this.sortBy === 'spaces') {
          result = this.spacesLeft(a) - this.spacesLeft(b);
        } else {
          result = a[this.sortBy].localeCompare(b[this.sortBy]);
        }
        return result * direction || a.title.localeCompare(b.title);
      });
    },

    cartItems() {
      return Object.entries(this.cart)
        .filter(([lessonId]) => this.lessonsById[lessonId])
        .map(([lessonId, quantity]) => {
          const lesson = this.lessonsById[lessonId];
          return { lesson, quantity, lineTotal: lesson.price * quantity };
        });
    },

    cartCount() {
      return Object.values(this.cart).reduce((sum, quantity) => sum + quantity, 0);
    },

    cartTotal() {
      return this.cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
    },

    isAdmin() {
      return this.user?.role === 'admin';
    },

    firstName() {
      return this.user ? this.user.name.split(/\s+/)[0] : '';
    },

    checkoutName() {
      return /^[A-Za-z]+$/.test(this.firstName) ? this.firstName : '';
    },

    detailsLesson() {
      return this.lessonsById[this.detailsLessonId] || null;
    },

    stopCount() {
      return new Set(this.lessons.map((lesson) => lesson.location)).size;
    },

    priceRange() {
      if (!this.lessons.length) return null;
      const prices = this.lessons.map((lesson) => lesson.price);
      return { min: Math.min(...prices), max: Math.max(...prices) };
    },

    guidesLine() {
      const counts = new Set(this.teacherSummaries.map((summary) => summary.lessons.length));
      const each = counts.size === 1 ? `, each running ${plural([...counts][0], 'class', 'classes')}` : '';
      return this.teachers.length
        ? `${plural(this.teachers.length, 'guide', 'guides')}${each}. Tap a class to see everything that guide runs.`
        : 'Tap a class to see everything that guide runs.';
    },

    storyVideo() {
      return { ...PREVIEW_VIDEOS.paint, poster: 'images/stills/paint.jpg' };
    },

    bentoVideo() {
      return { ...PREVIEW_VIDEOS.music, poster: 'images/stills/music.jpg' };
    },

    marqueeItems() {
      return this.lessons.map((lesson) => ({ id: lesson._id, label: lesson.topic, icon: lessonIcon(lesson) }));
    },

    photoCredits() {
      return PHOTO_CREDITS.join(', ');
    },
  },

  watch: {
    matchQuery(query) {
      clearTimeout(this.matchTimer);
      this.searchError = '';
      if (!query) {
        this.matches = null;
        this.searching = false;
        return;
      }
      this.searching = true;
      this.matchTimer = setTimeout(() => this.fetchMatches(), 250);
    },
  },

  methods: {
    formatPrice,
    icon3d,
    imageUrl,
    plural,
    worldName,

    loadLessons() {
      this.loading = true;
      this.loadError = '';

      const slowTimer = setTimeout(() => {
        this.slowLoad = true;
      }, 4000);

      return Promise.all([apiRequest('/lessons'), apiRequest('/teachers')])
        .then(([lessons, teachers]) => {
          this.lessons = lessons;
          this.teachers = teachers;
        })
        .catch(() => {
          this.loadError = "We couldn't load the activities. Check your connection and try again.";
        })
        .finally(() => {
          clearTimeout(slowTimer);
          this.loading = false;
          this.slowLoad = false;
        });
    },

    teacherName(lesson) {
      return teacherFullName(this.teachersById[lesson.teacherId]);
    },

    fetchMatches() {
      const query = this.matchQuery;
      if (!query) return;

      apiRequest(`/lessons?${query}`)
        .then((results) => {
          if (query !== this.matchQuery) return;
          this.matches = { query, ids: results.map((lesson) => lesson._id) };
          this.announce(`${plural(this.visibleLessons.length, 'activity', 'activities')} found.`);
        })
        .catch(() => {
          if (query === this.matchQuery) this.searchError = "We couldn't search just now. Please try again.";
        })
        .finally(() => {
          if (query === this.matchQuery) this.searching = false;
        });
    },

    retrySearch() {
      this.searchError = '';
      this.searching = true;
      this.fetchMatches();
    },

    clearFilters() {
      this.searchTerm = '';
      this.teacherFilter = '';
      this.worldFilter = '';
    },

    showTeacherLessons(teacherId) {
      this.searchTerm = '';
      this.worldFilter = '';
      this.teacherFilter = teacherId;
      this.goTo('classes');
    },

    goTo(id) {
      this.showPage('lessons', id);
    },

    pickWorld(worldKey) {
      this.worldFilter = worldKey;
      this.goTo('classes');
    },

    openDetails(lesson) {
      const cardPhoto = document.querySelector(`[data-photo="${lesson._id}"]`);
      if (cardPhoto) cardPhoto.style.viewTransitionName = 'lesson-photo';
      pauseSmoothScroll(true);
      withViewTransition(async () => {
        if (cardPhoto) cardPhoto.style.viewTransitionName = '';
        this.detailsLessonId = lesson._id;
        await this.$nextTick();
      });
    },

    closeDetails() {
      this.detailsLessonId = null;
      pauseSmoothScroll(false);
    },

    quantityInCart(lessonId) {
      return this.cart[lessonId] || 0;
    },

    spacesLeft(lesson) {
      return lesson.space - this.quantityInCart(lesson._id);
    },

    addToCart(lesson) {
      if (this.spacesLeft(lesson) <= 0) return;
      this.cart[lesson._id] = this.quantityInCart(lesson._id) + 1;
      this.announce(`Added ${lesson.title}. ${plural(this.cartCount, 'space')} in your cart.`);
      const count = this.$refs.cartCount;
      if (count) {
        count.classList.remove('is-bumped');
        void count.offsetWidth;
        count.classList.add('is-bumped');
      }
    },

    addManyToCart(lessons) {
      lessons.forEach((lesson) => this.addToCart(lesson));
    },

    removeFromCart(lesson) {
      const quantity = this.quantityInCart(lesson._id) - 1;
      if (quantity > 0) {
        this.cart[lesson._id] = quantity;
      } else {
        delete this.cart[lesson._id];
      }
      this.announce(`Removed one space from ${lesson.title}.`);
    },

    saveToken(token) {
      setAuthToken(token);
      try {
        if (token) localStorage.setItem('questlings-token', token);
        else localStorage.removeItem('questlings-token');
      } catch {}
    },

    restoreSession() {
      let token = null;
      try {
        token = localStorage.getItem('questlings-token');
      } catch {
        return Promise.resolve();
      }
      if (!token) return Promise.resolve();
      setAuthToken(token);
      return apiRequest('/auth/me')
        .then((user) => {
          this.user = user;
          this.loadRecommendations();
          this.loadStreak();
        })
        .catch((error) => {
          if (error.status === 401) this.saveToken(null);
        });
    },

    openAccount(mode = 'signin', then = null) {
      this.afterSignIn = then;
      this.accountMode = mode;
      pauseSmoothScroll(true);
    },

    closeAccount() {
      this.accountMode = null;
      pauseSmoothScroll(false);
    },

    signedIn({ token, user, registered }) {
      this.saveToken(token);
      this.user = user;
      this.announce(`Signed in as ${user.name}.`);
      this.loadRecommendations();
      this.loadStreak();
      if (registered || this.afterSignIn === 'interests') this.$nextTick(() => this.openOnboarding());

      const order = this.confirmedOrder;
      if (this.afterSignIn === 'bookings' && order && !order.userId) {
        this.showPage('bookings');
        this.bookingsLoading = true;
        this.claimBooking({ reference: order._id.slice(-6), phone: order.phone })
          .then(() => (order.userId = user._id))
          .catch(() => this.loadBookings());
      } else if (this.afterSignIn === 'bookings') {
        this.showBookings();
      }
      this.afterSignIn = null;
    },

    signOut() {
      this.saveToken(null);
      this.user = null;
      this.bookings = [];
      this.recommendations = null;
      this.streak = null;
      this.announce('Signed out.');
      if (this.page === 'bookings' || this.page === 'admin') this.showPage('lessons');
    },

    loadStreak() {
      if (!this.user) {
        this.streak = null;
        return Promise.resolve();
      }
      return apiRequest('/account/streak')
        .then((streak) => (this.streak = streak))
        .catch(() => {});
    },

    payForOrder(order) {
      const back = new URL(window.location.href);
      ['payment', 'session_id', 'order'].forEach((key) => back.searchParams.delete(key));
      back.hash = '';
      return apiRequest('/payments/checkout', 'POST', { orderId: order._id, returnUrl: back.href }).then(({ url }) => {
        window.location.assign(url);
      });
    },

    handlePaymentReturn() {
      const url = new URL(window.location.href);
      const outcome = url.searchParams.get('payment');
      if (!outcome) return;
      const sessionId = url.searchParams.get('session_id');
      ['payment', 'session_id', 'order'].forEach((key) => url.searchParams.delete(key));
      history.replaceState(null, '', url.href);

      if (outcome === 'cancelled') {
        this.banner = { tone: 'info', text: 'Payment cancelled. Your booking is still held, and you can pay any time from My bookings.' };
        if (this.user) this.showBookings();
        return;
      }
      if (!this.user || !sessionId) {
        this.banner = { tone: 'info', text: 'Sign in to see whether your payment went through.' };
        return;
      }
      apiRequest(`/payments/verify?session_id=${encodeURIComponent(sessionId)}`)
        .then(({ paid, order }) => {
          if (paid) {
            this.banner = { tone: 'success', text: `Payment received for booking #${order._id.slice(-6).toUpperCase()}. Thank you!` };
            celebrate();
          } else {
            this.banner = { tone: 'info', text: "Stripe hasn't confirmed this payment yet. Check My bookings in a moment." };
          }
          this.showBookings();
        })
        .catch((error) => {
          this.banner = { tone: 'info', text: error.message || "We couldn't check your payment. Please look in My bookings." };
        });
    },

    payFromConfirmation() {
      this.payForOrder(this.confirmedOrder).catch((error) => {
        this.banner = { tone: 'info', text: error.message || "We couldn't open the payment page. Please try again." };
      });
    },

    showRelated(lesson) {
      if (this.lessonsById[lesson._id]) this.detailsLessonId = lesson._id;
    },

    showAdmin() {
      if (this.isAdmin) this.showPage('admin');
    },

    refreshLessons() {
      return apiRequest('/lessons')
        .then((lessons) => (this.lessons = lessons))
        .catch(() => {});
    },

    openOnboarding() {
      if (!this.user) {
        this.openAccount('register', 'interests');
        return;
      }
      this.onboardingOpen = true;
      pauseSmoothScroll(true);
    },

    closeOnboarding() {
      if (!this.onboardingOpen) return;
      this.onboardingOpen = false;
      pauseSmoothScroll(false);
      if (this.recommendations && this.page === 'lessons') this.$nextTick(() => scrollToId('for-you'));
    },

    profileSaved(user) {
      this.user = user;
      this.loadRecommendations();
    },

    loadRecommendations() {
      if (!this.user?.profile) {
        this.recommendations = null;
        return Promise.resolve();
      }
      return apiRequest('/account/recommendations')
        .then((results) => (this.recommendations = results))
        .catch(() => (this.recommendations = null));
    },

    showBookings() {
      if (!this.user) {
        this.openAccount('signin', 'bookings');
        return;
      }
      this.showPage('bookings');
      this.loadBookings();
    },

    loadBookings() {
      this.bookingsLoading = true;
      this.bookingsError = '';
      return apiRequest('/account/orders')
        .then((orders) => (this.bookings = orders))
        .catch((error) => {
          if (error.status === 401) {
            this.signOut();
            this.openAccount('signin', 'bookings');
          } else {
            this.bookingsError = 'Check your connection and try again.';
          }
        })
        .finally(() => (this.bookingsLoading = false));
    },

    claimBooking({ reference, phone }) {
      return apiRequest('/account/orders/claim', 'POST', { reference, phone }).then((order) => {
        this.loadBookings();
        return order;
      });
    },

    runAssistantAction(action) {
      if (action.type === 'navigate') {
        if (action.target === 'cart') this.showPage('cart');
        else if (action.target === 'bookings') this.showBookings();
        else if (action.target === 'interests') this.openOnboarding();
        else if (action.target === 'signin') this.user ? this.showBookings() : this.openAccount('signin');
        else this.goTo(action.target === 'home' ? 'top' : action.target);
      } else if (action.type === 'sort') {
        this.sortBy = action.by;
        this.sortOrder = action.order;
        this.goTo('classes');
      } else if (action.type === 'theme') {
        if (this.theme !== action.theme) this.toggleTheme();
      } else if (action.type === 'scroll') {
        scrollByScreen(action.direction === 'up' ? -1 : 1);
      } else if (action.type === 'sign_out') {
        if (this.user) this.signOut();
      }
    },

    showPage(page, scrollTarget = null) {
      if ((this.nextPage || this.page) === page) {
        if (scrollTarget) scrollToId(scrollTarget);
        return;
      }
      this.nextPage = page;
      this.teardownLanding();
      withViewTransition(async () => {
        this.page = page;
        await this.$nextTick();
        scrollToId('top', true);
      }).then(() => {
        if (this.nextPage !== page) return;
        this.nextPage = null;
        if (page === 'lessons') {
          this.setupLanding().then(() => scrollTarget && scrollToId(scrollTarget));
        }
      });
    },

    setupLanding() {
      return this.$nextTick().then(() => {
        if (this.page !== 'lessons' || !this.$refs.landing) return;
        this.teardownLanding();
        this.landingCtx = initLandingEffects(this.$refs.landing);
        if (this.$refs.particles) this.stopParticles = particlesBackground(this.$refs.particles);
        this.watchSections();
        this.watchHeights();
        ScrollTrigger.refresh();
      });
    },

    teardownLanding() {
      if (this.landingCtx) this.landingCtx.revert();
      if (this.stopParticles) this.stopParticles();
      if (this.sectionObserver) this.sectionObserver.disconnect();
      if (this.heightObserver) this.heightObserver.disconnect();
      this.landingCtx = null;
      this.stopParticles = null;
      this.activeSection = '';
    },

    watchHeights() {
      if (this.heightObserver) this.heightObserver.disconnect();
      let timer = null;
      this.heightObserver = new ResizeObserver(() => {
        clearTimeout(timer);
        timer = setTimeout(() => ScrollTrigger.refresh(), 150);
      });
      ['for-you-slot', 'stops', 'classes'].forEach((id) => {
        const el = document.getElementById(id);
        if (el) this.heightObserver.observe(el);
      });
    },

    watchSections() {
      if (this.sectionObserver) this.sectionObserver.disconnect();
      this.sectionObserver = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.activeSection = entry.target.id;
          else if (this.activeSection === entry.target.id) this.activeSection = '';
        }
      }, { rootMargin: '-45% 0px -50% 0px' });
      this.$refs.landing.querySelectorAll('section').forEach((el) => this.sectionObserver.observe(el));
    },

    applyTheme(theme) {
      this.theme = theme;
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem('questlings-theme', theme);
      } catch {}
    },

    toggleTheme() {
      withViewTransition(() => this.applyTheme(this.theme === 'dark' ? 'light' : 'dark'));
    },

    toggleCart() {
      this.showPage((this.nextPage || this.page) === 'cart' ? 'lessons' : 'cart');
    },

    submitOrder({ name, phone }) {
      if (this.submitting || this.cartItems.length === 0) return;
      this.submitting = true;
      this.submitError = '';

      const items = this.cartItems.map((item) => ({ lessonId: item.lesson._id, quantity: item.quantity }));
      const orderKey = JSON.stringify({ name, phone, items });

      const reuse = this.pendingOrder && this.pendingOrder.key === orderKey;
      const saveOrder = reuse ? Promise.resolve(this.pendingOrder.order) : apiRequest('/orders', 'POST', { name, phone, items });

      let savedOrder;
      let updatedLessons;

      saveOrder
        .then((order) => {
          savedOrder = order;
          this.pendingOrder = { key: orderKey, order };

          return Promise.all(
            this.cartItems.map((item) =>
              apiRequest(`/lessons/${item.lesson._id}`, 'PUT', { space: item.lesson.space - item.quantity }),
            ),
          );
        })
        .then((lessons) => {
          updatedLessons = lessons;
          return apiRequest(`/orders/${savedOrder._id}`, 'PUT', { status: 'confirmed' });
        })
        .then((order) => {
          for (const lesson of updatedLessons) this.lessonsById[lesson._id].space = lesson.space;
          this.confirmedOrder = order;
          this.pendingOrder = null;
          this.cart = {};
          this.loadStreak();
          this.showPage('confirmation');
          this.announce('Booking submitted.');
        })
        .catch((error) => this.handleCheckoutError(error, savedOrder))
        .finally(() => {
          this.submitting = false;
        });
    },

    handleCheckoutError(error, savedOrder) {
      if (savedOrder) {
        this.submitError = "Your order was saved, but we couldn't finish reserving the spaces. Nothing is confirmed yet. Please try again.";
      } else if (error.status === 409) {
        this.submitError = `${error.message}. We've updated the spaces available, so please check your cart.`;
        this.loadLessons().then(() => this.fitCartToSpaces());
      } else if (error.status === 400) {
        this.submitError = 'Please check your name and phone number.';
      } else {
        this.submitError = "We couldn't reach Questlings. Your cart is still here, so please try again.";
      }
      this.announce(this.submitError);
    },

    fitCartToSpaces() {
      for (const [lessonId, quantity] of Object.entries(this.cart)) {
        const lesson = this.lessonsById[lessonId];
        const allowed = lesson ? Math.min(quantity, lesson.space) : 0;
        if (allowed > 0) {
          this.cart[lessonId] = allowed;
        } else {
          delete this.cart[lessonId];
        }
      }
      this.pendingOrder = null;
    },

    announce(message) {
      this.announcement = '';
      this.$nextTick(() => {
        this.announcement = message;
      });
    },
  },

  created() {
    this.matchTimer = null;
  },

  mounted() {
    let saved = null;
    try {
      saved = localStorage.getItem('questlings-theme');
    } catch {}
    this.applyTheme(saved === 'light' ? 'light' : 'dark');
    this.restoreSession().then(() => this.handlePaymentReturn());

    initMotion();
    initCursorGlow();
    this.loadLessons().then(() => this.setupLanding());
  },
});

registerMotionDirectives(app);
app.mount('#app');
