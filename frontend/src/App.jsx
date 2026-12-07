import { Route, Routes } from "react-router-dom";
import AppShell from "./components/layout/AppShell.jsx";
import AiPlanner from "./pages/AiPlanner.jsx";
import BudgetPlanner from "./pages/BudgetPlanner.jsx";
import ExplorePlaces from "./pages/ExplorePlaces.jsx";
import Flights from "./pages/Flights.jsx";
import Hotels from "./pages/Hotels.jsx";
import Landing from "./pages/Landing.jsx";
import TripPlanner from "./pages/TripPlanner.jsx";
import Weather from "./pages/Weather.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route element={<AppShell />}>
        <Route path="/planner" element={<TripPlanner />} />
        <Route path="/ai-planner" element={<AiPlanner />} />
        <Route path="/flights" element={<Flights />} />
        <Route path="/hotels" element={<Hotels />} />
        <Route path="/explore" element={<ExplorePlaces />} />
        <Route path="/weather" element={<Weather />} />
        <Route path="/budget" element={<BudgetPlanner />} />
      </Route>
    </Routes>
  );
}
