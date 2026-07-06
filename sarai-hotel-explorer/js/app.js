import { fetchHotels } from "./api.js";

/* -------------------------------------------------------
   Constants & DOM references
   ------------------------------------------------------- */
const CITIES = [
  "Ahmedabad", "Bengaluru", "Chennai", "Delhi", "Goa", "Gurgaon",
  "Hyderabad", "Jaipur", "Kolkata", "Mumbai", "Noida", "Pune",
];

const els = {
  form: document.getElementById("search-form"),
  searchInput: document.getElementById("search-input"),
  cityRail: document.getElementById("city-rail"),
  minPrice: document.getElementById("min-price"),
  maxPrice: document.getElementById("max-price"),
  minRating: document.getElementById("min-rating"),
  sortSelect: document.getElementById("sort-select"),
  pageSize: document.getElementById("page-size"),
  clearBtn: document.getElementById("clear-filters"),
  grid: document.getElementById("hotel-grid"),
  heading: document.getElementById("results-heading"),
  activeFilters: document.getElementById("active-filters"),
  statusBanner: document.getElementById("status-banner"),
  pagination: document.getElementById("pagination"),
  modalBackdrop: document.getElementById("modal-backdrop"),
  modalBody: document.getElementById("modal-body"),
  modalClose: document.getElementById("modal-close"),
};

/* -------------------------------------------------------
   State
   ------------------------------------------------------- */
const state = {
  search: "",
  city: "",
  minPrice: "",
  maxPrice: "",
  minRating: "",
  orderBy: "",
  pageSize: 12,
  page: 1, // 1-indexed
  totalCount: 0,
  requestToken: 0, // guards against out-of-order responses
};

/* -------------------------------------------------------
   Init
   ------------------------------------------------------- */
function init() {
  renderCityChips();
  bindEvents();
  loadHotels();
}

function renderCityChips() {
  els.cityRail.innerHTML = "";
  CITIES.forEach((city) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "city-chip";
    chip.textContent = city;
    chip.setAttribute("aria-pressed", "false");
    chip.addEventListener("click", () => toggleCity(city, chip));
    els.cityRail.appendChild(chip);
  });
}

function toggleCity(city, chipEl) {
  const wasActive = state.city === city;
  document.querySelectorAll(".city-chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
  state.city = wasActive ? "" : city;
  if (!wasActive) chipEl.setAttribute("aria-pressed", "true");
  state.page = 1;
  loadHotels();
}

function bindEvents() {
  els.form.addEventListener("submit", (e) => {
    e.preventDefault();
    state.search = els.searchInput.value.trim();
    state.page = 1;
    loadHotels();
  });

  // Debounced live search as the user types
  let debounceTimer;
  els.searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      state.search = els.searchInput.value.trim();
      state.page = 1;
      loadHotels();
    }, 400);
  });

  [els.minPrice, els.maxPrice].forEach((input) => {
    input.addEventListener("change", () => {
      state.minPrice = els.minPrice.value;
      state.maxPrice = els.maxPrice.value;
      state.page = 1;
      loadHotels();
    });
  });

  els.minRating.addEventListener("change", () => {
    state.minRating = els.minRating.value;
    state.page = 1;
    loadHotels();
  });

  els.sortSelect.addEventListener("change", () => {
    state.orderBy = els.sortSelect.value;
    state.page = 1;
    loadHotels();
  });

  els.pageSize.addEventListener("change", () => {
    state.pageSize = Number(els.pageSize.value);
    state.page = 1;
    loadHotels();
  });

  els.clearBtn.addEventListener("click", clearFilters);

  els.modalClose.addEventListener("click", closeModal);
  els.modalBackdrop.addEventListener("click", (e) => {
    if (e.target === els.modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !els.modalBackdrop.hidden) closeModal();
  });
}

function clearFilters() {
  state.search = "";
  state.city = "";
  state.minPrice = "";
  state.maxPrice = "";
  state.minRating = "";
  state.orderBy = "";
  state.page = 1;

  els.searchInput.value = "";
  els.minPrice.value = "";
  els.maxPrice.value = "";
  els.minRating.value = "";
  els.sortSelect.value = "";
  document.querySelectorAll(".city-chip").forEach((c) => c.setAttribute("aria-pressed", "false"));

  loadHotels();
}

