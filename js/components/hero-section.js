// The landing hero: headline, calls to action, live stats and a 3D archipelago of skill worlds.
// The 3D scene (js/hero-scene.js) is loaded only when this component appears. If WebGL or
// the three.js download isn't available, a flat illustration is shown instead.
const HeroSection = {
  props: {
    lessons: { type: Array, default: () => [] },
    teachers: { type: Array, default: () => [] },
  },

  emits: ['explore', 'teachers', 'select-world'],

  data() {
    return {
      sceneState: 'loading', // 'loading' | 'ready' | 'fallback'
    };
  },

  computed: {
    worlds() {
      return WORLDS.map((world) => ({
        ...world,
        count: this.lessons.filter((lesson) => lesson.world === world.key).length,
      }));
    },

    locationCount() {
      return new Set(this.lessons.map((lesson) => lesson.location)).size;
    },

    lowestPrice() {
      return this.lessons.length ? Math.min(...this.lessons.map((lesson) => lesson.price)) : 0;
    },
  },

  methods: {
    formatPrice,
    imageUrl,

    supportsWebGL() {
      try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
      } catch {
        return false;
      }
    },

    // Called by each island label's :ref so the scene can keep it positioned under its island.
    setLabel(key, element) {
      if (element) this.labels[key] = element;
    },

    highlight(key) {
      if (this.scene) this.scene.highlight(key);
    },
  },

  created() {
    this.labels = {}; // label elements by world key (not reactive: the scene moves them directly)
    this.scene = null;
  },

  mounted() {
    if (!this.supportsWebGL()) {
      this.sceneState = 'fallback';
      return;
    }

    // import() works from a normal <script>, so three.js is only fetched when the hero is shown.
    import(new URL('js/hero-scene.js', document.baseURI).href)
      .then(({ createHeroScene }) => {
        if (this.isUnmounted) return;
        this.scene = createHeroScene(this.$refs.canvasHost, {
          labels: this.labels,
          onSelect: (key) => this.$emit('select-world', key),
        });
        this.sceneState = 'ready';
      })
      .catch((error) => {
        console.warn('3D hero unavailable, showing the flat illustration instead.', error);
        this.sceneState = 'fallback';
      });
  },

  beforeUnmount() {
    this.isUnmounted = true;
    if (this.scene) this.scene.dispose();
  },

  template: /* html */ `
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-sky" aria-hidden="true"></div>

      <div class="container hero-inner">
        <div class="hero-copy">
          <p class="hero-eyebrow"><i class="fa fa-star" aria-hidden="true"></i> Five skill worlds · real after-school classes</p>
          <h1 id="hero-title" class="hero-title">
            Big <span class="hero-highlight">adventures</span> start after school.
          </h1>
          <p class="hero-lede">
            Robots, paintbrushes, drums and footballs. Explore five skill worlds and book
            after-school classes your child will love, and some they've never tried.
          </p>

          <div class="hero-actions">
            <button type="button" class="btn btn-primary btn-large" @click="$emit('explore')">
              Explore activities <i class="fa fa-arrow-down" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn btn-secondary btn-large" @click="$emit('teachers')">
              <i class="fa fa-users" aria-hidden="true"></i> Meet the teachers
            </button>
          </div>

          <dl class="hero-stats">
            <div><dt>activities</dt><dd>{{ lessons.length || '–' }}</dd></div>
            <div><dt>teachers</dt><dd>{{ teachers.length || '–' }}</dd></div>
            <div><dt>locations</dt><dd>{{ locationCount || '–' }}</dd></div>
            <div><dt>starting price</dt><dd>{{ lessons.length ? formatPrice(lowestPrice) : '–' }}</dd></div>
          </dl>
        </div>

        <div class="hero-stage" :class="'is-' + sceneState">
          <div ref="canvasHost" class="hero-canvas" aria-hidden="true"></div>

          <template v-if="sceneState !== 'fallback'">
            <button
              v-for="world in worlds"
              :key="world.key"
              :ref="(element) => setLabel(world.key, element)"
              type="button"
              class="island-label"
              :class="'world-' + world.key"
              @click="$emit('select-world', world.key)"
              @mouseenter="highlight(world.key)"
              @mouseleave="highlight(null)"
              @focus="highlight(world.key)"
              @blur="highlight(null)"
            >
              {{ world.name }}
              <span class="island-count">{{ world.count }}<span class="visually-hidden">&nbsp;{{ world.count === 1 ? 'activity' : 'activities' }}</span></span>
            </button>
            <p class="hero-hint"><i class="fa fa-hand-pointer-o" aria-hidden="true"></i> Pick an island to explore that world</p>
          </template>

          <div v-else class="hero-fallback" aria-hidden="true">
            <img class="hero-tile" :src="imageUrl('robot.svg')" alt="" width="400" height="300">
            <img class="hero-tile" :src="imageUrl('paint.svg')" alt="" width="400" height="300">
            <img class="hero-tile" :src="imageUrl('music.svg')" alt="" width="400" height="300">
          </div>
        </div>
      </div>

      <svg class="hero-wave" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 40C240 80 480 80 720 48S1200 0 1440 32V80H0Z" fill="currentColor"/>
      </svg>
    </section>
  `,
};
