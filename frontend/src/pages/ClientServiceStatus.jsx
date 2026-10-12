import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData, {
  formatDate,
} from "../hooks/useClientReportData";

import "../css/clientPortalPages.css";

/* =========================================================
   SAFE DATE PARSER
========================================================= */

const parseServiceDate = (value) => {
  if (!value) {
    return null;
  }

  const match = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (match) {
    return new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3])
    );
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
};

/* =========================================================
   DAYS UNTIL EXPIRY
========================================================= */

const getDaysUntilExpiry = (expiryDate) => {
  const expiry =
    parseServiceDate(expiryDate);

  if (!expiry) {
    return null;
  }

  const today = new Date();

  today.setHours(
    0,
    0,
    0,
    0
  );

  expiry.setHours(
    0,
    0,
    0,
    0
  );

  const difference =
    expiry.getTime() -
    today.getTime();

  return Math.ceil(
    difference /
      (1000 *
        60 *
        60 *
        24)
  );
};

/* =========================================================
   RENEWAL REMINDER
========================================================= */

const ServiceRenewalReminder = ({
  expiryDate,
}) => {
  const daysRemaining =
    getDaysUntilExpiry(
      expiryDate
    );

  if (
    daysRemaining === null ||
    daysRemaining > 30
  ) {
    return null;
  }

  let type =
    "warning";

  let title = "";

  let description =
    "";

  let badge = "";

  if (
    daysRemaining < 0
  ) {
    type =
      "expired";

    title =
      "Your service package has expired";

    description = `Your CTS service package expired on ${formatDate(
      expiryDate
    )}. Please renew your package to continue receiving services.`;

    badge =
      "Expired";
  } else if (
    daysRemaining === 0
  ) {
    type =
      "critical";

    title =
      "Your service package expires today";

    description =
      "Please renew your CTS service package today to avoid interruption of your services.";

    badge =
      "Expires Today";
  } else if (
    daysRemaining <= 7
  ) {
    type =
      "critical";

    title =
      "Your service package is expiring soon";

    description = `Your CTS service package will expire on ${formatDate(
      expiryDate
    )}. Please renew the package before it ends to avoid interruption of your services.`;

    badge = `${daysRemaining} ${
      daysRemaining === 1
        ? "Day"
        : "Days"
    } Left`;
  } else {
    type =
      "warning";

    title =
      "Service renewal reminder";

    description = `Your CTS service package will expire on ${formatDate(
      expiryDate
    )}. We recommend renewing it before the expiry date so your services continue without interruption.`;

    badge = `${daysRemaining} Days Left`;
  }

  return (
    <div
      className={`service-renewal-alert service-renewal-alert--${type}`}
    >
      <div className="service-renewal-alert-icon">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3 2.5 20h19L12 3Z" />

          <path d="M12 9v4" />

          <path d="M12 17h.01" />
        </svg>
      </div>

      <div className="service-renewal-alert-content">
        <div className="service-renewal-alert-heading">
          <div>
            <span>
              Renewal Reminder
            </span>

            <h3>
              {title}
            </h3>
          </div>

          <div className="service-renewal-days">
            {badge}
          </div>
        </div>

        <p>
          {description}
        </p>

        <div className="service-renewal-expiry">
          <span>
            Service Expiry
          </span>

          <strong>
            {formatDate(
              expiryDate
            )}
          </strong>
        </div>
      </div>
    </div>
  );
};

/* =========================================================
   SERVICE STATUS PAGE
========================================================= */

