// One teacher on the "Meet the teachers" page, with the subjects they teach.
const TeacherCard = {
  props: {
    teacher: { type: Object, required: true },
    lessons: { type: Array, default: () => [] }, // this teacher's lessons
  },

  emits: ['view'],

  computed: {
    // "Inventor Island guide", or "Inventor Island & Discovery Woods guide"
    guideOf() {
      const worlds = [...new Set(this.lessons.map((lesson) => lesson.world))];
      return worlds.map(worldName).join(' & ');
    },

    mainWorld() {
      return this.lessons.length ? this.lessons[0].world : 'inventor';
    },

    topics() {
      return [...new Set(this.lessons.map((lesson) => lesson.topic))];
    },
  },

  methods: { imageUrl, plural },

  template: /* html */ `
    <article class="teacher-card" :class="'world-' + mainWorld">
      <img class="teacher-avatar" :src="imageUrl(teacher.avatar)" alt="" width="96" height="96">
      <h2>{{ teacher.firstName }} {{ teacher.lastName }}</h2>
      <p v-if="guideOf" class="world-label">{{ guideOf }} guide</p>
      <ul class="topic-chips" aria-label="Subjects">
        <li v-for="topic in topics" :key="topic">{{ topic }}</li>
      </ul>
      <p class="teacher-bio">{{ teacher.bio }}</p>
      <button type="button" class="btn btn-secondary btn-block" :disabled="lessons.length === 0" @click="$emit('view', teacher._id)">
        View {{ teacher.firstName }}'s {{ plural(lessons.length, 'lesson') }}
      </button>
    </article>
  `,
};
