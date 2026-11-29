const StatusPanel = {
  props: {
    title: { type: String, required: true },
    tone: { type: String, default: 'info' },
    icon: { type: String, default: '' },
  },

  methods: { icon3d },

  template: `
    <div class="status-panel" :class="{ 'is-error': tone === 'error' }" :role="tone === 'error' ? 'alert' : null">
      <img v-if="icon" :src="icon3d(icon)" alt="" width="400" height="400">
      <h2>{{ title }}</h2>
      <slot></slot>
    </div>
  `,
};
