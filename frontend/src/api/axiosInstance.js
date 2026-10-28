import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    "http://localhost:5000/api",
});


// =====================================================
// REQUEST INTERCEPTOR
// Attach JWT from current browser tab only
// =====================================================

api.interceptors.request.use(
  (config) => {
    const token =
      sessionStorage.getItem(
        "token"
      );

    if (token) {
      config.headers.Authorization =
        `Bearer ${token}`;
    }

    return config;
  },

  (error) => {
    return Promise.reject(
      error
    );
  }
);


// =====================================================
// RESPONSE INTERCEPTOR
// Remove invalid / expired session
// =====================================================

api.interceptors.response.use(
  (response) => response,

  (error) => {
    if (
      error.response?.status ===
      401
    ) {
      const requestUrl =
        String(
          error.config?.url || ""
        );

      // Do not redirect while login itself is failing
      if (
        !requestUrl.includes(
          "/auth/login"
        )
      ) {

        // Current tab session
        sessionStorage.removeItem(
          "token"
        );

        sessionStorage.removeItem(
          "user"
        );

        // Clean old persistent login data
        // left from previous localStorage system
        localStorage.removeItem(
          "token"
        );

        localStorage.removeItem(
          "user"
        );

        if (
          window.location.pathname !==
          "/login"
        ) {
          window.location.replace(
            "/login"
          );
        }
      }
    }

    return Promise.reject(
      error
    );
  }
);


export default api;