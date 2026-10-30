import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const AccountIcon = ({ type }) => {
  const icons = {
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.11 5.18 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.6a2 2 0 0 1-.45 2.11L9 10.7a16 16 0 0 0 4.3 4.3l1.27-1.27a2 2 0 0 1 2.11-.45c.83.29 1.7.5 2.6.62A2 2 0 0 1 22 16.92Z" />
    ),

    role: (
      <>
        <path d="M12 3 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6l-8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),

    id: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <circle cx="8" cy="11" r="2" />
        <path d="M6 16c.7-1.5 3.3-1.5 4 0" />
        <path d="M13 10h5" />
        <path d="M13 14h4" />
      </>
    ),

    business: (
      <>
        <path d="M4 21V7l8-4 8 4v14" />
        <path d="M9 21v-6h6v6" />
      </>
    ),

    google: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 8h6" />
        <path d="M18 8v4h-6" />
      </>
    ),

    email: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    status: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 2.5 2.5L16 9" />
      </>
    ),

    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
  };

  return (
    <svg
      className="account-svg-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[type]}
    </svg>
  );
};

const AccountDetail = ({
  icon,
  label,
  value,
  featured = false,
}) => (
  <div
    className={[
      "account-detail-card",
      featured ? "account-detail-card--featured" : "",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    <div className="account-detail-icon">
      <AccountIcon type={icon} />
    </div>

    <div className="account-detail-content">
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  </div>
);

const ClientMyAccount = () => {
  const loggedUser = JSON.parse(
    sessionStorage.getItem("user")|| "{}"
  );

  const { client, message } =
    useClientReportData();

  const displayName =
    loggedUser.name ||
    client?.businessName ||
    "Client";

  const initial =
    displayName
      .trim()
      .charAt(0)
      .toUpperCase() || "C";

  const serviceStatus =
    client?.serviceStatus || "-";

  return (
    <div className="client-page client-account-page">
      <ClientPageHeader
        label="Support & Account"
        title="My Account"
        description="View your client portal login and business account details."
      />

      {message && (
        <div className="client-message">
          {message}
        </div>
      )}

      {/* ==========================================
          ACCOUNT SUMMARY
      ========================================== */}

      <section className="account-profile-hero">
        <div className="account-profile-main">
          <div className="account-profile-avatar">
            {initial}
          </div>

          <div className="account-profile-info">
            <span className="account-profile-label">
              CTS Client Account
            </span>

            <h2>{displayName}</h2>

            <p>
              Client ID:{" "}
              <strong>
                {loggedUser.clientId || "-"}
              </strong>
            </p>
          </div>
        </div>

        <div className="account-profile-status">
          <span>Service Status</span>

          <strong
            className={
              String(serviceStatus).toLowerCase() ===
              "active"
                ? "active"
                : ""
            }
          >
            <i />
            {serviceStatus}
          </strong>
        </div>
      </section>

      {/* ==========================================
          LOGIN ACCOUNT
      ========================================== */}

      <section className="account-section">
        <div className="account-section-header">
          <div className="account-section-icon">
            <AccountIcon type="user" />
          </div>

          <div>
            <h2>Login Account</h2>

            <p>
              Information associated with your CTS
              client portal login.
            </p>
          </div>
        </div>

        <div className="account-details-grid">
          <AccountDetail
            icon="user"
            label="Name"
            value={loggedUser.name}
          />

          <AccountDetail
            icon="phone"
            label="Phone"
            value={loggedUser.phone}
          />

          <AccountDetail
            icon="role"
            label="Role"
            value={loggedUser.role}
          />

          <AccountDetail
            icon="id"
            label="Client ID"
            value={loggedUser.clientId}
            featured
          />
        </div>
      </section>

      {/* ==========================================
          BUSINESS ACCOUNT
      ========================================== */}

      <section className="account-section">
        <div className="account-section-header">
          <div className="account-section-icon business">
            <AccountIcon type="business" />
          </div>

          <div>
            <h2>Business Account</h2>

            <p>
              Business details linked with this
              client portal account.
            </p>
          </div>
        </div>

        <div className="account-details-grid">
          <AccountDetail
            icon="business"
            label="Business Name"
            value={client?.businessName}
          />

          <AccountDetail
            icon="google"
            label="Google Business"
            value={client?.googleBusinessTitle}
            featured
          />

          <AccountDetail
            icon="email"
            label="Email"
            value={client?.clientEmail}
          />

          <AccountDetail
            icon="status"
            label="Service Status"
            value={client?.serviceStatus}
          />
        </div>
      </section>

      {/* ==========================================
          SECURITY NOTE
      ========================================== */}

      <section className="account-security-card">
        <div className="account-security-icon">
          <AccountIcon type="lock" />
        </div>

        <div>
          <span>Account Security</span>

          <h3>
            Keep your portal access secure
          </h3>

          <p>
            If you need to update your registered
            phone number, login details, or business
            account information, please contact CTS
            Support.
          </p>
        </div>

        <a
          href="https://wa.me/919916300450"
          target="_blank"
          rel="noreferrer"
        >
          Contact Support
        </a>
      </section>
    </div>
  );
};

export default ClientMyAccount;