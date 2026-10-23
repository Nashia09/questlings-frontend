// One activity in the grid. The parent owns the cart, so this card only shows numbers
// it is given and emits "add" when the button is clicked.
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
      return this.lesson.space === 0 ? 'Fully booked' : 'All spaces in your cart';
    },
  },

  methods: { formatPrice, imageUrl, worldName },

  template: /* html */ `
    <article class="lesson-card" :class="'world-' + lesson.world">
      <div class="lesson-art">
        <img :src="imageUrl(lesson.image)" alt="" width="400" height="300" loading="lazy">
      </div>

      <div class="lesson-body">
        <p class="world-label">{{ worldName(lesson.world) }}</p>
        <h3 class="lesson-title">{{ lesson.title }}</h3>
        <p class="lesson-subject">{{ lesson.topic }}</p>
        <p class="lesson-meta">
          <span><i class="fa fa-map-marker" aria-hidden="true"></i>{{ lesson.location }}</span>
          <span v-if="teacherName"><i class="fa fa-user-o" aria-hidden="true"></i>With {{ teacherName }}</span>
        </p>
        <p class="lesson-description">{{ lesson.description }}</p>

        <div class="lesson-facts">
          <p class="price"><strong>{{ formatPrice(lesson.price) }}</strong> per space</p>
          <p class="spaces" :class="{ 'is-low': spacesLeft > 0 && spacesLeft <= 2, 'is-none': spacesLeft === 0 }">
            {{ spacesText }}
          </p>
        </div>

        <p v-if="inCart" class="in-cart">
          <i class="fa fa-check-circle" aria-hidden="true"></i> {{ inCart }} in your cart
        </p>

        <button type="button" class="btn btn-primary btn-block lesson-action" :disabled="!canAdd" @click="$emit('add', lesson)">
          <i v-if="canAdd" class="fa fa-plus" aria-hidden="true"></i>
          {{ buttonLabel }}<span class="visually-hidden">: {{ lesson.title }}</span>
        </button>
        <button type="button" class="text-link details-link" @click="$emit('details', lesson)">
          View details<span class="visually-hidden"> for {{ lesson.title }}</span>
        </button>
      </div>
    </article>
  `,
};
