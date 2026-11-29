# Questlings — frontend

The Vue front end for **Questlings**, an after-school activity booking app. Parents browse activities, sort them, add spaces to their Adventure Pack (the shopping cart) and submit a booking.

- **Vue 3 from the CDN** (`vue.global.js` from unpkg), using the Options API. No npm, no build step.
- `fetch()` with promises for every API call. No Axios.
- Real photos and video clips of children's classes from Pexels, 3D clay icons from 3dicons (CC0), and one real three.js object in the hero. The look ("Volt": dark first, electric lime accent) is described in [DESIGN.md](DESIGN.md).
- **Optional accounts**: sign in or create an account to keep bookings together in **My bookings**. Guest checkout works exactly as before.
- **Weekly streaks** for signed-in parents, **Pay now** (Stripe test mode) for unpaid bookings, and **"You might also like…"** in each class's details.
- **Admin dashboard** for admin accounts: an overview of bookings and revenue, editing and adding classes, and searching and cancelling bookings.
- **Onboarding**: after signing up, four short steps (children, interests, stops and price) lead to classes picked for each child, which then appear on the home page as **Picked for you**.
- **Ask Questlings**, a voice and text assistant: ask for classes in your own words, plan classes for several children within a budget (Quest Planner), or move around the site by voice. Speech uses the browser's built-in Web Speech API; the answers come from the backend's `POST /assistant`, using the live lessons.
- Motion libraries also come from CDNs, with no build step: GSAP (ScrollTrigger, SplitText, Flip), Lenis, Motion, VueUse, tsParticles confetti and three.js (through an import map).
- Hosted on GitHub Pages; the API runs on Render ([questlings-backend](https://github.com/Nashia09/questlings-backend)).


## Links

- Vue.js app (this repository): https://github.com/Nashia09/questlings-frontend
- Live on GitHub Pages: https://nashia09.github.io/questlings-frontend/
- Express.js API: https://github.com/Nashia09/questlings-backend (all lessons: https://m01146739-questlings.onrender.com/lessons)

## Run it locally

1. Start the backend on <http://localhost:3000> (see its README).
2. Serve this folder with any static server, for example the VS Code **Live Server** extension, then open the page.

On `localhost` the app talks to `http://localhost:3000`. Anywhere else (GitHub Pages) it uses `RENDER_URL` from `js/config.js`: https://m01146739-questlings.onrender.com.

To use a different API while running locally, add `?api=` to the address:

- `http://localhost:5500/?api=http://localhost:3001` if port 3000 is busy with another project
- `http://localhost:5500/?api=https://m01146739-questlings.onrender.com` to try the live API

## How it's organised

```
index.html                  page layout: hero, marquee, pick your stop, five worlds, all classes,
                            how booking works, small by design, guides, close, cart, confirmation
css/style.css               design tokens (dark + light themes) and all styles
DESIGN.md                   the design system in words: idea, colours, type, surfaces, 3D, motion
images/3d/                  3D clay icons (3dicons, CC0) toned to Volt: one per class and world
images/hero-object.webp     still render of the hero's 3D object, shown until three.js loads
images/stills/              still frames shown before each video clip plays
js/config.js                API address (local vs Render, or ?api=…)
js/api.js                   apiRequest(): fetch + JSON + error handling
js/helpers.js               WORLDS and STOPS lists, formatPrice, plural, worldName, imageUrl
js/media.js                 video clips, photo credits, and which 3D icon belongs to each class/world
js/motion.js                smooth scroll, scroll effects (pins, parallax, split text), the Vue
                            directives v-motion, v-magnetic, v-spotlight, v-count,
                            v-indicator, plus cursor glow, particles, confetti and view transitions
js/hero-scene.js            the three.js hero object (an ES module, loaded when the page is idle)
js/voice.js                 speech in and out with the browser's Web Speech API
js/components/
  hero-section.js           kinetic headline, magnetic action, live stats and the 3D object
  stop-picker.js            "Pick your stop": the route line and the classes at each stop
  world-rail.js             "Five worlds": horizontal panels listing each world's classes
  lesson-card.js            one class in the grid; emits "add" and "details"
  lesson-details.js         pop-up with a preview clip, the facts and the enrolment count
  world-selector.js         the five skill worlds as tabs with a sliding indicator (v-model)
  guide-row.js              one teacher in "Who teaches them"; emits "view"
  voice-assistant.js        "Ask Questlings": the orb button, conversation, picks and Quest Plan
  account-dialog.js         sign in / create an account; emits "signed-in" with the token
  my-bookings.js            the signed-in parent's bookings, their family's answers, adding a guest booking
  onboarding-flow.js        the four-step onboarding dialog and its picks
  for-you.js                "Picked for you" on the home page
  admin-dashboard.js        the admin page: Overview, Classes and Bookings tabs
  lesson-editor.js          add or edit a class (admin)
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
- `theme`: `dark` or `light`, saved in `localStorage`
- `user`: the signed-in parent, or `null`; `bookings`: their confirmed orders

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

- **Hero:** a kinetic headline, one sentence with the real lowest price, one magnetic action and
  live stats, beside the 3D object that tilts with the pointer and turns as you scroll.
- **Marquee:** every class name scrolling past.
- **Pick your stop:** the four neighbourhoods drawn as stops on one line. Tapping a stop lists the
  classes that meet there, with live spaces and Add to Cart. It opens on the busiest stop.
- **Five worlds:** a pinned horizontal scroll (a swipe carousel on phones) listing each world's
  classes and prices; its button filters the class grid.
- **All classes:** search, teacher, sort and world filters over the full grid.
- **How booking works:** a pinned story whose video and 3D frames change with each step.
- **Small by design, Who teaches them, the close:** a bento grid, guide rows and a particle field,
  worked out from the real data (class count, price range, guide count), so they stay true when
  the catalogue changes.

## Accounts and My bookings

- **Sign in** in the header opens a dialog with two modes, Sign in and Create account. Fields are checked as you type and the server's messages are shown beside the right field.
- The login token is saved in `localStorage` and sent with every request (`setAuthToken` in `js/api.js`), so a parent stays signed in for a week. On page load `GET /auth/me` checks it; an expired token is simply forgotten.
- Signed in, the header shows the parent's initial and first name, which opens **My bookings** (`GET /account/orders`): each booking's reference, date, payment state, classes with their 3D icons, and total.
- Booking while signed in prefills the checkout name (when it fits the letters-only rule) and saves the booking to the account.
- **Booked as a guest first?** On the confirmation page, "Create an account" adds that booking to the new account automatically. Older guest bookings can be added on My bookings with their reference and phone number.
- By voice: "show my bookings", "sign in", "log out".

## Streaks, paying and related classes

- **Streak**: My bookings shows the weeks in a row with a booking (`GET /account/streak`): a flame that glows while the streak is alive, the last 8 weeks as squares (booked weeks in Volt, this week outlined), the best streak, badges at 2, 4, 8 and 12 weeks, and the next one to earn. A small flame and the count sit next to the parent's name, and the confirmation page mentions it.
- **Pay now** on each unpaid booking (and on the confirmation page when signed in) asks the backend for a Stripe Checkout page and goes there. Coming back, `?payment=success&session_id=…` is checked with `GET /payments/verify` (a banner and confetti when paid); `?payment=cancelled` says the booking is still held. Either way the address is cleaned so a reload doesn't repeat it. Until the backend has a Stripe test key, the button shows the server's "not set up yet" message.
- **You might also like** at the bottom of the details pop-up (`GET /lessons/:id/related`): three related classes with a reason; choosing one shows that class.

## Admin dashboard

An **Admin** button appears in the header for admin accounts (made with `npm run make-admin` in the
backend). The page has three tabs:

- **Overview**: bookings, spaces sold, revenue (and how much is paid), families onboarded; how full each class is (full ones in orange); spaces sold at each stop; what children enjoy, from onboarding; recent bookings.
- **Classes**: every class with its stop, guide, price, spaces left and sold. **Edit** or **Add a class** opens a form; the server's message appears under the field it's about, and the site's class list updates straight away.
- **Bookings**: filter by status, search by name, phone, reference or class, and cancel a booking (with a confirm step). Cancelling a confirmed booking gives its spaces back.

The page only shows for admins, and the API checks the role again on every request.

## Onboarding

Creating an account opens a four-step dialog (it can be skipped, and edited later from **Picked for you** or My bookings):

1. **Your children**: up to four, first names optional (letters, spaces, hyphens, apostrophes).
2. **Interests**: one child at a time, tiles built from the real class topics, each with its 3D icon and class count, plus an "anything else they love?" note ("slime", "dinosaurs").
3. **Where & budget**: the stops they can get to, on the route line, and a price per class (the options are worked out from the real prices).
4. **Your picks**: saved with `PUT /account/profile`, then `GET /account/recommendations` returns classes for each child with a reason, a note for anything left out, and a Quest Plan for several children. Each pick can be added to the cart or opened.

The dialog shows a step list on desktop and a progress bar on phones (where it fills the screen). Steps slide in the direction you're moving (not with reduced motion), focus moves to each new heading, and Continue stays disabled until the step is complete.

## Ask Questlings (voice assistant)

The Volt orb in the bottom corner (or ⌘K / Ctrl+K) opens the assistant. Tap the orb inside it and
speak, or type. Things to try:

| Say | What happens |
| --- | --- |
| "Something for a child who loves Lego" | Real matching classes with a reason each, Add and Details buttons |
| "Football in Brent Cross under £25" | Stop and price limits applied to the live lessons |
| "Plan for my two kids: Ada loves robots and Sam loves drums, under £70" | A **Quest Plan**: one class per child, the real total, a budget check and the stops on the line |
| "Add the plan" / "add the first one" | Adds to the cart (never more than the spaces left) |
| "Tell me more about the second one" | Opens that class's details |
| "Take me to my cart", "show the guides", "scroll down" | Moves around the site |
| "Sort by price, most expensive first", "switch to light mode" | Changes the class list or the theme |
| "What's in my cart?" | Reads the cart out |
| "Show my bookings", "sign in", "log out" | Opens My bookings (asking you to sign in first if needed) or signs you out |
| "What do you recommend for my kids?" | Classes from your onboarding answers, with a Quest Plan |
| "Edit my interests" | Opens onboarding |

- **Listening** uses the browser's `SpeechRecognition` (Chrome, Edge, Safari; Chrome sends the audio to Google to transcribe). In Firefox, or with the microphone blocked, typing works the same way.
- **Speaking** uses `speechSynthesis` with a British voice when the device has one. Replies are only read aloud when you spoke the question, and the speaker button turns it off.
- The panel sends the message to `POST /assistant` along with the classes on screen (so "the second one" makes sense), whether there's a plan, and the last few turns. The backend answers with a reply, an action for the root app to carry out, recommended lessons and/or a plan. See the backend README.
- The panel header says **Claude** when the backend has an API key, or **Quick mode** when it uses its built-in rules.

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

- One column on phones, two on tablets, three on desktop. Pinned sections only pin where they fit
  (worlds from 768px, the story from 960px); on phones they become a swipe carousel and a sticky
  visual.
- Visible keyboard focus, labelled form fields, and text (not just colour) for availability and errors.
- Cart changes and errors are announced to screen readers through an `aria-live` region.
- Animations are switched off for people who set "reduce motion": no smooth scroll, pins,
  parallax, confetti or 3D animation, and nothing stays hidden.
- Dark and light themes, both checked for contrast (Volt text becomes Volt Deep on light).
