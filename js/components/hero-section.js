// The first screen: kinetic headline (SplitText), one magnetic Volt action, live stats,
// and the page's one real 3D object, which tilts with the mouse (VueUse useParallax)
// and turns as you scroll (GSAP ScrollTrigger scrub).
const HeroSection = {
  props: {
    lessons: { type: Array, default: () => [] },
    teachers: { type: Array, default: () => [] },
  },

  emits: ['find', 'how'],

  // VueUse composables run in setup(); the rest of the component uses the Options API.
  setup() {
    const stage = Vue.ref(null);
    const { tilt, roll } = VueUse.useParallax(stage);
    return { stage, tilt, roll };
  },

  data() {
    return { sceneReady: false, sceneFailed: false };
  },

  computed: {
    lowestPrice() {
      return this.lessons.length ? Math.min(...this.lessons.map((lesson) => lesson.price)) : null;
    },
    stopCount() {
      return new Set(this.lessons.map((lesson) => lesson.location)).size;
    },
  },

  watch: {
    tilt() { this.updateTilt(); },
    roll() { this.updateTilt(); },
  },

  methods: {
    formatPrice,
    icon3d,

    updateTilt() {
      if (this.scene) this.scene.setTilt(this.tilt, this.roll);
    },

    supportsWebGL() {
      try {
        const canvas = document.createElement('canvas');
        return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
      } catch {
        return false;
      }
    },
  },

  mounted() {
    // Lazy-load three.js once the page is idle; the static render shows until then.
    if (this.supportsWebGL()) {
      const load = () =>
        import(new URL('js/hero-scene.js', document.baseURI).href)
          .then(({ createHeroScene }) => {
            if (this.isUnmounted) return;
            this.scene = createHeroScene(this.$refs.canvasHost, { reducedMotion: REDUCED_MOTION });
            this.sceneReady = true;
          })
          .catch((error) => {
            console.warn('3D hero unavailable; keeping the static render.', error);
            this.sceneFailed = true;
          });
      'requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1200 }) : setTimeout(load, 300);
    }

    // Link 3D to scroll: the object turns as the hero scrolls away.
    this.ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: this.$el,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: (self) => this.scene && this.scene.setProgress(self.progress),
      });
    }, this.$el);
  },

  beforeUnmount() {
    this.isUnmounted = true;
    if (this.ctx) this.ctx.revert();
    if (this.scene) this.scene.dispose();
  },

  template: /* html */ `
    <section class="hero" aria-labelledby="hero-title">
      <div class="aurora" aria-hidden="true"></div>

      <div class="container hero-grid">
        <div>
          <span class="tag"><i class="ph-duotone ph-map-pin" aria-hidden="true"></i> Golders Green · Brent Cross · Hendon · Colindale</span>
          <h1 id="hero-title" class="hero-title" data-split>After school, <span class="volt">five</span> at a time</h1>
          <p class="hero-lede">
            Robotics, clay, drums, chess and more. Small after-school classes with
            <strong>five spaces in every class</strong><template v-if="lowestPrice !== null">, from {{ formatPrice(lowestPrice) }} a space</template>.
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-volt btn-large" v-magnetic @click="$emit('find')">
              Find a class near you <i class="ph ph-arrow-down" aria-hidden="true"></i>
            </button>
            <button type="button" class="btn btn-large" @click="$emit('how')">
              <i class="ph-duotone ph-play-circle" aria-hidden="true"></i> See how it works
            </button>
          </div>
        </div>

        <div ref="stage" class="hero-stage" :class="{ 'is-ready': sceneReady }" aria-hidden="true">
          <img class="hero-poster" src="images/hero-object.webp" alt="" width="1200" height="1200" fetchpriority="high">
          <div ref="canvasHost" class="hero-canvas-host"></div>
          <img class="float-icon f1" :src="icon3d('rocket')" alt="" width="400" height="400" data-speed="1.6">
          <img class="float-icon f2" :src="icon3d('music')" alt="" width="400" height="400" data-speed="-1">
          <img class="float-icon f3" :src="icon3d('chess')" alt="" width="400" height="400" data-speed="0.8">
          <img class="float-icon f4" :src="icon3d('paint-kit')" alt="" width="400" height="400" data-speed="2">
        </div>
      </div>

      <div class="container">
        <dl v-if="lessons.length" class="hero-stats">
          <div class="glass"><dt class="label">classes</dt><dd v-count="lessons.length"></dd></div>
          <div class="glass"><dt class="label">guides</dt><dd v-count="teachers.length"></dd></div>
          <div class="glass"><dt class="label">stops</dt><dd v-count="stopCount"></dd></div>
          <div class="glass"><dt class="label">spaces per class</dt><dd class="volt">5</dd></div>
        </dl>
      </div>
    </section>
  `,
};
