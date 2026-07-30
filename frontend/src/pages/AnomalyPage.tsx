import { useEffect, useState } from "react";
import { mlApi } from "../api/services";
import type { Anomaly } from "../types";

const severityConfig: Record<string, { color: string; icon: string }> = {
  critical: { color: "danger", icon: "🔴" },
  high: { color: "warning", icon: "🟠" },
  medium: { color: "info", icon: "🟡" },
  low: { color: "secondary", icon: "🟢" },
};

export default function AnomalyPage() {
  const [anomalies, setAnomalies] = useState<Anomaly[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mlApi.anomalies().then(({ data }) => {
      setAnomalies(data.anomalies || []);
      setTotal(data.total || 0);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🧠 Anomaly Detection</h2>
        <p className="text-muted">AI-powered behavioral baseline monitoring — not fixed thresholds</p>
      </div>

      <div className="kpi-grid mb-4">
        <div className="kpi-card border-danger">
          <div className="kpi-content">
            <span className="kpi-value text-danger">{anomalies.filter((a) => a.severity === "critical").length}</span>
            <span className="kpi-label">Critical</span>
          </div>
        </div>
        <div className="kpi-card border-warning">
          <div className="kpi-content">
            <span className="kpi-value text-warning">{anomalies.filter((a) => a.severity === "high").length}</span>
            <span className="kpi-label">High</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-content">
            <span className="kpi-value">{total}</span>
            <span className="kpi-label">Total Anomalies</span>
          </div>
        </div>
      </div>

      <div className="anomaly-list">
        {anomalies.map((anomaly, i) => {
          const config = severityConfig[anomaly.severity] || severityConfig.medium;
          return (
            <div key={i} className="card anomaly-card mb-3" style={{ borderLeftColor: `var(--bs-${config.color})` }}>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                  <div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span>{config.icon}</span>
                      <span className={`badge bg-${config.color}`}>{anomaly.severity.toUpperCase()}</span>
                      <strong>{anomaly.equipment_id}</strong>
                      <span className="badge bg-dark">{anomaly.equipment_type}</span>
                    </div>
                    {anomaly.anomalies.map((a, j) => (
                      <div key={j} className="anomaly-detail mb-2">
                        <span className="badge bg-secondary me-2">{a.type.replace("_", " ")}</span>
                        <span>{a.message}</span>
                        {a.idle_cost_estimate && (
                          <span className="badge bg-danger ms-2">Wasted: ${a.idle_cost_estimate.toLocaleString()}</span>
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="baseline-info">
                    <small className="text-muted d-block">Baseline:</small>
                    <small>Runtime: {anomaly.baseline.mean_runtime}h/day</small><br />
                    <small>Idle: {anomaly.baseline.mean_idle}h/day</small><br />
                    <small>Fuel: {anomaly.baseline.mean_fuel}L/day</small>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
