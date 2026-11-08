// "Picked for you": on the home page for a signed-in parent who has done onboarding.
// Each child's top classes (GET /account/recommendations), and a Quest Plan for several children.
const ForYou = {
  props: {
    results: { type: Object, required: true },
    lessonsById: { type: Object, default: () => ({}) },
    spacesLeft: { type: Function, required: true },
  },

  emits: ['add-many', 'details', 'edit'],

  computed: {
    names() {
      const names = this.results.children.map((child) => child.name);
      return names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;
    },
  },

  methods: {
    formatPrice,
    imageUrl,
    interestLabel,
    lessonIcon,

    live(lesson) {
      return this.lessonsById[lesson._id] || lesson;
    },
  },

  template: /* html */ `
    <section id="for-you" class="section for-you" aria-labelledby="for-you-title">
      <div class="container">
        <div class="section-head for-you-head">
          <span class="label"><i class="ph-fill ph-sparkle" aria-hidden="true"></i> Picked for you</span>
          <h2 id="for-you-title">Classes for <span class="volt">{{ names }}</span></h2>
          <button type="button" class="text-btn" @click="$emit('edit')">
            <i class="ph ph-sliders-horizontal" aria-hidden="true"></i> Edit interests
          </button>
        </div>

        <div v-for="child in results.children" :key="child.name" class="for-you-row">
          <div class="for-you-child">
            <span class="avatar" aria-hidden="true">{{ child.name.charAt(0).toUpperCase() }}</span>
            <div>
              <h3>{{ child.name }}</h3>
              <p>{{ child.interests.map(interestLabel).join(' · ') }}</p>
            </div>
          </div>

          <p v-for="note in child.notes" :key="note" class="pick-note"><i class="ph ph-info" aria-hidden="true"></i> {{ note }}</p>
          <ul v-if="child.picks.length" class="onboard-picks">
            <li v-for="pick in child.picks" :key="pick.lesson._id" class="onboard-pick card spotlight" v-spotlight>
              <div class="onboard-pick-media">
                <img class="photo" :src="imageUrl(pick.lesson.image)" alt="" width="400" height="300" loading="lazy">
                <img class="badge" :src="lessonIcon(pick.lesson)" alt="" width="400" height="400">
              </div>
              <div class="onboard-pick-body">
                <h4>{{ pick.lesson.title }}</h4>
                <p>{{ pick.reason }}</p>
                <div class="pick-actions">
                  <button type="button" class="btn btn-small btn-outline-volt" :disabled="spacesLeft(live(pick.lesson)) <= 0"
                          @click="$emit('add-many', [live(pick.lesson)])">
                    <i class="ph ph-plus" aria-hidden="true"></i> {{ spacesLeft(live(pick.lesson)) > 0 ? 'Add' : 'Full' }}<span class="visually-hidden">: {{ pick.lesson.title }}</span>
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
            <button type="button" class="btn btn-volt btn-small" @click="$emit('add-many', results.plan.children.map((item) => live(item.lesson)))">
              Add plan to cart
            </button>
          </div>
        </div>
      </div>
    </section>
  `,
};
