// The five skill worlds as tabs with 3D icons. One Volt pill slides to the chosen tab
// (shared-element indicator via v-indicator / GSAP Flip). Works with v-model.
const WorldSelector = {
  props: {
    modelValue: { type: String, default: '' },
    counts: { type: Object, default: () => ({}) }, // { inventor: 3, creator: 2, ... }
  },

  emits: ['update:modelValue'],

  data() {
    return { WORLDS };
  },

  computed: {
    total() {
      return Object.values(this.counts).reduce((sum, n) => sum + n, 0);
    },
  },

  methods: { icon3d, worldIcon },

  template: /* html */ `
    <div class="world-tabs" role="group" aria-label="Skill worlds" v-indicator="modelValue">
      <span class="tab-indicator" data-indicator aria-hidden="true"></span>
      <button type="button" class="world-tab" :aria-pressed="modelValue === ''" @click="$emit('update:modelValue', '')">
        <img :src="icon3d('star')" alt="" width="400" height="400"> Every world <span class="mono">{{ total }}</span>
      </button>
      <button
        v-for="world in WORLDS"
        :key="world.key"
        type="button"
        class="world-tab"
        :aria-pressed="modelValue === world.key"
        @click="$emit('update:modelValue', world.key)"
      >
        <img :src="worldIcon(world.key)" alt="" width="400" height="400"> {{ world.name }} <span class="mono">{{ counts[world.key] || 0 }}</span>
      </button>
    </div>
  `,
};
