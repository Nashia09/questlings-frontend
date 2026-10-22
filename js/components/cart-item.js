// One lesson in the Adventure Pack, with its quantity, line total and a remove button.
const CartItem = {
  props: {
    item: { type: Object, required: true }, // { lesson, quantity, lineTotal }
    disabled: { type: Boolean, default: false },
  },

  emits: ['remove'],

  methods: { formatPrice, imageUrl, plural, worldName },

  template: /* html */ `
    <li class="cart-item" :class="'world-' + item.lesson.world">
      <img class="lesson-art" :src="imageUrl(item.lesson.image)" alt="" width="120" height="90">

      <div>
        <p class="world-label">{{ worldName(item.lesson.world) }}</p>
        <h2>{{ item.lesson.title }}</h2>
        <p class="cart-item-meta">{{ item.lesson.topic }} · {{ item.lesson.location }}</p>
      </div>

      <div class="cart-item-row">
        <p class="cart-item-sum">
          {{ formatPrice(item.lesson.price) }} × {{ plural(item.quantity, 'space') }}
          <strong>{{ formatPrice(item.lineTotal) }}</strong>
        </p>
        <button type="button" class="btn btn-secondary btn-small" :disabled="disabled" @click="$emit('remove', item.lesson)">
          <i class="fa fa-minus" aria-hidden="true"></i>
          Remove one space<span class="visually-hidden"> from {{ item.lesson.title }}</span>
        </button>
      </div>
    </li>
  `,
};
