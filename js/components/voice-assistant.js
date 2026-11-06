// "Ask Questlings": a voice (or typed) assistant. Ask for classes in your own words, plan
// classes for several children (Quest Planner), or move around the site hands-free.
// The backend (POST /assistant) works out what was meant and answers from the real lessons;
// this component listens, shows and reads out the answer, and asks the root app to act on it.
const VoiceAssistant = {
  props: {
    lessons: { type: Array, default: () => [] },
    spacesLeft: { type: Function, required: true },
    cartItems: { type: Array, default: () => [] },
    cartTotal: { type: Number, default: 0 },
  },

  // action: { type: 'navigate' | 'sort' | 'theme' | 'scroll', … } for the root app to carry out
  emits: ['action', 'add-many', 'details'],

  data() {
    return {
      open: false,
      state: 'idle', // 'idle' | 'listening' | 'hearing' | 'thinking' | 'speaking'
      interim: '', // words heard so far, shown while listening
      draft: '', // the text box
      turns: [], // [{ id, role: 'user' | 'assistant', text, results?, plan? }]
      lastLessonIds: [], // the classes on screen, so "add the second one" makes sense
      lastPlan: null,
      speakReplies: true,
      aiMode: null, // true: Claude is on; false: built-in rules; null: not asked yet
      notice: '',
      canListen: CAN_LISTEN,
      canSpeak: CAN_SPEAK,
      STOPS,
      shortcut: /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K',
      suggestions: [
        'Something for a child who loves Lego',
        'Plan for two kids: Ada loves robots, Sam loves drums, under £70',
        'Football in Brent Cross under £25',
        'Take me to my cart',
        'Switch to light mode',
      ],
    };
  },

  computed: {
    lessonsById() {
      return Object.fromEntries(this.lessons.map((lesson) => [lesson._id, lesson]));
    },

    stateLabel() {
      return {
        idle: this.canListen ? 'Tap the orb and speak' : 'Type your question',
        listening: 'Listening…',
        hearing: 'Listening…',
        thinking: 'Thinking…',
        speaking: 'Speaking…',
      }[this.state];
    },

    busy() {
      return this.state === 'thinking';
    },
  },

  watch: {
    // Keep the newest message in view: new turns, words heard so far, the "thinking" dots.
    // ('turns.length', because a plain watcher on an array doesn't fire on push.)
    'turns.length'() { this.scrollLog(); },
    interim() { this.scrollLog(); },
    state() { this.scrollLog(); },
  },

  methods: {
    formatPrice,
    imageUrl,
    lessonIcon,

    scrollLog() {
      this.$nextTick(() => {
        const log = this.$refs.log;
        if (log) log.scrollTo({ top: log.scrollHeight, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
      });
    },

    // ---------- Opening and closing ----------

    toggle() {
      this.open ? this.close() : this.show(this.canListen);
    },

    show(listen = false) {
      this.open = true;
      if (this.aiMode === null) {
        apiRequest('/assistant')
          .then((status) => (this.aiMode = status.ai))
          .catch(() => {});
      }
      this.$nextTick(() => (listen ? this.listen() : this.$refs.input?.focus()));
    },

    close() {
      this.open = false;
      this.cancelListening();
      stopSpeaking();
      this.state = 'idle';
      this.$nextTick(() => this.$refs.fab?.focus());
    },

    // ---------- Listening ----------

    listen() {
      if (!this.canListen) {
        this.notice = "This browser can't listen. Type your question instead (voice works in Chrome, Edge and Safari).";
        this.$refs.input?.focus();
        return;
      }
      if (this.state === 'listening' || this.state === 'hearing') {
        this.listener?.stop(); // second tap: done talking
        return;
      }
      stopSpeaking();
      this.notice = '';
      this.interim = '';
      this.listener ||= createListener({
        onStart: () => (this.state = 'listening'),
        onSpeech: () => (this.state = 'hearing'),
        onInterim: (text) => (this.interim = text),
        onError: (code) => {
          this.notice = {
            'not-allowed': 'Microphone access is blocked. Allow it in the address bar, or type instead.',
            'service-not-allowed': 'Microphone access is blocked. Allow it in the address bar, or type instead.',
            'audio-capture': "No microphone found. You can type instead.",
            network: "Voice needs an internet connection. You can type instead.",
            'no-speech': "I didn't hear anything. Tap the orb and try again.",
          }[code] || '';
        },
        onEnd: (text) => {
          this.interim = '';
          if (text) this.send(text, true);
          else if (this.state !== 'thinking') this.state = 'idle';
        },
      });
      this.listener.start();
    },

    cancelListening() {
      this.listener?.abort();
      this.interim = '';
    },

    // ---------- Asking ----------

    submitDraft() {
      const text = this.draft.trim();
      if (!text || this.busy) return;
      this.draft = '';
      this.send(text, false);
    },

    send(text, spoken) {
      this.turns.push({ id: Date.now(), role: 'user', text });
      this.state = 'thinking';
      this.notice = '';

      const history = this.turns
        .slice(0, -1)
        .slice(-6)
        .filter((turn) => turn.text)
        .map((turn) => ({ role: turn.role, text: turn.text }));

      apiRequest('/assistant', 'POST', {
        message: text,
        lastLessonIds: this.lastLessonIds,
        hasPlan: Boolean(this.lastPlan),
        history,
      })
        .then((answer) => this.handle(answer, spoken))
        .catch((error) => {
          const text = error.status === 429 ? error.message : "Sorry, I couldn't reach Questlings just now. Please try again.";
          this.reply({ text }, spoken);
        });
    },

    // ---------- Acting on the answer ----------

    handle(answer, spoken) {
      let text = answer.reply;
      const action = answer.action;

      if (answer.results.length) this.lastLessonIds = answer.results.map((result) => result.lesson._id);
      if (answer.plan) {
        this.lastPlan = answer.plan;
        this.lastLessonIds = answer.plan.children.map((child) => child.lessonId);
      }

      if (action) {
        if (action.type === 'cart_summary') text = this.cartSummary();
        else if (action.type === 'add') text = this.addLessons(action.lessonIds) || text;
        else if (action.type === 'add_plan') text = this.addPlan();
        else if (action.type === 'open') {
          const lesson = this.lessonsById[action.lessonId];
          if (lesson) this.$emit('details', lesson);
        } else if (action.type !== 'close') this.$emit('action', action);
      }

      this.reply({ text, results: answer.results, plan: answer.plan }, spoken, () => {
        if (action?.type === 'close') this.close();
      });
    },

    reply(turn, spoken, after) {
      this.turns.push({ id: Date.now() + 1, role: 'assistant', results: [], plan: null, ...turn });
      if (spoken && this.speakReplies && this.canSpeak && turn.text) {
        this.state = 'speaking';
        speak(turn.text, () => {
          if (this.state === 'speaking') this.state = 'idle';
          after?.();
        });
      } else {
        this.state = 'idle';
        after?.();
      }
    },

    // Adds what fits (counting spaces already in the cart) and says what didn't.
    addLessons(lessonIds) {
      const lessons = lessonIds.map((id) => this.lessonsById[id]).filter(Boolean);
      const wanted = new Map();
      const added = [];
      const full = [];
      for (const lesson of lessons) {
        const already = wanted.get(lesson._id) || 0;
        if (this.spacesLeft(lesson) - already > 0) {
          wanted.set(lesson._id, already + 1);
          added.push(lesson);
        } else {
          full.push(lesson.title);
        }
      }
      if (added.length) this.$emit('add-many', added);
      if (!added.length) return `Sorry, there are no spaces left in ${[...new Set(full)].join(' or ')}.`;
      const titles = [...new Set(added.map((lesson) => lesson.title))].join(' and ');
      const spaces = plural(added.length, 'space');
      return `Added ${spaces}: ${titles}.${full.length ? ` ${[...new Set(full)].join(' and ')} had no spaces left.` : ''}`;
    },

    addPlan(plan = this.lastPlan) {
      if (!plan) return 'There is no plan yet.';
      return this.addLessons(plan.children.map((child) => child.lessonId));
    },

    cartSummary() {
      if (!this.cartItems.length) return 'Your cart is empty.';
      const spaces = this.cartItems.reduce((sum, item) => sum + item.quantity, 0);
      const titles = this.cartItems.map((item) => (item.quantity > 1 ? `${item.quantity} spaces in ${item.lesson.title}` : item.lesson.title));
      return `You have ${plural(spaces, 'space')}: ${titles.join(', ')}. That's ${formatPrice(this.cartTotal)} in total.`;
    },

    // The live lesson (spaces change as the cart changes), falling back to the one in the answer.
    live(lesson) {
      return this.lessonsById[lesson._id] || lesson;
    },

    toggleSpeech() {
      this.speakReplies = !this.speakReplies;
      if (!this.speakReplies) {
        stopSpeaking();
        if (this.state === 'speaking') this.state = 'idle';
      }
    },

    onKey(event) {
      // ⌘K / Ctrl+K opens the assistant from anywhere; Escape closes it.
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        this.open ? this.$refs.input?.focus() : this.show(false);
      } else if (event.key === 'Escape' && this.open && !document.querySelector('dialog[open]')) {
        this.close();
      }
    },
  },

  mounted() {
    window.addEventListener('keydown', this.onKey);
  },

  beforeUnmount() {
    window.removeEventListener('keydown', this.onKey);
    this.cancelListening();
    stopSpeaking();
  },

  template: /* html */ `
    <div class="assistant" :class="'is-' + state">
      <button
        ref="fab"
        type="button"
        class="assistant-fab"
        :aria-expanded="open"
        aria-controls="assistant-panel"
        @click="toggle"
      >
        <span class="orb small" aria-hidden="true"><span class="orb-core"></span><span class="orb-sheen"></span></span>
        <span class="fab-label">Ask Questlings</span>
        <kbd class="fab-key" aria-hidden="true">{{ shortcut }}</kbd>
      </button>

      <transition name="assistant-pop">
        <section
          v-if="open"
          id="assistant-panel"
          class="assistant-panel glass"
          role="dialog"
          aria-modal="false"
          aria-labelledby="assistant-title"
          data-lenis-prevent
        >
          <header class="assistant-head">
            <div>
              <h2 id="assistant-title">Ask Questlings</h2>
              <p class="assistant-mode label">
                <i class="ph-fill ph-sparkle" aria-hidden="true"></i>
                {{ aiMode ? 'Claude' : 'Quick mode' }}<span class="mode-extra"> · live classes</span>
              </p>
            </div>
            <div class="assistant-tools">
              <button
                v-if="canSpeak"
                type="button"
                class="icon-btn"
                :aria-pressed="speakReplies"
                :aria-label="speakReplies ? 'Stop reading replies aloud' : 'Read replies aloud'"
                @click="toggleSpeech"
              >
                <i class="ph" :class="speakReplies ? 'ph-speaker-high' : 'ph-speaker-slash'" aria-hidden="true"></i>
              </button>
              <button type="button" class="icon-btn" aria-label="Close the assistant" @click="close">
                <i class="ph ph-x" aria-hidden="true"></i>
              </button>
            </div>
          </header>

          <div ref="log" class="assistant-log" aria-live="polite">
            <div v-if="!turns.length" class="assistant-intro">
              <p>Tell me what your child loves, plan for several children at once, or say where to go.</p>
              <ul class="suggestions" aria-label="Things to try">
                <li v-for="suggestion in suggestions" :key="suggestion">
                  <button type="button" class="suggestion" @click="send(suggestion, false)">{{ suggestion }}</button>
                </li>
              </ul>
            </div>

            <template v-for="turn in turns" :key="turn.id">
              <p v-if="turn.text" class="bubble" :class="turn.role === 'user' ? 'from-user' : 'from-assistant'">
                <span class="visually-hidden">{{ turn.role === 'user' ? 'You said:' : 'Questlings:' }}</span>
                {{ turn.text }}
              </p>

              <ul v-if="turn.results && turn.results.length" class="pick-list">
                <li v-for="(result, i) in turn.results" :key="result.lesson._id" class="pick card">
                  <span class="pick-no mono" aria-hidden="true">{{ i + 1 }}</span>
                  <img class="pick-icon" :src="lessonIcon(result.lesson)" alt="" width="400" height="400">
                  <div class="pick-body">
                    <h3>{{ result.lesson.title }}</h3>
                    <p>{{ result.reason }}</p>
                    <div class="pick-actions">
                      <button
                        type="button"
                        class="btn btn-small btn-outline-volt"
                        :disabled="spacesLeft(live(result.lesson)) <= 0"
                        @click="$emit('add-many', [live(result.lesson)])"
                      >
                        <i class="ph ph-plus" aria-hidden="true"></i>
                        {{ spacesLeft(live(result.lesson)) > 0 ? 'Add' : 'Full' }}<span class="visually-hidden">: {{ result.lesson.title }}</span>
                      </button>
                      <button type="button" class="text-btn" @click="$emit('details', live(result.lesson))">
                        Details<span class="visually-hidden"> for {{ result.lesson.title }}</span>
                      </button>
                    </div>
                  </div>
                </li>
              </ul>

              <article v-if="turn.plan" class="plan-card card glow-border" aria-label="Quest Plan">
                <header class="plan-head">
                  <span class="label">Quest Plan</span>
                  <span class="plan-total mono">{{ formatPrice(turn.plan.total) }}</span>
                </header>
                <ul class="plan-rows">
                  <li v-for="child in turn.plan.children" :key="child.name + child.lessonId">
                    <img :src="lessonIcon(child.lesson)" alt="" width="400" height="400">
                    <div>
                      <strong>{{ child.name }}</strong>
                      <span>{{ child.lesson.title }} · {{ child.lesson.location }}</span>
                    </div>
                    <span class="mono">{{ formatPrice(child.lesson.price) }}</span>
                  </li>
                </ul>

                <div class="plan-route" role="img" :aria-label="'Stops: ' + turn.plan.stops.join(', ')">
                  <span class="plan-line" aria-hidden="true"></span>
                  <span v-for="stop in STOPS" :key="stop" class="plan-stop" :class="{ 'is-on': turn.plan.stops.includes(stop) }">
                    <span class="plan-dot"></span>
                    <span class="plan-stop-name">{{ stop }}</span>
                  </span>
                </div>

                <p class="plan-budget" :class="{ 'is-over': !turn.plan.withinBudget }">
                  <template v-if="turn.plan.budget !== null">
                    <i class="ph" :class="turn.plan.withinBudget ? 'ph-check-circle' : 'ph-warning-circle'" aria-hidden="true"></i>
                    {{ turn.plan.withinBudget ? 'Within' : 'Over' }} your {{ formatPrice(turn.plan.budget) }} budget
                  </template>
                  <template v-else>{{ turn.plan.stops.length === 1 ? 'One stop, one trip' : turn.plan.stops.length + ' stops' }}</template>
                </p>

                <button type="button" class="btn btn-volt plan-add" @click="reply({ text: addPlan(turn.plan) }, false)">
                  <i class="ph ph-shopping-bag" aria-hidden="true"></i> Add plan to cart
                </button>
              </article>
            </template>

            <p v-if="interim" class="bubble from-user is-interim">{{ interim }}</p>
            <p v-if="state === 'thinking'" class="bubble from-assistant is-typing" aria-label="Thinking">
              <span></span><span></span><span></span>
            </p>
          </div>

          <p v-if="notice" class="assistant-notice" role="status">{{ notice }}</p>

          <div class="assistant-controls">
            <button
              type="button"
              class="orb-btn"
              :aria-label="state === 'listening' || state === 'hearing' ? 'Stop listening' : 'Speak to Questlings'"
              :aria-pressed="state === 'listening' || state === 'hearing'"
              :disabled="!canListen || busy"
              @click="listen"
            >
              <span class="orb" aria-hidden="true">
                <span class="orb-ring"></span><span class="orb-ring r2"></span>
                <span class="orb-core"></span><span class="orb-sheen"></span>
                <i class="ph-fill ph-microphone"></i>
              </span>
            </button>
            <form class="assistant-form" @submit.prevent="submitDraft">
              <label class="visually-hidden" for="assistant-input">Ask Questlings</label>
              <input
                id="assistant-input"
                ref="input"
                v-model="draft"
                type="text"
                maxlength="500"
                autocomplete="off"
                :placeholder="stateLabel"
              >
              <button type="submit" class="icon-btn send-btn" :disabled="!draft.trim() || busy" aria-label="Send">
                <i class="ph-fill ph-paper-plane-right" aria-hidden="true"></i>
              </button>
            </form>
          </div>
        </section>
      </transition>
    </div>
  `,
};
