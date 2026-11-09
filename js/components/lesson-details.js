// A pop-up with everything about one class: a short clip to watch before booking, the facts,
// how many spaces have been purchased so far (GET /enrolment/:lessonid), the teacher, and
// "You might also like" (GET /lessons/:id/related, personal when the parent is signed in).
// Uses the browser's <dialog> element, which handles focus and the Esc key for us.
const LessonDetails = {
  props: {
    lesson: { type: Object, required: true },
    teacher: { type: Object, default: null },
    inCart: { type: Number, default: 0 },
    spacesLeft: { type: Number, required: true },
  },

  emits: ['add', 'close', 'show-teacher', 'open-related'],

  data() {
    return {
      enrolment: null, // { purchased, orders } once loaded
      enrolmentFailed: false,
      related: [], // [{ lesson, reason }]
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
    lessonIcon,
    teacherFullName,
    worldName,

    // Nothing to show if it fails, so the section just stays hidden.
    loadRelated() {
      apiRequest(`/lessons/${this.lesson._id}/related`)
        .then((related) => (this.related = related))
        .catch(() => {});
    },

    loadEnrolment() {
      apiRequest(`/enrolment/${this.lesson._id}`)
        .then((enrolment) => {
          this.enrolment = enrolment;
        })
        .catch(() => {
          this.enrolmentFailed = true;
        });
    },

    // Tell the parent straight away rather than waiting for the dialog's "close" event,
    // which the browser can delay (the event still covers the Esc key).
    close() {
      if (this.$refs.dialog.open) this.$refs.dialog.close();
      this.$emit('close');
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
    this.loadRelated();
  },

  template: /* html */ `
    <dialog ref="dialog" class="details-dialog" data-lenis-prevent
            aria-labelledby="details-title" @close="$emit('close')" @click="closeOnBackdrop">
      <div class="dialog-close">
        <button type="button" class="icon-btn" aria-label="Close" @click="close"><i class="ph ph-x" aria-hidden="true"></i></button>
      </div>

      <div class="details-inner">
        <div class="details-media">
          <img class="photo vt-photo" :src="imageUrl(lesson.image)" alt="" width="1000" height="750">
          <video v-if="video" :src="video.src" :poster="video.poster" controls playsinline preload="none"
                 width="1280" height="720" :aria-label="'Clip: ' + lesson.topic" class="details-clip"></video>
          <img class="badge-icon" :src="lessonIcon(lesson)" alt="" width="400" height="400">
          <p v-if="video" class="media-credit">Watch before you book: stock footage of a {{ lesson.topic.toLowerCase() }} class by {{ video.credit }}, Pexels.</p>
        </div>

        <div class="details-body">
          <span class="tag">{{ worldName(lesson.world) }}</span>
          <h2 id="details-title" class="details-title">{{ lesson.title }}</h2>
          <p class="lesson-desc">{{ lesson.description }}</p>

          <dl class="details-facts">
            <div><dt>Subject</dt><dd>{{ lesson.topic }}</dd></div>
            <div><dt>Where</dt><dd>{{ lesson.location }}</dd></div>
            <div class="is-volt"><dt>Price</dt><dd>{{ formatPrice(lesson.price) }} a space</dd></div>
            <div class="is-volt"><dt>Spaces left</dt><dd>{{ spacesLeft }}<template v-if="inCart"> ({{ inCart }} in cart)</template></dd></div>
            <div class="is-volt"><dt>Enrolment</dt><dd aria-live="polite">{{ purchasedText }}</dd></div>
          </dl>

          <div v-if="teacher" class="details-teacher">
            <img :src="lessonIcon(lesson)" alt="" width="400" height="400">
            <div>
              <p><strong>With {{ teacherFullName(teacher) }}</strong></p>
              <p>{{ teacher.bio }}</p>
              <button type="button" class="text-btn" @click="showTeacher">All of {{ teacher.firstName }}'s classes <i class="ph ph-arrow-right" aria-hidden="true"></i></button>
            </div>
          </div>

          <button type="button" class="btn btn-volt btn-large btn-block" :disabled="!canAdd" @click="$emit('add', lesson)">
            <i v-if="canAdd" class="ph ph-plus" aria-hidden="true"></i> {{ buttonLabel }}
          </button>

          <section v-if="related.length" class="related" aria-labelledby="related-title">
            <h3 id="related-title" class="label">You might also like</h3>
            <ul>
              <li v-for="item in related" :key="item.lesson._id">
                <button type="button" class="related-item" @click="$emit('open-related', item.lesson)">
                  <img :src="lessonIcon(item.lesson)" alt="" width="400" height="400">
                  <span>
                    <strong>{{ item.lesson.title }}</strong>
                    <small>{{ item.reason }}</small>
                  </span>
                  <span class="mono">{{ formatPrice(item.lesson.price) }}</span>
                </button>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </dialog>
  `,
};
