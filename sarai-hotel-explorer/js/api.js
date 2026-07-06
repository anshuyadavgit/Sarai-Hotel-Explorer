/**
 * api.js
 * Thin wrapper around the Hotel Search API.
 * Docs:    https://demohotelsapi.pythonanywhere.com/
 * Base:    https://demohotelsapi.pythonanywhere.com/hotels/
 *
 * Supported query params (per the API playground):
 *   location    - icontains match on location
 *   price       - exact price match
 *   min_price / max_price - price range (gte / lte)
 *   rating      - exact rating match
 *   min_rating / max_rating - rating range (gte / lte)
 *   search      - icontains match on name OR location
 *   limit / skip - pagination (python slice semantics)
 *   order_by    - e.g. "-rating", "price", "name"
 */

const BASE_URL = "https://demohotelsapi.pythonanywhere.com/hotels/";

/**
 * Build a query string from a params object, skipping empty/undefined values.
 * @param {Record<string, string|number|undefined|null>} params
 */
function buildQuery(params) {
  const usp = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    usp.append(key, value);
  });
  const qs = usp.toString();
  return qs ? `?${qs}` : "";
}

/**
 * Fetch hotels from the API with optional filters/sorting/pagination.
 * @param {object} filters
 * @returns {Promise<{status:number, count:number, returned:number, message:string, data:Array}>}
 */
export async function fetchHotels(filters = {}) {
  const url = BASE_URL + buildQuery(filters);

  let response;
  try {
    response = await fetch(url);
  } catch (networkErr) {
    throw new Error(
      "Could not reach the Hotel Search API. Check your connection and try again."
    );
  }

  if (!response.ok) {
    throw new Error(`The API responded with status ${response.status}.`);
  }

  const payload = await response.json();

  if (payload.status && payload.status !== 200) {
    throw new Error(payload.message || "The API reported an error.");
  }

  return payload;
}

/**
 * Fetch a single hotel by id — GET /hotels/<id>/
 * @param {number|string} id
 */
export async function fetchHotelById(id) {
  const response = await fetch(`${BASE_URL}${id}/`);
  if (!response.ok) {
    throw new Error(`Could not load hotel #${id} (status ${response.status}).`);
  }
  const payload = await response.json();
  // Some deployments of this API return {data: {...}}, others return the object directly.
  return payload.data ?? payload;
}
