# Questlings design

## The idea

Questlings runs small after-school classes in four neighbourhoods that sit in a row on one line on
the map: Golders Green, Brent Cross, Hendon and Colindale. That line is the page's spine. The
"Pick your stop" section draws it as a route with a beam of light travelling along it, and each
stop lists the classes that meet there.

The direction is **Volt**: dark first, one electric lime accent, an Ultraviolet secondary, depth
from layered surfaces, light and grain, and motion that responds to scrolling and the pointer.
The page has one real 3D object (the hero) and tactile 3D clay icons for every class and world.

## Colour

Dark is the default; light is a full alternative (`[data-theme="light"]`), toggled in the header
and remembered in `localStorage`. The saved theme is applied in `<head>` before the first paint.

| Token | Dark | Light | Use |
| --- | --- | --- | --- |
| `--ink` | `#0A0A0B` | `#F6F6F1` | Page ground |
| `--surface` | `#141416` | `#FFFFFF` | Cards, panels |
| `--raised` | `#1E1E22` | `#EDEDE6` | Pressed tabs, active steps, inputs |
| `--line` | `#2A2A30` | `#DADAD2` | Borders, dividers |
| `--text` | `#F6F6F1` | `#0A0A0B` | Body text |
| `--muted` | `#9B9BA3` | `#5E5E66` | Secondary text |
| `--volt` | `#D2FF00` | same | The one accent: primary buttons, active states, big numbers |
| `--volt-glow` | `#E8FF80` | same | Top of the Volt button gradient |
| `--volt-deep` | `#5A6E00` | same | Volt as text on light (Volt on white is 1.07:1) |
| `--accent-text` | `--volt` | `--volt-deep` | Any accent-coloured text |
| `--on-volt` | `#0A0A0B` | same | Text on a Volt fill, in both themes |
| `--uv` / `--uv-light` | `#8B5CFF` / `#A78BFF` | same | Ultraviolet: rim light, aurora, confetti |
| `--signal` | `#FF5C39` | same | "Few spaces left" |
| `--success` `--warning` `--error` `--info` | | | Status only |

## Type

- **Clash Display** (Fontshare) for headlines, tight tracking, set large.
- **Geist** for everything else.
- **Geist Mono** for numbers, labels, prices and the booking reference.

## Surfaces and depth

- **Cards** use a two-stop gradient (`--card-top` → `--card-bottom`) with a deep layered shadow.
- **Glass** (`.glass`) for the header, stats, filters and captions over video.
- **Spotlight** (`.spotlight` + `v-spotlight`): a soft radial light follows the pointer across cards.
- **Glow border** (`.glow-border`): a conic Volt/Ultraviolet border that turns slowly
  (`@property --angle`), used on the world panels and guide rows.
- **Film grain** over the whole page (`body::after`) and an **aurora** behind the hero.
- **Cursor glow**: a soft Volt light that trails the pointer (fine pointers only).
- Icons are **Phosphor** (regular, duotone and fill).

## Pictures and 3D

- **The hero object** is a real three.js scene (`js/hero-scene.js`): a Volt clay torus knot, a
  frosted glass orb, a matte black cube and an Ultraviolet ring, lit by a studio environment map,
  a white key light and an Ultraviolet rim. It tilts with the pointer (VueUse `useParallax`) and
  turns as the hero scrolls away (GSAP ScrollTrigger). A still render (`images/hero-object.webp`)
  shows until three.js loads, and stays if WebGL isn't available. Rendering pauses off-screen.
- **3D clay icons** from 3dicons (CC0), toned to Volt, in `images/3d/`: one per class and per
  world, plus the map pin, tick, star and medal.
- **Photos and clips** of real children's classes from Pexels, credited in the footer. Lesson photos
  are served by the backend; still frames live in `images/stills/`; clips stream from Pexels.

## Ask Questlings

The assistant lives in a glass pill in the bottom-right corner: the Volt orb, its name and the
⌘K shortcut. It opens a nearly solid panel (so the moving page never competes with the answers)
with the conversation, recommended classes as compact cards with their 3D icon, and the
**Quest Plan** card: one row per child, the total in Volt, the four stops on a mini route line
with the plan's stops lit, a budget check, and one Volt button to add the whole plan. On phones the
panel becomes a bottom sheet and the button hides behind it.

## Onboarding

A wide dialog in two parts: a raised step rail on the left (numbered dots that fill Volt with a
check as each step is done) and the step itself on the right, with a thin Volt progress line along
the top and one Volt button bottom-right. Interest tiles are raised cards with a 3D icon; a chosen
tile gets a Volt outline, a faint Volt wash and a Volt check. Stops reuse the route line, and the
price choice reuses the segmented control. On phones it becomes a full-screen sheet.

## Motion

Libraries load from CDNs (no build step): GSAP 3.13 with ScrollTrigger, SplitText and Flip;
Lenis 1.3 for smooth scrolling; Motion 12 for component interactions; VueUse 12; tsParticles
confetti; three.js r170. List animations use Vue's own `<transition-group>`.

| Effect | Where | How |
| --- | --- | --- |
| Smooth scroll | Whole page | Lenis, driven by the GSAP ticker so ScrollTrigger stays in sync |
| Scroll progress bar | Top edge | CSS scroll-driven animation |
| Kinetic headlines | Hero and section titles | SplitText: words rise from behind a mask |
| Reveal on scroll | Labels, intros, route | `ScrollTrigger.batch`, staggered |
| Parallax | Floating 3D icons | `data-speed` + scrubbed ScrollTrigger |
| Horizontal scroll | Five worlds | Pinned from 768px up; a swipe carousel with scroll snap on phones |
| Pinned story | How booking works | Pinned from 960px up; below that the visual sticks (CSS sticky) and each step switches it |
| Shared-element indicator | Nav, sort order, world tabs | `v-indicator` (GSAP Flip) |
| Scroll spy | Nav | IntersectionObserver over every landing section |
| Hover / press | Cards, rows | `v-motion` (Motion `hover`, `press`, `inView`) |
| Magnetic buttons | Hero and confirmation actions | `v-magnetic` (`gsap.quickTo`) |
| Count-up numbers | Hero stats | `v-count` |
| List animations | Stop results, class grid, cart, bookings | Vue's own `<transition-group name="list">` with CSS enter, leave and move classes |
| Page and theme changes | Header, cart, details | View Transitions API; the lesson photo morphs into the details dialog |
| Particles | The closing section | Canvas particles, paused off-screen |
| Celebration | Booking confirmed | tsParticles confetti in Volt and Ultraviolet |
| Assistant orb | Ask Questlings | A Volt clay sphere with an Ultraviolet sheen: ripples while listening (faster when it hears you), a fast-spinning sheen while thinking, a breath while speaking |

All page-level effects are created inside `gsap.context` + `gsap.matchMedia`, so they are torn down
before Vue removes the elements and rebuilt on return.

**Reduced motion:** no smooth scrolling, pins, parallax, split text, confetti, cursor glow or 3D
animation. The story shows every step, the worlds become a swipe carousel, and nothing is hidden.
