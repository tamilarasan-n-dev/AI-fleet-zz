import { useEffect, useState } from "react";
import { MdAdd } from "react-icons/md";
import { rentalApi, equipmentApi, siteApi, operatorApi } from "../api/services";
import type { Rental, Equipment, Site, Operator } from "../types";

const statusColors: Record<string, string> = {
  active: "primary", returned: "success", overdue: "danger", extended: "warning",
};

export default function RentalsPage() {
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showReturn, setShowReturn] = useState<Rental | null>(null);
  const [showExtend, setShowExtend] = useState<Rental | null>(null);
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [operators, setOperators] = useState<Operator[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [createForm, setCreateForm] = useState({
    equipment_id: "", site_id: "", operator_id: "", expected_return_date: "",
  });
  const [returnForm, setReturnForm] = useState({
    engine_hours_end: 0, fuel_level_end: 50, notes: "",
  });
  const [extendDays, setExtendDays] = useState(7);

  const fetchRentals = () => {
    setLoading(true);
    const params = filter ? { status: filter } : undefined;
    rentalApi.list(params).then(({ data }) => { setRentals(data); setLoading(false); });
  };

  useEffect(fetchRentals, [filter]);

  const openCreate = () => {
    setError("");
    Promise.all([
      equipmentApi.list({ status: "available" }),
      siteApi.list(),
      operatorApi.list(),
    ]).then(([eqRes, siteRes, opRes]) => {
      setEquipment(eqRes.data);
      setSites(siteRes.data);
      setOperators(opRes.data);
      setCreateForm({ equipment_id: "", site_id: "", operator_id: "", expected_return_date: "" });
      setShowCreate(true);
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const selectedEq = equipment.find(eq => eq.id === Number(createForm.equipment_id));
      await rentalApi.create({
        equipment_id: Number(createForm.equipment_id),
        site_id: Number(createForm.site_id),
        operator_id: createForm.operator_id ? Number(createForm.operator_id) : null,
        check_in_date: new Date().toISOString(),
        expected_return_date: new Date(createForm.expected_return_date).toISOString(),
        daily_rate: selectedEq?.daily_rental_cost || 500,
        engine_hours_start: selectedEq?.engine_hours || 0,
        fuel_level_start: selectedEq?.current_fuel_level || 100,
      });
      setShowCreate(false);
      fetchRentals();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to create rental");
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showReturn) return;
    setSaving(true);
    setError("");
    try {
      await rentalApi.return(showReturn.id, returnForm);
      setShowReturn(null);
      fetchRentals();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to return equipment");
    } finally {
      setSaving(false);
    }
  };

  const handleExtend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!showExtend) return;
    setSaving(true);
    setError("");
    try {
      const currentReturn = new Date(showExtend.expected_return_date);
      const newReturn = new Date(currentReturn);
      newReturn.setDate(newReturn.getDate() + extendDays);
      await rentalApi.extend(showExtend.id, { new_return_date: newReturn.toISOString() });
      setShowExtend(null);
      fetchRentals();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to extend rental");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="page-loading"><div className="spinner-border text-primary" /></div>;

  return (
    <div className="page-container">
      <div className="page-header d-flex justify-content-between align-items-start">
        <div>
          <h2>Rental Management</h2>
          <p className="text-muted">{rentals.length} rental records</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><MdAdd /> New Rental</button>
      </div>

      <div className="filters-bar">
        {["", "active", "returned", "overdue", "extended"].map(s => (
          <button key={s} className={`btn btn-sm ${filter === s ? "btn-primary" : "btn-outline-secondary"}`}
            onClick={() => { setFilter(s); setLoading(true); }}>
            {s || "All"}
          </button>
        ))}
      </div>

      <div className="table-responsive">
        <table className="table data-table">
          <thead>
            <tr>
              <th>Rental ID</th><th>Equipment</th><th>Site</th><th>Operator</th>
              <th>Check-In</th><th>Expected Return</th><th>Status</th>
              <th>Cost</th><th>Late Fee</th><th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {rentals.slice(0, 50).map(r => (
              <tr key={r.id} className={r.status === "overdue" ? "table-danger" : ""}>
                <td><strong>{r.rental_id}</strong></td>
                <td>{r.equipment_name}</td>
                <td>{r.site_name}</td>
                <td>{r.operator_name || "—"}</td>
                <td>{new Date(r.check_in_date).toLocaleDateString()}</td>
                <td>{new Date(r.expected_return_date).toLocaleDateString()}</td>
                <td><span className={`badge bg-${statusColors[r.status]}`}>{r.status}</span></td>
                <td>${r.total_cost?.toLocaleString()}</td>
                <td className={r.late_fee > 0 ? "text-danger" : ""}>{r.late_fee > 0 ? `$${r.late_fee.toLocaleString()}` : "—"}</td>
                <td>
                  {(r.status === "active" || r.status === "overdue" || r.status === "extended") && (
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-outline-success" onClick={() => {
                        setShowReturn(r);
                        setReturnForm({ engine_hours_end: 0, fuel_level_end: 50, notes: "" });
                        setError("");
                      }}>Return</button>
                      <button className="btn btn-sm btn-outline-warning" onClick={() => {
                        setShowExtend(r);
                        setExtendDays(7);
                        setError("");
                      }}>Extend</button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Create Rental Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={() => setShowCreate(false)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>New Rental</h4>
              <button className="btn-close" onClick={() => setShowCreate(false)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleCreate}>
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label">Equipment (Available)</label>
                    <select className="form-select" required value={createForm.equipment_id} onChange={e => setCreateForm(f => ({ ...f, equipment_id: e.target.value }))}>
                      <option value="">Select Equipment</option>
                      {equipment.map(eq => (
                        <option key={eq.id} value={eq.id}>{eq.equipment_id} - {eq.equipment_type}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Site</label>
                    <select className="form-select" required value={createForm.site_id} onChange={e => setCreateForm(f => ({ ...f, site_id: e.target.value }))}>
                      <option value="">Select Site</option>
                      {sites.map(s => <option key={s.id} value={s.id}>{s.site_id} - {s.name}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Operator (optional)</label>
                    <select className="form-select" value={createForm.operator_id} onChange={e => setCreateForm(f => ({ ...f, operator_id: e.target.value }))}>
                      <option value="">— None —</option>
                      {operators.filter(o => o.is_available).map(o => (
                        <option key={o.id} value={o.id}>{o.operator_id} - {o.full_name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Expected Return Date</label>
                    <input className="form-control" type="date" required value={createForm.expected_return_date}
                      onChange={e => setCreateForm(f => ({ ...f, expected_return_date: e.target.value }))} />
                  </div>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary flex-fill" disabled={saving}>{saving ? "Creating..." : "Create Rental"}</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Return Modal */}
      {showReturn && (
        <div className="modal-overlay" onClick={() => setShowReturn(null)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>Return {showReturn.rental_id}</h4>
              <button className="btn-close" onClick={() => setShowReturn(null)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleReturn}>
                <div className="row g-3">
                  <div className="col-6">
                    <label className="form-label">Engine Hours at Return</label>
                    <input className="form-control" type="number" value={returnForm.engine_hours_end}
                      onChange={e => setReturnForm(f => ({ ...f, engine_hours_end: Number(e.target.value) }))} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Fuel Level at Return (%)</label>
                    <input className="form-control" type="number" value={returnForm.fuel_level_end}
                      onChange={e => setReturnForm(f => ({ ...f, fuel_level_end: Number(e.target.value) }))} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Notes</label>
                    <textarea className="form-control" rows={2} value={returnForm.notes}
                      onChange={e => setReturnForm(f => ({ ...f, notes: e.target.value }))} />
                  </div>
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-success flex-fill" disabled={saving}>{saving ? "Processing..." : "Confirm Return"}</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowReturn(null)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Extend Modal */}
      {showExtend && (
        <div className="modal-overlay" onClick={() => setShowExtend(null)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>Extend {showExtend.rental_id}</h4>
              <button className="btn-close" onClick={() => setShowExtend(null)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleExtend}>
                <div className="mb-3">
                  <label className="form-label">Additional Days</label>
                  <input className="form-control" type="number" min={1} max={90} value={extendDays}
                    onChange={e => setExtendDays(Number(e.target.value))} />
                  <div className="form-text">
                    Current return: {new Date(showExtend.expected_return_date).toLocaleDateString()}
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button type="submit" className="btn btn-warning flex-fill" disabled={saving}>{saving ? "Extending..." : "Extend Rental"}</button>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowExtend(null)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
