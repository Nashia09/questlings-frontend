// "Five worlds": a horizontal scroll section (GSAP pins it and slides the track sideways).
// Each panel lists that world's real classes; its button filters the class list below.
const WorldRail = {
  props: {
    lessons: { type: Array, default: () => [] },
  },

  emits: ['pick'],

  computed: {
    worlds() {
      return WORLDS.map((world) => ({
        ...world,
        lessons: this.lessons.filter((lesson) => lesson.world === world.key),
      }));
    },
  },

  methods: { formatPrice, plural, worldIcon },

  template: /* html */ `
    <section id="worlds" class="h-section" aria-labelledby="worlds-title">
      <div class="container h-head">
        <div class="section-head flush">
          <span class="label reveal">Five skill worlds</span>
          <h2 id="worlds-title" data-split="scroll">Every class lives in a <span class="volt">world</span></h2>
          <p class="reveal">Inventors, creators, musicians, champions and discoverers. Scroll through all five.</p>
        </div>
      </div>

      <div class="track">
        <article
          v-for="(world, i) in worlds"
          :key="world.key"
          class="world-panel card spotlight glow-border"
          v-spotlight
          :aria-labelledby="'world-' + world.key"
        >
          <span class="label">0{{ i + 1 }} / 0{{ worlds.length }}</span>
          <div>
            <img class="world-icon" :src="worldIcon(world.key)" alt="" width="400" height="400" loading="lazy">
            <h3 :id="'world-' + world.key">{{ world.name }}</h3>
          </div>
          <div>
            <ul class="world-classes">
              <li v-for="lesson in world.lessons" :key="lesson._id">
                <span>{{ lesson.title }}</span><span class="mono">{{ formatPrice(lesson.price) }}</span>
              </li>
            </ul>
            <button type="button" class="btn btn-outline-volt world-cta" @click="$emit('pick', world.key)">
              Show {{ plural(world.lessons.length, 'class', 'classes') }} <i class="ph ph-arrow-down-right" aria-hidden="true"></i>
            </button>
          </div>
        </article>
      </div>
    </section>
  `,
};
