// A message for empty, error and other in-between states: a heading that says what happened,
// then the explanation and any buttons between the tags (the default slot).
const StatusPanel = {
  props: {
    title: { type: String, required: true },
    tone: { type: String, default: 'info' }, // 'info' | 'error'
  },

  template: /* html */ `
    <div class="status-panel" :class="{ 'is-error': tone === 'error' }" :role="tone === 'error' ? 'alert' : null">
      <h2>{{ title }}</h2>
      <slot></slot>
    </div>
  `,
};
