// A message for empty, error and other in-between states: an optional 3D icon, a heading
// that says what happened, then the explanation and any buttons (the default slot).
const StatusPanel = {
  props: {
    title: { type: String, required: true },
    tone: { type: String, default: 'info' }, // 'info' | 'error'
    icon: { type: String, default: '' }, // a 3D icon name, e.g. 'star'
  },

  methods: { icon3d },

  template: /* html */ `
    <div class="status-panel" :class="{ 'is-error': tone === 'error' }" :role="tone === 'error' ? 'alert' : null">
      <img v-if="icon" :src="icon3d(icon)" alt="" width="400" height="400">
      <h2>{{ title }}</h2>
      <slot></slot>
    </div>
  `,
};
