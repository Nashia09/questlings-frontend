// Onboarding: four short steps after a parent creates an account (and editable later).
//   1. Who the classes are for (up to four children, names optional)
//   2. What each child enjoys (tiles built from the real class topics, plus "anything else?")
//   3. Nearest stops and price per class
//   4. Classes picked for each child from the live lessons (GET /account/recommendations)
// Answers are saved with PUT /account/profile when step 3 is done.
const MAX_CHILDREN = 4;
const CHILD_NAME_RULE = /^[A-Za-z][A-Za-z' -]{0,29}$/;

const OnboardingFlow = {
  props: {
    user: { type: Object, required: true },
    lessons: { type: Array, default: () => [] },
    spacesLeft: { type: Function, required: true },
  },

  emits: ['saved', 'close', 'add-many', 'details'],

  data() {
    const profile = this.user.profile;
    return {
      step: 0,
      direction: 'forward',
      children: profile
        ? profile.children.map((child, i) => ({ key: i, name: child.name || '', interests: [...child.interests], notes: child.notes || '' }))
        : [{ key: 0, name: '', interests: [], notes: '' }],
      nextKey: profile ? profile.children.length : 1,
      activeChild: 0,
      stops: profile ? [...profile.stops] : [],
      maxPrice: profile ? profile.maxPrice : null,
      saving: false,
      error: '',
      results: null,
      added: '',
      STOPS,
      steps: [
        { title: 'Your children', hint: 'Who the classes are for' },
        { title: 'Interests', hint: 'What they enjoy' },
        { title: 'Where & budget', hint: 'Stops and price' },
        { title: 'Your picks', hint: 'Classes for each child' },
      ],
    };
  },

  computed: {
    // One tile per class topic that really exists, in world order, with its 3D icon.
    topics() {
      const byTopic = new Map();
      for (const world of WORLDS) {
        for (const lesson of this.lessons.filter((item) => item.world === world.key)) {
          const entry = byTopic.get(lesson.topic) || { topic: lesson.topic, label: interestLabel(lesson.topic), icon: lessonIcon(lesson), count: 0 };
          entry.count += 1;
          byTopic.set(lesson.topic, entry);
        }
      }
      return [...byTopic.values()];
    },

    // Price limits worth offering: every £5 step between the cheapest and dearest class.
    priceOptions() {
      if (!this.lessons.length) return [null];
      const prices = this.lessons.map((lesson) => lesson.price);
      const min = Math.min(...prices);
      const max = Math.max(...prices);
      const options = [null];
      for (let amount = Math.ceil((min + 1) / 5) * 5; amount < max; amount += 5) options.push(amount);
      return options;
    },

    child() {
      return this.children[this.activeChild];
    },

    namesValid() {
      return this.children.every((child) => !child.name.trim() || CHILD_NAME_RULE.test(child.name.trim()));
    },

    canContinue() {
      if (this.step === 0) return this.namesValid;
      if (this.step === 1) return this.child.interests.length > 0;
      return !this.saving;
    },

    continueLabel() {
      if (this.step === 1 && this.activeChild < this.children.length - 1) return `Next: ${this.childName(this.activeChild + 1)}`;
      if (this.step === 2) return this.saving ? 'Finding classes…' : 'See my picks';
      return 'Continue';
    },

    progress() {
      // Step 2 moves along child by child.
      const within = this.step === 1 ? (this.activeChild + 1) / (this.children.length + 1) : 0;
      return ((this.step + within) / (this.steps.length - 1)) * 100;
    },

    totalPicked() {
      return this.children.reduce((sum, child) => sum + child.interests.length, 0);
    },
  },

  methods: {
    formatPrice,
    imageUrl,
    interestLabel,
    lessonIcon,
    plural,

    childName(i) {
      return this.children[i].name.trim() || `Child ${i + 1}`;
    },

    nameError(child) {
      return child.name.trim() && !CHILD_NAME_RULE.test(child.name.trim()) ? 'Letters, spaces, hyphens and apostrophes only.' : '';
    },

    // ---------- Moving between steps ----------

    go(step, direction) {
      this.direction = direction;
      this.step = step;
      this.error = ''; // the heading is focused once the new step has slid in (@after-enter)
    },

    next() {
      if (!this.canContinue) return;
      if (this.step === 1 && this.activeChild < this.children.length - 1) {
        this.direction = 'forward';
        this.activeChild += 1;
        return;
      }
      if (this.step === 2) {
        this.save();
        return;
      }
      if (this.step === 0) this.activeChild = 0;
      this.go(this.step + 1, 'forward');
    },

    back() {
      if (this.step === 1 && this.activeChild > 0) {
        this.direction = 'back';
        this.activeChild -= 1;
        return;
      }
      if (this.step === 2) this.activeChild = this.children.length - 1;
      this.go(Math.max(0, this.step - 1), 'back');
    },

    editAnswers() {
      this.activeChild = 0;
      this.go(1, 'back');
    },

    // From the step list: only steps already reached.
    jumpTo(step) {
      if (step >= this.step || this.saving) return;
      if (step === 1) this.activeChild = 0;
      this.go(step, 'back');
    },

    focusHeading() {
      this.$nextTick(() => this.$refs.heading?.focus({ preventScroll: true }));
    },

    // ---------- Step 1: children ----------

    addChild() {
      if (this.children.length >= MAX_CHILDREN) return;
      this.children.push({ key: this.nextKey++, name: '', interests: [], notes: '' });
      this.$nextTick(() => this.$refs.nameInputs?.at(-1)?.focus());
    },

    removeChild(index) {
      this.children.splice(index, 1);
      this.activeChild = Math.min(this.activeChild, this.children.length - 1);
    },

    // ---------- Step 2: interests ----------

    toggleInterest(topic) {
      const list = this.child.interests;
      const at = list.indexOf(topic);
      at === -1 ? list.push(topic) : list.splice(at, 1);
    },

    // ---------- Step 3: stops ----------

    toggleStop(stop) {
      const at = this.stops.indexOf(stop);
      at === -1 ? this.stops.push(stop) : this.stops.splice(at, 1);
    },

    // ---------- Save, then show the picks ----------

    save() {
      this.saving = true;
      this.error = '';
      const profile = {
        children: this.children.map((child) => ({ name: child.name.trim() || null, interests: child.interests, notes: child.notes.trim() })),
        stops: this.stops,
        maxPrice: this.maxPrice,
      };
      apiRequest('/account/profile', 'PUT', profile)
        .then((user) => {
          this.$emit('saved', user);
          return apiRequest('/account/recommendations');
        })
        .then((results) => {
          this.results = results;
          this.go(3, 'forward');
        })
        .catch((error) => {
          this.error = error.status ? error.message : "We couldn't reach Questlings. Check your connection and try again.";
        })
        .finally(() => {
          this.saving = false;
        });
    },

    live(lesson) {
      return this.lessons.find((item) => item._id === lesson._id) || lesson;
    },

    add(lessons, message) {
      this.$emit('add-many', lessons.map((lesson) => this.live(lesson)));
      this.added = message;
    },

    addPlan() {
      const lessons = this.results.plan.children.map((child) => this.live(child.lesson));
      this.add(lessons, `Added the plan: ${plural(lessons.length, 'space')}.`);
    },

    // ---------- Closing ----------

    close() {
      if (this.$refs.dialog.open) this.$refs.dialog.close();
      this.$emit('close');
    },
  },

  mounted() {
    this.$refs.dialog.showModal();
    this.focusHeading();
  },

  template: /* html */ `
    <dialog ref="dialog" class="onboarding" data-lenis-prevent aria-labelledby="onboarding-heading" @close="$emit('close')">
      <aside class="onboarding-rail" aria-label="Steps">
        <p class="wordmark">questlings<span>.</span></p>
        <ol class="rail-steps">
          <li v-for="(item, i) in steps" :key="item.title" :class="{ 'is-done': i < step, 'is-current': i === step }">
            <button type="button" :disabled="i >= step || saving" :aria-current="i === step ? 'step' : null" @click="jumpTo(i)">
              <span class="rail-dot" aria-hidden="true">
                <i v-if="i < step" class="ph ph-check"></i><template v-else>{{ i + 1 }}</template>
              </span>
              <span><strong>{{ item.title }}</strong><small>{{ item.hint }}</small></span>
            </button>
          </li>
        </ol>
        <p class="rail-note">You can change these answers any time from My bookings.</p>
      </aside>

      <div class="onboarding-main">
        <header class="onboarding-top">
          <div class="onboarding-progress" role="progressbar" aria-label="Onboarding progress"
               :aria-valuenow="Math.round(progress)" aria-valuemin="0" aria-valuemax="100">
            <span :style="{ transform: 'scaleX(' + progress / 100 + ')' }"></span>
          </div>
          <p class="label">Step {{ step + 1 }} of {{ steps.length }}</p>
          <button type="button" class="icon-btn" aria-label="Close" @click="close"><i class="ph ph-x" aria-hidden="true"></i></button>
        </header>

        <div class="onboarding-body">
          <transition :name="direction === 'forward' ? 'step-forward' : 'step-back'" mode="out-in" @after-enter="focusHeading">
            <!-- 1. Children -->
            <section v-if="step === 0" key="children" class="onboarding-step">
              <h2 ref="heading" id="onboarding-heading" tabindex="-1">Who are the classes for?</h2>
              <p class="step-lede">Add each child you'd like to find classes for. Names are optional; we only use them to label suggestions.</p>

              <transition-group tag="ul" name="list" class="child-list">
                <li v-for="(item, i) in children" :key="item.key" class="child-row">
                  <span class="avatar" aria-hidden="true">{{ (item.name.trim() || String(i + 1)).charAt(0).toUpperCase() }}</span>
                  <div class="child-field" :class="{ 'is-invalid': nameError(item) }">
                    <label class="visually-hidden" :for="'child-name-' + item.key">Child {{ i + 1 }}'s first name (optional)</label>
                    <input :id="'child-name-' + item.key" ref="nameInputs" v-model="item.name" class="input" type="text" maxlength="30"
                           autocomplete="off" :placeholder="'Child ' + (i + 1) + ' · first name (optional)'"
                           :aria-invalid="nameError(item) ? 'true' : 'false'" @keydown.enter.prevent="next">
                    <p v-if="nameError(item)" class="field-help">{{ nameError(item) }}</p>
                  </div>
                  <button v-if="children.length > 1" type="button" class="icon-btn" :aria-label="'Remove ' + childName(i)" @click="removeChild(i)">
                    <i class="ph ph-trash" aria-hidden="true"></i>
                  </button>
                </li>
              </transition-group>

              <button v-if="children.length < 4" type="button" class="add-child" @click="addChild">
                <i class="ph ph-plus-circle" aria-hidden="true"></i> Add another child
              </button>
            </section>

            <!-- 2. Interests, one child at a time -->
            <section v-else-if="step === 1" :key="'interests-' + child.key" class="onboarding-step">
              <h2 ref="heading" id="onboarding-heading" tabindex="-1">What does {{ childName(activeChild) }} enjoy?</h2>
              <p class="step-lede">Pick as many as you like. We'll match them to real classes.</p>

              <div v-if="children.length > 1" class="child-tabs" role="group" aria-label="Children">
                <span v-for="(item, i) in children" :key="item.key" class="child-tab" :class="{ 'is-current': i === activeChild, 'is-done': item.interests.length }">
                  <i :class="item.interests.length ? 'ph-fill ph-check-circle' : 'ph ph-circle'" aria-hidden="true"></i> {{ childName(i) }}
                </span>
              </div>

              <ul class="interest-grid">
                <li v-for="item in topics" :key="item.topic">
                  <button type="button" class="interest-tile" :aria-pressed="child.interests.includes(item.topic)" @click="toggleInterest(item.topic)">
                    <span class="tile-check" aria-hidden="true"><i class="ph ph-check"></i></span>
                    <img :src="item.icon" alt="" width="400" height="400">
                    <strong>{{ item.label }}</strong>
                    <small class="mono">{{ plural(item.count, 'class', 'classes') }}</small>
                  </button>
                </li>
              </ul>

              <div class="form-field notes-field">
                <label class="field-label" :for="'notes-' + child.key">Anything else {{ childName(activeChild) }} loves? <span>(optional)</span></label>
                <textarea :id="'notes-' + child.key" v-model="child.notes" class="input textarea" rows="2" maxlength="200"
                          placeholder="e.g. Lego, slime, drawing dragons, dinosaurs"></textarea>
                <p class="field-help">We look for these words too, so "slime" finds the science lab.</p>
              </div>
            </section>

            <!-- 3. Where and how much -->
            <section v-else-if="step === 2" key="where" class="onboarding-step">
              <h2 ref="heading" id="onboarding-heading" tabindex="-1">Where and how much?</h2>
              <p class="step-lede">Choose the stops you can get to. We'll suggest classes there first.</p>

              <div class="stop-line" role="group" aria-label="Stops you can get to">
                <span class="stop-line-track" aria-hidden="true"></span>
                <button v-for="stop in STOPS" :key="stop" type="button" class="stop-toggle" :aria-pressed="stops.includes(stop)" @click="toggleStop(stop)">
                  <span class="stop-toggle-dot" aria-hidden="true"><i class="ph ph-check"></i></span>
                  <span>{{ stop }}</span>
                </button>
              </div>
              <p class="field-help">{{ stops.length ? 'Classes at ' + stops.join(', ') + ' come first.' : 'No preference: any stop is fine.' }}</p>

              <h3 class="sub-heading" id="price-heading">Price per class</h3>
              <div class="segmented price-choice" role="group" aria-labelledby="price-heading" v-indicator="maxPrice">
                <span class="seg-indicator" data-indicator aria-hidden="true"></span>
                <button v-for="option in priceOptions" :key="String(option)" type="button" :aria-pressed="maxPrice === option" @click="maxPrice = option">
                  {{ option === null ? 'Any price' : 'Up to ' + formatPrice(option) }}
                </button>
              </div>

              <div class="summary-chips" aria-label="Your answers so far">
                <span class="tag" v-for="(item, i) in children" :key="item.key">
                  {{ childName(i) }} · {{ plural(item.interests.length, 'interest') }}
                </span>
              </div>
            </section>

            <!-- 4. Picks -->
            <section v-else key="picks" class="onboarding-step">
              <h2 ref="heading" id="onboarding-heading" tabindex="-1">Picked for you</h2>
              <p class="step-lede">Real classes with spaces, matched to what you told us.</p>

              <div v-for="item in results.children" :key="item.name" class="pick-group">
                <div class="pick-group-head">
                  <h3>For {{ item.name }}</h3>
                  <span class="tag" v-for="topic in item.interests" :key="topic">{{ interestLabel(topic) }}</span>
                </div>
                <p v-for="note in item.notes" :key="note" class="pick-note"><i class="ph ph-info" aria-hidden="true"></i> {{ note }}</p>
                <ul class="onboard-picks">
                  <li v-for="pick in item.picks" :key="pick.lesson._id" class="onboard-pick card">
                    <div class="onboard-pick-media">
                      <img class="photo" :src="imageUrl(pick.lesson.image)" alt="" width="400" height="300" loading="lazy">
                      <img class="badge" :src="lessonIcon(pick.lesson)" alt="" width="400" height="400">
                    </div>
                    <div class="onboard-pick-body">
                      <h4>{{ pick.lesson.title }}</h4>
                      <p>{{ pick.reason }}</p>
                      <div class="pick-actions">
                        <button type="button" class="btn btn-small btn-outline-volt" :disabled="spacesLeft(live(pick.lesson)) <= 0"
                                @click="add([pick.lesson], 'Added ' + pick.lesson.title + '.')">
                          <i class="ph ph-plus" aria-hidden="true"></i> Add<span class="visually-hidden">: {{ pick.lesson.title }}</span>
                        </button>
                        <button type="button" class="text-btn" @click="$emit('details', live(pick.lesson))">
                          Details<span class="visually-hidden"> for {{ pick.lesson.title }}</span>
                        </button>
                      </div>
                    </div>
                  </li>
                </ul>
              </div>

              <div v-if="results.plan" class="onboard-plan card glow-border">
                <div>
                  <span class="label">Quest Plan</span>
                  <p>
                    One class each<template v-for="(item, i) in results.plan.children" :key="item.lessonId">{{ i ? ', ' : ': ' }}{{ item.name }} → {{ item.lesson.title }}</template>.
                    {{ results.plan.stops.length === 1 ? 'All at ' + results.plan.stops[0] + '.' : results.plan.stops.length + ' stops.' }}
                  </p>
                </div>
                <div class="onboard-plan-end">
                  <strong class="mono">{{ formatPrice(results.plan.total) }}</strong>
                  <button type="button" class="btn btn-volt btn-small" @click="addPlan">Add plan to cart</button>
                </div>
              </div>

              <p v-if="added" class="claim-ok" role="status"><i class="ph-fill ph-check-circle" aria-hidden="true"></i> {{ added }}</p>
            </section>
          </transition>
        </div>

        <footer class="onboarding-actions">
          <p v-if="error" class="form-error" role="alert">{{ error }}</p>
          <button v-if="step > 0 && step < 3" type="button" class="btn" :disabled="saving" @click="back">
            <i class="ph ph-arrow-left" aria-hidden="true"></i> Back
          </button>
          <button v-else-if="step === 0" type="button" class="text-btn" @click="close">Skip for now</button>
          <button v-else type="button" class="btn" @click="editAnswers">
            <i class="ph ph-pencil-simple" aria-hidden="true"></i> Edit answers
          </button>

          <span v-if="step === 1" class="picked-count mono" aria-live="polite">{{ child.interests.length }} picked</span>

          <button v-if="step < 3" type="button" class="btn btn-volt" :disabled="!canContinue" @click="next">
            <i v-if="saving" class="ph ph-circle-notch ph-spin" aria-hidden="true"></i>
            {{ continueLabel }} <i v-if="!saving" class="ph ph-arrow-right" aria-hidden="true"></i>
          </button>
          <button v-else type="button" class="btn btn-volt" @click="close">
            Done <i class="ph ph-check" aria-hidden="true"></i>
          </button>
        </footer>
      </div>
    </dialog>
  `,
};
