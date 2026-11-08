// Sign in, or create an account. Accounts are optional: guest checkout (name + phone) still
// works exactly as the brief describes. A signed-in parent's bookings are kept together in
// "My bookings". Uses <dialog>, like the details pop-up, for focus handling and the Esc key.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AccountDialog = {
  props: {
    initialMode: { type: String, default: 'signin' }, // 'signin' | 'register'
  },

  emits: ['signed-in', 'close'],

  data() {
    return {
      mode: this.initialMode,
      name: '',
      email: '',
      password: '',
      showPassword: false,
      touched: {},
      submitting: false,
      error: '',
      serverErrors: {}, // per field, from the server's "details"
    };
  },

  computed: {
    registering() {
      return this.mode === 'register';
    },

    // Checked as the parent types; a field only shows its error once they've left it.
    errors() {
      const errors = {};
      if (this.registering && !this.name.trim()) errors.name = 'Enter your name.';
      if (!EMAIL_PATTERN.test(this.email.trim())) errors.email = 'Enter a valid email address.';
      if (this.registering ? this.password.length < 8 : !this.password) {
        errors.password = this.registering ? 'Use at least 8 characters.' : 'Enter your password.';
      }
      return errors;
    },
  },

  watch: {
    mode() {
      this.error = '';
      this.serverErrors = {};
      this.touched = {};
    },
  },

  methods: {
    icon3d,

    fieldError(field) {
      return this.serverErrors[field] || (this.touched[field] ? this.errors[field] : '');
    },

    submit() {
      this.touched = { name: true, email: true, password: true };
      this.serverErrors = {};
      this.error = '';
      if (Object.keys(this.errors).length || this.submitting) return;

      this.submitting = true;
      const body = { email: this.email.trim(), password: this.password };
      if (this.registering) body.name = this.name.trim();

      apiRequest(this.registering ? '/auth/register' : '/auth/login', 'POST', body)
        .then((session) => {
          this.$emit('signed-in', { ...session, registered: this.registering });
          this.close();
        })
        .catch((error) => {
          this.error = error.status ? error.message : "We couldn't reach Questlings. Check your connection and try again.";
          this.serverErrors = error.details || {};
          // An account already exists: offer sign-in with the same email.
          if (error.status === 409) this.mode = 'signin';
        })
        .finally(() => {
          this.submitting = false;
        });
    },

    // Tell the parent straight away rather than waiting for the dialog's "close" event,
    // which the browser can delay (the event still covers the Esc key).
    close() {
      if (this.$refs.dialog.open) this.$refs.dialog.close();
      this.$emit('close');
    },

    closeOnBackdrop(event) {
      if (event.target === this.$refs.dialog) this.close();
    },
  },

  mounted() {
    this.$refs.dialog.showModal();
  },

  template: /* html */ `
    <dialog ref="dialog" class="account-dialog" data-lenis-prevent aria-labelledby="account-title"
            @close="$emit('close')" @click="closeOnBackdrop">
      <div class="dialog-close">
        <button type="button" class="icon-btn" aria-label="Close" @click="close"><i class="ph ph-x" aria-hidden="true"></i></button>
      </div>

      <div class="account-inner">
        <img class="account-icon" :src="icon3d(registering ? 'star' : 'medal')" alt="" width="400" height="400">
        <h2 id="account-title">{{ registering ? 'Join Questlings' : 'Welcome back' }}</h2>
        <p class="account-lede">
          {{ registering
            ? 'Keep every booking in one place. You can still book as a guest without an account.'
            : 'Sign in to see your bookings and keep new ones together.' }}
        </p>

        <div class="segmented account-switch" role="group" aria-label="Sign in or create an account" v-indicator="mode">
          <span class="seg-indicator" data-indicator aria-hidden="true"></span>
          <button type="button" :aria-pressed="!registering" @click="mode = 'signin'">Sign in</button>
          <button type="button" :aria-pressed="registering" @click="mode = 'register'">Create account</button>
        </div>

        <form novalidate @submit.prevent="submit">
          <div v-if="registering" class="form-field" :class="{ 'is-invalid': fieldError('name') }">
            <label class="field-label" for="account-name">Your name</label>
            <input id="account-name" v-model="name" class="input" type="text" autocomplete="name" maxlength="60" autofocus
                   aria-describedby="account-name-help" :aria-invalid="fieldError('name') ? 'true' : 'false'" @blur="touched.name = true">
            <p id="account-name-help" class="field-help">{{ fieldError('name') }}</p>
          </div>

          <div class="form-field" :class="{ 'is-invalid': fieldError('email') }">
            <label class="field-label" for="account-email">Email</label>
            <input id="account-email" v-model="email" class="input" type="email" autocomplete="email" maxlength="254" :autofocus="!registering"
                   aria-describedby="account-email-help" :aria-invalid="fieldError('email') ? 'true' : 'false'" @blur="touched.email = true">
            <p id="account-email-help" class="field-help">{{ fieldError('email') }}</p>
          </div>

          <div class="form-field" :class="{ 'is-invalid': fieldError('password') }">
            <label class="field-label" for="account-password">Password</label>
            <div class="password-wrap">
              <input id="account-password" v-model="password" class="input" :type="showPassword ? 'text' : 'password'"
                     :autocomplete="registering ? 'new-password' : 'current-password'" maxlength="128"
                     aria-describedby="account-password-help" :aria-invalid="fieldError('password') ? 'true' : 'false'" @blur="touched.password = true">
              <button type="button" class="icon-btn reveal-btn" :aria-pressed="showPassword"
                      :aria-label="showPassword ? 'Hide password' : 'Show password'" @click="showPassword = !showPassword">
                <i class="ph" :class="showPassword ? 'ph-eye-slash' : 'ph-eye'" aria-hidden="true"></i>
              </button>
            </div>
            <p id="account-password-help" class="field-help">{{ fieldError('password') || (registering ? 'At least 8 characters.' : '') }}</p>
          </div>

          <p v-if="error" class="form-error" role="alert">{{ error }}</p>

          <button type="submit" class="btn btn-volt btn-large account-submit" :disabled="submitting">
            <i v-if="submitting" class="ph ph-circle-notch ph-spin" aria-hidden="true"></i>
            {{ submitting ? (registering ? 'Creating your account…' : 'Signing in…') : (registering ? 'Create account' : 'Sign in') }}
          </button>
        </form>
      </div>
    </dialog>
  `,
};