/* -------------------------------------------------------
   Data loading
   ------------------------------------------------------- */
async function loadHotels() {
  const myToken = ++state.requestToken;
  showSkeletons();
  hideStatus();

  const skip = (state.page - 1) * state.pageSize;

  const filters = {
    search: state.search || undefined,
    location: state.city || undefined,
    min_price: state.minPrice || undefined,
    max_price: state.maxPrice || undefined,
    min_rating: state.minRating || undefined,
    order_by: state.orderBy || undefined,
    limit: state.pageSize,
    skip,
  };

  try {
    const payload = await fetchHotels(filters);
    if (myToken !== state.requestToken) return; // a newer request has since started

    const hotels = payload.data || [];
    state.totalCount = typeof payload.count === "number" ? payload.count : hotels.length;

    renderResultsHeading(hotels.length);
    renderActiveFilters();

    if (hotels.length === 0) {
      renderEmptyState();
    } else {
      renderHotelGrid(hotels);
    }
    renderPagination();
  } catch (err) {
    if (myToken !== state.requestToken) return;
    showStatus(err.message || "Something went wrong while fetching hotels.");
    els.grid.innerHTML = "";
    els.pagination.innerHTML = "";
  }
}

/* -------------------------------------------------------
   Rendering: heading / active filter summary
   ------------------------------------------------------- */
function renderResultsHeading(returnedCount) {
  if (state.totalCount === 0) {
    els.heading.textContent = "No stays found";
    return;
  }
  const start = (state.page - 1) * state.pageSize + 1;
  const end = start + returnedCount - 1;
  els.heading.textContent = `Showing ${start}–${end} of ${state.totalCount} stays`;
}

function renderActiveFilters() {
  const bits = [];
  if (state.search) bits.push(`“${state.search}”`);
  if (state.city) bits.push(state.city);
  if (state.minPrice || state.maxPrice) {
    bits.push(`₹${state.minPrice || "0"}–${state.maxPrice || "∞"}`);
  }
  if (state.minRating) bits.push(`${state.minRating}★ and up`);
  if (state.orderBy) {
    const labelMap = {
      "-rating": "rating ↓", rating: "rating ↑",
      price: "price ↑", "-price": "price ↓", name: "name A–Z",
    };
    bits.push(`sorted by ${labelMap[state.orderBy] || state.orderBy}`);
  }
  els.activeFilters.textContent = bits.length ? bits.join(" · ") : "";
}

/* -------------------------------------------------------
   Rendering: grid states
   ------------------------------------------------------- */
function showSkeletons() {
  const count = Math.min(state.pageSize, 9);
  els.grid.innerHTML = Array.from({ length: count })
    .map(
      () => `
      <div class="skeleton-card">
        <div class="skeleton-photo"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line short"></div>
      </div>`
    )
    .join("");
  els.pagination.innerHTML = "";
}

function renderEmptyState() {
  els.grid.innerHTML = `
    <div class="empty-state">
      <h3>Nothing matches yet</h3>
      <p>Try widening your price range, clearing the rating filter, or searching a different city.</p>
    </div>`;
}

function renderHotelGrid(hotels) {
  els.grid.innerHTML = hotels.map(hotelCardHTML).join("");

  els.grid.querySelectorAll("[data-hotel-id]").forEach((card) => {
    card.addEventListener("click", () => openModal(findHotelInLastBatch(card.dataset.hotelId, hotels)));
  });
}

function findHotelInLastBatch(id, hotels) {
  return hotels.find((h) => String(h.id) === String(id));
}

