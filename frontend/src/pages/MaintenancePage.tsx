import { useEffect, useState } from "react";
import { mlApi } from "../api/services";
import type { MaintenanceRisk } from "../types";

export default function MaintenancePage() {
  const [risks, setRisks] = useState<MaintenanceRisk[]>([]);
  const [highRiskCount, setHighRiskCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mlApi.maintenanceRisk().then(({ data }) => {
      setRisks(data.risks || []);
      setHighRiskCount(data.high_risk_count || 0);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  const severityColor = (s: string) => ({ critical: "danger", high: "warning", medium: "info", low: "success" }[s] || "secondary");

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🛠️ Maintenance Intelligence</h2>
        <p className="text-muted">Predictive maintenance risk assessment with engine hour tracking</p>
      </div>

      <div className="kpi-grid mb-4">
        <div className="kpi-card border-danger">
          <div className="kpi-content">
            <span className="kpi-value text-danger">{highRiskCount}</span>
            <span className="kpi-label">High Risk Equipment</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-content">
            <span className="kpi-value">{risks.length}</span>
            <span className="kpi-label">Total Monitored</span>
          </div>
        </div>
      </div>

      <div className="maintenance-grid">
        {risks.slice(0, 30).map((risk, i) => (
          <div key={i} className="card maintenance-card">
            <div className="card-body">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <div>
                  <strong>{risk.equipment_id}</strong>
                  <span className="badge bg-dark ms-2">{risk.equipment_type}</span>
                </div>
                <span className={`badge bg-${severityColor(risk.severity)}`}>{risk.severity}</span>
              </div>

              <div className="risk-bar mb-2">
                <div className="risk-bar-label">Maintenance Risk</div>
                <div className="risk-bar-track">
                  <div
                    className={`risk-bar-fill bg-${severityColor(risk.severity)}`}
                    style={{ width: `${risk.risk_percent}%` }}
                  />
                </div>
                <span className="risk-pct">{risk.risk_percent}%</span>
              </div>

              <div className="maintenance-details">
                <div><small>Hours since service: <strong>{risk.hours_since_service}h</strong></small></div>
                <div><small>Interval: <strong>{risk.maintenance_interval}h</strong></small></div>
                <div><small>Remaining: <strong className={risk.remaining_hours < 100 ? "text-danger" : ""}>{risk.remaining_hours}h</strong></small></div>
                <div><small>Fuel trend: <span className={`badge bg-${risk.fuel_trend === "increasing" ? "danger" : "success"}`}>{risk.fuel_trend}</span></small></div>
              </div>

              <div className="mt-2">
                <small className="text-muted">💡 {risk.recommendation}</small>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
