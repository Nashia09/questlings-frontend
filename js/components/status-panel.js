// A centred message box for empty, error and other in-between states.
// Put the explanation and any buttons between the tags (the default slot).
const StatusPanel = {
  props: {
    title: { type: String, required: true },
    icon: { type: String, default: 'compass' }, // Font Awesome 4 icon name
    tone: { type: String, default: 'info' }, // 'info' | 'error'
  },

  template: /* html */ `
    <div class="status-panel" :class="{ 'is-error': tone === 'error' }" :role="tone === 'error' ? 'alert' : null">
      <div class="status-icon"><i :class="'fa fa-' + icon" aria-hidden="true"></i></div>
      <h2>{{ title }}</h2>
      <slot></slot>
    </div>
  `,
};
