import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ProfileIcon = ({ type }) => {
  const icons = {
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

    category: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="2" />
        <rect x="14" y="3" width="7" height="7" rx="2" />
        <rect x="3" y="14" width="7" height="7" rx="2" />
        <rect x="14" y="14" width="7" height="7" rx="2" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),

    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.11 5.18 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.6a2 2 0 0 1-.45 2.11L9 10.7a16 16 0 0 0 4.3 4.3l1.27-1.27a2 2 0 0 1 2.11-.45c.83.29 1.7.5 2.6.62A2 2 0 0 1 22 16.92Z" />
    ),

    email: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1" />
      </>
    ),

    nature: (
      <>
        <path d="M12 3v18" />
        <path d="M5 8h14" />
        <path d="M6 8c0 7 3 10 6 10s6-3 6-10" />
      </>
    ),

    keyword: (
      <>
        <circle cx="10" cy="10" r="6" />
        <path d="m15 15 5 5" />
      </>
    ),

    services: (
      <>
        <path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6l-8-4Z" />
        <path d="m9 12 2 2 4-4" />
      </>
    ),
  };

  return (
    <svg
      className="business-profile-svg"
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

const DetailItem = ({
  icon,
  label,
  value,
  featured = false,
}) => (
  <div
    className={[
      "business-profile-detail",
      featured
        ? "business-profile-detail-featured"
        : "",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    <div className="business-profile-detail-icon">
      <ProfileIcon type={icon} />
    </div>

    <div className="business-profile-detail-content">
      <span>{label}</span>
      <strong>{value || "-"}</strong>
    </div>
  </div>
);

const ClientBusinessProfile = () => {
  const { client, message } =
    useClientReportData();

  const profile =
    client?.businessProfile || {};

  const businessName =
    client?.businessName || "Business";

  const businessInitial =
    businessName
      .trim()
      .charAt(0)
      .toUpperCase() || "B";

  return (
    <div className="client-page client-business-profile-page">
      <ClientPageHeader
        label="Overview"
        title="Business Profile"
        description="View your business details, Google profile information, target keywords, and services."
      />

      {message && (
        <div className="client-message">
          {message}
        </div>
      )}

      {/* =============================================
          BUSINESS SUMMARY
      ============================================= */}

      <section className="business-profile-hero">
        <div className="business-profile-hero-main">
          <div className="business-profile-avatar">
            {businessInitial}
          </div>

          <div className="business-profile-hero-info">
            <div className="business-profile-google-badge">
              <span className="business-profile-google-g">
                G
              </span>

              Google Business Profile
            </div>

            <h2>
              {businessName}
            </h2>

            <p>
              <ProfileIcon type="location" />

              <span>
                {client?.businessLocation ||
                  "Location not added"}
              </span>
            </p>
          </div>
        </div>

        <div className="business-profile-hero-meta">
          <div>
            <span>Category</span>
            <strong>
              {client?.businessCategory ||
                "-"}
            </strong>
          </div>

          <div>
            <span>Phone</span>
            <strong>
              {client?.clientPhone || "-"}
            </strong>
          </div>
        </div>
      </section>

      {/* =============================================
          BUSINESS DETAILS
      ============================================= */}

      <section className="business-profile-section">
        <div className="business-profile-section-header">
          <div className="business-profile-section-icon">
            <ProfileIcon type="business" />
          </div>

          <div>
            <h2>
              Business Details
            </h2>

            <p>
              Your registered business and Google
              profile information.
            </p>
          </div>
        </div>

        <div className="business-profile-detail-grid">
          <DetailItem
            icon="business"
            label="Business Name"
            value={client?.businessName}
          />

          <DetailItem
            icon="google"
            label="Google Business Name"
            value={
              client?.googleBusinessTitle
            }
            featured
          />

          <DetailItem
            icon="category"
            label="Category"
            value={
              client?.businessCategory
            }
          />

          <DetailItem
            icon="location"
            label="Location"
            value={
              client?.businessLocation
            }
          />

          <DetailItem
            icon="user"
            label="Client Name"
            value={client?.clientName}
          />

          <DetailItem
            icon="phone"
            label="Phone"
            value={client?.clientPhone}
          />

          <DetailItem
            icon="email"
            label="Email"
            value={client?.clientEmail}
          />

          <DetailItem
            icon="target"
            label="Target Area"
            value={profile.targetArea}
          />
        </div>
      </section>

      {/* =============================================
          BUSINESS NATURE + KEYWORDS
      ============================================= */}

      <div className="business-profile-two-column">
        <section className="business-profile-section business-profile-small-section">
          <div className="business-profile-section-header">
            <div className="business-profile-section-icon nature">
              <ProfileIcon type="nature" />
            </div>

            <div>
              <h2>
                Business Nature
              </h2>

              <p>
                About this business.
              </p>
            </div>
          </div>

          <div className="business-profile-description">
            {profile.businessNature ||
              "Business nature not added yet."}
          </div>
        </section>

        <section className="business-profile-section business-profile-small-section">
          <div className="business-profile-section-header">
            <div className="business-profile-section-icon keyword">
              <ProfileIcon type="keyword" />
            </div>

            <div>
              <h2>
                Target Keywords
              </h2>

              <p>
                Keywords targeted for local visibility.
              </p>
            </div>
          </div>

          <div className="business-profile-tags">
            {(profile.targetKeywords ||
              []).map(
              (keyword) => (
                <span
                  className="business-profile-tag keyword"
                  key={keyword}
                >
                  {keyword}
                </span>
              )
            )}

            {(!profile.targetKeywords ||
              profile.targetKeywords
                .length === 0) && (
              <span className="business-profile-empty">
                No target keywords added yet.
              </span>
            )}
          </div>
        </section>
      </div>

      {/* =============================================
          SERVICES
      ============================================= */}

      <section className="business-profile-section">
        <div className="business-profile-section-header">
          <div className="business-profile-section-icon services">
            <ProfileIcon type="services" />
          </div>

          <div>
            <h2>
              Services Offered
            </h2>

            <p>
              Services associated with this
              business profile.
            </p>
          </div>
        </div>

        <div className="business-profile-tags">
          {(profile.servicesOffered ||
            []).map(
            (service) => (
              <span
                className="business-profile-tag service"
                key={service}
              >
                <span className="business-profile-tag-check">
                  ✓
                </span>

                {service}
              </span>
            )
          )}

          {(!profile.servicesOffered ||
            profile.servicesOffered
              .length === 0) && (
            <span className="business-profile-empty">
              No services added yet.
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export default ClientBusinessProfile;