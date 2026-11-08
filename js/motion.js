// Motion layer, following the Vue App Design Playbook:
// GSAP owns the page-level scroll story, Motion (motion.dev) owns component-level
// interactions, and Lenis sits underneath both. Everything turns off for reduced motion.

const REDUCED_MOTION = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const FINE_POINTER = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

gsap.registerPlugin(ScrollTrigger, SplitText, Flip);

let lenis = null;

// Wire GSAP and Lenis together once: one animation loop for both, ScrollTrigger kept in sync.
function initMotion() {
  if (REDUCED_MOTION) return null;
  lenis = new Lenis({ autoRaf: false, lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function scrollToId(id, immediate = false) {
  const target = id === 'top' ? 0 : document.getElementById(id);
  if (target === null) return;
  if (lenis) {
    lenis.scrollTo(target, { offset: id === 'top' ? 0 : -96, immediate, duration: 1.2 });
  } else if (target === 0) {
    window.scrollTo({ top: 0 });
  } else {
    target.scrollIntoView({ behavior: REDUCED_MOTION || immediate ? 'auto' : 'smooth' });
  }
}

// "Scroll down" by voice: most of a screen at a time.
function scrollByScreen(direction) {
  const top = window.scrollY + direction * window.innerHeight * 0.8;
  if (lenis) lenis.scrollTo(Math.max(0, top), { duration: 1 });
  else window.scrollTo({ top, behavior: REDUCED_MOTION ? 'auto' : 'smooth' });
}

// Modals scroll natively: pause Lenis while one is open.
function pauseSmoothScroll(paused) {
  if (!lenis) return;
  paused ? lenis.stop() : lenis.start();
}

// ---------- Page-level effects (GSAP), scoped with gsap.context so they clean up ----------

function initLandingEffects(root) {
  return gsap.context(() => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // 1. Parallax layers: data-speed="1" moves faster than "0.5"; negative goes the other way.
      gsap.utils.toArray('[data-speed]').forEach((el) => {
        gsap.to(el, {
          yPercent: -15 * Number(el.dataset.speed),
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
        });
      });

      // 2. Animate on scroll: staggered reveal.
      gsap.set('.reveal', { y: 60, autoAlpha: 0 });
      ScrollTrigger.batch('.reveal', {
        once: true,
        start: 'top 90%',
        onEnter: (els) => gsap.to(els, { y: 0, autoAlpha: 1, stagger: 0.08, duration: 0.9, ease: 'power3.out' }),
      });

      // 5. Headline reveal: words slide up from behind a mask.
      gsap.utils.toArray('[data-split]').forEach((el) => {
        SplitText.create(el, {
          type: 'lines, words',
          mask: 'lines',
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.words, {
              yPercent: 110,
              stagger: 0.04,
              duration: 0.9,
              ease: 'expo.out',
              scrollTrigger: el.dataset.split === 'scroll' ? { trigger: el, start: 'top 85%', once: true } : undefined,
            }),
        });
      });
    });

    // 4. Horizontal scroll section, pinned from tablet width up. On phones (or with reduced
    // motion) the track is a native swipe carousel with scroll snap instead (see .h-section CSS).
    mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
      const section = document.querySelector('.h-section');
      const track = document.querySelector('.track');
      if (!section || !track) return;
      section.classList.add('is-pinned');
      gsap.to(track, {
        x: () => -(track.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          pin: true,
          scrub: 1,
          end: () => '+=' + track.scrollWidth,
          invalidateOnRefresh: true,
        },
      });
      return () => section.classList.remove('is-pinned');
    });

    // 3. Sticky / pinned storytelling: the section holds while its visuals change.
    const story = document.querySelector('.story');
    const frames = story ? gsap.utils.toArray('.story-frame', story) : [];
    const steps = story ? gsap.utils.toArray('.story-step', story) : [];
    const showStep = (active) => {
      steps.forEach((step, i) => step.classList.toggle('is-active', i === active));
      gsap.to(frames, { autoAlpha: (i) => (i === active ? 1 : 0), duration: 0.5, overwrite: true });
    };

    // Side by side (960px and up): GSAP pins the whole section.
    mm.add('(min-width: 960px) and (prefers-reduced-motion: no-preference)', () => {
      if (story) {
        const timeline = gsap.timeline({
          scrollTrigger: {
            trigger: story,
            start: 'top top',
            end: '+=300%',
            pin: true,
            scrub: 1,
            onUpdate: (self) => {
              const active = Math.min(steps.length - 1, Math.floor(self.progress * steps.length));
              steps.forEach((step, i) => step.classList.toggle('is-active', i === active));
            },
          },
        });
        frames.forEach((frame, i) => {
          if (i === 0) return;
          timeline.to(frame, { autoAlpha: 1, duration: 1 }).to(frames[i - 1], { autoAlpha: 0, duration: 0.6 }, '<');
        });
      }
    });

    // Stacked (below 960px): the visual sticks under the header (CSS sticky) and each step
    // switches it as the step scrolls past.
    mm.add('(max-width: 959px) and (prefers-reduced-motion: no-preference)', () => {
      steps.forEach((step, i) => {
        ScrollTrigger.create({
          trigger: step,
          start: 'top 70%',
          end: 'bottom 70%',
          onToggle: (self) => self.isActive && showStep(i),
        });
      });
      return () => gsap.set(frames, { clearProps: 'opacity,visibility' });
    });

    // Without motion, the story shows its first frame and every step reads as active.
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.utils.toArray('.story-step').forEach((step) => step.classList.add('is-active'));
    });
  }, root);
}

