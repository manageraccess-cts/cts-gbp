import { useEffect, useState } from "react";

import api from "../api/axiosInstance";

import { Link } from "react-router-dom";

import "../css/adminClients.css";

/* =========================================================
   EMPTY FORM
========================================================= */

const emptyForm = {
  businessName: "",
  clientPhone: "",
  businessCategory: "",
  businessSubCategory: "",
  businessLocation: "",

  clientStatus: "active",
  serviceStatus: "active",
  serviceStartedDate: "",

  services: {
    contactUpdate: false,
    photoshootUpdate: false,
    gbpOptimization: false,
    gbpMonthlyPosting: false,
    aiWeeklyPoster: false,
    reviewReplyManagement: false,
    performanceReport: true,
  },

  postingSettings: {
    autoPostEnabled: false,
    postFrequency: "weekly",
    postDay: "Monday",
    language: "English",
    tone: "professional",
    monthlyPostLimit: 4,
  },

  businessProfile: {
    businessNature: "",
    targetKeywords: "",
    servicesOffered: "",
    targetArea: "",
  },
};

/* =========================================================
   HELPERS
========================================================= */

const isPgBusiness = (category = "") => {
  const text = String(category).toLowerCase();

  return (
    text.includes("pg") ||
    text.includes("paying guest") ||
    text.includes("hostel") ||
    text.includes("coliving") ||
    text.includes("co-living") ||
    text.includes("co living")
  );
};

const formatDateForInput = (dateValue) => {
  if (!dateValue) return "";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "";

  const offset = date.getTimezoneOffset();

  const localDate = new Date(
    date.getTime() - offset * 60 * 1000
  );

  return localDate
    .toISOString()
    .slice(0, 10);
};

