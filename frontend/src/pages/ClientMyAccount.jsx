import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientMyAccount = () => {
  const loggedUser = JSON.parse(localStorage.getItem("user") || "{}");
  const { client, message } = useClientReportData();

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Reports & Support"
        title="My Account"
        description="View your client portal login and business account details."
      />

      {message && <div className="client-message">{message}</div>}

      <div className="client-info-card">
        <h2>Login Account</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>Name</span>
            <b>{loggedUser.name || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Phone</span>
            <b>{loggedUser.phone || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Role</span>
            <b>{loggedUser.role || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Client ID</span>
            <b>{loggedUser.clientId || "-"}</b>
          </div>
        </div>
      </div>

      <div className="client-info-card">
        <h2>Business Account</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>Business Name</span>
            <b>{client?.businessName || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Google Business</span>
            <b>{client?.googleBusinessTitle || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Email</span>
            <b>{client?.clientEmail || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Service Status</span>
            <b>{client?.serviceStatus || "-"}</b>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientMyAccount;