// "Pick your stop": the four neighbourhoods drawn as stops on one line.
// Tapping a stop lists the classes that meet there, with live spaces and an Add to Cart button.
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
    return {
      chosen: null, // stop name the visitor picked
      waiting: true, // the line hasn't drawn yet
    };
  },

  computed: {
    stops() {
      // Any location not on the line (e.g. added later by an admin) goes on the end.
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

  mounted() {
    // Draw the line when it scrolls into view. Without IntersectionObserver, or if it never
    // fires, everything simply shows: nothing stays hidden behind the animation.
    const reveal = () => {
      this.waiting = false;
    };
    if (!('IntersectionObserver' in window)) return reveal();
    this.observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        reveal();
        this.observer.disconnect();
      }
    }, { threshold: 0.4 });
    this.observer.observe(this.$refs.route);
    this.fallback = setTimeout(reveal, 2500);
  },

  beforeUnmount() {
    if (this.observer) this.observer.disconnect();
    clearTimeout(this.fallback);
  },

  template: /* html */ `
    <section id="stops" class="section" aria-labelledby="stops-title">
      <div class="container">
        <div class="section-head">
          <h2 id="stops-title">Pick your stop</h2>
          <p>Four neighbourhoods on one line. Tap the one nearest you to see what's on there.</p>
        </div>

        <div ref="route" class="route" :class="{ 'is-waiting': waiting }" role="group" aria-label="Neighbourhoods">
          <button
            v-for="(stop, i) in stops"
            :key="stop.name"
            type="button"
            class="stop"
            :style="{ '--i': i }"
            :aria-pressed="current && current.name === stop.name"
            @click="chosen = stop.name"
          >
            <span class="stop-dot" aria-hidden="true"></span>
            <span class="stop-name">{{ stop.name }}</span>
            <span class="stop-count">{{ loading ? '…' : plural(stop.lessons.length, 'class', 'classes') }}</span>
          </button>
        </div>

        <div class="stop-results-head">
          <h3>{{ current ? current.name : '' }}</h3>
          <button v-if="lessons.length" type="button" class="link-button" @click="$emit('browse')">
            See all {{ lessons.length }} classes
          </button>
        </div>

        <ul v-if="loading" aria-label="Loading classes">
          <li v-for="n in 3" :key="n" class="class-row">
            <div class="skeleton-photo"></div>
            <div><div class="skeleton-line wide"></div><div class="skeleton-line short"></div></div>
          </li>
        </ul>

        <p v-else-if="current && current.lessons.length === 0" class="status-panel">
          No classes meet here at the moment.
        </p>

        <ul v-else-if="current" aria-live="polite">
          <li v-for="lesson in current.lessons" :key="lesson._id" class="class-row" :class="'world-' + lesson.world">
            <img :src="imageUrl(lesson.image)" alt="" width="160" height="120" loading="lazy">
            <div class="class-row-main">
              <span class="world-tag">{{ worldName(lesson.world) }}</span>
              <h4 class="class-row-title">{{ lesson.title }}</h4>
              <p class="class-row-meta">{{ lesson.topic }}<template v-if="teacherName(lesson)"> · with {{ teacherName(lesson) }}</template></p>
            </div>
            <div class="class-row-actions">
              <p class="price">{{ formatPrice(lesson.price) }} <small>a space</small></p>
              <p class="spaces" :class="{ 'is-low': spacesLeft(lesson) <= 2 }">{{ spacesText(lesson) }}</p>
              <button type="button" class="btn btn-small" :disabled="spacesLeft(lesson) <= 0" @click="$emit('add', lesson)">
                {{ addLabel(lesson) }}<span class="visually-hidden">: {{ lesson.title }}</span>
              </button>
              <button type="button" class="link-button" @click="$emit('details', lesson)">
                Details<span class="visually-hidden"> for {{ lesson.title }}</span>
              </button>
            </div>
          </li>
        </ul>
      </div>
    </section>
  `,
};
