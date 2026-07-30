import api from "./client";
import type {
  AuthToken,
  Equipment,
  EquipmentStats,
  Site,
  Operator,
  Rental,
  Alert,
  AlertStats,
  UsageSummary,
  DashboardSummary,
} from "../types";

export const authApi = {
  login: (username: string, password: string) =>
    api.post<AuthToken>("/api/auth/login", { username, password }),
  register: (data: { email: string; username: string; password: string; full_name: string; role: string }) =>
    api.post<AuthToken>("/api/auth/register", data),
  me: () => api.get("/api/auth/me"),
};

export const equipmentApi = {
  list: (params?: { status?: string; equipment_type?: string; site_id?: number }) =>
    api.get<Equipment[]>("/api/equipment/", { params }),
  get: (id: number) => api.get<Equipment>(`/api/equipment/${id}`),
  stats: () => api.get<EquipmentStats>("/api/equipment/stats"),
  create: (data: Partial<Equipment>) => api.post<Equipment>("/api/equipment/", data),
  update: (id: number, data: Partial<Equipment>) => api.put<Equipment>(`/api/equipment/${id}`, data),
  generateQR: (id: number) => api.get(`/api/equipment/${id}/qr`),
};

export const siteApi = {
  list: () => api.get<Site[]>("/api/sites/"),
  get: (id: number) => api.get<Site>(`/api/sites/${id}`),
  create: (data: any) => api.post<Site>("/api/sites/", data),
};

export const operatorApi = {
  list: () => api.get<Operator[]>("/api/operators/"),
  get: (id: number) => api.get<Operator>(`/api/operators/${id}`),
  create: (data: any) => api.post<Operator>("/api/operators/", data),
};

export const rentalApi = {
  list: (params?: { status?: string }) => api.get<Rental[]>("/api/rentals/", { params }),
  create: (data: any) => api.post<Rental>("/api/rentals/", data),
  return: (id: number, data: any) => api.post<Rental>(`/api/rentals/${id}/return`, data),
  extend: (id: number, data: any) => api.post<Rental>(`/api/rentals/${id}/extend`, data),
  overdue: () => api.get<Rental[]>("/api/rentals/overdue"),
  upcomingReturns: (days?: number) => api.get<Rental[]>("/api/rentals/upcoming-returns", { params: { days } }),
};

export const usageApi = {
  list: (params?: { equipment_id?: number; days?: number }) =>
    api.get("/api/usage/", { params }),
  summary: (params?: { equipment_id?: number; days?: number }) =>
    api.get<UsageSummary>("/api/usage/summary", { params }),
  utilization: (equipmentId: number, days?: number) =>
    api.get(`/api/usage/equipment/${equipmentId}/utilization`, { params: { days } }),
  topUtilized: (limit?: number) => api.get("/api/usage/top-utilized", { params: { limit } }),
  leastUtilized: (limit?: number) => api.get("/api/usage/least-utilized", { params: { limit } }),
  create: (data: any) => api.post("/api/usage/", data),
};

export const alertApi = {
  list: (params?: { severity?: string; unresolved_only?: boolean }) =>
    api.get<Alert[]>("/api/alerts/", { params }),
  stats: () => api.get<AlertStats>("/api/alerts/stats"),
  resolve: (id: number) => api.post(`/api/alerts/${id}/resolve`),
  markRead: (id: number) => api.post(`/api/alerts/${id}/read`),
};

export const analyticsApi = {
  dashboardSummary: () => api.get<DashboardSummary>("/api/analytics/dashboard-summary"),
  utilizationByType: (days?: number) => api.get("/api/analytics/utilization-by-type", { params: { days } }),
  utilizationBySite: (days?: number) => api.get("/api/analytics/utilization-by-site", { params: { days } }),
  fuelAnalysis: (days?: number) => api.get("/api/analytics/fuel-analysis", { params: { days } }),
  rentalCostAnalysis: () => api.get("/api/analytics/rental-cost-analysis"),
  dailyUsageTrend: (days?: number) => api.get("/api/analytics/daily-usage-trend", { params: { days } }),
};

export const mlApi = {
  anomalies: () => api.get("/api/ml/anomalies"),
  demandForecast: (days?: number) => api.get("/api/ml/demand-forecast", { params: { days } }),
  maintenanceRisk: () => api.get("/api/ml/maintenance-risk"),
  recommendations: () => api.get("/api/ml/recommendations"),
};

export const qrApi = {
  scan: (equipmentCode: string) => api.post("/api/qr/scan", null, { params: { equipment_code: equipmentCode } }),
  checkIn: (data: any) => api.post("/api/qr/check-in", data),
  checkOut: (data: any) => api.post("/api/qr/check-out", data),
};
