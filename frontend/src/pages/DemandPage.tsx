import { useEffect, useState } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";
import { mlApi } from "../api/services";
import type { DemandForecast } from "../types";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const demandColors: Record<string, string> = {
  high: "danger",
  medium: "warning",
  low: "success",
};

export default function DemandPage() {
  const [forecasts, setForecasts] = useState<DemandForecast[]>([]);
  const [heatmap, setHeatmap] = useState<any>({});
  const [eqTypes, setEqTypes] = useState<string[]>([]);
  const [totalDemand, setTotalDemand] = useState(0);
  const [days, setDays] = useState(14);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mlApi.demandForecast(days).then(({ data }) => {
      setForecasts(data.forecasts || []);
      setHeatmap(data.heatmap || {});
      setEqTypes(data.equipment_types || []);
      setTotalDemand(data.total_predicted_demand || 0);
      setLoading(false);
    });
  }, [days]);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  const chartData = {
    labels: forecasts.slice(0, 15).map((f) => `${f.site_id} - ${f.equipment_type}`),
    datasets: [{
      label: "Predicted Demand",
      data: forecasts.slice(0, 15).map((f) => f.predicted_demand),
      backgroundColor: forecasts.slice(0, 15).map((f) =>
        f.demand_level === "high" ? "#ef4444" : f.demand_level === "medium" ? "#f59e0b" : "#10b981"
      ),
    }],
  };

  const heatmapIcon: Record<string, string> = { high: "🔴", medium: "🟡", low: "🟢" };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🔮 Demand Forecasting</h2>
        <p className="text-muted">AI-powered equipment demand prediction with pre-positioning recommendations</p>
      </div>

      <div className="filters-bar">
        {[7, 14, 30].map((d) => (
          <button key={d} className={`btn btn-sm ${days === d ? "btn-primary" : "btn-outline-secondary"}`} onClick={() => { setDays(d); setLoading(true); }}>
            {d}-Day Forecast
          </button>
        ))}
        <div className="ms-auto">
          <strong>Total Predicted Demand: </strong>
          <span className="badge bg-primary fs-6">{totalDemand.toFixed(0)}</span>
        </div>
      </div>

      <div className="dashboard-grid mt-3">
        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>📊 Demand by Site & Equipment Type</h5></div>
          <div className="card-body chart-container-wide">
            <Bar data={chartData} options={{
              maintainAspectRatio: false,
              indexAxis: "y" as const,
              scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
              },
              plugins: { legend: { display: false } },
            }} />
          </div>
        </div>

        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>🗺️ Demand Heatmap</h5></div>
          <div className="card-body">
            <div className="table-responsive">
              <table className="table table-sm heatmap-table">
                <thead>
                  <tr>
                    <th>Site</th>
                    {eqTypes.map((t) => <th key={t}>{t}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(heatmap).map(([siteId, data]: [string, any]) => (
                    <tr key={siteId}>
                      <td><strong>{siteId}</strong> <small className="text-muted">{data.site_name}</small></td>
                      {eqTypes.map((t) => (
                        <td key={t} className="text-center">
                          {data[t] ? (
                            <span title={data[t]}>{heatmapIcon[data[t]] || "⚪"}</span>
                          ) : "⚪"}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>📋 Detailed Forecasts & Recommendations</h5></div>
          <div className="card-body">
            <table className="table data-table">
              <thead>
                <tr>
                  <th>Site</th>
                  <th>Equipment</th>
                  <th>Demand</th>
                  <th>Level</th>
                  <th>Available</th>
                  <th>Gap</th>
                  <th>Confidence</th>
                  <th>Recommendation</th>
                </tr>
              </thead>
              <tbody>
                {forecasts.map((f, i) => (
                  <tr key={i}>
                    <td>{f.site_id}</td>
                    <td>{f.equipment_type}</td>
                    <td><strong>{f.predicted_demand}</strong></td>
                    <td><span className={`badge bg-${demandColors[f.demand_level]}`}>{f.demand_level}</span></td>
                    <td>{f.current_available}</td>
                    <td className={f.gap > 0 ? "text-danger" : "text-success"}>{f.gap > 0 ? `+${f.gap}` : f.gap}</td>
                    <td>{f.confidence}%</td>
                    <td><small>{f.recommendation}</small></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
