// Shown only after the server has confirmed the order, never just because the button was clicked.
// The success moment: a 3D tick and one burst of Volt confetti (tsParticles).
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

  methods: { formatPrice, icon3d },

  mounted() {
    this.$refs.heading.focus(); // move keyboard and screen-reader focus to the good news
    celebrate();
  },

  template: /* html */ `
    <div class="confirmation">
      <img class="big-icon" :src="icon3d('tick')" alt="" width="400" height="400">
      <h1 id="confirmation-heading" ref="heading" tabindex="-1">Booked<span class="volt">.</span></h1>
      <p class="confirmation-lede">Thanks, {{ order.name }}. Your spaces are held and your booking has been submitted.</p>
      <p class="order-ref">Booking reference <span>{{ reference }}</span></p>

      <ul class="confirmation-items card">
        <li v-for="item in order.items" :key="item.lessonId">
          <span>{{ item.title }} × {{ item.quantity }}</span>
          <span class="mono">{{ formatPrice(item.price * item.quantity) }}</span>
        </li>
        <li class="total"><span>Total</span><span class="mono">{{ formatPrice(order.total) }}</span></li>
      </ul>

      <button type="button" class="btn btn-volt btn-large" v-magnetic @click="$emit('back')">
        <i class="ph ph-arrow-left" aria-hidden="true"></i> Back to the classes
      </button>
    </div>
  `,
};
