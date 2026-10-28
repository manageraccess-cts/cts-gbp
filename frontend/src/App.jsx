import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/Login";

/* =========================================================
   ADMIN LAYOUT
========================================================= */

import AdminLayout from "./layouts/AdminLayout";

/* =========================================================
   ADMIN PAGES
========================================================= */

import AdminDashboard from "./pages/AdminDashboard";
import AdminClients from "./pages/AdminClients";
import GoogleMapping from "./pages/GoogleMapping";
import AdminSyncCenter from "./pages/AdminSyncCenter";
import AdminAiPostingCenter from "./pages/AdminAiPostingCenter";
import AdminReviews from "./pages/AdminReviews";
import AdminReviewHistory from "./pages/AdminReviewHistory";
import AdminPosterHistory from "./pages/AdminPosterHistory";

/* =========================================================
   CLIENT LAYOUT
========================================================= */

import ClientLayout from "./layouts/ClientLayout";

/* =========================================================
   CLIENT PAGES
========================================================= */

import ClientDashboard from "./pages/ClientDashboard";
import ClientBusinessProfile from "./pages/ClientBusinessProfile";
import ClientVisibilityReach from "./pages/ClientVisibilityReach";
import ClientCustomerActions from "./pages/ClientCustomerActions";
import ClientSearchKeywords from "./pages/ClientSearchKeywords";
import ClientDailyPerformance from "./pages/ClientDailyPerformance";
import ClientServiceStatus from "./pages/ClientServiceStatus";
import ClientSupport from "./pages/ClientSupport";
import ClientMyAccount from "./pages/ClientMyAccount";

import "./css/global.css";

/* =========================================================
   GET LOGGED USER
========================================================= */

const getUser = () => {
  try {
    const user = localStorage.getItem("user");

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

/* =========================================================
   PROTECTED ROUTE
========================================================= */

const ProtectedRoute = ({
  children,
  allowedRole,
}) => {
  const token =
    localStorage.getItem("token");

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

/* =========================================================
   APP
========================================================= */

function App() {
  const user =
    getUser();

  return (
    <Routes>
      {/* =====================================================
          ROOT
      ====================================================== */}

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

      {/* =====================================================
          LOGIN
      ====================================================== */}

      <Route
        path="/login"
        element={<Login />}
      />

      {/* =====================================================
          ADMIN DASHBOARD
      ====================================================== */}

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

      {/* =====================================================
          ADMIN CLIENTS & SERVICES
      ====================================================== */}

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

      {/* =====================================================
          GOOGLE MAPPING
      ====================================================== */}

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

      {/* =====================================================
          AI POSTING CENTER
      ====================================================== */}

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

      {/* =====================================================
    POSTER HISTORY
====================================================== */}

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

      {/* =====================================================
          REVIEW MANAGEMENT
      ====================================================== */}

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

      {/* =====================================================
    REVIEW REPLY HISTORY
====================================================== */}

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

      {/* =====================================================
          SYNC CENTER
      ====================================================== */}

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

      {/* =====================================================
          CLIENT DASHBOARD
      ====================================================== */}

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

      {/* =====================================================
          CLIENT BUSINESS PROFILE
      ====================================================== */}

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

      {/* =====================================================
          CLIENT VISIBILITY & REACH
      ====================================================== */}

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

      {/* =====================================================
          CLIENT CUSTOMER ACTIONS
      ====================================================== */}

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

      {/* =====================================================
          CLIENT SEARCH KEYWORDS
      ====================================================== */}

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

      {/* =====================================================
          CLIENT DAILY PERFORMANCE
      ====================================================== */}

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

      {/* =====================================================
          CLIENT SERVICE STATUS
      ====================================================== */}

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

      {/* =====================================================
          CLIENT SUPPORT
      ====================================================== */}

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

      {/* =====================================================
          CLIENT MY ACCOUNT
      ====================================================== */}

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

      {/* =====================================================
          ADMIN PREVIEW OF CLIENT DASHBOARD
      ====================================================== */}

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

      {/* =====================================================
          FALLBACK
      ====================================================== */}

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