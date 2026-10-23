// The row of illustrated islands. Picking one filters the activities to that skill world.
// Works with v-model: the selected world key ('' means every world).
const WorldSelector = {
  props: {
    modelValue: { type: String, default: '' },
    counts: { type: Object, default: () => ({}) }, // { inventor: 3, creator: 2, ... }
  },

  emits: ['update:modelValue'],

  computed: {
    options() {
      const total = Object.values(this.counts).reduce((sum, n) => sum + n, 0);
      return [
        { key: '', name: 'All worlds', blurb: 'Every activity', image: 'all', count: total },
        ...WORLDS.map((world) => ({ ...world, image: world.key, count: this.counts[world.key] || 0 })),
      ];
    },
  },

  methods: {
    plural,

    select(key) {
      this.$emit('update:modelValue', key);
    },
  },

  template: /* html */ `
    <div class="world-selector" role="group" aria-label="Skill worlds">
      <button
        v-for="option in options"
        :key="option.key || 'all'"
        type="button"
        class="world-option"
        :class="option.key ? 'world-' + option.key : 'world-all'"
        :aria-pressed="modelValue === option.key"
        @click="select(option.key)"
      >
        <img :src="'images/worlds/' + option.image + '.svg'" alt="" width="120" height="90">
        <span class="world-option-name">{{ option.name }}</span>
        <span class="world-option-count">{{ plural(option.count, 'activity', 'activities') }}</span>
      </button>
    </div>
  `,
};
