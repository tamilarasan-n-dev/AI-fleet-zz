import { NavLink } from "react-router-dom";
import {
  MdDashboard,
  MdBuildCircle,
  MdLocationOn,
  MdPerson,
  MdAssignment,
  MdBarChart,
  MdNotifications,
  MdQrCode,
  MdTrendingUp,
  MdWarning,
  MdEngineering,
  MdAttachMoney,
  MdSmartToy,
} from "react-icons/md";
import { useAuth } from "../../context/AuthContext";

const navItems = [
  { path: "/", icon: MdDashboard, label: "Dashboard" },
  { path: "/equipment", icon: MdBuildCircle, label: "Equipment" },
  { path: "/sites", icon: MdLocationOn, label: "Sites" },
  { path: "/operators", icon: MdPerson, label: "Operators" },
  { path: "/rentals", icon: MdAssignment, label: "Rentals" },
  { path: "/usage", icon: MdBarChart, label: "Usage Logs" },
  { path: "/analytics", icon: MdTrendingUp, label: "Analytics" },
  { path: "/alerts", icon: MdNotifications, label: "Alerts" },
  { path: "/qr", icon: MdQrCode, label: "QR Check In/Out" },
  { path: "/demand", icon: MdTrendingUp, label: "Demand Forecast" },
  { path: "/anomalies", icon: MdWarning, label: "Anomaly Detection" },
  { path: "/maintenance", icon: MdEngineering, label: "Maintenance" },
  { path: "/costs", icon: MdAttachMoney, label: "Cost Intelligence" },
  { path: "/recommendations", icon: MdSmartToy, label: "AI Copilot" },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="brand">
          <MdSmartToy size={28} />
          <div>
            <h5 className="m-0">Fleet AI</h5>
            <small className="text-muted">Intelligence Platform</small>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === "/"}
            className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
          >
            <item.icon size={20} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{user?.full_name?.charAt(0) || "U"}</div>
          <div>
            <div className="user-name">{user?.full_name}</div>
            <div className="user-role">{user?.role?.replace("_", " ")}</div>
          </div>
        </div>
        <button className="btn btn-sm btn-outline-danger w-100 mt-2" onClick={logout}>
          Logout
        </button>
      </div>
    </div>
  );
}