// ---------- Component-level interactions (Motion) as Vue directives ----------

function registerMotionDirectives(app) {
  const { animate, inView, hover, press } = Motion;

  // v-motion="{ initial, inView, hover, press, transition }": the motion-v props as a directive.
  app.directive('motion', {
    mounted(el, { value = {} }) {
      if (REDUCED_MOTION) return;
      const spring = value.transition || { type: 'spring', bounce: 0.3, duration: 0.7 };
      const rest = value.rest || { y: 0, scale: 1 };

      if (value.initial && value.inView) {
        animate(el, value.initial, { duration: 0 });
        el._motionStops = [inView(el, () => { animate(el, value.inView, spring); }, { amount: 0.15 })];
      }
      el._motionStops = el._motionStops || [];
      if (value.hover && FINE_POINTER) {
        el._motionStops.push(hover(el, () => {
          animate(el, value.hover, spring);
          return () => animate(el, rest, spring);
        }));
      }
      if (value.press) {
        el._motionStops.push(press(el, () => {
          animate(el, value.press, { duration: 0.12 });
          return () => animate(el, value.hover && FINE_POINTER ? value.hover : rest, spring);
        }));
      }
    },
    unmounted(el) {
      (el._motionStops || []).forEach((stop) => typeof stop === 'function' && stop());
    },
  });

  // 7. Magnetic button: leans toward the cursor.
  app.directive('magnetic', {
    mounted(el) {
      if (REDUCED_MOTION || !FINE_POINTER) return;
      const xTo = gsap.quickTo(el, 'x', { duration: 0.4, ease: 'power3' });
      const yTo = gsap.quickTo(el, 'y', { duration: 0.4, ease: 'power3' });
      el._magMove = (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      };
      el._magLeave = () => { xTo(0); yTo(0); };
      el.addEventListener('mousemove', el._magMove);
      el.addEventListener('mouseleave', el._magLeave);
    },
    unmounted(el) {
      if (!el._magMove) return;
      el.removeEventListener('mousemove', el._magMove);
      el.removeEventListener('mouseleave', el._magLeave);
    },
  });

  // Spotlight card (Inspira UI): feed the cursor position to the CSS light.
  app.directive('spotlight', {
    mounted(el) {
      if (!FINE_POINTER) return;
      el._spot = (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${e.clientX - r.left}px`);
        el.style.setProperty('--my', `${e.clientY - r.top}px`);
      };
      el.addEventListener('pointermove', el._spot);
    },
    unmounted(el) {
      if (el._spot) el.removeEventListener('pointermove', el._spot);
    },
  });

  // AutoAnimate: one directive animates list adds, removes and reorders (it respects reduced motion itself).
  app.directive('auto-animate', {
    mounted(el, { value }) {
      import('https://cdn.jsdelivr.net/npm/@formkit/auto-animate@0.8.2/index.mjs')
        .then(({ default: autoAnimate }) => autoAnimate(el, value || { duration: 280 }))
        .catch(() => {});
    },
  });

  // Count-up numbers (Vue Bits style): v-count="12" counts from 0 when scrolled into view.
  app.directive('count', {
    mounted(el, { value }) {
      el.textContent = value;
      if (REDUCED_MOTION || !Number.isFinite(Number(value))) return;
      const counter = { n: 0 };
      el._countStop = inView(el, () => {
        gsap.to(counter, {
          n: Number(value),
          duration: 1.4,
          ease: 'power2.out',
          onUpdate: () => { el.textContent = Math.round(counter.n); },
        });
      }, { amount: 0.6 });
    },
    updated(el, { value, oldValue }) {
      if (value !== oldValue) el.textContent = value;
    },
    unmounted(el) {
      if (el._countStop) el._countStop();
    },
  });

  // 9. Shared-element indicator: v-indicator on a tab group moves its one indicator pill
  // to whichever child is pressed/active, animated with GSAP Flip.
  const placeIndicator = (el, animateIt) => {
    const indicator = el.querySelector(':scope > [data-indicator]');
    const target = el.querySelector(':scope > [aria-pressed="true"], :scope > .is-active');
    if (!indicator) return;
    if (!target) { indicator.style.opacity = '0'; return; }
    const state = Flip.getState(indicator);
    Object.assign(indicator.style, {
      opacity: '1',
      left: `${target.offsetLeft}px`,
      top: `${target.offsetTop}px`,
      width: `${target.offsetWidth}px`,
      height: `${target.offsetHeight}px`,
    });
    if (animateIt && !REDUCED_MOTION) Flip.from(state, { duration: 0.5, ease: 'power3.out' });
    // In a row that scrolls sideways (world tabs on phones), bring the active one into view.
    if (el.scrollWidth > el.clientWidth) {
      el.scrollTo({
        left: target.offsetLeft - (el.clientWidth - target.offsetWidth) / 2,
        behavior: REDUCED_MOTION ? 'auto' : 'smooth',
      });
    }
  };

  app.directive('indicator', {
    mounted(el) {
      requestAnimationFrame(() => placeIndicator(el, false));
      el._indicatorResize = () => placeIndicator(el, false);
      window.addEventListener('resize', el._indicatorResize);
      document.fonts?.ready.then(() => placeIndicator(el, false));
    },
    updated(el, { value, oldValue }) {
      if (value !== oldValue) placeIndicator(el, true);
    },
    unmounted(el) {
      window.removeEventListener('resize', el._indicatorResize);
    },
  });
}

// ---------- Cursor glow (Vue Bits style) ----------

function initCursorGlow() {
  if (REDUCED_MOTION || !FINE_POINTER) return;
  const glow = document.createElement('div');
  glow.className = 'cursor-glow';
  glow.setAttribute('aria-hidden', 'true');
  document.body.appendChild(glow);
  const xTo = gsap.quickTo(glow, 'x', { duration: 0.6, ease: 'power3' });
  const yTo = gsap.quickTo(glow, 'y', { duration: 0.6, ease: 'power3' });
  window.addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });
}

// ---------- Particles background (Inspira UI style), drawn on a canvas ----------

function particlesBackground(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let dots = [];
  let frame = null;
  let visible = false;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const count = Math.round((width * height) / 9000);
    dots = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: Math.random() * 1.6 + 0.4,
      vy: -(Math.random() * 0.25 + 0.05),
      volt: Math.random() < 0.7,
    }));
    draw();
  }

  function draw() {
    const { width, height } = canvas.getBoundingClientRect();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const d of dots) {
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fillStyle = d.volt ? 'rgba(210, 255, 0, .7)' : 'rgba(139, 92, 255, .7)';
      ctx.fill();
    }
  }

  function tick() {
    const { height } = canvas.getBoundingClientRect();
    for (const d of dots) {
      d.y += d.vy;
      if (d.y < -4) d.y = height + 4;
    }
    draw();
    frame = visible ? requestAnimationFrame(tick) : null;
  }

  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible && !frame && !REDUCED_MOTION) frame = requestAnimationFrame(tick);
  });
  observer.observe(canvas);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  return () => {
    observer.disconnect();
    resizeObserver.disconnect();
    if (frame) cancelAnimationFrame(frame);
  };
}

// ---------- Success moment: confetti in Volt and Ultraviolet (tsParticles) ----------

function celebrate() {
  if (REDUCED_MOTION || typeof confetti !== 'function') return;
  confetti({ particleCount: 140, spread: 80, origin: { y: 0.4 }, colors: ['#D2FF00', '#E8FF80', '#8B5CFF', '#F6F6F1'] });
}

// ---------- View Transitions API: smooth morphs between pages and into details ----------

function withViewTransition(update) {
  if (!document.startViewTransition || REDUCED_MOTION) return Promise.resolve(update());
  // A skipped transition (another one started, or the tab was hidden) rejects `ready` and
  // `finished`; the update itself still runs, so both are safe to ignore.
  const transition = document.startViewTransition(update);
  // The animation needs the page to paint. If it can't (a hidden tab or pane), skip the
  // animation after a moment; skipping still runs the update, so the change is never lost.
  const timer = setTimeout(() => transition.skipTransition(), 1000);
  transition.updateCallbackDone.catch(() => {}).finally(() => clearTimeout(timer));
  transition.ready.catch(() => {});
  return transition.finished.catch(() => {});
}
