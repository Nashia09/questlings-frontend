// The first screen: what Questlings is, where it runs, what it costs, and one action.
// The clip is real footage of a children's class; it loops quietly and can be paused.
const HeroSection = {
  props: {
    lessons: { type: Array, default: () => [] },
  },

  emits: ['find'],

  data() {
    return {
      video: HERO_VIDEO,
      playing: false,
    };
  },

  computed: {
    lowestPrice() {
      return this.lessons.length ? Math.min(...this.lessons.map((lesson) => lesson.price)) : null;
    },

    // "Robotics, clay, drums, chess and eight more" — the count comes from the real catalogue.
    moreCount() {
      const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
      const more = this.lessons.length - 4;
      return more > 0 ? words[more] || String(more) : '';
    },
  },

  methods: {
    formatPrice,

    togglePlay() {
      const video = this.$refs.video;
      if (video.paused) {
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    },
  },

  mounted() {
    const video = this.$refs.video;
    video.muted = true; // browsers only autoplay muted video
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion) video.play().catch(() => {});
  },

  template: /* html */ `
    <section class="hero field world-inventor" aria-labelledby="hero-title">
      <div class="container">
        <h1 id="hero-title" class="hero-title">After school, five at a time</h1>

        <div class="hero-body">
          <div class="hero-copy">
            <p>
              Robotics, clay, drums, chess<template v-if="moreCount"> and {{ moreCount }} more</template>
              small classes in Golders Green, Brent Cross, Hendon and Colindale<template v-if="lowestPrice !== null">,
              from {{ formatPrice(lowestPrice) }} a space</template>. Five spaces in every class.
            </p>
            <button type="button" class="btn btn-on-field" @click="$emit('find')">Find a class near you</button>
          </div>

          <figure class="hero-figure">
            <video
              ref="video"
              :src="video.src"
              :poster="video.poster"
              muted
              loop
              playsinline
              preload="metadata"
              width="1280"
              height="720"
              :aria-label="video.caption"
              @play="playing = true"
              @pause="playing = false"
            ></video>
            <figcaption class="figure-caption">
              {{ video.caption }}. Footage: {{ video.credit }}, Pexels.
              <button type="button" class="link-button" @click="togglePlay">{{ playing ? 'Pause' : 'Play' }} video</button>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  `,
};
