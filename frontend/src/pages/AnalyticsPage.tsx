import { useEffect, useState } from "react";
import { Chart as ChartJS, ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement } from "chart.js";
import { Bar, Line } from "react-chartjs-2";
import { analyticsApi } from "../api/services";

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, BarElement, PointElement, LineElement);

export default function AnalyticsPage() {
  const [utilByType, setUtilByType] = useState<any[]>([]);
  const [utilBySite, setUtilBySite] = useState<any[]>([]);
  const [fuelData, setFuelData] = useState<any>(null);
  const [costData, setCostData] = useState<any[]>([]);
  const [dailyTrend, setDailyTrend] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsApi.utilizationByType(),
      analyticsApi.utilizationBySite(),
      analyticsApi.fuelAnalysis(),
      analyticsApi.rentalCostAnalysis(),
      analyticsApi.dailyUsageTrend(30),
    ]).then(([typeRes, siteRes, fuelRes, costRes, trendRes]) => {
      setUtilByType(typeRes.data);
      setUtilBySite(siteRes.data);
      setFuelData(fuelRes.data);
      setCostData(costRes.data);
      setDailyTrend(trendRes.data);
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  const typeChartData = {
    labels: utilByType.map((d) => d.type),
    datasets: [{
      label: "Avg Utilization %",
      data: utilByType.map((d) => d.avg_utilization),
      backgroundColor: ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#f97316", "#ec4899"],
    }],
  };

  const siteChartData = {
    labels: utilBySite.slice(0, 15).map((d) => d.site_id),
    datasets: [{
      label: "Avg Utilization %",
      data: utilBySite.slice(0, 15).map((d) => d.avg_utilization),
      backgroundColor: "#3b82f6",
    }],
  };

  const trendChartData = {
    labels: dailyTrend.map((d) => d.date?.slice(5) || ""),
    datasets: [
      { label: "Runtime", data: dailyTrend.map((d) => d.runtime_hours), borderColor: "#3b82f6", tension: 0.4, fill: false },
      { label: "Idle", data: dailyTrend.map((d) => d.idle_hours), borderColor: "#f59e0b", tension: 0.4, fill: false },
      { label: "Fuel (L)", data: dailyTrend.map((d) => d.fuel_consumed), borderColor: "#ef4444", tension: 0.4, fill: false },
    ],
  };

  const chartOptions = {
    maintainAspectRatio: false,
    scales: {
      x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
      y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(148,163,184,0.1)" } },
    },
    plugins: { legend: { labels: { color: "#94a3b8" } } },
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Analytics & Insights</h2>
        <p className="text-muted">Utilization, fuel, cost, and usage analytics</p>
      </div>

      <div className="dashboard-grid">
        <div className="card dashboard-card">
          <div className="card-header"><h5>📊 Utilization by Equipment Type</h5></div>
          <div className="card-body chart-container">
            <Bar data={typeChartData} options={chartOptions} />
          </div>
        </div>

        <div className="card dashboard-card">
          <div className="card-header"><h5>📍 Utilization by Site</h5></div>
          <div className="card-body chart-container">
            <Bar data={siteChartData} options={chartOptions} />
          </div>
        </div>

        <div className="card dashboard-card span-2">
          <div className="card-header"><h5>📈 Daily Usage Trend (30 Days)</h5></div>
          <div className="card-body chart-container-wide">
            <Line data={trendChartData} options={chartOptions} />
          </div>
        </div>

        <div className="card dashboard-card">
          <div className="card-header"><h5>⛽ Fuel Efficiency Analysis</h5></div>
          <div className="card-body">
            {fuelData && (
              <>
                <div className="kpi-inline">
                  <span className="kpi-label">Fleet Average:</span>
                  <span className="kpi-value text-primary">{fuelData.fleet_avg_fuel_efficiency} L/hr</span>
                </div>
                <table className="table table-sm mt-3">
                  <thead><tr><th>Equipment</th><th>Efficiency</th><th>vs Fleet</th></tr></thead>
                  <tbody>
                    {fuelData.equipment_fuel_data?.slice(0, 10).map((item: any, i: number) => (
                      <tr key={i}>
                        <td>{item.equipment_id}</td>
                        <td>{item.avg_fuel_efficiency} L/hr</td>
                        <td>
                          <span className={`badge bg-${item.vs_fleet === "below" ? "success" : "danger"}`}>
                            {item.vs_fleet === "below" ? "✓ Below avg" : "↑ Above avg"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>

        <div className="card dashboard-card">
          <div className="card-header"><h5>💰 Rental Cost Analysis</h5></div>
          <div className="card-body">
            <table className="table table-sm">
              <thead><tr><th>Equipment</th><th>Total Cost</th><th>Days</th><th>$/hr</th></tr></thead>
              <tbody>
                {costData.slice(0, 10).map((item: any, i: number) => (
                  <tr key={i}>
                    <td>{item.equipment_id}</td>
                    <td>${item.total_rental_cost?.toLocaleString()}</td>
                    <td>{item.total_rental_days}</td>
                    <td>${item.cost_per_operating_hour?.toFixed(2)}</td>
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
