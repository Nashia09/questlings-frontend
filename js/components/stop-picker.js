// "Pick your stop": the four neighbourhoods as stops on one line, with a beam of light
// travelling along it. Tapping a stop lists the classes that meet there, with live spaces.
const StopPicker = {
  props: {
    lessons: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    // Helpers from the root app, so spaces and names are worked out in one place.
    spacesLeft: { type: Function, required: true },
    quantityInCart: { type: Function, required: true },
    teacherName: { type: Function, required: true },
  },

  emits: ['add', 'details', 'browse'],

  data() {
    return { chosen: null };
  },

  computed: {
    stops() {
      // Any location not on the line (e.g. added later) goes on the end.
      const extra = [...new Set(this.lessons.map((lesson) => lesson.location))].filter((name) => !STOPS.includes(name));
      return [...STOPS, ...extra].map((name) => ({
        name,
        lessons: this.lessons.filter((lesson) => lesson.location === name),
      }));
    },

    // Until someone picks, show the stop with the most classes.
    current() {
      const picked = this.stops.find((stop) => stop.name === this.chosen);
      if (picked) return picked;
      return [...this.stops].sort((a, b) => b.lessons.length - a.lessons.length)[0];
    },
  },

  methods: {
    formatPrice,
    icon3d,
    imageUrl,
    plural,
    worldName,

    spacesText(lesson) {
      const left = this.spacesLeft(lesson);
      return left === 0 ? 'Full' : `${plural(left, 'space')} left`;
    },

    addLabel(lesson) {
      if (this.spacesLeft(lesson) > 0) return 'Add to Cart';
      return lesson.space === 0 ? 'Fully booked' : 'All in your cart';
    },
  },

  template: /* html */ `
    <section id="stops" class="section" aria-labelledby="stops-title">
      <div class="container">
        <div class="section-head">
          <span class="label reveal">Pick your stop</span>
          <h2 id="stops-title" data-split="scroll">Four stops, <span class="volt">one line</span></h2>
          <p class="reveal">Golders Green, Brent Cross, Hendon and Colindale sit in a row on the map. Tap the one nearest you.</p>
        </div>

        <div class="route reveal" role="group" aria-label="Neighbourhoods">
          <span class="route-line" aria-hidden="true"></span>
          <button
            v-for="stop in stops"
            :key="stop.name"
            type="button"
            class="stop"
            :aria-pressed="current && current.name === stop.name"
            @click="chosen = stop.name"
          >
            <span class="stop-dot" aria-hidden="true"><img :src="icon3d('map-pin')" alt="" width="400" height="400"></span>
            <span class="stop-name">{{ stop.name }}</span>
            <span class="stop-count">{{ loading ? '…' : plural(stop.lessons.length, 'class', 'classes') }}</span>
          </button>
        </div>

        <ul v-if="loading" class="stop-results" aria-label="Loading classes">
          <li v-for="n in 3" :key="n" class="class-row card">
            <div class="skeleton photo square"></div>
            <div><div class="skeleton line wide"></div><div class="skeleton line short"></div></div>
          </li>
        </ul>

        <p v-else-if="current && current.lessons.length === 0" class="status-panel">No classes meet here at the moment.</p>

        <transition-group tag="ul" name="list" v-else-if="current" class="stop-results" aria-live="polite">
          <li
            v-for="lesson in current.lessons"
            :key="lesson._id"
            class="class-row card spotlight"
            v-spotlight
            v-motion="{ hover: { y: -3 }, press: { scale: 0.985 } }"
          >
            <img class="thumb" :src="imageUrl(lesson.image)" alt="" width="240" height="240" loading="lazy">
            <div>
              <span class="tag">{{ worldName(lesson.world) }}</span>
              <h3 class="class-row-title">{{ lesson.title }}</h3>
              <p class="class-row-meta">{{ lesson.topic }}<template v-if="teacherName(lesson)"> · with {{ teacherName(lesson) }}</template></p>
            </div>
            <div class="class-row-actions">
              <p class="price">{{ formatPrice(lesson.price) }} <small>a space</small></p>
              <p class="spaces" :class="{ 'is-low': spacesLeft(lesson) > 0 && spacesLeft(lesson) <= 2, 'is-none': spacesLeft(lesson) === 0 }">{{ spacesText(lesson) }}</p>
              <button type="button" class="btn btn-small btn-outline-volt" :disabled="spacesLeft(lesson) <= 0" @click="$emit('add', lesson)">
                {{ addLabel(lesson) }}<span class="visually-hidden">: {{ lesson.title }}</span>
              </button>
              <button type="button" class="text-btn" @click="$emit('details', lesson)">
                Details<span class="visually-hidden"> for {{ lesson.title }}</span>
              </button>
            </div>
          </li>
        </transition-group>

        <button v-if="lessons.length" type="button" class="text-btn see-all" @click="$emit('browse')">
          See all {{ lessons.length }} classes <i class="ph ph-arrow-right" aria-hidden="true"></i>
        </button>
      </div>
    </section>
  `,
};
