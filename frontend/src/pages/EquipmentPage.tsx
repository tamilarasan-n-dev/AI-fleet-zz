import { useEffect, useState } from "react";
import { MdSearch, MdAdd, MdEdit } from "react-icons/md";
import { equipmentApi, siteApi } from "../api/services";
import type { Equipment, Site } from "../types";

const statusColors: Record<string, string> = {
  available: "success", rented: "primary", maintenance: "warning", overdue: "danger", retired: "secondary",
};

const TYPES = ["Excavator", "Crane", "Bulldozer", "Grader", "Loader", "Dump Truck", "Compactor", "Drill Rig"];
const MANUFACTURERS = ["Caterpillar", "Komatsu", "Volvo", "JCB", "Hitachi", "Liebherr", "Deere", "Case"];

const emptyForm = {
  equipment_id: "", equipment_type: "Excavator", serial_number: "", manufacturer: "Caterpillar",
  model: "", year: 2024, status: "available", condition: "good", current_site_id: "",
  engine_hours: 0, fuel_capacity: 400, current_fuel_level: 100,
  daily_rental_cost: 1000, hourly_rental_cost: 125, maintenance_interval_hours: 500,
};

export default function EquipmentPage() {
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [filtered, setFiltered] = useState<Equipment[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Equipment | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fetchData = () => {
    setLoading(true);
    Promise.all([equipmentApi.list(), siteApi.list()]).then(([eqRes, siteRes]) => {
      setEquipment(eqRes.data);
      setFiltered(eqRes.data);
      setSites(siteRes.data);
      setLoading(false);
    });
  };

  useEffect(fetchData, []);

  useEffect(() => {
    let result = equipment;
    if (search) {
      const s = search.toLowerCase();
      result = result.filter(e =>
        e.equipment_id.toLowerCase().includes(s) || e.equipment_type.toLowerCase().includes(s) || e.manufacturer.toLowerCase().includes(s)
      );
    }
    if (statusFilter) result = result.filter(e => e.status === statusFilter);
    if (typeFilter) result = result.filter(e => e.equipment_type === typeFilter);
    setFiltered(result);
  }, [search, statusFilter, typeFilter, equipment]);

  const types = [...new Set(equipment.map(e => e.equipment_type))];

  const openCreate = () => {
    setForm(emptyForm);
    setEditId(null);
    setError("");
    setShowForm(true);
  };

  const openEdit = (eq: Equipment) => {
    setForm({
      equipment_id: eq.equipment_id,
      equipment_type: eq.equipment_type,
      serial_number: eq.serial_number,
      manufacturer: eq.manufacturer,
      model: eq.model || "",
      year: eq.year || 2024,
      status: eq.status,
      condition: eq.condition,
      current_site_id: eq.current_site_id?.toString() || "",
      engine_hours: eq.engine_hours,
      fuel_capacity: eq.fuel_capacity,
      current_fuel_level: eq.current_fuel_level,
      daily_rental_cost: eq.daily_rental_cost,
      hourly_rental_cost: eq.hourly_rental_cost,
      maintenance_interval_hours: 500,
    });
    setEditId(eq.id);
    setError("");
    setSelected(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload: any = {
        ...form,
        year: Number(form.year),
        engine_hours: Number(form.engine_hours),
        fuel_capacity: Number(form.fuel_capacity),
        current_fuel_level: Number(form.current_fuel_level),
        daily_rental_cost: Number(form.daily_rental_cost),
        hourly_rental_cost: Number(form.hourly_rental_cost),
        maintenance_interval_hours: Number(form.maintenance_interval_hours),
        current_site_id: form.current_site_id ? Number(form.current_site_id) : null,
      };
      if (editId) {
        await equipmentApi.update(editId, {
          status: payload.status,
          condition: payload.condition,
          current_site_id: payload.current_site_id,
          engine_hours: payload.engine_hours,
          current_fuel_level: payload.current_fuel_level,
        });
      } else {
        await equipmentApi.create(payload);
      }
      setShowForm(false);
      fetchData();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to save");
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
          <h2>Equipment Management</h2>
          <p className="text-muted">{equipment.length} total assets in fleet</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}><MdAdd /> Add Equipment</button>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <MdSearch size={20} />
          <input type="text" placeholder="Search equipment..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-select" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="available">Available</option>
          <option value="rented">Rented</option>
          <option value="maintenance">Maintenance</option>
          <option value="overdue">Overdue</option>
        </select>
        <select className="form-select" value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <div className="equipment-grid">
        {filtered.slice(0, 50).map(eq => (
          <div key={eq.id} className="equipment-card" onClick={() => setSelected(eq)}>
            <div className="eq-header">
              <h6>{eq.equipment_id}</h6>
              <span className={`badge bg-${statusColors[eq.status]}`}>{eq.status}</span>
            </div>
            <div className="eq-type">{eq.equipment_type}</div>
            <div className="eq-details">
              <div><strong>Manufacturer:</strong> {eq.manufacturer}</div>
              <div><strong>Engine Hours:</strong> {eq.engine_hours?.toFixed(0)}h</div>
              <div><strong>Daily Rate:</strong> ${eq.daily_rental_cost?.toFixed(0)}</div>
              {eq.site_name && <div><strong>Site:</strong> {eq.site_name}</div>}
              {eq.operator_name && <div><strong>Operator:</strong> {eq.operator_name}</div>}
            </div>
            <div className="eq-footer">
              <span className={`condition-badge ${eq.condition}`}>{eq.condition}</span>
              <span className="text-muted small">{eq.year}</span>
            </div>
          </div>
        ))}
      </div>

      {filtered.length > 50 && <p className="text-center text-muted mt-3">Showing 50 of {filtered.length} equipment</p>}

      {/* Detail Modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>{selected.equipment_id} - {selected.equipment_type}</h4>
              <div className="d-flex gap-2">
                <button className="btn btn-sm btn-outline-primary" onClick={() => openEdit(selected)}><MdEdit /> Edit</button>
                <button className="btn-close" onClick={() => setSelected(null)} />
              </div>
            </div>
            <div className="modal-body-custom">
              <div className="detail-grid">
                <div><strong>Status:</strong> <span className={`badge bg-${statusColors[selected.status]}`}>{selected.status}</span></div>
                <div><strong>Manufacturer:</strong> {selected.manufacturer}</div>
                <div><strong>Model:</strong> {selected.model}</div>
                <div><strong>Year:</strong> {selected.year}</div>
                <div><strong>Serial:</strong> {selected.serial_number}</div>
                <div><strong>Condition:</strong> {selected.condition}</div>
                <div><strong>Engine Hours:</strong> {selected.engine_hours?.toFixed(1)}h</div>
                <div><strong>Fuel Level:</strong> {selected.current_fuel_level?.toFixed(0)}%</div>
                <div><strong>Daily Rate:</strong> ${selected.daily_rental_cost?.toFixed(2)}</div>
                <div><strong>Hourly Rate:</strong> ${selected.hourly_rental_cost?.toFixed(2)}</div>
                {selected.site_name && <div><strong>Current Site:</strong> {selected.site_name}</div>}
                {selected.operator_name && <div><strong>Operator:</strong> {selected.operator_name}</div>}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Form Modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="detail-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header-custom">
              <h4>{editId ? "Edit Equipment" : "Add New Equipment"}</h4>
              <button className="btn-close" onClick={() => setShowForm(false)} />
            </div>
            <div className="modal-body-custom">
              {error && <div className="alert alert-danger">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="row g-3">
                  {!editId && <>
                    <div className="col-6">
                      <label className="form-label">Equipment ID</label>
                      <input className="form-control" required value={form.equipment_id} onChange={e => F("equipment_id", e.target.value)} placeholder="e.g. EQX0501" />
                    </div>
                    <div className="col-6">
                      <label className="form-label">Serial Number</label>
                      <input className="form-control" required value={form.serial_number} onChange={e => F("serial_number", e.target.value)} />
                    </div>
                  </>}
                  <div className="col-6">
                    <label className="form-label">Type</label>
                    <select className="form-select" value={form.equipment_type} onChange={e => F("equipment_type", e.target.value)} disabled={!!editId}>
                      {TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Manufacturer</label>
                    <select className="form-select" value={form.manufacturer} onChange={e => F("manufacturer", e.target.value)} disabled={!!editId}>
                      {MANUFACTURERS.map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                  {!editId && <>
                    <div className="col-6">
                      <label className="form-label">Model</label>
                      <input className="form-control" value={form.model} onChange={e => F("model", e.target.value)} />
                    </div>
                    <div className="col-6">
                      <label className="form-label">Year</label>
                      <input className="form-control" type="number" value={form.year} onChange={e => F("year", e.target.value)} />
                    </div>
                  </>}
                  <div className="col-6">
                    <label className="form-label">Status</label>
                    <select className="form-select" value={form.status} onChange={e => F("status", e.target.value)}>
                      <option value="available">Available</option>
                      <option value="rented">Rented</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="retired">Retired</option>
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Condition</label>
                    <select className="form-select" value={form.condition} onChange={e => F("condition", e.target.value)}>
                      <option value="excellent">Excellent</option>
                      <option value="good">Good</option>
                      <option value="fair">Fair</option>
                      <option value="poor">Poor</option>
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Site</label>
                    <select className="form-select" value={form.current_site_id} onChange={e => F("current_site_id", e.target.value)}>
                      <option value="">— None —</option>
                      {sites.map(s => <option key={s.id} value={s.id}>{s.site_id} - {s.name}</option>)}
                    </select>
                  </div>
                  <div className="col-6">
                    <label className="form-label">Engine Hours</label>
                    <input className="form-control" type="number" value={form.engine_hours} onChange={e => F("engine_hours", e.target.value)} />
                  </div>
                  <div className="col-6">
                    <label className="form-label">Fuel Level (%)</label>
                    <input className="form-control" type="number" value={form.current_fuel_level} onChange={e => F("current_fuel_level", e.target.value)} />
                  </div>
                  {!editId && <>
                    <div className="col-6">
                      <label className="form-label">Daily Rate ($)</label>
                      <input className="form-control" type="number" value={form.daily_rental_cost} onChange={e => F("daily_rental_cost", e.target.value)} />
                    </div>
                    <div className="col-6">
                      <label className="form-label">Hourly Rate ($)</label>
                      <input className="form-control" type="number" value={form.hourly_rental_cost} onChange={e => F("hourly_rental_cost", e.target.value)} />
                    </div>
                  </>}
                </div>
                <div className="d-flex gap-2 mt-4">
                  <button type="submit" className="btn btn-primary flex-fill" disabled={saving}>
                    {saving ? "Saving..." : editId ? "Update Equipment" : "Create Equipment"}
                  </button>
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
