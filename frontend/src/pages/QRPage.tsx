import { useState } from "react";
import { MdQrCode, MdLogin, MdLogout } from "react-icons/md";
import { qrApi } from "../api/services";

export default function QRPage() {
  const [equipmentCode, setEquipmentCode] = useState("");
  const [scanned, setScanned] = useState<any>(null);
  const [mode, setMode] = useState<"scan" | "checkin" | "checkout">("scan");
  const [formData, setFormData] = useState({
    engine_hours: 0,
    fuel_level: 0,
    runtime_hours: 0,
    idle_hours: 0,
    fuel_consumed: 0,
    notes: "",
  });
  const [message, setMessage] = useState("");

  const handleScan = async () => {
    try {
      const { data } = await qrApi.scan(equipmentCode);
      setScanned(data);
      setMessage("");
    } catch {
      setMessage("Equipment not found");
    }
  };

  const handleCheckIn = async () => {
    try {
      const { data } = await qrApi.checkIn({
        equipment_code: equipmentCode,
        engine_hours: formData.engine_hours,
        fuel_level: formData.fuel_level,
      });
      setMessage(data.message);
      setScanned(null);
    } catch {
      setMessage("Check-in failed");
    }
  };

  const handleCheckOut = async () => {
    try {
      const { data } = await qrApi.checkOut({
        equipment_code: equipmentCode,
        runtime_hours: formData.runtime_hours,
        engine_hours: formData.engine_hours,
        fuel_consumed: formData.fuel_consumed,
        idle_hours: formData.idle_hours,
      });
      setMessage(data.message);
      setScanned(null);
    } catch {
      setMessage("Check-out failed");
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>📱 QR Check-In / Check-Out</h2>
        <p className="text-muted">Scan equipment QR code or enter ID manually</p>
      </div>

      <div className="qr-layout">
        <div className="card dashboard-card">
          <div className="card-header"><h5><MdQrCode /> Scan Equipment</h5></div>
          <div className="card-body">
            <div className="qr-scan-area">
              <MdQrCode size={120} className="text-muted" />
              <p className="text-muted mt-2">Camera QR scanning (simulated)</p>
            </div>
            <div className="input-group mt-3">
              <input
                type="text"
                className="form-control"
                placeholder="Enter Equipment ID (e.g., EQX0001)"
                value={equipmentCode}
                onChange={(e) => setEquipmentCode(e.target.value.toUpperCase())}
              />
              <button className="btn btn-primary" onClick={handleScan}>Scan</button>
            </div>
          </div>
        </div>

        {scanned && (
          <div className="card dashboard-card">
            <div className="card-header"><h5>Equipment Details</h5></div>
            <div className="card-body">
              <div className="detail-grid">
                <div><strong>ID:</strong> {scanned.equipment?.equipment_id}</div>
                <div><strong>Type:</strong> {scanned.equipment?.type}</div>
                <div><strong>Status:</strong> <span className={`badge bg-${scanned.equipment?.status === "available" ? "success" : "primary"}`}>{scanned.equipment?.status}</span></div>
                <div><strong>Engine Hours:</strong> {scanned.equipment?.engine_hours}h</div>
                <div><strong>Fuel Level:</strong> {scanned.equipment?.fuel_level}%</div>
              </div>

              <div className="d-flex gap-2 mt-3">
                {scanned.can_check_in && (
                  <button className="btn btn-success flex-fill" onClick={() => setMode("checkin")}>
                    <MdLogin /> Check In
                  </button>
                )}
                {scanned.can_check_out && (
                  <button className="btn btn-warning flex-fill" onClick={() => setMode("checkout")}>
                    <MdLogout /> Check Out
                  </button>
                )}
              </div>

              {mode === "checkin" && (
                <div className="mt-3">
                  <h6>Check-In Details</h6>
                  <div className="mb-2">
                    <label className="form-label">Engine Hours</label>
                    <input type="number" className="form-control" value={formData.engine_hours} onChange={(e) => setFormData({ ...formData, engine_hours: +e.target.value })} />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Fuel Level (%)</label>
                    <input type="number" className="form-control" value={formData.fuel_level} onChange={(e) => setFormData({ ...formData, fuel_level: +e.target.value })} />
                  </div>
                  <button className="btn btn-success w-100" onClick={handleCheckIn}>Confirm Check-In</button>
                </div>
              )}

              {mode === "checkout" && (
                <div className="mt-3">
                  <h6>Check-Out Details</h6>
                  <div className="mb-2">
                    <label className="form-label">Runtime Hours</label>
                    <input type="number" className="form-control" value={formData.runtime_hours} onChange={(e) => setFormData({ ...formData, runtime_hours: +e.target.value })} />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Idle Hours</label>
                    <input type="number" className="form-control" value={formData.idle_hours} onChange={(e) => setFormData({ ...formData, idle_hours: +e.target.value })} />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Engine Hours</label>
                    <input type="number" className="form-control" value={formData.engine_hours} onChange={(e) => setFormData({ ...formData, engine_hours: +e.target.value })} />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Fuel Consumed (L)</label>
                    <input type="number" className="form-control" value={formData.fuel_consumed} onChange={(e) => setFormData({ ...formData, fuel_consumed: +e.target.value })} />
                  </div>
                  <button className="btn btn-warning w-100" onClick={handleCheckOut}>Confirm Check-Out</button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {message && <div className="alert alert-info mt-3">{message}</div>}
    </div>
  );
}
