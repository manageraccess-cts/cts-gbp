import ClientPageHeader from "../components/client/ClientPageHeader";
import "../css/clientPortalPages.css";

const SupportIcon = ({ type }) => {
  const icons = {
    phone: (
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2A19.8 19.8 0 0 1 3.11 5.18 2 2 0 0 1 5.1 3h3a2 2 0 0 1 2 1.72c.12.9.33 1.77.62 2.6a2 2 0 0 1-.45 2.11L9 10.7a16 16 0 0 0 4.3 4.3l1.27-1.27a2 2 0 0 1 2.11-.45c.83.29 1.7.5 2.6.62A2 2 0 0 1 22 16.92Z" />
    ),

    whatsapp: (
      <>
        <path d="M21 11.5a8.5 8.5 0 0 1-12.8 7.3L3 20l1.3-5A8.5 8.5 0 1 1 21 11.5Z" />
        <path d="M8.8 8.5c.4 3 2 4.7 5 5.8" />
        <path d="M9 8.4 8 7.2" />
        <path d="m14 14.3 1.4-.8" />
      </>
    ),

    email: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),

    website: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18" />
        <path d="M12 3c2.4 2.5 3.6 5.5 3.6 9S14.4 18.5 12 21" />
        <path d="M12 3C9.6 5.5 8.4 8.5 8.4 12S9.6 18.5 12 21" />
      </>
    ),

    location: (
      <>
        <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),

    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    support: (
      <>
        <path d="M4 12a8 8 0 0 1 16 0" />
        <path d="M4 12v4a2 2 0 0 0 2 2h1v-6H6a2 2 0 0 0-2 2Z" />
        <path d="M20 12v4a2 2 0 0 1-2 2h-1v-6h1a2 2 0 0 1 2 2Z" />
        <path d="M13 20h3" />
      </>
    ),

    arrow: (
      <path d="m9 18 6-6-6-6" />
    ),
  };

  return (
    <svg
      className="support-svg-icon"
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

const SupportCard = ({
  href,
  icon,
  variant,
  title,
  description,
  action,
  target,
}) => (
  <a
    href={href}
    target={target}
    rel={target === "_blank" ? "noreferrer" : undefined}
    className={`support-premium-card support-premium-card--${variant}`}
  >
    <div className={`support-premium-icon support-premium-icon--${variant}`}>
      <SupportIcon type={icon} />
    </div>

    <div className="support-premium-card-content">
      <span className="support-premium-label">
        Contact Option
      </span>

      <h3>{title}</h3>

      <p>{description}</p>

      <div className="support-premium-action">
        <span>{action}</span>
        <SupportIcon type="arrow" />
      </div>
    </div>
  </a>
);

const ClientSupport = () => {
  return (
    <div className="client-page client-support-page">
      <ClientPageHeader
        label="Support & Account"
        title="Support"
        description="Contact Conquest Techno Solutions for service, report, or account support."
      />

      {/* ==========================================
          SUPPORT HERO
      ========================================== */}

      <section className="support-hero">
        <div className="support-hero-main">
          <div className="support-hero-icon">
            <SupportIcon type="support" />
          </div>

          <div>
            <span className="support-hero-eyebrow">
              CTS Client Support
            </span>

            <h2>
              How can we help you?
            </h2>

            <p>
              Our team is available to assist you with your Google Business
              Profile service, account, reports, renewals, and other support
              requests.
            </p>
          </div>
        </div>

        <a
          href="https://wa.me/919916300450"
          target="_blank"
          rel="noreferrer"
          className="support-hero-button"
        >
          <SupportIcon type="whatsapp" />

          <span>
            Chat on WhatsApp
          </span>
        </a>
      </section>

      {/* ==========================================
          CONTACT OPTIONS
      ========================================== */}

      <section className="support-contact-section">
        <div className="support-section-heading">
          <div>
            <h2>
              Contact CTS
            </h2>

            <p>
              Choose the most convenient way to reach our support team.
            </p>
          </div>
        </div>

        <div className="support-premium-grid">
          <SupportCard
            href="tel:9916300450"
            icon="phone"
            variant="phone"
            title="Call CTS"
            description="Speak directly with our support team for quick assistance."
            action="9916300450"
          />

          <SupportCard
            href="https://wa.me/919916300450"
            icon="whatsapp"
            variant="whatsapp"
            title="WhatsApp CTS"
            description="Chat with our team for service, support, or renewal queries."
            action="Start Chat"
            target="_blank"
          />

          <SupportCard
            href="mailto:info@conquesttechnosolutions.com"
            icon="email"
            variant="email"
            title="Email CTS"
            description="Send us detailed queries, documents, or account requests."
            action="Send Email"
          />

          <SupportCard
            href="https://conquesttechnosolutions.com"
            icon="website"
            variant="website"
            title="Visit Website"
            description="Explore Conquest Techno Solutions and our digital services."
            action="Visit Website"
            target="_blank"
          />
        </div>
      </section>

      {/* ==========================================
          SUPPORT INFORMATION
      ========================================== */}

      <section className="support-info-section">
        <div className="support-info-card">
          <div className="support-info-icon">
            <SupportIcon type="location" />
          </div>

          <div>
            <span>
              Office Area
            </span>

            <h3>
              Mahadevapura, Bengaluru
            </h3>

            <p>
              Conquest Techno Solutions
            </p>
          </div>
        </div>

        <div className="support-info-card">
          <div className="support-info-icon support-info-icon--clock">
            <SupportIcon type="clock" />
          </div>

          <div>
            <span>
              Support Assistance
            </span>

            <h3>
              We're here to help
            </h3>

            <p>
              Contact our team for service or account-related assistance.
            </p>
          </div>
        </div>

        <div className="support-info-highlight">
          <div>
            <span>
              Need urgent assistance?
            </span>

            <h3>
              WhatsApp is the fastest way to reach us.
            </h3>
          </div>

          <a
            href="https://wa.me/919916300450"
            target="_blank"
            rel="noreferrer"
          >
            Contact Support

            <SupportIcon type="arrow" />
          </a>
        </div>
      </section>
    </div>
  );
};

export default ClientSupport;