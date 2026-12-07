/**
 * Shared destination + preference data used across the workspace pages.
 * Everything here is editorial sample content for the UI prototype.
 */

export const sourceCities = [
  "Mumbai",
  "Delhi",
  "Bengaluru",
  "Hyderabad",
  "Chennai",
  "Kolkata",
  "Pune",
  "Ahmedabad",
];

export const travelPreferences = [
  { id: "culture", label: "Culture", icon: "Landmark" },
  { id: "food", label: "Food & Cafés", icon: "UtensilsCrossed" },
  { id: "nature", label: "Nature", icon: "Trees" },
  { id: "adventure", label: "Adventure", icon: "Mountain" },
  { id: "relaxation", label: "Relaxation", icon: "Waves" },
  { id: "nightlife", label: "Nightlife", icon: "MoonStar" },
  { id: "shopping", label: "Shopping", icon: "ShoppingBag" },
  { id: "family", label: "Family", icon: "Users" },
];

export const travelStyles = [
  {
    id: "budget",
    label: "Budget",
    description: "Hostels, street food, local transport",
    multiplier: 0.7,
  },
  {
    id: "comfort",
    label: "Comfort",
    description: "3–4★ stays, mix of dining",
    multiplier: 1,
  },
  {
    id: "premium",
    label: "Premium",
    description: "4–5★ stays, curated experiences",
    multiplier: 1.6,
  },
];

