import { Route, Routes } from "react-router-dom";
import HomePage from "@/pages/Home";
import MarketplacePage from "@/pages/Marketplace";

export default function App() {
  return (
    <Routes>
      <Route path="/marketplace" element={<MarketplacePage />} />
      <Route path="*" element={<HomePage />} />
    </Routes>
  );
}
