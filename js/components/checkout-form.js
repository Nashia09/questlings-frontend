const NAME_PATTERN = /^[A-Za-z]+$/;
const PHONE_PATTERN = /^[0-9]+$/;

const CheckoutForm = {
  props: {
    total: { type: Number, required: true },
    submitting: { type: Boolean, default: false },
    error: { type: String, default: '' },
    defaultName: { type: String, default: '' },
  },

  emits: ['submit'],

  data() {
    return {
      name: this.defaultName,
      phone: '',
      touched: { name: false, phone: false },
    };
  },

  computed: {
    nameValid() {
      return NAME_PATTERN.test(this.name.trim());
    },

    phoneValid() {
      return PHONE_PATTERN.test(this.phone.trim());
    },

    nameError() {
      if (this.nameValid) return '';
      if (this.name.trim()) return 'Use letters only, with no spaces, numbers or symbols.';
      return this.touched.name ? 'Enter a name.' : '';
    },

    phoneError() {
      if (this.phoneValid) return '';
      if (this.phone.trim()) return 'Use digits only, with no spaces or symbols.';
      return this.touched.phone ? 'Enter a phone number.' : '';
    },

    canSubmit() {
      return this.nameValid && this.phoneValid && !this.submitting;
    },
  },

  watch: {
    defaultName(name) {
      if (!this.name) this.name = name;
    },
  },

  methods: {
    formatPrice,

    submit() {
      this.touched = { name: true, phone: true };
      if (!this.canSubmit) return;
      this.$emit('submit', { name: this.name.trim(), phone: this.phone.trim() });
    },
  },

  template: `
    <form @submit.prevent="submit" novalidate>
      <div class="form-field" :class="{ 'is-invalid': nameError }">
        <label class="field-label" for="checkout-name">Name</label>
        <input id="checkout-name" class="input" type="text" v-model="name" @blur="touched.name = true"
               autocomplete="given-name" maxlength="50" aria-describedby="name-help" :aria-invalid="nameError ? 'true' : 'false'">
        <p id="name-help" class="field-help">{{ nameError || 'Letters only, no spaces.' }}</p>
      </div>

      <div class="form-field" :class="{ 'is-invalid': phoneError }">
        <label class="field-label" for="checkout-phone">Phone</label>
        <input id="checkout-phone" class="input" type="tel" inputmode="numeric" v-model="phone" @blur="touched.phone = true"
               autocomplete="tel" maxlength="15" aria-describedby="phone-help" :aria-invalid="phoneError ? 'true' : 'false'">
        <p id="phone-help" class="field-help">{{ phoneError || 'Digits only, no spaces.' }}</p>
      </div>

      <p v-if="error" class="form-error" role="alert">
        {{ error }}
      </p>

      <button type="submit" class="btn btn-volt btn-large btn-block" :disabled="!canSubmit">
        <template v-if="submitting"><i class="ph ph-circle-notch ph-spin" aria-hidden="true"></i> Submitting…</template>
        <template v-else>Submit booking · {{ formatPrice(total) }}</template>
      </button>
      <p class="checkout-note">You won't be charged at this step.</p>
    </form>
  `,
};
