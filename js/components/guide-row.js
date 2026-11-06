// One teacher in "Your guides": portrait, name, the classes they run and a short bio.
// Clicking a class name shows that teacher's classes in the list below.
const GuideRow = {
  props: {
    teacher: { type: Object, required: true },
    lessons: { type: Array, default: () => [] }, // this teacher's classes
  },

  emits: ['view'],

  computed: {
    mainWorld() {
      return this.lessons.length ? this.lessons[0].world : 'inventor';
    },
  },

  methods: { imageUrl },

  template: /* html */ `
    <li class="guide" :class="'world-' + mainWorld">
      <img :src="imageUrl(teacher.avatar)" alt="" width="96" height="96" loading="lazy">
      <div>
        <h3>{{ teacher.firstName }} {{ teacher.lastName }}</h3>
        <p class="guide-classes">
          <button
            v-for="lesson in lessons"
            :key="lesson._id"
            type="button"
            class="link-button"
            @click="$emit('view', teacher._id)"
          >{{ lesson.title }}</button>
        </p>
        <p class="bio">{{ teacher.bio }}</p>
      </div>
    </li>
  `,
};