function hotelCardHTML(hotel) {
  const price = formatPrice(hotel.price);
  const rating = Number(hotel.rating).toFixed(1);
  return `
    <article class="hotel-card" data-hotel-id="${hotel.id}" tabindex="0" role="button"
              aria-label="View details for ${escapeHTML(hotel.name)}">
      <div class="card-photo-wrap">
        <img src="${hotel.thumbnail}" alt="${escapeHTML(hotel.name)}" loading="lazy" />
        <span class="price-tag">₹${price}<span aria-hidden="true">/night</span></span>
        <span class="rating-pill"><span class="star">&#9733;</span>${rating}</span>
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHTML(hotel.name)}</h3>
        <p class="card-location">&#128205; ${escapeHTML(hotel.location)}</p>
        <p class="card-desc">${escapeHTML(hotel.description || "")}</p>
        <button type="button" class="card-cta">View details</button>
      </div>
    </article>`;
}

/* -------------------------------------------------------
   Pagination
   ------------------------------------------------------- */
function renderPagination() {
  const totalPages = Math.max(1, Math.ceil(state.totalCount / state.pageSize));
  if (totalPages <= 1) {
    els.pagination.innerHTML = "";
    return;
  }

  const page = state.page;
  const pageNumbers = getPageWindow(page, totalPages);

  let html = `<button class="page-btn" data-page="${page - 1}" ${page === 1 ? "disabled" : ""}>&larr; Prev</button>`;

  pageNumbers.forEach((p) => {
    if (p === "…") {
      html += `<span class="page-ellipsis">&hellip;</span>`;
    } else {
      html += `<button class="page-btn ${p === page ? "active" : ""}" data-page="${p}">${p}</button>`;
    }
  });

  html += `<button class="page-btn" data-page="${page + 1}" ${page === totalPages ? "disabled" : ""}>Next &rarr;</button>`;

  els.pagination.innerHTML = html;

  els.pagination.querySelectorAll("[data-page]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = Number(btn.dataset.page);
      if (target < 1 || target > totalPages || target === state.page) return;
      state.page = target;
      loadHotels();
      document.getElementById("results-region").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
}

function getPageWindow(current, total) {
  const window = [];
  const span = 1;
  const add = (n) => window.push(n);

  add(1);
  if (current - span > 2) add("…");
  for (let p = Math.max(2, current - span); p <= Math.min(total - 1, current + span); p++) add(p);
  if (current + span < total - 1) add("…");
  if (total > 1) add(total);

  return window;
}

/* -------------------------------------------------------
   Modal
   ------------------------------------------------------- */
function openModal(hotel) {
  if (!hotel) return;
  const photos = (hotel.photos && hotel.photos.length ? hotel.photos : [hotel.thumbnail]).slice(0, 5);

  els.modalBody.innerHTML = `
    <div class="modal-gallery">
      ${photos.map((src) => `<img src="${src}" alt="" loading="lazy" />`).join("")}
    </div>
    <div class="modal-content">
      <h2 id="modal-title">${escapeHTML(hotel.name)}</h2>
      <div class="modal-meta">
        <span class="loc">&#128205; ${escapeHTML(hotel.location)}</span>
        <span class="rating">&#9733; ${Number(hotel.rating).toFixed(1)} / 5</span>
        <span class="price">₹${formatPrice(hotel.price)} / night</span>
      </div>
      <p class="modal-desc">${escapeHTML(hotel.description || "No description available.")}</p>
    </div>`;

  els.modalBackdrop.hidden = false;
  document.body.style.overflow = "hidden";
  els.modalClose.focus();
}

function closeModal() {
  els.modalBackdrop.hidden = true;
  document.body.style.overflow = "";
}

/* -------------------------------------------------------
   Status banner (errors)
   ------------------------------------------------------- */
function showStatus(message) {
  els.statusBanner.hidden = false;
  els.statusBanner.textContent = message;
}
function hideStatus() {
  els.statusBanner.hidden = true;
  els.statusBanner.textContent = "";
}

/* -------------------------------------------------------
   Helpers
   ------------------------------------------------------- */
function formatPrice(price) {
  const n = Math.round(Number(price));
  return n.toLocaleString("en-IN");
}

function escapeHTML(str) {
  const div = document.createElement("div");
  div.textContent = str ?? "";
  return div.innerHTML;
}

/* -------------------------------------------------------
   Go
   ------------------------------------------------------- */
init();
