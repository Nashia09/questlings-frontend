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
    <div class="confirmation">
      <h1 id="confirmation-heading" ref="heading" tabindex="-1">Booked.</h1>
      <p class="confirmation-lede">Thanks, {{ order.name }}. Your spaces are held and your booking has been submitted.</p>
      <p class="order-ref">Booking reference {{ reference }}</p>

      <ul class="confirmation-items">
        <li v-for="item in order.items" :key="item.lessonId">
          <span>{{ item.title }} × {{ item.quantity }}</span>
          <span class="num">{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
        <li class="total"><span>Total</span><span class="num">{{ formatPrice(order.total) }}</span></li>
      </ul>

      <button type="button" class="btn" @click="$emit('back')">Back to the classes</button>
    </div>
  `,
};