export const destinations = [
  {
    id: "kyoto",
    city: "Kyoto",
    country: "Japan",
    image:
      "https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1400&q=80",
    tagline: "Temple gardens, tea houses and lantern-lit lanes.",
    bestSeason: "Mar – May",
    bestSeasonShort: "Spring",
    dailyBudget: 9800,
    rating: 4.8,
    climate: { high: 23, low: 14, humidity: 58 },
    flight: { hours: 9.2, baseFare: 42000 },
    interests: ["culture", "food", "nature"],
    highlights: [
      "Fushimi Inari at sunrise",
      "Arashiyama bamboo grove",
      "Nishiki market food walk",
    ],
  },
  {
    id: "lisbon",
    city: "Lisbon",
    country: "Portugal",
    image:
      "https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1400&q=80",
    tagline: "Tiled façades, hilltop miradouros and Atlantic light.",
    bestSeason: "Apr – Jun",
    bestSeasonShort: "Late spring",
    dailyBudget: 7600,
    rating: 4.7,
    climate: { high: 26, low: 17, humidity: 61 },
    flight: { hours: 11.4, baseFare: 51000 },
    interests: ["culture", "food", "nightlife"],
    highlights: [
      "Tram 28 through Alfama",
      "Belém custard tarts",
      "Sunset at Senhora do Monte",
    ],
  },
  {
    id: "reykjavik",
    city: "Reykjavík",
    country: "Iceland",
    image:
      "https://images.unsplash.com/photo-1504893524553-b855bce32c67?auto=format&fit=crop&w=1400&q=80",
    tagline: "Waterfalls, black sand and northern-light skies.",
    bestSeason: "Sep – Mar",
    bestSeasonShort: "Aurora season",
    dailyBudget: 12400,
    rating: 4.9,
    climate: { high: 8, low: 2, humidity: 74 },
    flight: { hours: 12.5, baseFare: 58000 },
    interests: ["nature", "adventure"],
    highlights: [
      "Golden Circle drive",
      "Sky Lagoon geothermal soak",
      "Aurora hunt from Þingvellir",
    ],
  },
  {
    id: "marrakech",
    city: "Marrakech",
    country: "Morocco",
    image:
      "https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1400&q=80",
    tagline: "Spice souks, courtyard riads and Atlas foothills.",
    bestSeason: "Oct – Mar",
    bestSeasonShort: "Cool season",
    dailyBudget: 5900,
    rating: 4.6,
    climate: { high: 29, low: 16, humidity: 45 },
    flight: { hours: 10.1, baseFare: 47000 },
    interests: ["culture", "shopping", "food"],
    highlights: [
      "Jemaa el-Fnaa at dusk",
      "Majorelle Garden",
      "Day trip to the Atlas Mountains",
    ],
  },
  {
    id: "queenstown",
    city: "Queenstown",
    country: "New Zealand",
    image:
      "https://images.unsplash.com/photo-1507699622108-4be3abd695ad?auto=format&fit=crop&w=1400&q=80",
    tagline: "Alpine lakes, adrenaline sports and long trails.",
    bestSeason: "Nov – Mar",
    bestSeasonShort: "Southern summer",
    dailyBudget: 11200,
    rating: 4.8,
    climate: { high: 21, low: 9, humidity: 66 },
    flight: { hours: 16.5, baseFare: 72000 },
    interests: ["adventure", "nature"],
    highlights: [
      "Milford Sound cruise",
      "Skyline Gondola luge",
      "Lake Wakatipu trail ride",
    ],
  },
  {
    id: "bali",
    city: "Bali",
    country: "Indonesia",
    image:
      "https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1400&q=80",
    tagline: "Rice terraces, reef dives and slow beach days.",
    bestSeason: "Apr – Oct",
    bestSeasonShort: "Dry season",
    dailyBudget: 5200,
    rating: 4.6,
    climate: { high: 30, low: 24, humidity: 79 },
    flight: { hours: 7.4, baseFare: 31000 },
    interests: ["nature", "relaxation", "food"],
    highlights: [
      "Tegallalang rice terraces",
      "Uluwatu temple sunset",
      "Nusa Penida day boat",
    ],
  },
  {
    id: "rome",
    city: "Rome",
    country: "Italy",
    image:
      "https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1400&q=80",
    tagline: "Ruins, piazzas and long lunches with espresso.",
    bestSeason: "Apr – May",
    bestSeasonShort: "Spring",
    dailyBudget: 8900,
    rating: 4.7,
    climate: { high: 25, low: 15, humidity: 57 },
    flight: { hours: 10.8, baseFare: 49000 },
    interests: ["culture", "food", "shopping"],
    highlights: [
      "Colosseum & Roman Forum",
      "Trastevere evening walk",
      "Vatican Museums early entry",
    ],
  },
  {
    id: "vancouver",
    city: "Vancouver",
    country: "Canada",
    image:
      "https://images.unsplash.com/photo-1559511260-66a654ae982a?auto=format&fit=crop&w=1400&q=80",
    tagline: "Coastal rainforest, harbour views and mountain air.",
    bestSeason: "Jun – Sep",
    bestSeasonShort: "Summer",
    dailyBudget: 13100,
    rating: 4.6,
    climate: { high: 22, low: 13, humidity: 68 },
    flight: { hours: 15.2, baseFare: 68000 },
    interests: ["nature", "family", "food"],
    highlights: [
      "Stanley Park seawall",
      "Capilano suspension bridge",
      "Granville Island market",
    ],
  },
  {
    id: "delhi",
    city: "Delhi",
    country: "India",
    image:
      "https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=1400&q=80",
    tagline: "Historic forts, bustling bazaars and street food.",
    bestSeason: "Oct – Mar",
    bestSeasonShort: "Winter",
    dailyBudget: 4500,
    rating: 4.7,
    climate: { high: 32, low: 18, humidity: 50 },
    flight: { hours: 2.5, baseFare: 4500 },
    interests: ["culture", "food", "shopping"],
    highlights: [
      "Red Fort & Chandni Chowk",
      "Qutub Minar complex",
      "Humayun's Tomb gardens",
    ],
  },
  {
    id: "goa",
    city: "Goa",
    country: "India",
    image:
      "https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=1400&q=80",
    tagline: "Golden beaches, Portuguese architecture and sunsets.",
    bestSeason: "Nov – Mar",
    bestSeasonShort: "Peak season",
    dailyBudget: 4200,
    rating: 4.8,
    climate: { high: 32, low: 22, humidity: 72 },
    flight: { hours: 1.5, baseFare: 3800 },
    interests: ["relaxation", "nature", "nightlife"],
    highlights: [
      "Palolem & Agonda beaches",
      "Old Goa historic churches",
      "Dudhsagar water falls tour",
    ],
  },
  {
    id: "jaipur",
    city: "Jaipur",
    country: "India",
    image:
      "https://images.unsplash.com/photo-1603288940300-4b82d305607c?auto=format&fit=crop&w=1400&q=80",
    tagline: "The Pink City of palaces, hill forts and royal heritage.",
    bestSeason: "Oct – Mar",
    bestSeasonShort: "Winter",
    dailyBudget: 4000,
    rating: 4.8,
    climate: { high: 31, low: 16, humidity: 45 },
    flight: { hours: 2.0, baseFare: 4100 },
    interests: ["culture", "shopping", "food"],
    highlights: [
      "Amber Palace & Fort",
      "Hawa Mahal facade",
      "City Palace and Jantar Mantar",
    ],
  },
  {
    id: "mumbai",
    city: "Mumbai",
    country: "India",
    image:
      "https://images.unsplash.com/photo-1570168007204-dfb528c6958f?auto=format&fit=crop&w=1400&q=80",
    tagline: "Marine Drive sunsets, heritage arches and coastal energy.",
    bestSeason: "Nov – Feb",
    bestSeasonShort: "Winter",
    dailyBudget: 4800,
    rating: 4.7,
    climate: { high: 33, low: 24, humidity: 70 },
    flight: { hours: 2.0, baseFare: 4200 },
    interests: ["food", "culture", "nightlife"],
    highlights: [
      "Gateway of India",
      "Marine Drive promenade",
      "Colaba art & café walks",
    ],
  },
  {
    id: "bangalore",
    city: "Bangalore",
    country: "India",
    image:
      "https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1400&q=80",
    tagline: "Garden city parks, craft breweries and tech culture.",
    bestSeason: "Sep – Mar",
    bestSeasonShort: "Pleasant",
    dailyBudget: 4200,
    rating: 4.6,
    climate: { high: 28, low: 17, humidity: 60 },
    flight: { hours: 1.5, baseFare: 3600 },
    interests: ["food", "nature", "nightlife"],
    highlights: [
      "Lalbagh Botanical Garden",
      "Bangalore Palace",
      "Indiranagar cafés and food",
    ],
  },
];

export function getDestination(id) {
  if (!id) return destinations[0];
  const target = String(id).toLowerCase();
  return (
    destinations.find(
      (item) => item.id.toLowerCase() === target || item.city.toLowerCase() === target
    ) || destinations[0]
  );
}

export function getDestinationByName(city) {
  if (!city) return destinations[0];
  const target = String(city).toLowerCase();
  return (
    destinations.find(
      (item) => item.city.toLowerCase() === target || item.id.toLowerCase() === target
    ) || destinations[0]
  );
}

export function preferenceLabel(id) {
  const found = travelPreferences.find((item) => item.id === id);
  return found ? found.label : id;
}