const ClientServiceStatus =
  () => {
    const {
      client,
      message,
    } =
      useClientReportData();

    const services =
      client?.services ||
      {};

    const selectedServices =
      [
        [
          "Contact Update",
          services.contactUpdate,
        ],

        [
          "Photoshoot Update",
          services.photoshootUpdate,
        ],

        [
          "GBP Optimization",
          services.gbpOptimization,
        ],

        [
          "GBP Monthly Posting",
          services.gbpMonthlyPosting,
        ],

        [
          "AI Weekly Poster",
          services.aiWeeklyPoster,
        ],

        [
          "Review Reply Management",
          services.reviewReplyManagement,
        ],

        [
          "Performance Report",
          services.performanceReport,
        ],
      ].filter(
        (item) =>
          item[1]
      );

    const daysRemaining =
      getDaysUntilExpiry(
        client?.serviceExpiryDate
      );

    const safeDaysRemaining =
      daysRemaining !== null
        ? Math.max(
            daysRemaining,
            0
          )
        : "-";

    const serviceStatus =
      client?.serviceStatus ||
      client?.clientStatus ||
      "Active";

    return (
      <div className="client-page client-service-status-page">
        <ClientPageHeader
          label="Services"
          title="Service Status"
          description="View your current CTS service status and selected service plan."
        />

        {message && (
          <div className="client-message">
            {message}
          </div>
        )}

        {/* ==========================================
            SERVICE STATUS OVERVIEW
        ========================================== */}

        <section className="service-status-overview">
          <div className="service-status-top">
            {/* ACTIVE STATUS */}

            <div className="service-status-active">
              <div className="service-status-active-icon">
                ✓
              </div>

              <div>
                <span>
                  Client Service Status
                </span>

                <h2>
                  {serviceStatus}
                </h2>

                <p>
                  Your CTS service is active and running smoothly.
                  You're all set to continue growing your business.
                </p>
              </div>
            </div>

            {/* SERVICE STARTED */}

            <div className="service-status-date">
              <div className="service-status-date-icon blue">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="16"
                    rx="2"
                  />

                  <path d="M8 3v4" />

                  <path d="M16 3v4" />

                  <path d="M3 9h18" />
                </svg>
              </div>

              <span>
                Service Started
              </span>

              <strong>
                {formatDate(
                  client?.serviceStartedDate
                )}
              </strong>
            </div>

            {/* SERVICE EXPIRY */}

            <div className="service-status-date">
              <div className="service-status-date-icon red">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect
                    x="3"
                    y="5"
                    width="18"
                    height="16"
                    rx="2"
                  />

                  <path d="M8 3v4" />

                  <path d="M16 3v4" />

                  <path d="M3 9h18" />
                </svg>
              </div>

              <span>
                Service Expiry
              </span>

              <strong>
                {formatDate(
                  client?.serviceExpiryDate
                )}
              </strong>
            </div>

            {/* DAYS LEFT */}

            <div className="service-days-left">
              <div className="service-days-circle">
                <span>
                  {
                    safeDaysRemaining
                  }
                </span>
              </div>

              <div>
                <strong>
                  {
                    daysRemaining ===
                    null
                      ? "-"
                      : daysRemaining <
                          0
                      ? "Expired"
                      : `${safeDaysRemaining} ${
                          safeDaysRemaining ===
                          1
                            ? "day"
                            : "days"
                        } left`
                  }
                </strong>

                <span>
                  {daysRemaining !==
                    null &&
                  daysRemaining < 0
                    ? "service package expired"
                    : "until service expiry"}
                </span>
              </div>
            </div>
          </div>

          {/* ==========================================
              RENEWAL WARNING
          ========================================== */}

          <ServiceRenewalReminder
            expiryDate={
              client?.serviceExpiryDate
            }
          />
        </section>

        {/* ==========================================
            SELECTED SERVICES
        ========================================== */}

        <section className="service-selected-section">
          <div className="service-selected-header">
            <div>
              <h2>
                Selected Services
              </h2>

              <p>
                Here are the CTS services included in your current plan.
              </p>
            </div>
          </div>

          <div className="service-selected-grid">
            {selectedServices.map(
              (
                [name],
                index
              ) => (
                <article
                  className="service-selected-card"
                  key={
                    name
                  }
                >
                  <div
                    className={`service-selected-icon service-selected-icon-${
                      index +
                      1
                    }`}
                  >
                    ✓
                  </div>

                  <h3>
                    {
                      name
                    }
                  </h3>

                  <p>
                    Included in your current CTS service package.
                  </p>

                  <div className="service-included-badge">
                    <span>
                      ✓
                    </span>

                    Included
                  </div>
                </article>
              )
            )}

            {selectedServices.length ===
              0 && (
              <div className="service-empty">
                No services selected yet.
              </div>
            )}
          </div>
        </section>
      </div>
    );
  };

export default ClientServiceStatus;