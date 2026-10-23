# Questlings — frontend

The Vue front end for **Questlings**, an after-school activity booking app. Parents browse activities, sort them, add spaces to their Adventure Pack (the shopping cart) and submit a booking.

- **Vue 3 from the CDN** (`vue.global.js` from unpkg), using the Options API. No npm, no build step.
- `fetch()` with promises for every API call. No Axios.
- **three.js** (r170, from jsDelivr) for the 3D islands in the hero only. It's loaded on demand and nothing else depends on it.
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
index.html                  page layout: header, activities, teachers, cart + checkout, confirmation
css/style.css               design tokens (colours, type, radii) and all styles
images/worlds/              the five skill-world islands (+ "all worlds")
js/config.js                API address (local vs Render, or ?api=…)
js/api.js                   apiRequest(): fetch + JSON + error handling
js/helpers.js               WORLDS list, formatPrice, plural, worldName, imageUrl
js/hero-scene.js            three.js archipelago (an ES module, loaded only when the hero shows)
js/components/
  hero-section.js           headline, buttons, live stats and the 3D island stage
  lesson-card.js            one activity card; emits "add" and "details"
  lesson-details.js         pop-up with full details + enrolment count
  world-selector.js         the island buttons (works with v-model)
  teacher-card.js           one teacher on "Meet the teachers"; emits "view"
  cart-item.js              one cart line; emits "remove"
  checkout-form.js          name + phone validation; emits "submit"
  order-confirmation.js     booked! screen with order reference
  status-panel.js           empty / error message box
js/app.js                   root Vue app: lessons, cart, sorting, checkout flow
```

The scripts load in that order at the bottom of `index.html`, so each file can use what the files before it define.

The **root app owns the state**; components only display what they're given (props) and report clicks back to it (events):

- `lessons`: every lesson, loaded once with `GET /lessons` (and `GET /teachers` for names)
- `cart`: `{ lessonId: numberOfSpaces }`
- `searchTerm`, `teacherFilter`, `worldFilter`: what the visitor is filtering by
- `matches`: which lessons the backend said match the search/teacher
- `sortBy` / `sortOrder`: subject, location, price or spaces, ascending or descending
- `page`: `lessons`, `teachers`, `cart` or `confirmation`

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
| **Challenge:** teachers and their lessons | teacher filter + "Meet the teachers" page in `index.html`, `teacher-card.js`, `showTeacherLessons` |
| **Challenge:** enrolment (spaces purchased per lesson) | `lesson-details.js` calls `GET /enrolment/:lessonid` |

## The 3D hero

The hero shows the five skill worlds as floating low-poly islands, built in code from simple three.js shapes (no model files). Each island bobs gently, the camera follows the mouse a little, and clicking an island (or its label) shows that world's activities.

- `hero-section.js` loads `hero-scene.js` with `import()` when the hero appears, so three.js isn't downloaded on other pages.
- The island labels are real HTML buttons, so they work with the keyboard and screen readers. The scene moves them every frame so they stay under their islands.
- Animation pauses when the hero is scrolled out of view or the tab is hidden, and stops completely for visitors who prefer reduced motion.
- Leaving the page disposes of the scene (geometry, materials and the WebGL context).
- If WebGL isn't available or three.js can't be downloaded, a flat illustration is shown instead.
- The stats (activities, teachers, locations, starting price) are worked out from the real lesson data.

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
