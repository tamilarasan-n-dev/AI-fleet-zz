import { useEffect, useState } from "react";
import { MdAdd } from "react-icons/md";
import { siteApi } from "../api/services";
import type { Site } from "../types";

const typeColors: Record<string, string> = {
  construction: "primary", mining: "warning", storage_yard: "info",
};

const emptyForm = {
  site_id: "", name: "", site_type: "construction", location: "",
  city: "", state: "", manager_name: "", contact_phone: "", capacity: 50,
};

export default function SitesPage() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchSites = () => {
    setLoading(true);
    siteApi.list().then(({ data }) => { setSites(data); setLoading(false); });
  };

  useEffect(fetchSites, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await siteApi.create({ ...form, capacity: Number(form.capacity) });
      setShowForm(false);
      setForm(emptyForm);
      fetchSites();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create site");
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
          <h2>Site Management</h2>
          <p className="text-muted">{sites.length} active sites</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(emptyForm); setError(""); setShowForm(true); }}>
          <MdAdd /> Add Site
        </button>
      </div>

      <div className="table-responsive">
        <table className="table data-table">
          <thead>
            <tr>
              <th>Site ID</th><th>Name</th><th>Type</th><th>City</th>
              <th>State</th><th>Manager</th><th>Capacity</th><th>Equipment</th>
            </tr>
          </thead>
          <tbody>
            {sites.map(site => (
              <tr key={site.id}>
                <td><strong>{site.site_id}</strong></td>
                <td>{site.name}</td>
                <td><span className={`badge bg-${typeColors[site.site_type] || "secondary"}`}>{site.site_type.replace("_", " ")}</span></td>
                <td>{site.city}</td>
                <td>{site.state}</td>
                <td>{site.manager_name}</td>
                <td>{site.capacity}</td>
                <td><span className="badge bg-info">{site.equipment_count}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>Add New Site</h4>
              <button className="btn-close" onClick={() => setShowForm(false)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label">Site ID</label>
                    <input className="form-control" required value={form.site_id} onChange={e => F("site_id", e.target.value)} placeholder="e.g. S101" />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Name</label>
                    <input className="form-control" required value={form.name} onChange={e => F("name", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.site_type} onChange={e => F("site_type", e.target.value)}>
                      <option value="construction">Construction</option>
                      <option value="mining">Mining</option>
                      <option value="storage_yard">Storage Yard</option>
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Location</label>
                    <input className="form-control" value={form.location} onChange={e => F("location", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">City</label>
                    <input className="form-control" value={form.city} onChange={e => F("city", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">State</label>
                    <input className="form-control" value={form.state} onChange={e => F("state", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Manager Name</label>
                    <input className="form-control" value={form.manager_name} onChange={e => F("manager_name", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Phone</label>
                    <input className="form-control" value={form.contact_phone} onChange={e => F("contact_phone", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Capacity</label>
                    <input className="form-control" type="number" value={form.capacity} onChange={e => F("capacity", e.target.value)} />
                  </div>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary flex-fill" disabled={saving}>{saving ? "Saving..." : "Create Site"}</button>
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
