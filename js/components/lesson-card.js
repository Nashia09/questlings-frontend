// One class in the grid: a spotlight card that springs into view, lifts on hover and
// presses down (v-motion). The parent owns the cart, so this card only shows the numbers
// it is given and emits "add" or "details".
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

  methods: { formatPrice, imageUrl, lessonIcon, worldName },

  template: /* html */ `
    <article
      class="lesson-card card spotlight"
      v-spotlight
      v-motion="{ initial: { opacity: 0, y: 40 }, inView: { opacity: 1, y: 0 }, hover: { y: -6, scale: 1.02 }, press: { scale: 0.97 } }"
    >
      <div class="lesson-photo">
        <img class="photo" :data-photo="lesson._id" :src="imageUrl(lesson.image)" alt="" width="1000" height="750" loading="lazy">
        <span class="tag">{{ worldName(lesson.world) }}</span>
        <img class="badge-icon" :src="lessonIcon(lesson)" alt="" width="400" height="400" loading="lazy">
      </div>

      <div class="lesson-body">
        <h3 class="lesson-title">{{ lesson.title }}</h3>
        <p class="lesson-meta">{{ lesson.topic }} · {{ lesson.location }}<template v-if="teacherName"> · with {{ teacherName }}</template></p>
        <p class="lesson-desc">{{ lesson.description }}</p>

        <div class="lesson-facts">
          <p class="price">{{ formatPrice(lesson.price) }} <small>a space</small></p>
          <p class="spaces" :class="{ 'is-low': spacesLeft > 0 && spacesLeft <= 2, 'is-none': spacesLeft === 0 }">{{ spacesText }}</p>
        </div>
        <p v-if="inCart" class="in-cart"><i class="ph-fill ph-check-circle" aria-hidden="true"></i> {{ inCart }} in your cart</p>

        <div class="card-actions">
          <button type="button" class="btn btn-small btn-outline-volt" :disabled="!canAdd" @click="$emit('add', lesson)">
            <i v-if="canAdd" class="ph ph-plus" aria-hidden="true"></i> {{ buttonLabel }}<span class="visually-hidden">: {{ lesson.title }}</span>
          </button>
          <button type="button" class="text-btn" @click="$emit('details', lesson)">
            Details<span class="visually-hidden"> for {{ lesson.title }}</span>
          </button>
        </div>
      </div>
    </article>
  `,
};
