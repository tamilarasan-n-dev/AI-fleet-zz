import { useEffect, useState } from "react";
import { alertApi } from "../api/services";
import type { Alert, AlertStats } from "../types";

const severityConfig: Record<string, { color: string; icon: string; bg: string }> = {
  critical: { color: "danger", icon: "🔴", bg: "rgba(239,68,68,0.1)" },
  high: { color: "warning", icon: "🟠", bg: "rgba(245,158,11,0.1)" },
  medium: { color: "info", icon: "🟡", bg: "rgba(59,130,246,0.1)" },
  info: { color: "secondary", icon: "🔵", bg: "rgba(148,163,184,0.1)" },
};

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [stats, setStats] = useState<AlertStats | null>(null);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAlerts = () => {
    const params: any = { unresolved_only: true };
    if (filter) params.severity = filter;
    Promise.all([alertApi.list(params), alertApi.stats()]).then(([alertRes, statsRes]) => {
      setAlerts(alertRes.data);
      setStats(statsRes.data);
      setLoading(false);
    });
  };

  useEffect(() => { fetchAlerts(); }, [filter]);

  const handleResolve = async (id: number) => {
    await alertApi.resolve(id);
    fetchAlerts();
  };

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🚨 Alerts & Notifications</h2>
        <p className="text-muted">Smart severity-based alert system with escalation</p>
      </div>

      {stats && (
        <div className="kpi-grid mb-4">
          <div className="kpi-card border-danger"><div className="kpi-content"><span className="kpi-value text-danger">{stats.critical}</span><span className="kpi-label">Critical</span></div></div>
          <div className="kpi-card border-warning"><div className="kpi-content"><span className="kpi-value text-warning">{stats.high}</span><span className="kpi-label">High</span></div></div>
          <div className="kpi-card border-info"><div className="kpi-content"><span className="kpi-value text-info">{stats.medium}</span><span className="kpi-label">Medium</span></div></div>
          <div className="kpi-card"><div className="kpi-content"><span className="kpi-value">{stats.info}</span><span className="kpi-label">Info</span></div></div>
          <div className="kpi-card"><div className="kpi-content"><span className="kpi-value text-danger">{stats.unresolved}</span><span className="kpi-label">Unresolved</span></div></div>
        </div>
      )}

      <div className="filters-bar">
        {["", "critical", "high", "medium", "info"].map((s) => (
          <button key={s} className={`btn btn-sm ${filter === s ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => { setFilter(s); setLoading(true); }}>
            {s ? `${severityConfig[s]?.icon} ${s}` : "All"}
          </button>
        ))}
      </div>

      <div className="alerts-list">
        {alerts.map((alert) => {
          const config = severityConfig[alert.severity] || severityConfig.info;
          return (
            <div key={alert.id} className="alert-card" style={{ borderLeftColor: `var(--bs-${config.color})`, background: config.bg }}>
              <div className="alert-card-header">
                <span className="alert-icon">{config.icon}</span>
                <div className="alert-main">
                  <div className="d-flex align-items-center gap-2">
                    <span className={`badge bg-${config.color}`}>{alert.severity.toUpperCase()}</span>
                    <span className="badge bg-dark">{alert.alert_type}</span>
                    {alert.equipment_name && <span className="text-muted small">{alert.equipment_name}</span>}
                  </div>
                  <h6 className="mt-1 mb-1">{alert.title}</h6>
                  <p className="text-muted small mb-1">{alert.message}</p>
                  {alert.recommendation && (
                    <p className="recommendation-text">💡 {alert.recommendation}</p>
                  )}
                  {alert.confidence_score && (
                    <span className="badge bg-secondary">Confidence: {alert.confidence_score}%</span>
                  )}
                </div>
                <div className="alert-actions">
                  {!alert.is_resolved && (
                    <button className="btn btn-sm btn-success" onClick={() => handleResolve(alert.id)}>Resolve</button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
