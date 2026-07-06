# Sarai — Hotel Explorer

A clean, responsive hotel search UI built on top of the public **[Hotel Search API](https://demohotelsapi.pythonanywhere.com/)**. *Sarai* (सराय) is an old South Asian word for a wayside inn — the theme for this build.

**Live demo:** open `index.html` in a browser, or serve the folder statically (see below).

## Features

- 🔎 **Live search** — debounced search across hotel name and location (`?search=`)
- 🏙️ **City quick-filter** — one-tap chips for all 11 cities in the dataset (`?location=`)
- 💸 **Price range filter** — min/max price (`?min_price=&max_price=`)
- ⭐ **Rating filter** — minimum rating (`?min_rating=`)
- ↕️ **Sorting** — by price or rating, ascending/descending, or name (`?order_by=`)
- 📄 **Pagination** — configurable page size using `limit` / `skip`
- 🖼️ **Hotel detail modal** — photo gallery, full description, rating and price
- 💀 **Skeleton loading states**, empty-state messaging, and inline error handling
- ♿ Keyboard-navigable, visible focus states, `prefers-reduced-motion` respected
- 📱 Fully responsive from mobile to desktop, no build step required

## API integration

All requests go straight to:

```
GET https://demohotelsapi.pythonanywhere.com/hotels/
```

with query parameters combined from the current filter state, e.g.:

```
/hotels/?search=Goa&min_price=3000&max_price=10000&min_rating=4&order_by=-rating&limit=12&skip=0
```

See [`js/api.js`](js/api.js) for the full request wrapper and [`js/app.js`](js/app.js) for how UI state maps to query parameters.

## Project structure

```
sarai-hotel-explorer/
├── index.html          # Markup: header, hero/search, filter bar, results grid, modal
├── css/
│   └── styles.css      # Design tokens + all component styles
├── js/
│   ├── api.js          # fetchHotels() / fetchHotelById() — talks to the API
│   └── app.js          # State, event wiring, rendering, pagination, modal logic
├── README.md
└── .gitignore
```

No framework or build tool is used on purpose — this is a static site that runs directly in the browser (`<script type="module">`), so it can be opened locally or hosted on any static host (GitHub Pages, Netlify, Vercel) with zero configuration.

## Running locally

Because the JS uses ES modules, open it through a local server rather than the `file://` protocol:

```bash
# any of these work
python3 -m http.server 8000
# or
npx serve .
```

Then visit `http://localhost:8000`.

## Deploying to GitHub Pages

```bash
git init
git add .
git commit -m "Initial commit: Sarai hotel explorer"
git branch -M main
git remote add origin https://github.com/<your-username>/sarai-hotel-explorer.git
git push -u origin main
```

Then in the repo settings, enable **Pages → Deploy from branch → main / (root)**.

## Credits

Built against the Hotel Search API playground created by [Aarav Harithas](https://portfolio-aarav.vercel.app). Hotel photography served via Unsplash, embedded in the API's own response data.
