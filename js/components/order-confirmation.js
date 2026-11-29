const OrderConfirmation = {
  props: {
    order: { type: Object, required: true },
  },

  emits: ['back'],

  computed: {
    reference() {
      return this.order._id.slice(-6).toUpperCase();
    },
  },

  methods: { formatPrice, icon3d },

  mounted() {
    this.$refs.heading.focus();
    celebrate();
  },

  template: `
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
