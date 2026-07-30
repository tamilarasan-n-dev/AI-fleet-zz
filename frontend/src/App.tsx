import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./context/AuthContext";
import AppLayout from "./components/layout/AppLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import EquipmentPage from "./pages/EquipmentPage";
import SitesPage from "./pages/SitesPage";
import OperatorsPage from "./pages/OperatorsPage";
import RentalsPage from "./pages/RentalsPage";
import UsagePage from "./pages/UsagePage";
import AnalyticsPage from "./pages/AnalyticsPage";
import AlertsPage from "./pages/AlertsPage";
import QRPage from "./pages/QRPage";
import DemandPage from "./pages/DemandPage";
import AnomalyPage from "./pages/AnomalyPage";
import MaintenancePage from "./pages/MaintenancePage";
import CostPage from "./pages/CostPage";
import RecommendationsPage from "./pages/RecommendationsPage";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/equipment" element={<EquipmentPage />} />
              <Route path="/sites" element={<SitesPage />} />
              <Route path="/operators" element={<OperatorsPage />} />
              <Route path="/rentals" element={<RentalsPage />} />
              <Route path="/usage" element={<UsagePage />} />
              <Route path="/analytics" element={<AnalyticsPage />} />
              <Route path="/alerts" element={<AlertsPage />} />
              <Route path="/qr" element={<QRPage />} />
              <Route path="/demand" element={<DemandPage />} />
              <Route path="/anomalies" element={<AnomalyPage />} />
              <Route path="/maintenance" element={<MaintenancePage />} />
              <Route path="/costs" element={<CostPage />} />
              <Route path="/recommendations" element={<RecommendationsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
