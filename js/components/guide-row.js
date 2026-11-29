const GuideRow = {
  props: {
    teacher: { type: Object, required: true },
    lessons: { type: Array, default: () => [] },
  },

  emits: ['view'],

  methods: { icon3d, lessonIcon },

  template: `
    <li
      class="guide card spotlight glow-border"
      v-spotlight
      v-motion="{ initial: { opacity: 0, y: 40 }, inView: { opacity: 1, y: 0 }, hover: { y: -4 } }"
    >
      <img class="guide-icon" :src="lessons.length ? lessonIcon(lessons[0]) : icon3d('star')" alt="" width="400" height="400" loading="lazy">
      <div>
        <h3>{{ teacher.firstName }} {{ teacher.lastName }}</h3>
        <p class="guide-classes">
          <button v-for="lesson in lessons" :key="lesson._id" type="button" class="text-btn" @click="$emit('view', teacher._id)">
            {{ lesson.title }}
          </button>
        </p>
        <p class="bio">{{ teacher.bio }}</p>
      </div>
    </li>
  `,
};
