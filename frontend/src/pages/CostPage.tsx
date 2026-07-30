import { useEffect, useState } from "react";
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";
import { analyticsApi, usageApi } from "../api/services";

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

export default function CostPage() {
  const [costData, setCostData] = useState<any[]>([]);
  const [leastUtilized, setLeastUtilized] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.rentalCostAnalysis(),
      usageApi.leastUtilized(10),
    ]).then(([costRes, leastRes]) => {
      setCostData(costRes.data || []);
      setLeastUtilized(leastRes.data || []);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  const chartData = {
    labels: costData.slice(0, 10).map((d) => d.equipment_id),
    datasets: [
      {
        label: "Rental Cost ($)",
        data: costData.slice(0, 10).map((d) => d.total_rental_cost),
        backgroundColor: "#3b82f6",
      },
      {
        label: "Late Fees ($)",
        data: costData.slice(0, 10).map((d) => d.total_late_fees),
        backgroundColor: "#ef4444",
      },
    ],
  };

  const totalCost = costData.reduce((s, d) => s + (d.total_rental_cost || 0), 0);
  const totalLateFees = costData.reduce((s, d) => s + (d.total_late_fees || 0), 0);

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>💰 Cost Intelligence</h2>
        <p className="text-muted">Financial efficiency analysis — rental, idle, late return costs</p>
      </div>

      <div className="kpi-grid mb-4">
        <div className="kpi-card">
          <div className="kpi-content">
            <span className="kpi-value">${totalCost.toLocaleString()}</span>
            <span className="kpi-label">Total Rental Cost</span>
          </div>
        </div>
        <div className="kpi-card border-danger">
          <div className="kpi-content">
            <span className="kpi-value text-danger">${totalLateFees.toLocaleString()}</span>
            <span className="kpi-label">Total Late Fees</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>📊 Top Equipment by Rental Cost</h5></div>
          <div className="card-body chart-container-wide">
            <Bar data={chartData} options={{
              maintainAspectRatio: false,
              scales: {
                x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
                y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
              },
              plugins: { legend: { labels: { color: "#94a3b8" } } },
            }} />
          </div>
        </div>

        <div className="card dashboard-card">
          <div className="card-header"><h5>💸 Cost per Operating Hour</h5></div>
          <div className="card-body">
            <table className="table table-sm">
              <thead><tr><th>Equipment</th><th>Total</th><th>$/hr</th></tr></thead>
              <tbody>
                {costData.slice(0, 10).map((item, i) => (
                  <tr key={i}>
                    <td><strong>{item.equipment_id}</strong> <small className="text-muted">{item.type}</small></td>
                    <td>${item.total_rental_cost?.toLocaleString()}</td>
                    <td><span className={`badge bg-${item.cost_per_operating_hour > 50 ? "danger" : "success"}`}>${item.cost_per_operating_hour?.toFixed(2)}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card dashboard-card">
          <div className="card-header"><h5>⚠️ Cost of Idle Equipment</h5></div>
          <div className="card-body">
            {leastUtilized.map((item: any, i: number) => (
              <div key={i} className="idle-cost-item mb-2">
                <div className="d-flex justify-content-between">
                  <strong>{item.equipment_id}</strong>
                  <span className="badge bg-warning">{item.avg_utilization}% util</span>
                </div>
                <small className="text-muted">{item.equipment_type} — Idle: {item.total_idle}h</small>
                <div className="text-danger"><small>💡 {item.recommendation}</small></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
