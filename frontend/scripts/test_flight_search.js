import assert from "node:assert/strict";
import {
  isSameCity,
  normalizeCity,
  getAlternativeDestination,
  getAlternativeSource,
  getFlightsForRoute,
  buildFareTrendForRoute,
  rawFlightsDataset,
} from "../src/data/flightsData.js";
import { destinations, getDestination, sourceCities } from "../src/data/destinations.js";
import { hotels } from "../src/data/demoData.js";

console.log("=== RUNNING FLIGHT SEARCH UNIT TESTS ===\n");

// 1. Same-city selection detection & normalization
console.log("Test 1: Same-city detection and alias normalization...");
assert.equal(isSameCity("Mumbai", "Mumbai"), true);
assert.equal(isSameCity("mumbai", "MUMBAI"), true);
assert.equal(isSameCity(" Delhi ", "Delhi"), true);
assert.equal(isSameCity("Bangalore", "Bengaluru"), true, "Bangalore and Bengaluru should be recognized as same city");
assert.equal(isSameCity("Bengaluru", "bangalore"), true);
assert.equal(isSameCity("Mumbai", "Delhi"), false);
assert.equal(isSameCity("Mumbai", "Goa"), false);
console.log("✓ Test 1 passed: Same-city detection and aliases correctly identified.");

// 2. Flight search never returns flights for identical origin and destination
console.log("\nTest 2: Never return Mumbai -> Mumbai or any same-city flights...");
const mumbaiDest = getDestination("mumbai");
const flightsSameCity = getFlightsForRoute("Mumbai", mumbaiDest);
assert.deepEqual(flightsSameCity, [], "Same-city flight search must return an empty list");

const delhiDest = getDestination("delhi");
const delhiSameCity = getFlightsForRoute("Delhi", delhiDest);
assert.deepEqual(delhiSameCity, [], "Delhi -> Delhi flight search must return an empty list");

const bangaloreDest = getDestination("bangalore");
const blrSameCity = getFlightsForRoute("Bengaluru", bangaloreDest);
assert.deepEqual(blrSameCity, [], "Bengaluru -> Bangalore flight search must return an empty list");
console.log("✓ Test 2 passed: Same-city flight searches always return zero flights.");

// 3. Valid routes from flights.json
console.log("\nTest 3: Valid routes return actual dataset flights with ground-truth prices...");
// Mumbai -> Goa has FL0024
const goaDest = getDestination("goa");
const mumbaiToGoa = getFlightsForRoute("Mumbai", goaDest);
assert.ok(mumbaiToGoa.length >= 1, "Mumbai -> Goa should have at least 1 flight");
const fl24 = mumbaiToGoa.find((f) => f.id === "FL0024");
assert.ok(fl24, "FL0024 should be returned for Mumbai -> Goa");
assert.equal(fl24.airline, "SpiceJet");
assert.equal(fl24.price, 3304);
assert.equal(fl24.isDatasetFlight, true);
assert.equal(fl24.stops, 0);
assert.equal(fl24.stopsLabel, "Non-stop");

// Bangalore -> Delhi has FL0009 and FL0012
const blrToDelhi = getFlightsForRoute("Bangalore", delhiDest);
assert.equal(blrToDelhi.length, 2, "Bangalore -> Delhi should have 2 flights in flights.json");
const fl9 = blrToDelhi.find((f) => f.id === "FL0009");
const fl12 = blrToDelhi.find((f) => f.id === "FL0012");
assert.ok(fl9 && fl12, "Both FL0009 and FL0012 must be present");
assert.equal(fl9.price, 8603);
assert.equal(fl12.price, 6913);

// Mumbai -> Hyderabad has FL0018
const hydDest = { id: "hyderabad", city: "Hyderabad", country: "India" };
const mumbaiToHyd = getFlightsForRoute("Mumbai", hydDest);
assert.ok(mumbaiToHyd.length >= 1, "Mumbai -> Hyderabad should have at least 1 flight");
assert.equal(mumbaiToHyd[0].id, "FL0018");
assert.equal(mumbaiToHyd[0].airline, "Go First");
assert.equal(mumbaiToHyd[0].price, 2792);
console.log("✓ Test 3 passed: Valid routes return matching flights.json records with exact prices.");

