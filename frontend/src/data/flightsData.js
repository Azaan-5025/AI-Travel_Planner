import rawFlightsDataset from "./flights.json" with { type: "json" };

/**
 * Normalizes city names for robust comparisons, handling aliases like
 * Bengaluru and Bangalore.
 */
export function normalizeCity(city) {
  if (!city) return "";
  const trimmed = String(city).trim().toLowerCase();
  if (trimmed === "bengaluru" || trimmed === "bangalore") {
    return "bangalore";
  }
  return trimmed;
}

/**
 * Checks whether origin and destination refer to the same city.
 */
export function isSameCity(cityA, cityB) {
  if (!cityA || !cityB) return false;
  return normalizeCity(cityA) === normalizeCity(cityB);
}

/**
 * Helper to get a sensible alternative destination id when source conflicts.
 */
export function getAlternativeDestination(currentSource, allDestinations = []) {
  const normSource = normalizeCity(currentSource);
  if (normSource === "mumbai") {
    const delhi = allDestinations.find((d) => normalizeCity(d.city) === "delhi");
    if (delhi) return delhi.id;
  }
  if (normSource === "delhi") {
    const mumbai = allDestinations.find((d) => normalizeCity(d.city) === "mumbai");
    if (mumbai) return mumbai.id;
  }
  const alt = allDestinations.find((d) => normalizeCity(d.city) !== normSource);
  return alt ? alt.id : "delhi";
}

/**
 * Helper to get a sensible alternative source city when destination conflicts.
 */
