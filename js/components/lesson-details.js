// A pop-up panel with everything about one lesson, including how many spaces have been
// purchased so far (GET /enrolment/:lessonid). Uses the browser's <dialog> element,
// which handles focus and the Esc key for us.
const LessonDetails = {
  props: {
    lesson: { type: Object, required: true },
    teacher: { type: Object, default: null },
    inCart: { type: Number, default: 0 },
    spacesLeft: { type: Number, required: true },
  },

  emits: ['add', 'close', 'show-teacher'],

  data() {
    return {
      enrolment: null, // { purchased, orders } once loaded
      enrolmentFailed: false,
    };
  },

  computed: {
    canAdd() {
      return this.spacesLeft > 0;
    },

    buttonLabel() {
      if (this.canAdd) return 'Add to Cart';
      return this.lesson.space === 0 ? 'Fully booked' : 'All spaces in your cart';
    },

    purchasedText() {
      if (this.enrolmentFailed) return 'Not available right now';
      if (!this.enrolment) return 'Checking…';
      return plural(this.enrolment.purchased, 'space') + ' purchased';
    },
  },

  methods: {
    formatPrice,
    imageUrl,
    plural,
    teacherFullName,
    worldName,

    loadEnrolment() {
      apiRequest(`/enrolment/${this.lesson._id}`)
        .then((enrolment) => {
          this.enrolment = enrolment;
        })
        .catch(() => {
          this.enrolmentFailed = true;
        });
    },

    close() {
      this.$refs.dialog.close(); // fires the dialog's "close" event, which tells the parent
    },

    // A click on the dimmed backdrop lands on the <dialog> itself, not on its content.
    closeOnBackdrop(event) {
      if (event.target === this.$refs.dialog) this.close();
    },

    showTeacher() {
      this.$emit('show-teacher', this.teacher._id);
      this.close();
    },
  },

  mounted() {
    this.$refs.dialog.showModal();
    this.loadEnrolment();
  },

  template: /* html */ `
    <dialog ref="dialog" class="details-dialog" :class="'world-' + lesson.world"
            aria-labelledby="details-title" @close="$emit('close')" @click="closeOnBackdrop">
      <div class="details-inner">
        <button type="button" class="dialog-close" aria-label="Close" @click="close">
          <i class="fa fa-times" aria-hidden="true"></i>
        </button>

        <div class="lesson-art details-art">
          <img :src="imageUrl(lesson.image)" alt="" width="400" height="300">
        </div>

        <div class="details-body">
          <p class="world-label">{{ worldName(lesson.world) }}</p>
          <h2 id="details-title" class="details-title">{{ lesson.title }}</h2>
          <p class="lesson-subject">{{ lesson.topic }}</p>
          <p class="lesson-description">{{ lesson.description }}</p>

          <dl class="details-facts">
            <div><dt>Location</dt><dd>{{ lesson.location }}</dd></div>
            <div><dt>Price</dt><dd>{{ formatPrice(lesson.price) }} per space</dd></div>
            <div><dt>Spaces left</dt><dd>{{ spacesLeft }}<span v-if="inCart" class="fact-note"> ({{ inCart }} in your cart)</span></dd></div>
            <div class="fact-highlight">
              <dt><i class="fa fa-users" aria-hidden="true"></i> Enrolment</dt>
              <dd aria-live="polite">{{ purchasedText }}</dd>
            </div>
          </dl>

          <div v-if="teacher" class="details-teacher">
            <img :src="imageUrl(teacher.avatar)" alt="" width="56" height="56">
            <div>
              <p class="details-teacher-name">With {{ teacherFullName(teacher) }}</p>
              <p class="details-teacher-bio">{{ teacher.bio }}</p>
              <button type="button" class="text-link" @click="showTeacher">
                See all of {{ teacher.firstName }}'s lessons <i class="fa fa-arrow-right" aria-hidden="true"></i>
              </button>
            </div>
          </div>

          <button type="button" class="btn btn-primary btn-block" :disabled="!canAdd" @click="$emit('add', lesson)">
            <i v-if="canAdd" class="fa fa-plus" aria-hidden="true"></i> {{ buttonLabel }}
          </button>
        </div>
      </div>
    </dialog>
  `,
};