// 4. Unavailable routes in flights.json
console.log("\nTest 4: Unavailable routes return empty array for requirement 8...");
// Mumbai -> Delhi is NOT in flights.json
const mumbaiToDelhi = getFlightsForRoute("Mumbai", delhiDest);
assert.deepEqual(mumbaiToDelhi, [], "Mumbai -> Delhi is not in flights.json and must return empty array");

// Kolkata -> Mumbai is NOT in flights.json
const kolkataToMumbai = getFlightsForRoute("Kolkata", mumbaiDest);
assert.deepEqual(kolkataToMumbai, [], "Kolkata -> Mumbai is not in flights.json and must return empty array");
console.log("✓ Test 4 passed: Unavailable routes return empty array to trigger no-flights message.");

// 5. International routes support
console.log("\nTest 5: International routes return structured sample flights...");
const kyotoDest = getDestination("kyoto");
const mumbaiToKyoto = getFlightsForRoute("Mumbai", kyotoDest);
assert.ok(mumbaiToKyoto.length >= 3, "Kyoto should return international flight options");
assert.equal(mumbaiToKyoto[0].route, "Mumbai → Kyoto");
console.log("✓ Test 5 passed: International destinations return structured options.");

// 6. Alternative city switching logic (Prevention of same-city selection)
console.log("\nTest 6: Auto-switching alternative city to prevent same-city selection...");
// If source is Mumbai and user changes TO to Mumbai, alternative source should be Delhi
const altSourceForMumbai = getAlternativeSource("Mumbai", sourceCities);
assert.notEqual(normalizeCity(altSourceForMumbai), "mumbai");
assert.equal(altSourceForMumbai, "Delhi");

// If dest is Delhi and user changes FROM to Delhi, alternative dest should be Mumbai
const altDestForDelhi = getAlternativeDestination("Delhi", destinations);
const altDestCity = getDestination(altDestForDelhi).city;
assert.notEqual(normalizeCity(altDestCity), "delhi");
assert.equal(altDestForDelhi, "mumbai");

// Default initial state: FROM = Mumbai, TO = Delhi
assert.notEqual(normalizeCity("Mumbai"), normalizeCity("Delhi"));
console.log("✓ Test 6 passed: Auto-prevention helpers correctly resolve alternative non-conflicting cities.");

// 7. Fare trend and route snapshot calculations
console.log("\nTest 7: Fare trend behavior for valid vs unavailable vs same-city routes...");
const validTrend = buildFareTrendForRoute(goaDest, mumbaiToGoa, false);
assert.equal(validTrend.length, 7, "Valid route should have 7 daily fare points");
assert.ok(validTrend[0].fare > 0, "Daily fare must be positive");

const unavailableTrend = buildFareTrendForRoute(delhiDest, [], false);
assert.deepEqual(unavailableTrend, [], "Unavailable route must return empty trend array");

const sameCityTrend = buildFareTrendForRoute(mumbaiDest, [], true);
assert.deepEqual(sameCityTrend, [], "Same city route must return empty trend array");
console.log("✓ Test 7 passed: Fare trend returns 7 points for valid routes and [] for invalid/empty routes.");

// 8. Hotels dataset integration verification
console.log("\nTest 8: Hotel recommendations exist for Indian destinations...");
const delhiHotels = hotels.filter((h) => h.destinationId === "delhi");
const mumbaiHotels = hotels.filter((h) => h.destinationId === "mumbai");
const goaHotels = hotels.filter((h) => h.destinationId === "goa");
const jaipurHotels = hotels.filter((h) => h.destinationId === "jaipur");
const bangaloreHotels = hotels.filter((h) => h.destinationId === "bangalore");

assert.ok(delhiHotels.length >= 4, "Delhi should have hotels populated from dataset");
assert.ok(mumbaiHotels.length >= 4, "Mumbai should have hotels populated from dataset");
assert.ok(goaHotels.length >= 4, "Goa should have hotels populated from dataset");
assert.ok(jaipurHotels.length >= 4, "Jaipur should have hotels populated from dataset");
assert.ok(bangaloreHotels.length >= 4, "Bangalore should have hotels populated from dataset");
console.log("✓ Test 8 passed: Indian cities in hotel recommendations are populated from hotels.json.");

console.log("\n===========================================");
console.log("ALL 8 FLIGHT SEARCH TEST SUITES PASSED! ✓");
console.log("===========================================");

