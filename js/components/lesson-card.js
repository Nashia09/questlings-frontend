// One class in the grid. The parent owns the cart, so this card only shows numbers
// it is given and emits "add" or "details" when a button is clicked.
const LessonCard = {
  props: {
    lesson: { type: Object, required: true },
    teacherName: { type: String, default: '' },
    inCart: { type: Number, default: 0 },
    spacesLeft: { type: Number, required: true },
  },

  emits: ['add', 'details'],

  computed: {
    canAdd() {
      return this.spacesLeft > 0;
    },

    spacesText() {
      return this.spacesLeft === 0 ? 'No spaces left' : `${plural(this.spacesLeft, 'space')} left`;
    },

    buttonLabel() {
      if (this.canAdd) return 'Add to Cart';
      return this.lesson.space === 0 ? 'Fully booked' : 'All in your cart';
    },
  },

  methods: { formatPrice, imageUrl, worldName },

  template: /* html */ `
    <article class="lesson-card" :class="'world-' + lesson.world">
      <div class="lesson-photo">
        <img :src="imageUrl(lesson.image)" alt="" width="1000" height="750" loading="lazy">
        <span class="world-tag">{{ worldName(lesson.world) }}</span>
      </div>

      <div class="lesson-body">
        <h3 class="lesson-title">{{ lesson.title }}</h3>
        <p class="lesson-meta">
          {{ lesson.topic }} · {{ lesson.location }}<template v-if="teacherName"> · with {{ teacherName }}</template>
        </p>
        <p>{{ lesson.description }}</p>

        <div class="lesson-facts">
          <p class="price">{{ formatPrice(lesson.price) }} <small>a space</small></p>
          <p class="spaces" :class="{ 'is-low': spacesLeft <= 2 }">{{ spacesText }}</p>
        </div>
        <p v-if="inCart" class="in-cart">{{ inCart }} in your cart</p>

        <div class="card-actions">
          <button type="button" class="btn btn-small" :disabled="!canAdd" @click="$emit('add', lesson)">
            {{ buttonLabel }}<span class="visually-hidden">: {{ lesson.title }}</span>
          </button>
          <button type="button" class="link-button" @click="$emit('details', lesson)">
            Details<span class="visually-hidden"> for {{ lesson.title }}</span>
          </button>
        </div>
      </div>
    </article>
  `,
};
