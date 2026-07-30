import { useEffect, useState } from "react";
import { MdAdd } from "react-icons/md";
import { usageApi, equipmentApi } from "../api/services";
import type { UsageSummary, Equipment } from "../types";

const emptyForm = {
  equipment_id: "", runtime_hours: 0, idle_hours: 0, fuel_consumed: 0,
  operating_cycles: 0, downtime_hours: 0, distance_traveled: 0,
};

export default function UsagePage() {
  const [summary, setSummary] = useState<UsageSummary | null>(null);
  const [topUtilized, setTopUtilized] = useState<any[]>([]);
  const [leastUtilized, setLeastUtilized] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchData = () => {
    setLoading(true);
    Promise.all([
      usageApi.summary({ days: 30 }),
      usageApi.topUtilized(10),
      usageApi.leastUtilized(10),
    ]).then(([sumRes, topRes, leastRes]) => {
      setSummary(sumRes.data);
      setTopUtilized(topRes.data);
      setLeastUtilized(leastRes.data);
      setLoading(false);
    });
  };

  useEffect(fetchData, []);

  const openForm = () => {
    setError("");
    setForm(emptyForm);
    equipmentApi.list().then(({ data }) => {
      setEquipment(data);
      setShowForm(true);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await usageApi.create({
        equipment_id: Number(form.equipment_id),
        log_date: new Date().toISOString(),
        runtime_hours: Number(form.runtime_hours),
        idle_hours: Number(form.idle_hours),
        fuel_consumed: Number(form.fuel_consumed),
        operating_cycles: Number(form.operating_cycles),
        downtime_hours: Number(form.downtime_hours),
        distance_traveled: Number(form.distance_traveled),
      });
      setShowForm(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to log usage");
    } finally {
      setSaving(false);
    }
  };

  const F = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  return (
    <div className="page-container">
      <div className="page-header d-flex justify-content-between align-items-start">
        <div>
          <h2>Usage Logging</h2>
          <p className="text-muted">Runtime, fuel, idle hours, and utilization metrics</p>
        </div>
        <button className="btn btn-primary" onClick={openForm}><MdAdd /> Log Usage</button>
      </div>

      {summary && (
        <div className="kpi-grid">
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.total_runtime_hours.toFixed(0)}h</span>
              <span className="kpi-label">Total Runtime</span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.total_idle_hours.toFixed(0)}h</span>
              <span className="kpi-label">Total Idle</span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.avg_utilization.toFixed(1)}%</span>
              <span className="kpi-label">Avg Utilization</span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.total_fuel_consumed.toFixed(0)}L</span>
              <span className="kpi-label">Total Fuel</span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.avg_fuel_efficiency.toFixed(2)} L/h</span>
              <span className="kpi-label">Avg Fuel Efficiency</span>
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-content">
              <span className="kpi-value">{summary.total_downtime.toFixed(0)}h</span>
              <span className="kpi-label">Downtime</span>
            </div>
          </div>
        </div>
      )}

      <div className="row mt-4">
        <div className="col-md-6">
          <div className="card dashboard-card">
            <div className="card-header"><h5>Top 10 Most Utilized Assets</h5></div>
            <div className="card-body">
              <table className="table table-sm">
                <thead><tr><th>Equipment</th><th>Type</th><th>Utilization</th><th>Runtime</th></tr></thead>
                <tbody>
                  {topUtilized.map((item: any, i: number) => (
                    <tr key={i}>
                      <td><strong>{item.equipment_id}</strong></td>
                      <td>{item.equipment_type}</td>
                      <td>
                        <div className="progress-bar-custom">
                          <div className="progress-fill bg-success" style={{ width: `${item.avg_utilization}%` }} />
                          <span>{item.avg_utilization}%</span>
                        </div>
                      </td>
                      <td>{item.total_runtime}h</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="col-md-6">
          <div className="card dashboard-card">
            <div className="card-header"><h5>Bottom 10 Least Utilized Assets</h5></div>
            <div className="card-body">
              <table className="table table-sm">
                <thead><tr><th>Equipment</th><th>Type</th><th>Utilization</th><th>Action</th></tr></thead>
                <tbody>
                  {leastUtilized.map((item: any, i: number) => (
                    <tr key={i}>
                      <td><strong>{item.equipment_id}</strong></td>
                      <td>{item.equipment_type}</td>
                      <td>
                        <div className="progress-bar-custom">
                          <div className="progress-fill bg-danger" style={{ width: `${item.avg_utilization}%` }} />
                          <span>{item.avg_utilization}%</span>
                        </div>
                      </td>
                      <td><span className="badge bg-warning">{item.recommendation}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>Log Equipment Usage</h4>
              <button className="btn-close" onClick={() => setShowForm(false)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label">Equipment</label>
                    <select className="form-select" required value={form.equipment_id} onChange={e => F("equipment_id", e.target.value)}>
                      <option value="">Select Equipment</option>
                      {equipment.map(eq => (
                        <option key={eq.id} value={eq.id}>{eq.equipment_id} - {eq.equipment_type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Runtime Hours</label>
                    <input className="form-control" type="number" step="0.1" value={form.runtime_hours} onChange={e => F("runtime_hours", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Idle Hours</label>
                    <input className="form-control" type="number" step="0.1" value={form.idle_hours} onChange={e => F("idle_hours", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Fuel Consumed (L)</label>
                    <input className="form-control" type="number" step="0.1" value={form.fuel_consumed} onChange={e => F("fuel_consumed", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Operating Cycles</label>
                    <input className="form-control" type="number" value={form.operating_cycles} onChange={e => F("operating_cycles", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Downtime Hours</label>
                    <input className="form-control" type="number" step="0.1" value={form.downtime_hours} onChange={e => F("downtime_hours", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Distance (km)</label>
                    <input className="form-control" type="number" step="0.1" value={form.distance_traveled} onChange={e => F("distance_traveled", e.target.value)} />
                  </div>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary flex-fill" disabled={saving}>{saving ? "Saving..." : "Log Usage"}</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
