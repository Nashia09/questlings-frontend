// The five skill worlds as colour chips. Picking one filters the classes to that world.
// Works with v-model: the selected world key ('' means every world).
const WorldSelector = {
  props: {
    modelValue: { type: String, default: '' },
    counts: { type: Object, default: () => ({}) }, // { inventor: 3, creator: 2, ... }
  },

  emits: ['update:modelValue'],

  computed: {
    total() {
      return Object.values(this.counts).reduce((sum, n) => sum + n, 0);
    },
  },

  template: /* html */ `
    <div class="world-chips" role="group" aria-label="Skill worlds">
      <button type="button" class="world-chip field-ink" :aria-pressed="modelValue === ''" @click="$emit('update:modelValue', '')">
        Every world <span class="num">{{ total }}</span>
      </button>
      <button
        v-for="world in WORLDS"
        :key="world.key"
        type="button"
        class="world-chip"
        :class="'world-' + world.key"
        :aria-pressed="modelValue === world.key"
        @click="$emit('update:modelValue', world.key)"
      >
        {{ world.name }} <span class="num">{{ counts[world.key] || 0 }}</span>
      </button>
    </div>
  `,

  // Templates can't read globals, so expose the list.
  data() {
    return { WORLDS };
  },
};
