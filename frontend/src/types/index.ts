export interface User {
  id: number;
  email: string;
  username: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at?: string;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Equipment {
  id: number;
  equipment_id: string;
  equipment_type: string;
  serial_number: string;
  manufacturer: string;
  model?: string;
  year?: number;
  status: string;
  condition: string;
  current_site_id?: number;
  current_operator_id?: number;
  engine_hours: number;
  fuel_capacity: number;
  current_fuel_level: number;
  daily_rental_cost: number;
  hourly_rental_cost: number;
  last_maintenance_date?: string;
  next_maintenance_due?: string;
  qr_code?: string;
  gps_latitude?: number;
  gps_longitude?: number;
  is_active: boolean;
  created_at?: string;
  site_name?: string;
  operator_name?: string;
}

export interface EquipmentStats {
  total: number;
  available: number;
  rented: number;
  maintenance: number;
  overdue: number;
  idle: number;
}

export interface Site {
  id: number;
  site_id: string;
  name: string;
  site_type: string;
  location?: string;
  city?: string;
  state?: string;
  manager_name?: string;
  capacity: number;
  equipment_count?: number;
  is_active: boolean;
}

export interface Operator {
  id: number;
  operator_id: string;
  full_name: string;
  email?: string;
  phone?: string;
  specialization: string;
  experience_years: number;
  rating: number;
  productivity_score: number;
  total_hours_operated: number;
  is_available: boolean;
  is_active: boolean;
}

export interface Rental {
  id: number;
  rental_id: string;
  equipment_id: number;
  site_id: number;
  operator_id?: number;
  check_in_date: string;
  expected_return_date: string;
  actual_return_date?: string;
  status: string;
  rental_days: number;
  daily_rate: number;
  total_cost: number;
  extension_count: number;
  late_fee: number;
  equipment_name?: string;
  site_name?: string;
  operator_name?: string;
}

export interface Alert {
  id: number;
  equipment_id?: number;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  recommendation?: string;
  is_read: boolean;
  is_resolved: boolean;
  escalation_level: number;
  confidence_score?: number;
  created_at?: string;
  equipment_name?: string;
}

export interface AlertStats {
  total: number;
  critical: number;
  high: number;
  medium: number;
  info: number;
  unresolved: number;
}

export interface UsageSummary {
  total_runtime_hours: number;
  total_idle_hours: number;
  total_fuel_consumed: number;
  avg_utilization: number;
  avg_fuel_efficiency: number;
  total_downtime: number;
  total_operating_cycles: number;
  avg_productivity: number;
}

export interface DashboardSummary {
  fleet: EquipmentStats;
  usage_30d: {
    total_runtime_hours: number;
    total_idle_hours: number;
    total_fuel_consumed: number;
    avg_utilization: number;
  };
  rentals: {
    active: number;
    revenue_30d: number;
  };
}

export interface Anomaly {
  equipment_id: string;
  equipment_type: string;
  severity: string;
  anomalies: {
    type: string;
    message: string;
    deviation?: number;
    idle_cost_estimate?: number;
  }[];
  baseline: {
    mean_runtime: number;
    mean_idle: number;
    mean_fuel: number;
  };
}

export interface DemandForecast {
  site_id: string;
  site_name: string;
  equipment_type: string;
  predicted_demand: number;
  current_available: number;
  gap: number;
  demand_level: string;
  confidence: number;
  recommendation: string;
}

export interface MaintenanceRisk {
  equipment_id: string;
  equipment_type: string;
  risk_percent: number;
  severity: string;
  hours_since_service: number;
  maintenance_interval: number;
  remaining_hours: number;
  fuel_trend: string;
  recommendation: string;
}

export interface Recommendation {
  priority: string;
  category: string;
  title: string;
  description: string;
  reason: string;
  action: string;
  confidence: number;
  estimated_savings?: number;
  estimated_penalty?: number;
}
