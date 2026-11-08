// Admin: add a class, or edit one (POST /admin/lessons, PUT /admin/lessons/:id).
// The server checks every field; its messages appear beside the field they're about.
const LessonEditor = {
  props: {
    lesson: { type: Object, default: null }, // null: a new class
    teachers: { type: Array, default: () => [] },
    images: { type: Array, default: () => [] }, // image files already used by classes
  },

  emits: ['saved', 'close'],

  data() {
    const lesson = this.lesson || {};
    return {
      form: {
        title: lesson.title || '',
        topic: lesson.topic || '',
        description: lesson.description || '',
        world: lesson.world || WORLDS[0].key,
        location: lesson.location || STOPS[0],
        price: lesson.price ?? 25,
        space: lesson.space ?? 5,
        teacherId: lesson.teacherId || this.teachers[0]?._id || '',
        image: lesson.image || this.images[0] || '',
      },
      saving: false,
      error: '',
      fieldErrors: {},
      WORLDS,
      STOPS,
    };
  },

  computed: {
    isNew() {
      return !this.lesson;
    },
  },

  methods: {
    imageUrl,
    teacherFullName,

    save() {
      this.saving = true;
      this.error = '';
      this.fieldErrors = {};
      const body = { ...this.form, price: Number(this.form.price), space: Number(this.form.space) };
      // When editing, send only what changed.
      if (!this.isNew) {
        for (const key of Object.keys(body)) if (body[key] === this.lesson[key]) delete body[key];
        if (!Object.keys(body).length) {
          this.close();
          return;
        }
      }
      const request = this.isNew
        ? apiRequest('/admin/lessons', 'POST', body)
        : apiRequest(`/admin/lessons/${this.lesson._id}`, 'PUT', body);
      request
        .then((saved) => {
          this.$emit('saved', saved);
          this.close();
        })
        .catch((error) => {
          this.error = error.status ? error.message : "We couldn't reach Questlings. Please try again.";
          // "price must be a number…" → show it under the price field
          const field = Object.keys(this.form).find((key) => this.error.startsWith(key));
          if (field) this.fieldErrors = { [field]: this.error };
        })
        .finally(() => {
          this.saving = false;
        });
    },

    close() {
      if (this.$refs.dialog.open) this.$refs.dialog.close();
      this.$emit('close');
    },
  },

  mounted() {
    this.$refs.dialog.showModal();
  },

  template: /* html */ `
    <dialog ref="dialog" class="account-dialog editor-dialog" data-lenis-prevent aria-labelledby="editor-title" @close="$emit('close')">
      <div class="dialog-close">
        <button type="button" class="icon-btn" aria-label="Close" @click="close"><i class="ph ph-x" aria-hidden="true"></i></button>
      </div>
      <form class="account-inner" novalidate @submit.prevent="save">
        <span class="label">{{ isNew ? 'New class' : 'Edit class' }}</span>
        <h2 id="editor-title">{{ isNew ? 'Add a class' : form.title || 'Edit class' }}</h2>

        <div class="editor-grid">
          <div class="form-field span-2" :class="{ 'is-invalid': fieldErrors.title }">
            <label class="field-label" for="ed-title">Title</label>
            <input id="ed-title" v-model="form.title" class="input" type="text" maxlength="80" required>
            <p class="field-help">{{ fieldErrors.title }}</p>
          </div>
          <div class="form-field" :class="{ 'is-invalid': fieldErrors.topic }">
            <label class="field-label" for="ed-topic">Subject</label>
            <input id="ed-topic" v-model="form.topic" class="input" type="text" maxlength="40" required>
            <p class="field-help">{{ fieldErrors.topic }}</p>
          </div>
          <div class="form-field">
            <label class="field-label" for="ed-world">Skill world</label>
            <select id="ed-world" v-model="form.world" class="select">
              <option v-for="world in WORLDS" :key="world.key" :value="world.key">{{ world.name }}</option>
            </select>
          </div>
          <div class="form-field span-2" :class="{ 'is-invalid': fieldErrors.description }">
            <label class="field-label" for="ed-description">Description</label>
            <textarea id="ed-description" v-model="form.description" class="input textarea" rows="2" maxlength="240" required></textarea>
            <p class="field-help">{{ fieldErrors.description || form.description.length + ' / 240' }}</p>
          </div>
          <div class="form-field">
            <label class="field-label" for="ed-location">Stop</label>
            <select id="ed-location" v-model="form.location" class="select">
              <option v-for="stop in STOPS" :key="stop" :value="stop">{{ stop }}</option>
            </select>
          </div>
          <div class="form-field">
            <label class="field-label" for="ed-teacher">Guide</label>
            <select id="ed-teacher" v-model="form.teacherId" class="select">
              <option v-for="teacher in teachers" :key="teacher._id" :value="teacher._id">{{ teacherFullName(teacher) }}</option>
            </select>
          </div>
          <div class="form-field" :class="{ 'is-invalid': fieldErrors.price }">
            <label class="field-label" for="ed-price">Price a space (£)</label>
            <input id="ed-price" v-model="form.price" class="input mono" type="number" min="0" max="1000" step="0.5" inputmode="decimal">
            <p class="field-help">{{ fieldErrors.price }}</p>
          </div>
          <div class="form-field" :class="{ 'is-invalid': fieldErrors.space }">
            <label class="field-label" for="ed-space">Spaces left</label>
            <input id="ed-space" v-model="form.space" class="input mono" type="number" min="0" max="100" step="1" inputmode="numeric">
            <p class="field-help">{{ fieldErrors.space }}</p>
          </div>
          <div class="form-field span-2">
            <label class="field-label" for="ed-image">Photo</label>
            <div class="image-pick">
              <img :src="imageUrl(form.image)" alt="" width="160" height="120">
              <select id="ed-image" v-model="form.image" class="select">
                <option v-for="file in images" :key="file" :value="file">{{ file }}</option>
              </select>
            </div>
          </div>
        </div>

        <p v-if="error && !Object.keys(fieldErrors).length" class="form-error" role="alert">{{ error }}</p>

        <button type="submit" class="btn btn-volt btn-large account-submit" :disabled="saving">
          <i v-if="saving" class="ph ph-circle-notch ph-spin" aria-hidden="true"></i>
          {{ saving ? 'Saving…' : isNew ? 'Add class' : 'Save changes' }}
        </button>
      </form>
    </dialog>
  `,
};
