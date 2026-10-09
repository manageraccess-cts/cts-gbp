import ClientPageHeader from "../components/client/ClientPageHeader";
import "../css/clientPortalPages.css";

const ClientSupport = () => {
  return (
    <div className="client-page">
      <ClientPageHeader
        label="Reports & Support"
        title="Support"
        description="Contact Conquest Techno Solutions for service, report, or account support."
      />

      <div className="support-grid">
        <a href="tel:9916300450" className="support-card">
          <h3>Call CTS</h3>
          <p>9916300450</p>
        </a>

        <a
          href="https://wa.me/919916300450"
          target="_blank"
          rel="noreferrer"
          className="support-card"
        >
          <h3>WhatsApp CTS</h3>
          <p>Chat with our team</p>
        </a>

        <a
          href="mailto:info@conquesttechnosolutions.com"
          className="support-card"
        >
          <h3>Email CTS</h3>
          <p>info@conquesttechnosolutions.com</p>
        </a>

        <a
          href="https://conquesttechnosolutions.com"
          target="_blank"
          rel="noreferrer"
          className="support-card"
        >
          <h3>Visit Website</h3>
          <p>conquesttechnosolutions.com</p>
        </a>
      </div>

      <div className="client-info-card">
        <h2>Office Area</h2>
        <p>Mahadevapura, Bengaluru</p>
      </div>
    </div>
  );
};

export default ClientSupport;