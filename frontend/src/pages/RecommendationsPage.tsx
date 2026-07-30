import { useEffect, useState } from "react";
import { mlApi } from "../api/services";
import type { Recommendation } from "../types";

const priorityConfig: Record<string, { icon: string; color: string; bg: string }> = {
  critical: { icon: "🔴", color: "danger", bg: "rgba(239,68,68,0.08)" },
  high: { icon: "🟠", color: "warning", bg: "rgba(245,158,11,0.08)" },
  medium: { icon: "🟡", color: "info", bg: "rgba(59,130,246,0.08)" },
  low: { icon: "🟢", color: "success", bg: "rgba(16,185,129,0.08)" },
};

const categoryIcons: Record<string, string> = {
  return: "↩️",
  relocate: "🚛",
  inspect: "🔍",
  maintain: "🔧",
  reduce_idle: "⏸️",
  assign_operator: "👷",
};

export default function RecommendationsPage() {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [total, setTotal] = useState(0);
  const [generatedAt, setGeneratedAt] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    mlApi.recommendations().then(({ data }) => {
      setRecommendations(data.recommendations || []);
      setTotal(data.total || 0);
      setGeneratedAt(data.generated_at || "");
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>🤖 AI Fleet Copilot</h2>
        <p className="text-muted">
          Actionable recommendations — "What should I do today?"
          {generatedAt && <span className="ms-2 badge bg-secondary">Updated: {new Date(generatedAt).toLocaleString()}</span>}
        </p>
      </div>

      <div className="kpi-grid mb-4">
        <div className="kpi-card border-danger">
          <div className="kpi-content">
            <span className="kpi-value text-danger">{recommendations.filter((r) => r.priority === "critical").length}</span>
            <span className="kpi-label">Critical</span>
          </div>
        </div>
        <div className="kpi-card border-warning">
          <div className="kpi-content">
            <span className="kpi-value text-warning">{recommendations.filter((r) => r.priority === "high").length}</span>
            <span className="kpi-label">High</span>
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-content">
            <span className="kpi-value">{total}</span>
            <span className="kpi-label">Total Actions</span>
          </div>
        </div>
      </div>

      <div className="recommendations-list">
        {recommendations.map((rec, i) => {
          const config = priorityConfig[rec.priority] || priorityConfig.medium;
          return (
            <div key={i} className="card recommendation-card mb-3" style={{ borderLeftColor: `var(--bs-${config.color})`, background: config.bg }}>
              <div className="card-body">
                <div className="d-flex justify-content-between align-items-start">
                  <div className="flex-grow-1">
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span className="fs-5">{config.icon}</span>
                      <span className={`badge bg-${config.color}`}>{rec.priority.toUpperCase()}</span>
                      <span className="badge bg-dark">{categoryIcons[rec.category]} {rec.category.replace("_", " ")}</span>
                    </div>
                    <h5 className="mb-1">{rec.title}</h5>
                    <p className="mb-2">{rec.description}</p>
                    <div className="rec-reason-box">
                      <strong>Reason: </strong>{rec.reason}
                    </div>
                    <div className="mt-2">
                      <strong>Action: </strong>{rec.action}
                    </div>
                  </div>
                  <div className="rec-metrics text-end">
                    {rec.confidence && (
                      <div className="mb-1"><small className="text-muted">Confidence</small><div className="fs-5 text-primary">{rec.confidence}%</div></div>
                    )}
                    {rec.estimated_penalty && rec.estimated_penalty > 0 && (
                      <div className="mb-1"><small className="text-muted">Est. Penalty</small><div className="text-danger">${rec.estimated_penalty.toLocaleString()}</div></div>
                    )}
                    {rec.estimated_savings && rec.estimated_savings > 0 && (
                      <div><small className="text-muted">Est. Savings</small><div className="text-success">${rec.estimated_savings.toLocaleString()}</div></div>
                    )}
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
