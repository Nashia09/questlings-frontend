// Questlings front end: Vue 3 from the CDN (Options API).
// The root app owns the shared state (lessons, cart, sorting, checkout).
// Components in js/components/ display parts of it and report clicks back as events.

const app = Vue.createApp({
  components: { LessonCard, CartItem, CheckoutForm, OrderConfirmation, StatusPanel },

  data() {
    return {
      page: 'lessons', // 'lessons' | 'cart' | 'confirmation'

      lessons: [],
      teachers: [],
      loading: true,
      slowLoad: false,
      loadError: '',

      // Spaces in the cart, keyed by lesson id: { "6717...": 2 }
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
      pendingOrder: null, // saved by POST, but its lesson spaces were not all updated yet
      confirmedOrder: null,

      announcement: '', // read out by screen readers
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

    // A sorted copy: sorting this.lessons itself would reorder the original data.
    sortedLessons() {
      const direction = this.sortOrder === 'asc' ? 1 : -1;

      return [...this.lessons].sort((a, b) => {
        let result;
        if (this.sortBy === 'price') {
          result = a.price - b.price;
        } else if (this.sortBy === 'spaces') {
          result = this.spacesLeft(a) - this.spacesLeft(b);
        } else {
          result = a[this.sortBy].localeCompare(b[this.sortBy]);
        }
        // Equal values keep a predictable order by title.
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
  },

  methods: {
    formatPrice,
    imageUrl,
    plural,

    // ---------- Loading data ----------

    loadLessons() {
      this.loading = true;
      this.loadError = '';

      // A free Render server can take a while to wake up, so explain the wait.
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
      const teacher = this.teachersById[lesson.teacherId];
      return teacher ? `${teacher.firstName} ${teacher.lastName}` : '';
    },

    // ---------- Cart ----------

    quantityInCart(lessonId) {
      return this.cart[lessonId] || 0;
    },

    // Spaces shown on the card: what the server has, minus what is already in the cart.
    spacesLeft(lesson) {
      return lesson.space - this.quantityInCart(lesson._id);
    },

    addToCart(lesson) {
      if (this.spacesLeft(lesson) <= 0) return;
      this.cart[lesson._id] = this.quantityInCart(lesson._id) + 1;
      this.announce(`Added ${lesson.title}. ${plural(this.cartCount, 'space')} in your cart.`);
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

    // ---------- Pages ----------

    showPage(page) {
      this.page = page;
      window.scrollTo({ top: 0 });
    },

    // The header button switches between the activities and the cart.
    toggleCart() {
      this.showPage(this.page === 'cart' ? 'lessons' : 'cart');
    },

    // ---------- Checkout: POST the order → PUT each lesson's spaces → PUT the order as confirmed ----------

    submitOrder({ name, phone }) {
      if (this.submitting || this.cartItems.length === 0) return;
      this.submitting = true;
      this.submitError = '';

      const items = this.cartItems.map((item) => ({ lessonId: item.lesson._id, quantity: item.quantity }));
      const orderKey = JSON.stringify({ name, phone, items });

      // If an earlier attempt saved this exact order but failed afterwards, reuse it instead of saving a duplicate.
      const reuse = this.pendingOrder && this.pendingOrder.key === orderKey;
      const saveOrder = reuse ? Promise.resolve(this.pendingOrder.order) : apiRequest('/orders', 'POST', { name, phone, items });

      let savedOrder;
      let updatedLessons;

      saveOrder
        .then((order) => {
          savedOrder = order;
          this.pendingOrder = { key: orderKey, order };

          // Each new value comes from the spaces we loaded, so repeating this step after
          // a failure sets the same values again instead of subtracting twice.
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
        // Someone else booked first: reload availability and fit the cart to it.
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

  mounted() {
    this.loadLessons();
  },
});

app.mount('#app');
