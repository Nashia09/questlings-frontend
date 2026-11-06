# Questlings — frontend

The Vue front end for **Questlings**, an after-school activity booking app. Parents browse activities, sort them, add spaces to their Adventure Pack (the shopping cart) and submit a booking.

- **Vue 3 from the CDN** (`vue.global.js` from unpkg), using the Options API. No npm, no build step.
- `fetch()` with promises for every API call. No Axios.
- Real photos and video clips of children's classes from Pexels (credited in the footer). The look is described in [DESIGN.md](DESIGN.md).
- Hosted on GitHub Pages; the API runs on Render ([questlings-backend](https://github.com/Nashia09/questlings-backend)).

## Run it locally

1. Start the backend on <http://localhost:3000> (see its README).
2. Serve this folder with any static server, for example the VS Code **Live Server** extension, then open the page.

On `localhost` the app talks to `http://localhost:3000`. Anywhere else it uses `RENDER_URL` from `js/config.js`, which needs updating once the backend is deployed.

To use a different API while running locally, add `?api=` to the address:

- `http://localhost:5500/?api=http://localhost:3001` if port 3000 is busy with another project
- `http://localhost:5500/?api=https://questlings-backend.onrender.com` to try the live API

## How it's organised

```
index.html                  page layout: hero, pick your stop, all classes, how booking works,
                            guides, where we meet, cart + checkout, confirmation
css/style.css               design tokens (colour, type, space) and all styles
DESIGN.md                   the design system in words: idea, colours, type, shape, motion
images/stills/              still frames shown before each video clip plays
js/config.js                API address (local vs Render, or ?api=…)
js/api.js                   apiRequest(): fetch + JSON + error handling
js/helpers.js               WORLDS and STOPS lists, formatPrice, plural, worldName, imageUrl
js/media.js                 hero clip, one preview clip per class, photo credits
js/components/
  hero-section.js           headline, one action and the hero clip
  stop-picker.js            "Pick your stop": the route line and the classes at each stop
  lesson-card.js            one class in the grid; emits "add" and "details"
  lesson-details.js         pop-up with a preview clip, the facts and the enrolment count
  world-selector.js         the five skill worlds as colour chips (works with v-model)
  guide-row.js              one teacher in "Who teaches them"; emits "view"
  cart-item.js              one cart line; emits "remove"
  checkout-form.js          name + phone validation; emits "submit"
  order-confirmation.js     booked! screen with booking reference
  status-panel.js           empty / error message
js/app.js                   root Vue app: lessons, cart, sorting, filters, checkout flow
```

The scripts load in that order at the bottom of `index.html`, so each file can use what the files before it define.

The **root app owns the state**; components only display what they're given (props) and report clicks back to it (events):

- `lessons`: every lesson, loaded once with `GET /lessons` (and `GET /teachers` for names)
- `cart`: `{ lessonId: numberOfSpaces }`
- `searchTerm`, `teacherFilter`, `worldFilter`: what the visitor is filtering by
- `matches`: which lessons the backend said match the search/teacher
- `sortBy` / `sortOrder`: subject, location, price or spaces, ascending or descending
- `page`: `lessons`, `cart` or `confirmation`

## Assessed features: where to find them

| Feature | Where |
| ------- | ----- |
| Lessons shown with `v-for` (subject, location, price, spaces, image) | `index.html` grid + `lesson-card.js` |
| Sort by subject, location, price, spaces in both directions | `visibleLessons` in `app.js`, controls in `index.html` |
| Add to Cart: one space per click, disabled at zero | `addToCart` / `spacesLeft` in `app.js`, button in `lesson-card.js` |
| Cart button disabled until something is added, toggles pages | header in `index.html`, `toggleCart` in `app.js` |
| Remove one space, which goes back to the lesson | `removeFromCart` in `app.js`, `cart-item.js` |
| Checkout validation (name letters only, phone digits only) | `checkout-form.js` |
| POST order, PUT lesson spaces, confirmation | `submitOrder` in `app.js` |
| **Challenge:** search as you type, answered by the backend | search box in `index.html`, `matchQuery` watcher + `fetchMatches` in `app.js` |
| **Challenge:** teachers and their lessons | teacher filter + "Who teaches them" in `index.html`, `guide-row.js`, `showTeacherLessons` |
| **Challenge:** enrolment (spaces purchased per lesson) | `lesson-details.js` calls `GET /enrolment/:lessonid` |

## The landing page

- **Hero:** the headline, one sentence with the real price range and one action, beside a muted,
  looping clip of a children's class (with a Pause button; no autoplay for reduced motion).
- **Pick your stop:** the four neighbourhoods drawn as stops on one line. Tapping a stop lists the
  classes that meet there, with live spaces and Add to Cart. It opens on the busiest stop.
- **All classes:** search, teacher, sort and world filters over the full grid.
- **How booking works, Who teaches them, Where we meet:** worked out from the real data (stop
  lists, price range, guide count), so they stay true when the catalogue changes.

## Search and filters

- **Search** sends `GET /lessons?search=…` as you type. It waits until typing pauses for 250 ms, so "robot" is one request, not five. The server searches title, subject, location, price and spaces. If an answer arrives after the visitor has typed something newer, it is ignored.
- **Teacher** sends `GET /lessons?teacherId=…` (combined with the search if there is one).
- **Skill worlds** filter in the browser, because every lesson is already loaded. That makes clicking an island instant.
- The backend only tells us *which* lessons match. Their spaces still come from the full `lessons` list, so a search never "forgets" what's already in the cart.

## The checkout flow

1. **POST /orders** saves the order with status `pending`.
2. **PUT /lessons/:id** sends each lesson its new number of spaces (for example `{ "space": 3 }`).
3. **PUT /orders/:id** with `{ "status": "confirmed" }` once every lesson is updated.
4. The confirmation page shows the order the server returned. It never appears just because the button was clicked.

If something fails, the cart and form are kept and the error says what happened. If the order was saved but a lesson update failed, trying again reuses the saved order instead of creating a duplicate. If another parent took the spaces first, the server answers 409; the app reloads availability and shrinks the cart to fit.

## Accessibility and responsiveness

- One column on phones, two on tablets, three on desktop.
- Visible keyboard focus, labelled form fields, and text (not just colour) for availability and errors.
- Cart changes and errors are announced to screen readers through an `aria-live` region.
- Animations are switched off for people who set "reduce motion".
