// Shown only after the server has confirmed the order, never just because the button was clicked.
const OrderConfirmation = {
  props: {
    order: { type: Object, required: true }, // the confirmed order returned by PUT /orders/:id
  },

  emits: ['back'],

  computed: {
    // The last 6 characters of the MongoDB id are enough for a friendly reference.
    reference() {
      return this.order._id.slice(-6).toUpperCase();
    },
  },

  methods: { formatPrice },

  // Move keyboard and screen-reader focus to the good news.
  mounted() {
    this.$refs.heading.focus();
  },

  template: /* html */ `
    <div class="confirmation-card">
      <div class="confirmation-badge"><i class="fa fa-check" aria-hidden="true"></i></div>
      <h1 id="confirmation-heading" ref="heading" tabindex="-1">Your next adventure is booked!</h1>
      <p>Thanks, {{ order.name }}. Your order has been submitted successfully.</p>
      <p class="order-ref">Order reference {{ reference }}</p>

      <ul class="confirmation-items">
        <li v-for="item in order.items" :key="item.lessonId">
          <span>{{ item.title }} × {{ item.quantity }}</span>
          <span>{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
        <li class="total"><span>Total</span><span>{{ formatPrice(order.total) }}</span></li>
      </ul>

      <button type="button" class="btn btn-primary" @click="$emit('back')">
        <i class="fa fa-arrow-left" aria-hidden="true"></i> Back to activities
      </button>
    </div>
  `,
};
