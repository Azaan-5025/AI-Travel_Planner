import rawHotelsDataset from "./hotels.json" with { type: "json" };
import { getFlightsForRoute, buildFareTrendForRoute } from "./flightsData.js";

/**
 * Sample/illustrative data for the frontend prototype only.
 * No live flight, hotel or weather provider is connected at this stage.
 * Prices are shown in INR and are approximate editorial figures.
 */

const FLIGHT_TEMPLATES = [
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

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatClock(totalMinutes) {
  // Airline-style "+1" marker when the arrival crosses midnight
  const dayShift = Math.floor(totalMinutes / (60 * 24));
  const hour = Math.floor(totalMinutes / 60) % 24;
  const minute = totalMinutes % 60;
  return `${pad(hour)}:${pad(minute)}${dayShift ? ` +${dayShift}` : ""}`;
}

function formatDuration(hoursFloat) {
  const total = Math.round(hoursFloat * 60);
  return `${Math.floor(total / 60)}h ${pad(total % 60)}m`;
}

/** Build flight options for a route (per traveller), matching dataset records. */
export function buildFlightOptions(destination, sourceCity = "Mumbai") {
  return getFlightsForRoute(sourceCity, destination);
}

/** Seven-day fare trend used by the price chart (based on lowest route fare). */
export function buildFareTrend(destination, options = [], isSameCity = false) {
  return buildFareTrendForRoute(destination, options, isSameCity);
}

const HOTEL_IMAGES = [
  "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1611892440504-42a792e24d32?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1445019980597-93fa8acb246c?auto=format&fit=crop&w=1200&q=80",
  "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80",
];

const baseSampleHotels = [
  {
    id: "h1",
    destinationId: "kyoto",
    name: "Machiya Lane House",
    area: "Gion, Kyoto",
    image: HOTEL_IMAGES[0],
    rating: 4.8,
    reviews: 412,
    pricePerNight: 14200,
    style: "premium",
    amenities: ["Breakfast", "Onsen", "Garden view", "Wi-Fi"],
    note: "Traditional townhouse with a private cedar bath.",
  },
  {
    id: "h2",
    destinationId: "kyoto",
    name: "Kamo River Inn",
    area: "Nakagyo, Kyoto",
    image: HOTEL_IMAGES[1],
    rating: 4.5,
    reviews: 968,
    pricePerNight: 8100,
    style: "comfort",
    amenities: ["Breakfast", "Bike hire", "Wi-Fi"],
    note: "Quiet riverside rooms, ten minutes from Kawaramachi.",
  },
  {
    id: "h3",
    destinationId: "lisbon",
    name: "Miradouro House",
    area: "Alfama, Lisbon",
    image: HOTEL_IMAGES[2],
    rating: 4.7,
    reviews: 731,
    pricePerNight: 9600,
    style: "comfort",
    amenities: ["Rooftop", "Breakfast", "Wi-Fi"],
    note: "Terracotta rooftop with a view over the Tagus.",
  },
  {
    id: "h4",
    destinationId: "bali",
    name: "Tegal Rice Villa",
    area: "Ubud, Bali",
    image: HOTEL_IMAGES[3],
    rating: 4.9,
    reviews: 1204,
    pricePerNight: 7400,
    style: "premium",
    amenities: ["Private pool", "Breakfast", "Spa", "Wi-Fi"],
    note: "Villa suites opening onto the rice terraces.",
  },
  {
    id: "h5",
    destinationId: "reykjavik",
    name: "Harbour Light Rooms",
    area: "Old Harbour, Reykjavík",
    image: HOTEL_IMAGES[4],
    rating: 4.6,
    reviews: 289,
    pricePerNight: 11800,
    style: "comfort",
    amenities: ["Breakfast", "Sauna", "Wi-Fi"],
    note: "Compact design rooms two streets from the waterfront.",
  },
  {
    id: "h6",
    destinationId: "marrakech",
    name: "Riad Zitoun Courtyard",
    area: "Medina, Marrakech",
    image: HOTEL_IMAGES[5],
    rating: 4.7,
    reviews: 644,
    pricePerNight: 6200,
    style: "comfort",
    amenities: ["Courtyard", "Breakfast", "Hammam"],
    note: "A restored riad with a plunge pool in the courtyard.",
  },
  {
    id: "h7",
    destinationId: "rome",
    name: "Piazza Serena Suites",
    area: "Trastevere, Rome",
    image: HOTEL_IMAGES[6],
    rating: 4.5,
    reviews: 1512,
    pricePerNight: 10400,
    style: "premium",
    amenities: ["Breakfast", "Terrace", "Wi-Fi"],
    note: "Small suites above a quiet cobbled square.",
  },
  {
    id: "h8",
    destinationId: "queenstown",
    name: "Lakeview Alpine Lodge",
    area: "Kelvin Heights, Queenstown",
    image: HOTEL_IMAGES[7],
    rating: 4.8,
    reviews: 523,
    pricePerNight: 15200,
    style: "premium",
    amenities: ["Lake view", "Fireplace", "Parking", "Wi-Fi"],
    note: "Timber lodge with floor-to-ceiling lake windows.",
  },
];

const appIndianDestinations = ["delhi", "mumbai", "goa", "jaipur", "bangalore"];
const datasetHotels = rawHotelsDataset
  .filter((h) => appIndianDestinations.includes(h.city.toLowerCase()))
  .map((h, index) => ({
    id: h.hotel_id,
    destinationId: h.city.toLowerCase(),
    name: h.name,
    area: `${h.city} Central`,
    image: HOTEL_IMAGES[index % HOTEL_IMAGES.length],
    rating: Number((3.8 + h.stars * 0.22).toFixed(1)),
    reviews: 150 + ((index * 37) % 500),
    pricePerNight: h.price_per_night,
    style: h.stars >= 5 ? "premium" : h.stars >= 3 ? "comfort" : "budget",
    amenities: h.amenities.map((a) => a.charAt(0).toUpperCase() + a.slice(1)),
    note: `${h.stars}★ accommodation in ${h.city} featuring ${h.amenities.join(", ")}.`,
  }));

export const hotels = [
  ...baseSampleHotels,
  ...datasetHotels,
];

export function hotelsFor(destinationId) {
  return hotels.filter((hotel) => hotel.destinationId === destinationId);
}

/** Five-day illustrative forecast built from the destination climate norms. */
export function buildForecast(destination) {
  const wobble = [-1, 1, 0, 2, -2];
  const rain = [10, 25, 5, 45, 15];
  const labels = ["Today", "Tomorrow", "Wed", "Thu", "Fri"];
  const offset = destination.city.length % 5;

  return labels.map((label, index) => ({
    label,
    high: destination.climate.high + wobble[index],
    low: destination.climate.low + wobble[index] - 1,
    rain: rain[(index + offset) % 5],
  }));
}

export const budgetCategories = [
  {
    id: "stay",
    label: "Stay",
    share: 0.34,
    color: "#0E5A54",
    note: "Hotels, hostels and homestays",
  },
  {
    id: "transport",
    label: "Flights & transit",
    share: 0.26,
    color: "#17827A",
    note: "Return airfare, trains, local passes",
  },
  {
    id: "food",
    label: "Food",
    share: 0.18,
    color: "#E9A23B",
    note: "Breakfasts, cafés, dinners",
  },
  {
    id: "activities",
    label: "Activities",
    share: 0.14,
    color: "#C57B4A",
    note: "Tickets, tours, guided walks",
  },
  {
    id: "buffer",
    label: "Buffer",
    share: 0.08,
    color: "#8FA3A9",
    note: "Visa, insurance, surprises",
  },
];

/** Static, clearly-labelled example itinerary for the AI Planner screen. */
export const exampleItinerary = [
  {
    day: 1,
    title: "Land softly in Kyoto",
    summary: "Arrival, a slow walk through Gion and an early dinner.",
    items: [
      { time: "12:40", label: "Arrive KIX · airport express to Kyoto" },
      { time: "15:00", label: "Check in at Machiya Lane House" },
      { time: "17:30", label: "Gion laneways orientation walk" },
      { time: "19:30", label: "Obanzai dinner near Pontocho" },
    ],
  },
  {
    day: 2,
    title: "Temples before the crowds",
    summary: "Early Fushimi Inari, then tea and craft streets.",
    items: [
      { time: "06:30", label: "Fushimi Inari torii hike" },
      { time: "10:30", label: "Uji matcha tasting" },
      { time: "14:00", label: "Nishiki market food crawl" },
      { time: "18:00", label: "Free evening · optional tea ceremony" },
    ],
  },
  {
    day: 3,
    title: "Bamboo and the river",
    summary: "Arashiyama in the morning, riverside calm after lunch.",
    items: [
      { time: "07:30", label: "Arashiyama bamboo grove" },
      { time: "10:00", label: "Tenryū-ji garden" },
      { time: "13:00", label: "Kamo River picnic lunch" },
      { time: "17:00", label: "Sunset at Kiyomizu-dera" },
    ],
  },
];

export const agentPipeline = [
  {
    id: "intake",
    title: "Intake & constraint parsing",
    detail:
      "Reads the trip form (cities, dates, travellers, budget, preferences) and turns it into a structured TripRequest.",
    status: "Frontend ready",
  },
  {
    id: "planner",
    title: "Planner agent",
    detail:
      "LangChain agent that decides which tools to call and in what order, then drafts a day-by-day outline.",
    status: "Planned",
  },
  {
    id: "tools",
    title: "Tool belt",
    detail:
      "Flight search, hotel search, places search, weather and budget tools — each a Python function exposed to the agent.",
    status: "Planned",
  },
  {
    id: "critique",
    title: "Critic & budget check",
    detail:
      "Second pass that checks pacing, travel time and total cost against the stated budget before returning.",
    status: "Planned",
  },
  {
    id: "itinerary",
    title: "Structured itinerary",
    detail:
      "Pydantic-validated response the UI renders as cards, timelines and budget charts.",
    status: "Contract drafted",
  },
];
