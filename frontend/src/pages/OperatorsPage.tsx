import { useEffect, useState } from "react";
import { MdAdd } from "react-icons/md";
import { operatorApi } from "../api/services";
import type { Operator } from "../types";

const SPECIALIZATIONS = ["Excavator", "Crane", "Bulldozer", "Loader", "Multi", "Heavy Equipment"];

const emptyForm = {
  operator_id: "", full_name: "", email: "", phone: "",
  license_number: "", specialization: "Multi", experience_years: 0,
};

export default function OperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchOperators = () => {
    setLoading(true);
    operatorApi.list().then(({ data }) => { setOperators(data); setLoading(false); });
  };

  useEffect(fetchOperators, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await operatorApi.create({ ...form, experience_years: Number(form.experience_years) });
      setShowForm(false);
      setForm(emptyForm);
      fetchOperators();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create operator");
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
          <h2>Operator Management</h2>
          <p className="text-muted">{operators.length} registered operators</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(emptyForm); setError(""); setShowForm(true); }}>
          <MdAdd /> Add Operator
        </button>
      </div>

      <div className="table-responsive">
        <table className="table data-table">
          <thead>
            <tr>
              <th>ID</th><th>Name</th><th>Specialization</th><th>Experience</th>
              <th>Rating</th><th>Productivity</th><th>Hours Operated</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {operators.slice(0, 50).map(op => (
              <tr key={op.id}>
                <td><strong>{op.operator_id}</strong></td>
                <td>{op.full_name}</td>
                <td><span className="badge bg-info">{op.specialization}</span></td>
                <td>{op.experience_years} yrs</td>
                <td>
                  <div className="rating">
                    {"★".repeat(Math.round(op.rating))}{"☆".repeat(5 - Math.round(op.rating))}
                    <span className="ms-1">{op.rating}</span>
                  </div>
                </td>
                <td>
                  <div className="progress-bar-custom">
                    <div className="progress-fill" style={{ width: `${op.productivity_score}%` }} />
                    <span>{op.productivity_score?.toFixed(0)}%</span>
                  </div>
                </td>
                <td>{op.total_hours_operated?.toFixed(0)}h</td>
                <td>
                  <span className={`badge bg-${op.is_available ? "success" : "warning"}`}>
                    {op.is_available ? "Available" : "Assigned"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>Add New Operator</h4>
              <button className="btn-close" onClick={() => setShowForm(false)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label">Operator ID</label>
                    <input className="form-control" required value={form.operator_id} onChange={e => F("operator_id", e.target.value)} placeholder="e.g. OP301" />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Full Name</label>
                    <input className="form-control" required value={form.full_name} onChange={e => F("full_name", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Email</label>
                    <input className="form-control" type="email" value={form.email} onChange={e => F("email", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={form.phone} onChange={e => F("phone", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">License Number</label>
                    <input className="form-control" value={form.license_number} onChange={e => F("license_number", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Specialization</label>
                    <select className="form-select" value={form.specialization} onChange={e => F("specialization", e.target.value)}>
                      {SPECIALIZATIONS.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Experience (years)</label>
                    <input className="form-control" type="number" value={form.experience_years} onChange={e => F("experience_years", e.target.value)} />
                  </div>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary flex-fill" disabled={saving}>{saving ? "Saving..." : "Create Operator"}</button>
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
