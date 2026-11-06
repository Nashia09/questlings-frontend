# Questlings design

## The idea

Questlings runs small after-school classes in four neighbourhoods that sit in a row on one line on
the map: Golders Green, Brent Cross, Hendon and Colindale. That line is the page's spine. The
"Pick your stop" section draws it as a heavy route line, and each stop lists the classes that
meet there.

The direction is **loud and flat**: after-school is noisy and bright, so the page uses flat,
saturated colour fields, heavy capitals and blunt, true statements ("Five spaces. Every class.").
There are no gradients, glass, glows or soft shadows.

## Colour

A full palette: one flat field per skill world, plus paper and ink.

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#F7F3EA` | Page ground |
| `--paper-2` | `#EEE7D8` | The class list's field |
| `--ink` | `#1C1915` | Text, rules, primary buttons, the closing field |
| `--muted` | `#5C554B` | Secondary text (6.6:1 on paper) |
| `--inventor` | `#2747E6` | Inventor Island; the hero field. Paper text on it (6.1:1) |
| `--creator` | `#FF5C83` | Creator Cove. Ink text on it (5.9:1) |
| `--rhythm` | `#11B3A7` | Rhythm Reef. Ink text (6.7:1) |
| `--champion` | `#FF8A1F` | Champion Peaks; "How booking works". Ink text (7.4:1) |
| `--discovery` | `#A8D93A` | Discovery Woods; "Where we meet". Ink text (10.6:1) |

A section becomes a field with `class="field world-…"`. Neighbouring fields differ in lightness.

## Type

- **Bowlby One SC** for the h1, section headings, big numerals and the footer name. It is heavy
  and set in small capitals, which carries the poster feel.
- **Sofia Sans** for everything else, 17px body, 800 weight for titles inside cards and rows.

Two typefaces only. Headlines are kept to about five words.

## Shape, depth and icons

- Square corners on everything: photos, buttons, inputs, panels, the dialog.
- The only circles are the stops on the route line (and the cart count badge).
- No shadows. Structure comes from 3px and 2px ink rules and from changing the colour field.
- Font Awesome 4.7 is the only icon set, used sparingly.

## Pictures

Real stock photos and clips of children doing each activity, from Pexels, credited in the footer.
Lesson photos are served by the backend; still frames live in `images/stills/`; clips stream from
Pexels. Photos are always 4:3, clips 16:9, uncropped by masks.

## Motion

- One signature move: the route line draws across and the stops land one by one when the section
  scrolls into view (only if the visitor hasn't asked for reduced motion; nothing stays hidden if
  it doesn't run).
- The hero clip loops muted and has a Pause button; with reduced motion it doesn't autoplay.
- Buttons press to `scale(0.97)`; page changes cross-fade in 180ms.
