import {
  Routes,
  Route,
  NavLink,
  Navigate,
  useNavigate,
} from "react-router-dom";

import Login from "./pages/Login";

import AdminClients from "./pages/AdminClients";
import GoogleMapping from "./pages/GoogleMapping";
import AdminSyncCenter from "./pages/AdminSyncCenter";
import AdminSyncHistory from "./pages/AdminSyncHistory";
import AdminAiPostingCenter from "./pages/AdminAiPostingCenter";
import AdminReviews from "./pages/AdminReviews";

import ClientLayout from "./layouts/ClientLayout";
import ClientDashboard from "./pages/ClientDashboard";
import ClientBusinessProfile from "./pages/ClientBusinessProfile";
import ClientVisibilityReach from "./pages/ClientVisibilityReach";
import ClientCustomerActions from "./pages/ClientCustomerActions";
import ClientSearchKeywords from "./pages/ClientSearchKeywords";
import ClientDailyPerformance from "./pages/ClientDailyPerformance";
import ClientServiceStatus from "./pages/ClientServiceStatus";
import ClientPostingPlan from "./pages/ClientPostingPlan";
import ClientMonthlyReports from "./pages/ClientMonthlyReports";
import ClientSupport from "./pages/ClientSupport";
import ClientMyAccount from "./pages/ClientMyAccount";


import "./css/global.css";
import "./css/layout.css";

const getUser = () => {
  const user = localStorage.getItem("user");
  return user ? JSON.parse(user) : null;
};

const ProtectedRoute = ({ children, allowedRole }) => {
  const token = localStorage.getItem("token");
  const user = getUser();

  if (!token || !user) {
    return <Navigate to="/login" />;
  }

  if (allowedRole && user.role !== allowedRole) {
    if (user.role === "admin") {
      return <Navigate to="/admin/clients" />;
    }

    return <Navigate to="/client/dashboard" />;
  }

  return children;
};

const AdminLayout = ({ children }) => {
  const navigate = useNavigate();
  const user = getUser();

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="brand-box">
          <img
            className="sidebar-logo"
            src="/images/cts-logo.png"
            alt="Conquest Techno Solutions"
          />

          <div>
            <h2>GBP Portal</h2>
            <p>Admin Console</p>
          </div>
        </div>

        <nav className="sidebar-nav">
          <NavLink to="/admin/clients">Clients & Services</NavLink>
          <NavLink to="/admin/google-mapping">Google Mapping</NavLink>
          <NavLink to="/admin/ai-posting-center">AI Posting Center</NavLink>
          <NavLink to="/admin/reviews">Review Management</NavLink>
          <NavLink to="/admin/sync-center">Sync Center</NavLink>
          <NavLink to="/admin/sync-history">Sync History</NavLink>
        </nav>

        <div className="sidebar-profile">
          <p className="profile-label">Logged in as</p>
          <h4>{user?.name || "Admin"}</h4>
          <p>{user?.phone}</p>

          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="app-main">{children}</main>
    </div>
  );
};

function App() {
  const user = getUser();

  return (
    <Routes>
      <Route
        path="/"
        element={
          user?.role === "admin" ? (
            <Navigate to="/admin/clients" />
          ) : user?.role === "client" ? (
            <Navigate to="/client/dashboard" />
          ) : (
            <Navigate to="/login" />
          )
        }
      />

      <Route path="/login" element={<Login />} />

      {/* Admin Routes */}
      <Route
        path="/admin/clients"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminClients />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/google-mapping"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <GoogleMapping />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/ai-posting-center"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminAiPostingCenter />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
  path="/admin/reviews"
  element={
    <ProtectedRoute allowedRole="admin">
      <AdminLayout>
        <AdminReviews />
      </AdminLayout>
    </ProtectedRoute>
  }
/>

      <Route
        path="/admin/sync-center"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminSyncCenter />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/sync-history"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminSyncHistory />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

      {/* Client Routes */}
      <Route
        path="/client/dashboard"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientDashboard />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/business-profile"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientBusinessProfile />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/visibility-reach"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientVisibilityReach />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/customer-actions"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientCustomerActions />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/search-keywords"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientSearchKeywords />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/daily-performance"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientDailyPerformance />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/service-status"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientServiceStatus />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/posting-plan"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientPostingPlan />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/monthly-reports"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientMonthlyReports />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/support"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientSupport />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/client/my-account"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientMyAccount />
            </ClientLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin Preview of Client Dashboard */}
      <Route
        path="/client-dashboard/:clientId"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <ClientDashboard />
            </AdminLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default App;