export function getAlternativeSource(destCity, allSourceCities = []) {
  const normDest = normalizeCity(destCity);
  if (normDest === "mumbai") {
    const delhi = allSourceCities.find((c) => normalizeCity(c) === "delhi");
    if (delhi) return delhi;
  }
  if (normDest === "delhi") {
    const mumbai = allSourceCities.find((c) => normalizeCity(c) === "mumbai");
    if (mumbai) return mumbai;
  }
  const alt = allSourceCities.find((c) => normalizeCity(c) !== normDest);
  return alt || (normDest === "mumbai" ? "Delhi" : "Mumbai");
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatClock(totalMinutes) {
  const dayShift = Math.floor(totalMinutes / (60 * 24));
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${pad(hour)}:${pad(minute)}${dayShift ? ` +${dayShift}` : ""}`;
}

function formatDurationFromHours(hoursFloat) {
  const total = Math.round(hoursFloat * 60);
  return `${Math.floor(total / 60)}h ${pad(total % 60)}m`;
}

function calculateFlightDuration(depIso, arrIso) {
  try {
    const dep = new Date(depIso);
    const arr = new Date(arrIso);
    const diffMs = arr.getTime() - dep.getTime();
    if (!isNaN(diffMs) && diffMs > 0) {
      const totalMinutes = Math.round(diffMs / (1000 * 60));
      const hours = Math.floor(totalMinutes / 60);
      const minutes = totalMinutes % 60;
      return {
        hoursFloat: totalMinutes / 60,
        formatted: `${hours}h ${pad(minutes)}m`,
      };
    }
  } catch {
    // fallback
  }
  return { hoursFloat: 2.0, formatted: "2h 00m" };
}

function formatTimeFromIso(isoString) {
  try {
    const parts = isoString.split("T");
    if (parts.length === 2) {
      const timeParts = parts[1].split(":");
      return `${timeParts[0]}:${timeParts[1]}`;
    }
  } catch {
    // fallback
  }
  return "12:00";
}

function getAirlineFlightCode(airline, flightId) {
  const prefixMap = {
    IndiGo: "6E",
    "Air India": "AI",
    SpiceJet: "SG",
    "Go First": "G8",
    Vistara: "UK",
  };
  const prefix = prefixMap[airline] || "6E";
  const num = flightId.replace(/\D/g, "");
  return `${prefix} ${2000 + parseInt(num || "1", 10)}`;
}

const INTERNATIONAL_TEMPLATES = [
  {
    id: "saver",
    airline: "IndiGo",
    code: "6E 2143",
    departHour: 6,
    departMin: 15,
    stops: 0,
    extraHours: 0,
    fareFactor: 0.86,
    tag: "Lowest fare",
    cabin: "Economy",
    baggage: "7 kg cabin",
  },
  {
    id: "quick",
    airline: "Emirates",
    code: "EK 507",
    departHour: 9,
    departMin: 40,
    stops: 0,
    extraHours: -0.4,
    fareFactor: 1.08,
    tag: "Fastest",
    cabin: "Economy",
    baggage: "7 kg + 25 kg",
  },
  {
    id: "one-stop",
    airline: "Qatar Airways",
    code: "QR 579",
    departHour: 13,
    departMin: 5,
    stops: 1,
    extraHours: 4.2,
    fareFactor: 0.95,
    tag: "Good value",
    cabin: "Economy",
    baggage: "7 kg + 30 kg",
  },
  {
    id: "evening",
    airline: "Air India",
    code: "AI 138",
    departHour: 19,
    departMin: 25,
    stops: 0,
    extraHours: 0.6,
    fareFactor: 0.92,
    tag: "Evening departure",
    cabin: "Economy",
    baggage: "8 kg + 25 kg",
  },
  {
    id: "premium",
    airline: "Singapore Airlines",
    code: "SQ 423",
    departHour: 23,
    departMin: 55,
    stops: 1,
    extraHours: 2.1,
    fareFactor: 1.34,
    tag: "Most comfortable",
    cabin: "Premium economy",
    baggage: "2 × 23 kg",
  },
];

/**
 * Filter and build flight options for a selected source and destination.
 * 
 * Rules:
 * 1. Returns [] if source and destination are the same city.
 * 2. Searches flights.json dataset for matching (from, to) routes.
 * 3. Returns dataset-grounded flights if found.
 * 4. If destination is domestic (India) and route is NOT in flights.json, returns [].
 * 5. If destination is international, returns international templates.
 */
export function getFlightsForRoute(sourceCity, destination) {
  if (!sourceCity || !destination) return [];
  const destCity = destination.city;

  // Never allow or display flights between the same city
  if (isSameCity(sourceCity, destCity)) {
    return [];
  }

  const normSource = normalizeCity(sourceCity);
  const normDest = normalizeCity(destCity);

  // Search real dataset records from flights.json
  const datasetMatches = rawFlightsDataset.filter(
    (item) =>
      normalizeCity(item.from) === normSource &&
      normalizeCity(item.to) === normDest
  );

  if (datasetMatches.length > 0) {
    return datasetMatches.map((item) => {
      const durationInfo = calculateFlightDuration(item.departure_time, item.arrival_time);
      const departTime = formatTimeFromIso(item.departure_time);
      const arriveTime = formatTimeFromIso(item.arrival_time);
      return {
        id: item.flight_id,
        airline: item.airline,
        code: getAirlineFlightCode(item.airline, item.flight_id),
        route: `${sourceCity} → ${destCity}`,
        departTime,
        arriveTime,
        duration: durationInfo.formatted,
        durationHours: durationInfo.hoursFloat,
        stops: 0,
        stopsLabel: "Non-stop",
        cabin: "Economy",
        baggage: "15 kg check-in + 7 kg cabin",
        tag: "Dataset flight",
        price: item.price,
        isDatasetFlight: true,
      };
    });
  }

  // If destination is in India and not in flights.json:
  // Requirement 8: Return [] so "No sample flights available for this route." is displayed.
  if (destination.country === "India") {
    return [];
  }

  // International destination template
  const baseFare = destination.flight ? destination.flight.baseFare : 45000;
  const baseHours = destination.flight ? destination.flight.hours : 8.0;

  return INTERNATIONAL_TEMPLATES.map((template) => {
    const durationHours = baseHours + template.extraHours;
    const departure = template.departHour * 60 + template.departMin;
    const arrival = departure + Math.round(durationHours * 60);

    return {
      id: `${destination.id}-${template.id}`,
      airline: template.airline,
      code: template.code,
      route: `${sourceCity} → ${destCity}`,
      departTime: formatClock(departure),
      arriveTime: formatClock(arrival),
      duration: formatDurationFromHours(durationHours),
      durationHours,
      stopsLabel: template.stops === 0 ? "Non-stop" : `${template.stops} stop`,
      stops: template.stops,
      cabin: template.cabin,
      baggage: template.baggage,
      tag: template.tag,
      price: Math.round((baseFare * template.fareFactor) / 100) * 100,
      isDatasetFlight: false,
    };
  });
}

/**
 * Builds 7-day fare trend data for price chart based on selected route options.
 */
export function buildFareTrendForRoute(destination, flightOptions = [], isSameCityFlag = false) {
  if (isSameCityFlag || !flightOptions || flightOptions.length === 0) {
    return [];
  }

  const basePrice = Math.min(...flightOptions.map((f) => f.price));
  const factors = [1.12, 1.06, 0.97, 0.94, 1.01, 1.09, 1.16];
  const days = ["Thu", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed"];

  return factors.map((factor, index) => ({
    day: days[index],
    fare: Math.round((basePrice * factor) / 100) * 100,
  }));
}

export { rawFlightsDataset };
