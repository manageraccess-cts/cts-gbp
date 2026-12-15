import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";

import AdminLayout from "./layouts/AdminLayout";

import AdminDashboard from "./pages/AdminDashboard";
import AdminClients from "./pages/AdminClients";
import GoogleMapping from "./pages/GoogleMapping";
import AdminSyncCenter from "./pages/AdminSyncCenter";
import AdminAiPostingCenter from "./pages/AdminAiPostingCenter";
import AdminReviews from "./pages/AdminReviews";
import AdminReviewHistory from "./pages/AdminReviewHistory";
import AdminPosterHistory from "./pages/AdminPosterHistory";

import ClientLayout from "./layouts/ClientLayout";

import ClientDashboard from "./pages/ClientDashboard";
import ClientBusinessProfile from "./pages/ClientBusinessProfile";
import ClientVisibilityReach from "./pages/ClientVisibilityReach";
import ClientCustomerActions from "./pages/ClientCustomerActions";
import ClientSearchKeywords from "./pages/ClientSearchKeywords";
import ClientDailyPerformance from "./pages/ClientDailyPerformance";
import ClientWorkReport from "./pages/ClientWorkReport";
import ClientServiceStatus from "./pages/ClientServiceStatus";
import ClientSupport from "./pages/ClientSupport";
import ClientMyAccount from "./pages/ClientMyAccount";

import "./css/global.css";

const getUser = () => {
  try {
    const user =
      sessionStorage.getItem(
        "user"
      );

    return user
      ? JSON.parse(user)
      : null;
  } catch (error) {
    console.error(
      "Unable to parse logged user:",
      error
    );

    return null;
  }
};

const ProtectedRoute = ({
  children,
  allowedRole,
}) => {
  const token =
    sessionStorage.getItem(
      "token"
    );

  const user =
    getUser();

  if (!token || !user) {
    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  if (
    allowedRole &&
    user.role !== allowedRole
  ) {
    if (
      user.role === "admin"
    ) {
      return (
        <Navigate
          to="/admin/dashboard"
          replace
        />
      );
    }

    if (
      user.role === "client"
    ) {
      return (
        <Navigate
          to="/client/dashboard"
          replace
        />
      );
    }

    return (
      <Navigate
        to="/login"
        replace
      />
    );
  }

  return children;
};

function App() {
  const user =
    getUser();

  return (
    <Routes>

      <Route
        path="/"
        element={
          user?.role ===
            "admin" ? (
            <Navigate
              to="/admin/dashboard"
              replace
            />
          ) : user?.role ===
            "client" ? (
            <Navigate
              to="/client/dashboard"
              replace
            />
          ) : (
            <Navigate
              to="/login"
              replace
            />
          )
        }
      />

      <Route
        path="/login"
        element={<Login />}
      />

      <Route
        path="/admin/dashboard"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminDashboard />
            </AdminLayout>
          </ProtectedRoute>
        }
      />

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
        path="/admin/poster-history"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminPosterHistory />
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
        path="/admin/review-history"
        element={
          <ProtectedRoute allowedRole="admin">
            <AdminLayout>
              <AdminReviewHistory />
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
        path="/client/work-report"
        element={
          <ProtectedRoute allowedRole="client">
            <ClientLayout>
              <ClientWorkReport />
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

      <Route
        path="*"
        element={
          user?.role ===
            "admin" ? (
            <Navigate
              to="/admin/dashboard"
              replace
            />
          ) : user?.role ===
            "client" ? (
            <Navigate
              to="/client/dashboard"
              replace
            />
          ) : (
            <Navigate
              to="/login"
              replace
            />
          )
        }
      />
    </Routes>
  );
}

export default App;