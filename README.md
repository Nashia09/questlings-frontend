# Questlings — frontend

The Vue front end for **Questlings**, an after-school activity booking app. Parents browse activities, sort them, add spaces to their Adventure Pack (the shopping cart) and submit a booking.

- **Vue 3 from the CDN** (`vue.global.js` from unpkg), using the Options API. No npm, no build step.
- `fetch()` with promises for every API call. No Axios.
- Hosted on GitHub Pages; the API runs on Render ([questlings-backend](https://github.com/Nashia09/questlings-backend)).

## Run it locally

1. Start the backend on <http://localhost:3000> (see its README).
2. Serve this folder with any static server, for example the VS Code **Live Server** extension, then open the page.

On `localhost` the app talks to `http://localhost:3000`. Anywhere else it uses `RENDER_URL` from `js/config.js`, which needs updating once the backend is deployed.

## How it's organised

```
index.html                  page layout: header, activities, cart + checkout, confirmation
css/style.css               design tokens (colours, type, radii) and all styles
js/config.js                API address (local vs Render)
js/api.js                   apiRequest(): fetch + JSON + error handling
js/helpers.js               formatPrice, plural, worldName, imageUrl
js/components/
  lesson-card.js            one activity card; emits "add"
  cart-item.js              one cart line; emits "remove"
  checkout-form.js          name + phone validation; emits "submit"
  order-confirmation.js     booked! screen with order reference
  status-panel.js           empty / error message box
js/app.js                   root Vue app: lessons, cart, sorting, checkout flow
```

The scripts load in that order at the bottom of `index.html`, so each file can use what the files before it define.

The **root app owns the state**; components only display what they're given (props) and report clicks back to it (events):

- `lessons`: loaded with `GET /lessons` (and `GET /teachers` for names)
- `cart`: `{ lessonId: numberOfSpaces }`
- `sortBy` / `sortOrder`: subject, location, price or spaces, ascending or descending
- `page`: `lessons`, `cart` or `confirmation`

## Assessed features: where to find them

| Feature | Where |
| ------- | ----- |
| Lessons shown with `v-for` (subject, location, price, spaces, image) | `index.html` grid + `lesson-card.js` |
| Sort by subject, location, price, spaces in both directions | `sortedLessons` in `app.js`, controls in `index.html` |
| Add to Cart: one space per click, disabled at zero | `addToCart` / `spacesLeft` in `app.js`, button in `lesson-card.js` |
| Cart button disabled until something is added, toggles pages | header in `index.html`, `toggleCart` in `app.js` |
| Remove one space, which goes back to the lesson | `removeFromCart` in `app.js`, `cart-item.js` |
| Checkout validation (name letters only, phone digits only) | `checkout-form.js` |
| POST order, PUT lesson spaces, confirmation | `submitOrder` in `app.js` |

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
