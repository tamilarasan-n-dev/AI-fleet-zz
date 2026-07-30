import { useEffect, useState } from "react";
import {
  MdBuildCircle, MdCheckCircle, MdAssignment, MdEngineering,
  MdWarning, MdTrendingUp, MdLocalGasStation, MdTimer,
} from "react-icons/md";
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler } from "chart.js";
import { Doughnut, Line } from "react-chartjs-2";
import { analyticsApi, alertApi, mlApi, rentalApi } from "../api/services";
import type { DashboardSummary, Alert, Recommendation, Rental } from "../types";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler);

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [upcomingReturns, setUpcomingReturns] = useState<Rental[]>([]);
  const [usageTrend, setUsageTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.dashboardSummary(),
      alertApi.list({ unresolved_only: true }),
      mlApi.recommendations(),
      rentalApi.upcomingReturns(7),
      analyticsApi.dailyUsageTrend(14),
    ]).then(([sumRes, alertRes, recRes, retRes, trendRes]) => {
      setSummary(sumRes.data);
      setAlerts(alertRes.data.slice(0, 8));
      setRecommendations(recRes.data.recommendations?.slice(0, 6) || []);
      setUpcomingReturns(retRes.data.slice(0, 8));
      setUsageTrend(trendRes.data || []);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="page-loading"><div className="spinner-border text-primary" /></div>;
  }

  const fleet = summary?.fleet;

  const formatCompact = (num: number): string => {
    if (num >= 1_000_000) return `$${(num / 1_000_000).toFixed(1)}M`;
    if (num >= 1_000) return `$${(num / 1_000).toFixed(1)}K`;
    return `$${num.toLocaleString()}`;
  };

  const fleetChartData = {
    labels: ["Available", "Rented", "Maintenance", "Overdue"],
    datasets: [{
      data: [fleet?.available || 0, fleet?.rented || 0, fleet?.maintenance || 0, fleet?.overdue || 0],
      backgroundColor: ["#10b981", "#3b82f6", "#f59e0b", "#ef4444"],
      borderWidth: 0,
    }],
  };

  const trendChartData = {
    labels: usageTrend.map((d: any) => d.date?.slice(5) || ""),
    datasets: [
      {
        label: "Runtime (hrs)",
        data: usageTrend.map((d: any) => d.runtime_hours),
        borderColor: "#3b82f6",
        backgroundColor: "rgba(59,130,246,0.1)",
        fill: true,
        tension: 0.4,
      },
      {
        label: "Idle (hrs)",
        data: usageTrend.map((d: any) => d.idle_hours),
        borderColor: "#f59e0b",
        backgroundColor: "rgba(245,158,11,0.1)",
        fill: true,
        tension: 0.4,
      },
    ],
  };

  const severityColors: Record<string, string> = {
    critical: "danger",
    high: "warning",
    medium: "info",
    low: "secondary",
    info: "secondary",
  };

  const priorityIcons: Record<string, string> = {
    critical: "🔴",
    high: "🟠",
    medium: "🟡",
    low: "🟢",
  };

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <h2>Fleet Intelligence Dashboard</h2>
        <p className="text-muted">Real-time fleet overview with actionable insights</p>
      </div>

      {/* KPI Cards */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-icon bg-primary"><MdBuildCircle size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{fleet?.total || 0}</span>
            <span className="kpi-label">Total Assets</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-success"><MdCheckCircle size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{fleet?.available || 0}</span>
            <span className="kpi-label">Available</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-info"><MdAssignment size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{fleet?.rented || 0}</span>
            <span className="kpi-label">Currently Rented</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-warning"><MdEngineering size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{fleet?.maintenance || 0}</span>
            <span className="kpi-label">Maintenance</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-danger"><MdWarning size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{fleet?.overdue || 0}</span>
            <span className="kpi-label">Overdue</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-purple"><MdTrendingUp size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{summary?.usage_30d?.avg_utilization?.toFixed(0) || 0}%</span>
            <span className="kpi-label">Avg Utilization</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-teal"><MdLocalGasStation size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{(summary?.usage_30d?.total_fuel_consumed || 0) >= 1000 ? `${((summary?.usage_30d?.total_fuel_consumed || 0) / 1000).toFixed(1)}K L` : `${summary?.usage_30d?.total_fuel_consumed?.toFixed(0) || 0}L`}</span>
            <span className="kpi-label">Fuel (30d)</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-icon bg-orange"><MdTimer size={24} /></div>
          <div className="kpi-content">
            <span className="kpi-value">{formatCompact(summary?.rentals?.revenue_30d || 0)}</span>
            <span className="kpi-label">Revenue (30d)</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* AI Recommendations */}
        <div className="card dashboard-card recommendations-card">
          <div className="card-header">
            <h5>🤖 Today's Recommendations</h5>
            <span className="badge bg-primary">{recommendations.length} actions</span>
          </div>
          <div className="card-body">
            {recommendations.length === 0 ? (
              <p className="text-muted">No recommendations at this time.</p>
            ) : (
              recommendations.map((rec, i) => (
                <div key={i} className={`recommendation-item priority-${rec.priority}`}>
                  <div className="rec-header">
                    <span className="rec-priority">{priorityIcons[rec.priority]}</span>
                    <strong>{rec.title}</strong>
                  </div>
                  <p className="rec-reason">{rec.reason}</p>
                  {rec.estimated_penalty && (
                    <span className="badge bg-danger">Penalty: ${rec.estimated_penalty.toLocaleString()}</span>
                  )}
                  {rec.estimated_savings && (
                    <span className="badge bg-success">Save: ${rec.estimated_savings.toLocaleString()}</span>
                  )}
                  {rec.confidence && (
                    <span className="badge bg-secondary ms-1">Confidence: {rec.confidence}%</span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Fleet Status Chart */}
        <div className="card dashboard-card">
          <div className="card-header"><h5>Fleet Status</h5></div>
          <div className="card-body chart-container">
            <Doughnut data={fleetChartData} options={{ maintainAspectRatio: false, plugins: { legend: { position: "bottom", labels: { color: "#94a3b8" } } } }} />
          </div>
        </div>

        {/* Usage Trend */}
        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>📈 Usage Trend (14 Days)</h5></div>
          <div className="card-body chart-container-wide">
            <Line
              data={trendChartData}
              options={{
                maintainAspectRatio: false,
                scales: {
                  x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
                  y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
                },
                plugins: { legend: { labels: { color: "#94a3b8" } } },
              }}
            />
          </div>
        </div>

        {/* Active Alerts */}
        <div className="card dashboard-card">
          <div className="card-header">
            <h5>🚨 Active Alerts</h5>
            <span className="badge bg-danger">{alerts.filter(a => !a.is_resolved).length}</span>
          </div>
          <div className="card-body">
            {alerts.slice(0, 6).map((alert) => (
              <div key={alert.id} className={`alert-item severity-${alert.severity}`}>
                <div className="alert-badge">
                  <span className={`badge bg-${severityColors[alert.severity]}`}>
                    {alert.severity.toUpperCase()}
                  </span>
                </div>
                <div className="alert-content">
                  <strong>{alert.title}</strong>
                  {alert.recommendation && <p className="text-muted small mb-0">{alert.recommendation}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Returns */}
        <div className="card dashboard-card">
          <div className="card-header"><h5>📅 Upcoming Returns (7 Days)</h5></div>
          <div className="card-body">
            {upcomingReturns.length === 0 ? (
              <p className="text-muted">No upcoming returns.</p>
            ) : (
              <div className="table-responsive">
                <table className="table table-sm">
                  <thead><tr><th>Equipment</th><th>Site</th><th>Due</th></tr></thead>
                  <tbody>
                    {upcomingReturns.map((r) => (
                      <tr key={r.id}>
                        <td>{r.equipment_name}</td>
                        <td>{r.site_name}</td>
                        <td>{new Date(r.expected_return_date).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
