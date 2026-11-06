// A pop-up with everything about one class: a short clip to watch before booking, the facts,
// how many spaces have been purchased so far (GET /enrolment/:lessonid) and the teacher.
// Uses the browser's <dialog> element, which handles focus and the Esc key for us.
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
    video() {
      return previewVideo(this.lesson);
    },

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
      return `${plural(this.enrolment.purchased, 'space')} purchased`;
    },
  },

  methods: {
    formatPrice,
    imageUrl,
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
      <div class="dialog-close">
        <button type="button" aria-label="Close" @click="close"><i class="fa fa-times" aria-hidden="true"></i></button>
      </div>

      <div class="details-inner">
        <div class="details-media">
          <video v-if="video" :src="video.src" :poster="video.poster" controls playsinline preload="none"
                 width="1280" height="720" :aria-label="'Clip: ' + lesson.topic"></video>
          <img v-else :src="imageUrl(lesson.image)" alt="" width="1000" height="750">
          <p v-if="video">Watch before you book. Stock footage of a {{ lesson.topic.toLowerCase() }} class by {{ video.credit }}, Pexels.</p>
        </div>

        <div class="details-body">
          <span class="world-tag">{{ worldName(lesson.world) }}</span>
          <h2 id="details-title" class="details-title">{{ lesson.title }}</h2>
          <p>{{ lesson.description }}</p>

          <dl class="details-facts">
            <div><dt>Subject</dt><dd>{{ lesson.topic }}</dd></div>
            <div><dt>Where</dt><dd>{{ lesson.location }}</dd></div>
            <div><dt>Price</dt><dd>{{ formatPrice(lesson.price) }} a space</dd></div>
            <div><dt>Spaces left</dt><dd>{{ spacesLeft }}<template v-if="inCart"> ({{ inCart }} in your cart)</template></dd></div>
            <div><dt>Enrolment</dt><dd aria-live="polite">{{ purchasedText }}</dd></div>
          </dl>

          <div v-if="teacher" class="details-teacher">
            <img :src="imageUrl(teacher.avatar)" alt="" width="64" height="64">
            <div>
              <p><strong>With {{ teacherFullName(teacher) }}</strong></p>
              <p>{{ teacher.bio }}</p>
              <button type="button" class="link-button" @click="showTeacher">All of {{ teacher.firstName }}'s classes</button>
            </div>
          </div>

          <button type="button" class="btn btn-block" :disabled="!canAdd" @click="$emit('add', lesson)">
            {{ buttonLabel }}
          </button>
        </div>
      </div>
    </dialog>
  `,
};