const formatDisplayDate = (dateValue) => {
  if (!dateValue) return "-";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getDaysLeft = (dateValue) => {
  if (!dateValue) return "-";

  const today = new Date();
  const expiry = new Date(dateValue);

  if (Number.isNaN(expiry.getTime())) {
    return "-";
  }

  const diffTime =
    expiry.getTime() -
    today.getTime();

  const daysLeft = Math.ceil(
    diffTime /
      (1000 * 60 * 60 * 24)
  );

  return daysLeft;
};

/* =========================================================
   ADMIN CLIENTS
========================================================= */

const AdminClients = () => {
  const [clients, setClients] =
    useState([]);

  const [message, setMessage] =
    useState("");

  const [form, setForm] =
    useState(emptyForm);

  const [
    editingClient,
    setEditingClient,
  ] = useState(null);

  const [editForm, setEditForm] =
    useState(emptyForm);

  const [
    resetLogin,
    setResetLogin,
  ] = useState(null);

  /* =======================================================
     CLIENT SEARCH
  ======================================================= */

  const [
    clientSearch,
    setClientSearch,
  ] = useState("");

  /* =======================================================
     LOAD CLIENTS
  ======================================================= */

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const res =
        await api.get(
          "/cts/clients"
        );

      setClients(
        res.data.clients || []
      );
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to load clients"
      );
    }
  };

  /* =======================================================
     CLIENT SEARCH FILTER
  ======================================================= */

  const filteredClients =
    clients.filter((client) => {
      const search =
        clientSearch
          .toLowerCase()
          .trim();

      if (!search) {
        return true;
      }

      const searchableText = [
        client.clientId,
        client.businessName,
        client.clientPhone,
        client.businessLocation,
        client.googleBusinessTitle,
        client.businessCategory,
        client.businessSubCategory,
        client.clientStatus,
        client.serviceStatus,
        client.loginStatus,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(
        search
      );
    });

  /* =======================================================
     BASIC FORM CHANGE
  ======================================================= */

  const handleChange = (e) => {
    const { name, value } =
      e.target;

    setForm((prev) => {
      const updatedForm = {
        ...prev,
        [name]: value,
      };

      if (
        name ===
          "businessCategory" &&
        !isPgBusiness(value)
      ) {
        updatedForm.businessSubCategory =
          "";
      }

      return updatedForm;
    });
  };

  const handleEditChange = (e) => {
    const { name, value } =
      e.target;

    setEditForm((prev) => {
      const updatedForm = {
        ...prev,
        [name]: value,
      };

      if (
        name ===
          "businessCategory" &&
        !isPgBusiness(value)
      ) {
        updatedForm.businessSubCategory =
          "";
      }

      return updatedForm;
    });
  };

  /* =======================================================
     SERVICE CHECKBOXES
  ======================================================= */

  const handleServiceChange = (
    e
  ) => {
    const { name, checked } =
      e.target;

    setForm((prev) => {
      const updatedServices = {
        ...prev.services,
        [name]: checked,
      };

      const updatedPostingSettings =
        {
          ...prev.postingSettings,
        };

      if (
        name ===
        "gbpOptimization"
      ) {
        if (checked) {
          updatedServices.gbpMonthlyPosting =
            true;

          updatedServices.aiWeeklyPoster =
            true;

          updatedServices.performanceReport =
            true;

          updatedPostingSettings.autoPostEnabled =
            true;

          updatedPostingSettings.monthlyPostLimit =
            4;
        } else {
          updatedServices.gbpMonthlyPosting =
            false;

          updatedServices.aiWeeklyPoster =
            false;

          updatedPostingSettings.autoPostEnabled =
            false;
        }
      }

      return {
        ...prev,

        services:
          updatedServices,

        postingSettings:
          updatedPostingSettings,
      };
    });
  };

  const handleEditServiceChange = (
    e
  ) => {
    const { name, checked } =
      e.target;

    setEditForm((prev) => {
      const updatedServices = {
        ...prev.services,
        [name]: checked,
      };

      const updatedPostingSettings =
        {
          ...prev.postingSettings,
        };

      if (
        name ===
        "gbpOptimization"
      ) {
        if (checked) {
          updatedServices.gbpMonthlyPosting =
            true;

          updatedServices.aiWeeklyPoster =
            true;

          updatedServices.performanceReport =
            true;

          updatedPostingSettings.autoPostEnabled =
            true;

          updatedPostingSettings.monthlyPostLimit =
            4;
        } else {
          updatedServices.gbpMonthlyPosting =
            false;

          updatedServices.aiWeeklyPoster =
            false;

          updatedPostingSettings.autoPostEnabled =
            false;
        }
      }

      return {
        ...prev,

        services:
          updatedServices,

        postingSettings:
          updatedPostingSettings,
      };
    });
  };

  /* =======================================================
     POSTING SETTINGS
  ======================================================= */

  const handlePostingChange = (
    e
  ) => {
    const {
      name,
      value,
      type,
      checked,
    } = e.target;

    setForm((prev) => ({
      ...prev,

      postingSettings: {
        ...prev.postingSettings,

        [name]:
          type === "checkbox"
            ? checked
            : value,
      },
    }));
  };

  const handleEditPostingChange = (
    e
  ) => {
    const {
      name,
      value,
      type,
      checked,
    } = e.target;

    setEditForm((prev) => ({
      ...prev,

      postingSettings: {
        ...prev.postingSettings,

        [name]:
          type === "checkbox"
            ? checked
            : value,
      },
    }));
  };

  /* =======================================================
     BUSINESS PROFILE
  ======================================================= */

  const handleBusinessProfileChange =
    (e) => {
      const {
        name,
        value,
      } = e.target;

      setForm((prev) => ({
        ...prev,

        businessProfile: {
          ...prev.businessProfile,

          [name]: value,
        },
      }));
    };

  const handleEditBusinessProfileChange =
    (e) => {
      const {
        name,
        value,
      } = e.target;

      setEditForm((prev) => ({
        ...prev,

        businessProfile: {
          ...prev.businessProfile,

          [name]: value,
        },
      }));
    };

  /* =======================================================
     CREATE CLIENT
  ======================================================= */

  const createClient = async (e) => {
    e.preventDefault();

    setMessage("");
    setResetLogin(null);

    try {
      const res =
        await api.post(
          "/cts/clients",
          form
        );

      setMessage(
        res.data.message
      );

      setResetLogin(
        res.data.login ||
          null
      );

      setForm(emptyForm);

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to create client"
      );
    }
  };

  /* =======================================================
     OPEN EDIT CLIENT
  ======================================================= */

  const openEdit = (client) => {
    setEditingClient(client);

    setEditForm({
      businessName:
        client.businessName ||
        "",

      clientPhone:
        client.clientPhone ||
        "",

      businessCategory:
        client.businessCategory ||
        "",

      businessSubCategory:
        client.businessSubCategory ||
        "",

      businessLocation:
        client.businessLocation ||
        "",

      clientStatus:
        client.clientStatus ||
        "active",

      serviceStatus:
        client.serviceStatus ||
        "active",

      serviceStartedDate:
        formatDateForInput(
          client.serviceStartedDate
        ),

      services: {
        contactUpdate:
          !!client.services
            ?.contactUpdate,

        photoshootUpdate:
          !!client.services
            ?.photoshootUpdate,

        gbpOptimization:
          !!client.services
            ?.gbpOptimization,

        gbpMonthlyPosting:
          !!client.services
            ?.gbpMonthlyPosting,

        aiWeeklyPoster:
          !!client.services
            ?.aiWeeklyPoster,

        reviewReplyManagement:
          !!client.services
            ?.reviewReplyManagement,

        performanceReport:
          client.services
            ?.performanceReport ===
          undefined
            ? true
            : !!client.services
                ?.performanceReport,
      },

      postingSettings: {
        autoPostEnabled:
          !!client
            .postingSettings
            ?.autoPostEnabled,

        postFrequency:
          client
            .postingSettings
            ?.postFrequency ||
          "weekly",

        postDay:
          client
            .postingSettings
            ?.postDay ||
          "Monday",

        language:
          client
            .postingSettings
            ?.language ||
          "English",

        tone:
          client
            .postingSettings
            ?.tone ||
          "professional",

        monthlyPostLimit:
          client
            .postingSettings
            ?.monthlyPostLimit ||
          4,
      },

      businessProfile: {
        businessNature:
          client
            .businessProfile
            ?.businessNature ||
          "",

        targetKeywords:
          Array.isArray(
            client
              .businessProfile
              ?.targetKeywords
          )
            ? client.businessProfile.targetKeywords.join(
                ", "
              )
            : "",

        servicesOffered:
          Array.isArray(
            client
              .businessProfile
              ?.servicesOffered
          )
            ? client.businessProfile.servicesOffered.join(
                ", "
              )
            : "",

        targetArea:
          client
            .businessProfile
            ?.targetArea ||
          "",
      },
    });

    setMessage("");
    setResetLogin(null);
  };

  /* =======================================================
     UPDATE CLIENT
  ======================================================= */

  const updateClient = async (e) => {
    e.preventDefault();

    if (!editingClient) {
      return;
    }

    try {
      const res =
        await api.put(
          `/cts/clients/${editingClient.clientId}`,
          editForm
        );

      setMessage(
        res.data.message
      );

      setEditingClient(
        null
      );

      setEditForm(
        emptyForm
      );

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to update client"
      );
    }
  };

  /* =======================================================
     DELETE CLIENT
  ======================================================= */

  const deleteClient = async (
    client
  ) => {
    const confirmDelete =
      window.confirm(
        `Are you sure you want to delete ${client.businessName}?`
      );

    if (!confirmDelete) {
      return;
    }

    try {
      const res =
        await api.delete(
          `/cts/clients/${client.clientId}`
        );

      setMessage(
        res.data.message
      );

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to delete client"
      );
    }
  };

  /* =======================================================
     LOGIN STATUS
  ======================================================= */

  const toggleLoginStatus =
    async (client) => {
      const newStatus =
        client.loginStatus ===
        "active"
          ? "inactive"
          : "active";

      try {
        const res =
          await api.patch(
            `/cts/clients/${client.clientId}/login-status`,
            {
              status:
                newStatus,
            }
          );

        setMessage(
          res.data.message
        );

        loadClients();
      } catch (error) {
        setMessage(
          error.response?.data
            ?.message ||
            "Failed to update login status"
        );
      }
    };

  /* =======================================================
     RESET PASSWORD
  ======================================================= */

  const resetPassword = async (
    client
  ) => {
    const confirmReset =
      window.confirm(
        `Reset password for ${client.businessName}?`
      );

    if (!confirmReset) {
      return;
    }

    try {
      const res =
        await api.post(
          `/cts/clients/${client.clientId}/reset-password`
        );

      setMessage(
        res.data.message
      );

      setResetLogin(
        res.data.login
      );

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to reset password"
      );
    }
  };

  /* =======================================================
     RENEW SERVICE
  ======================================================= */

  const renewService = async (
    client
  ) => {
    const confirmRenew =
      window.confirm(
        `Renew service for ${client.businessName} for 1 more year?`
      );

    if (!confirmRenew) {
      return;
    }

    try {
      const res =
        await api.post(
          `/cts/clients/${client.clientId}/renew-service`
        );

      setMessage(
        res.data.message
      );

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to renew service"
      );
    }
  };

  /* =======================================================
     STOP SERVICE
  ======================================================= */

  const stopService = async (
    client
  ) => {
    const confirmStop =
      window.confirm(
        `Stop service for ${client.businessName}? Auto posting will be disabled.`
      );

    if (!confirmStop) {
      return;
    }

    try {
      const res =
        await api.post(
          `/cts/clients/${client.clientId}/stop-service`
        );

      setMessage(
        res.data.message
      );

      loadClients();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
          "Failed to stop service"
      );
    }
  };

  /* =======================================================
     REUSABLE SERVICE FIELDS
  ======================================================= */

  const renderServiceFields = ({
    data,
    onMainChange,
    onServiceChange,
    onPostingChange,
    onBusinessProfileChange,
    isEdit = false,
  }) => {
    return (
      <>
        {/* ===============================================
            SERVICE DETAILS
        =============================================== */}

        <div className="form-section full-width">
          <h3>
            Service Details
          </h3>

          <div className="form-grid">
            <div>
              <label>
                Client Status
              </label>

              <select
                name="clientStatus"
                value={
                  data.clientStatus
                }
                onChange={
                  onMainChange
                }
              >
                <option value="active">
                  Active
                </option>

                <option value="inactive">
                  Inactive
                </option>
              </select>
            </div>

            {isEdit && (
              <div>
                <label>
                  Service Status
                </label>

                <select
                  name="serviceStatus"
                  value={
                    data.serviceStatus
                  }
                  onChange={
                    onMainChange
                  }
                >
                  <option value="active">
                    Active
                  </option>

                  <option value="expired">
                    Expired
                  </option>

                  <option value="renewed">
                    Renewed
                  </option>

                  <option value="stopped">
                    Stopped
                  </option>
                </select>
              </div>
            )}

            <div>
              <label>
                Service Started
                Date
              </label>

              <input
                type="date"
                name="serviceStartedDate"
                value={
                  data.serviceStartedDate
                }
                onChange={
                  onMainChange
                }
                required
              />
            </div>
          </div>
        </div>

        {/* ===============================================
            SERVICES
        =============================================== */}

        <div className="form-section full-width">
          <h3>
            Services Selected
          </h3>

          <div className="checkbox-grid">
            <label>
              <input
                type="checkbox"
                name="contactUpdate"
                checked={
                  data.services
                    .contactUpdate
                }
                onChange={
                  onServiceChange
                }
              />

              Contact Update
            </label>

            <label>
              <input
                type="checkbox"
                name="photoshootUpdate"
                checked={
                  data.services
                    .photoshootUpdate
                }
                onChange={
                  onServiceChange
                }
              />

              Photoshoot Update
            </label>

            <label>
              <input
                type="checkbox"
                name="gbpOptimization"
                checked={
                  data.services
                    .gbpOptimization
                }
                onChange={
                  onServiceChange
                }
              />

              GBP Optimization
            </label>

            <label>
              <input
                type="checkbox"
                name="gbpMonthlyPosting"
                checked={
                  data.services
                    .gbpMonthlyPosting
                }
                onChange={
                  onServiceChange
                }
              />

              GBP Monthly
              Posting
            </label>

            <label>
              <input
                type="checkbox"
                name="aiWeeklyPoster"
                checked={
                  data.services
                    .aiWeeklyPoster
                }
                onChange={
                  onServiceChange
                }
              />

              AI Weekly Poster
            </label>

            <label>
              <input
                type="checkbox"
                name="reviewReplyManagement"
                checked={
                  data.services
                    .reviewReplyManagement
                }
                onChange={
                  onServiceChange
                }
              />

              Review Reply
              Management
            </label>

            <label>
              <input
                type="checkbox"
                name="performanceReport"
                checked={
                  data.services
                    .performanceReport
                }
                onChange={
                  onServiceChange
                }
              />

              Performance Report
              Access
            </label>
          </div>

          <p className="small-muted">
            If GBP Optimization
            is selected, AI
            Weekly Poster and GBP
            Monthly Posting will
            be enabled
            automatically.
          </p>
        </div>

        {/* ===============================================
            POSTING SETTINGS
        =============================================== */}

        <div className="form-section full-width">
          <h3>
            Posting Settings
          </h3>

          <div className="form-grid">
            <label className="checkbox-line">
              <input
                type="checkbox"
                name="autoPostEnabled"
                checked={
                  data
                    .postingSettings
                    .autoPostEnabled
                }
                onChange={
                  onPostingChange
                }
              />

              Auto Post Enabled
            </label>

            <div>
              <label>
                Post Frequency
              </label>

              <select
                name="postFrequency"
                value={
                  data
                    .postingSettings
                    .postFrequency
                }
                onChange={
                  onPostingChange
                }
              >
                <option value="weekly">
                  Weekly
                </option>

                <option value="monthly">
                  Monthly
                </option>
              </select>
            </div>

            <div>
              <label>
                Post Day
              </label>

              <select
                name="postDay"
                value={
                  data
                    .postingSettings
                    .postDay
                }
                onChange={
                  onPostingChange
                }
              >
                <option value="Monday">
                  Monday
                </option>

                <option value="Tuesday">
                  Tuesday
                </option>

                <option value="Wednesday">
                  Wednesday
                </option>

                <option value="Thursday">
                  Thursday
                </option>

                <option value="Friday">
                  Friday
                </option>

                <option value="Saturday">
                  Saturday
                </option>

                <option value="Sunday">
                  Sunday
                </option>
              </select>
            </div>

            <div>
              <label>
                Language
              </label>

              <select
                name="language"
                value={
                  data
                    .postingSettings
                    .language
                }
                onChange={
                  onPostingChange
                }
              >
                <option value="English">
                  English
                </option>

                <option value="Kannada">
                  Kannada
                </option>

                <option value="Hindi">
                  Hindi
                </option>

                <option value="Telugu">
                  Telugu
                </option>

                <option value="English + Kannada">
                  English +
                  Kannada
                </option>
              </select>
            </div>

            <div>
              <label>
                Tone
              </label>

              <select
                name="tone"
                value={
                  data
                    .postingSettings
                    .tone
                }
                onChange={
                  onPostingChange
                }
              >
                <option value="professional">
                  Professional
                </option>

                <option value="friendly">
                  Friendly
                </option>

                <option value="premium">
                  Premium
                </option>

                <option value="local">
                  Local
                </option>

                <option value="promotional">
                  Promotional
                </option>
              </select>
            </div>

            <div>
              <label>
                Monthly Post Limit
              </label>

              <input
                type="number"
                name="monthlyPostLimit"
                min="0"
                max="10"
                value={
                  data
                    .postingSettings
                    .monthlyPostLimit
                }
                onChange={
                  onPostingChange
                }
              />
            </div>
          </div>
        </div>

        {/* ===============================================
            BUSINESS PROFILE
        =============================================== */}

        <div className="form-section full-width">
          <h3>
            Business Profile for AI
            Content
          </h3>

          <div className="form-grid">
            <input
              name="businessNature"
              placeholder="Business Nature Ex: Salon, PG, Hardware Shop"
              value={
                data.businessProfile
                  .businessNature
              }
              onChange={
                onBusinessProfileChange
              }
            />

            <input
              name="targetArea"
              placeholder="Target Area Ex: HSR Layout, Whitefield"
              value={
                data.businessProfile
                  .targetArea
              }
              onChange={
                onBusinessProfileChange
              }
            />

            <textarea
              name="targetKeywords"
              placeholder="Target Keywords comma separated Ex: beauty salon near me, salon in HSR Layout"
              value={
                data.businessProfile
                  .targetKeywords
              }
              onChange={
                onBusinessProfileChange
              }
            />

            <textarea
              name="servicesOffered"
              placeholder="Services Offered comma separated Ex: Haircut, Facial, Hair Spa"
              value={
                data.businessProfile
                  .servicesOffered
              }
              onChange={
                onBusinessProfileChange
              }
            />
          </div>
        </div>
      </>
    );
  };

  /* =======================================================
     PAGE
  ======================================================= */

  return (
    <div className="admin-clients-page">
      <h1>
        Admin Clients Page
      </h1>

      <p>
        Create clients, select opted
        services, set service start
        date, and control AI weekly
        posting eligibility.
      </p>

      {/* ===================================================
          MESSAGES
      ==================================================== */}

      {message && (
        <div className="info-box">
          {message}
        </div>
      )}

      {resetLogin && (
        <div className="success-box">
          <h3>
            Client Login Details
          </h3>

          <p>
            <b>Phone:</b>{" "}
            {resetLogin.phone}
          </p>

          <p>
            <b>Password:</b>{" "}
            {resetLogin.password ||
              resetLogin.defaultPassword}
          </p>
        </div>
      )}

      {/* ===================================================
          ADD CLIENT
      ==================================================== */}

      <div className="content-card">
        <h2>
          Add New CTS Client
        </h2>

        <form
          className="form-grid"
          onSubmit={
            createClient
          }
        >
          <input
            name="businessName"
            placeholder="Business Name"
            value={
              form.businessName
            }
            onChange={
              handleChange
            }
            required
          />

          <input
            name="clientPhone"
            placeholder="Client Phone"
            value={
              form.clientPhone
            }
            onChange={
              handleChange
            }
            required
          />

          <input
            name="businessCategory"
            placeholder="Business Category"
            value={
              form.businessCategory
            }
            onChange={
              handleChange
            }
          />

          {isPgBusiness(
            form.businessCategory
          ) && (
            <div>
              <label>
                PG Type
              </label>

              <select
                name="businessSubCategory"
                value={
                  form.businessSubCategory
                }
                onChange={
                  handleChange
                }
                required
              >
                <option value="">
                  Select PG Type
                </option>

                <option value="ladies_pg">
                  Ladies / Women's PG
                </option>

                <option value="gents_pg">
                  Gents / Men's PG
                </option>

                <option value="coliving_mixed">
                  Co-living / Mixed
                </option>

                <option value="unspecified_pg">
                  General /
                  Unspecified PG
                </option>
              </select>

              <p className="small-muted">
                Used by AI poster
                generation to choose
                the correct visual
                audience.
              </p>
            </div>
          )}

          <input
            name="businessLocation"
            placeholder="Business Location"
            value={
              form.businessLocation
            }
            onChange={
              handleChange
            }
          />

          {renderServiceFields({
            data: form,

            onMainChange:
              handleChange,

            onServiceChange:
              handleServiceChange,

            onPostingChange:
              handlePostingChange,

            onBusinessProfileChange:
              handleBusinessProfileChange,
          })}

          <button type="submit">
            Create Client
          </button>
        </form>
      </div>

      {/* ===================================================
          EDIT CLIENT
      ==================================================== */}

      {editingClient && (
        <div className="content-card edit-card">
          <div className="section-header">
            <h2>
              Edit Client -{" "}
              {
                editingClient.clientId
              }
            </h2>

            <button
              className="mini-btn danger"
              type="button"
              onClick={() =>
                setEditingClient(
                  null
                )
              }
            >
              Close
            </button>
          </div>

          <form
            className="form-grid"
            onSubmit={
              updateClient
            }
          >
            <input
              name="businessName"
              placeholder="Business Name"
              value={
                editForm.businessName
              }
              onChange={
                handleEditChange
              }
              required
            />

            <input
              name="clientPhone"
              placeholder="Client Phone"
              value={
                editForm.clientPhone
              }
              onChange={
                handleEditChange
              }
              required
            />

            <input
              name="businessCategory"
              placeholder="Business Category"
              value={
                editForm.businessCategory
              }
              onChange={
                handleEditChange
              }
            />

            {isPgBusiness(
              editForm.businessCategory
            ) && (
              <div>
                <label>
                  PG Type
                </label>

                <select
                  name="businessSubCategory"
                  value={
                    editForm.businessSubCategory
                  }
                  onChange={
                    handleEditChange
                  }
                  required
                >
                  <option value="">
                    Select PG Type
                  </option>

                  <option value="ladies_pg">
                    Ladies / Women's
                    PG
                  </option>

                  <option value="gents_pg">
                    Gents / Men's PG
                  </option>

                  <option value="coliving_mixed">
                    Co-living /
                    Mixed
                  </option>

                  <option value="unspecified_pg">
                    General /
                    Unspecified PG
                  </option>
                </select>

                <p className="small-muted">
                  Used by AI poster
                  generation to choose
                  the correct visual
                  audience.
                </p>
              </div>
            )}

            <input
              name="businessLocation"
              placeholder="Business Location"
              value={
                editForm.businessLocation
              }
              onChange={
                handleEditChange
              }
            />

            {renderServiceFields({
              data: editForm,

              onMainChange:
                handleEditChange,

              onServiceChange:
                handleEditServiceChange,

              onPostingChange:
                handleEditPostingChange,

              onBusinessProfileChange:
                handleEditBusinessProfileChange,

              isEdit: true,
            })}

            <button type="submit">
              Update Client
            </button>
          </form>
        </div>
      )}

      {/* ===================================================
          CLIENT LIST
      ==================================================== */}

      <div className="content-card">
        <h2>
          Client List
        </h2>

        {/* ===============================================
            CLIENT SEARCH
        =============================================== */}

        <div className="client-list-search-bar">
          <div className="client-list-search-input">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle
                cx="11"
                cy="11"
                r="7"
              />

              <path d="m20 20-4-4" />
            </svg>

            <input
              type="text"
              placeholder="Search by client ID, business name, phone, location or Google business..."
              value={
                clientSearch
              }
              onChange={(e) =>
                setClientSearch(
                  e.target.value
                )
              }
            />

            {clientSearch && (
              <button
                type="button"
                className="client-list-search-clear"
                onClick={() =>
                  setClientSearch(
                    ""
                  )
                }
              >
                Clear
              </button>
            )}
          </div>

          <div className="client-list-search-count">
            <strong>
              {
                filteredClients.length
              }
            </strong>

            <span>
              {filteredClients.length ===
              1
                ? "Client"
                : "Clients"}
            </span>
          </div>
        </div>

        {/* ===============================================
            CLIENT TABLE
        =============================================== */}

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>
                  Client ID
                </th>

                <th>
                  Business
                </th>

                <th>
                  Phone
                </th>

                <th>
                  Location
                </th>

                <th>
                  Service
                </th>

                <th>
                  Expiry
                </th>

                <th>
                  API Status
                </th>

                <th>
                  Login Status
                </th>

                <th>
                  Google Business
                </th>

                <th>
                  Dashboard
                </th>

                <th>
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {filteredClients.map(
                (client) => {
                  const daysLeft =
                    getDaysLeft(
                      client.serviceExpiryDate
                    );

                  const isOptimization =
                    !!client.services
                      ?.gbpOptimization;

                  const isAutoPost =
                    !!client
                      .postingSettings
                      ?.autoPostEnabled;

                  return (
                    <tr
                      key={
                        client._id ||
                        client.clientId
                      }
                    >
                      <td>
                        {
                          client.clientId
                        }
                      </td>

                      <td>
                        {
                          client.businessName
                        }
                      </td>

                      <td>
                        {
                          client.clientPhone
                        }
                      </td>

                      <td>
                        {client.businessLocation ||
                          "-"}
                      </td>

                      {/* SERVICE */}

                      <td>
                        {isOptimization ? (
                          <span className="status-success">
                            Optimization
                          </span>
                        ) : client
                            .services
                            ?.contactUpdate ? (
                          <span className="status-pending">
                            Contact Update
                          </span>
                        ) : client
                            .services
                            ?.photoshootUpdate ? (
                          <span className="status-pending">
                            Photoshoot
                          </span>
                        ) : (
                          <span className="status-pending">
                            Basic
                          </span>
                        )}

                        {isAutoPost && (
                          <div className="small-muted">
                            Auto Post ON
                          </div>
                        )}
                      </td>

                      {/* EXPIRY */}

                      <td>
                        <div>
                          {formatDisplayDate(
                            client.serviceExpiryDate
                          )}
                        </div>

                        {daysLeft !==
                          "-" &&
                          daysLeft <=
                            5 &&
                          daysLeft >=
                            0 && (
                            <span className="status-danger">
                              {
                                daysLeft
                              }{" "}
                              days left
                            </span>
                          )}

                        {daysLeft !==
                          "-" &&
                          daysLeft <
                            0 && (
                            <span className="status-danger">
                              Expired
                            </span>
                          )}
                      </td>

                      {/* API */}

                      <td>
                        {client.apiConnected ? (
                          <span className="status-success">
                            Mapped
                          </span>
                        ) : (
                          <span className="status-pending">
                            Not Mapped
                          </span>
                        )}
                      </td>

                      {/* LOGIN */}

                      <td>
                        {client.loginStatus ===
                        "active" ? (
                          <span className="status-success">
                            Active
                          </span>
                        ) : client.loginStatus ===
                          "inactive" ? (
                          <span className="status-danger">
                            Inactive
                          </span>
                        ) : (
                          <span className="status-pending">
                            Not Created
                          </span>
                        )}
                      </td>

                      {/* GOOGLE BUSINESS */}

                      <td>
                        {client.googleBusinessTitle ||
                          "-"}
                      </td>

                      {/* DASHBOARD */}

                      <td>
                        <Link
                          className="small-link"
                          to={`/client-dashboard/${client.clientId}?year=2026&month=6`}
                        >
                          View
                        </Link>
                      </td>

                      {/* ACTIONS */}

                      <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() =>
                              openEdit(
                                client
                              )
                            }
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="mini-btn warning"
                            onClick={() =>
                              toggleLoginStatus(
                                client
                              )
                            }
                          >
                            {client.loginStatus ===
                            "active"
                              ? "Deactivate"
                              : "Activate"}
                          </button>

                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() =>
                              resetPassword(
                                client
                              )
                            }
                          >
                            Reset Password
                          </button>

                          <button
                            type="button"
                            className="mini-btn"
                            onClick={() =>
                              renewService(
                                client
                              )
                            }
                          >
                            Renew
                          </button>

                          <button
                            type="button"
                            className="mini-btn warning"
                            onClick={() =>
                              stopService(
                                client
                              )
                            }
                          >
                            Stop Service
                          </button>

                          <button
                            type="button"
                            className="mini-btn danger"
                            onClick={() =>
                              deleteClient(
                                client
                              )
                            }
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }
              )}

              {filteredClients.length ===
                0 && (
                <tr>
                  <td
                    colSpan="11"
                    className="client-list-empty"
                  >
                    {clientSearch
                      ? `No clients found matching "${clientSearch}".`
                      : "No clients created yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminClients;