/**
 * Tiny browser-only store so the Trip Planner draft can be carried across
 * pages without a backend. Replaced by the API/session once it exists.
 */
const KEY = "wayfarer.trip.v1";
const ITINERARY_KEY = "wayfarer.itinerary.v1";

export function saveTrip(trip) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(trip));
  } catch {
    /* private mode — the draft simply stays in page state */
  }
}

export function loadTrip() {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearTrip() {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function saveItinerary(itinerary) {
  try {
    window.localStorage.setItem(ITINERARY_KEY, JSON.stringify(itinerary));
  } catch {
    /* ignore */
  }
}

export function loadItinerary() {
  try {
    const raw = window.localStorage.getItem(ITINERARY_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearItinerary() {
  try {
    window.localStorage.removeItem(ITINERARY_KEY);
  } catch {
    /* ignore */
  }
}
