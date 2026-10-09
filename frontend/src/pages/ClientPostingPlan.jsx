import ClientPageHeader from "../components/client/ClientPageHeader";
import useClientReportData from "../hooks/useClientReportData";
import "../css/clientPortalPages.css";

const ClientPostingPlan = () => {
  const { client, message } = useClientReportData();

  const services = client?.services || {};
  const posting = client?.postingSettings || {};

  return (
    <div className="client-page">
      <ClientPageHeader
        label="Services"
        title="Posting Plan"
        description="View your posting and creative content plan configured by CTS."
      />

      {message && <div className="client-message">{message}</div>}

      <div className="client-info-card">
        <h2>Posting Eligibility</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>GBP Optimization</span>
            <b>{services.gbpOptimization ? "Enabled" : "Not Enabled"}</b>
          </div>

          <div className="client-detail-item">
            <span>Monthly Posting</span>
            <b>{services.gbpMonthlyPosting ? "Enabled" : "Not Enabled"}</b>
          </div>

          <div className="client-detail-item">
            <span>AI Weekly Poster</span>
            <b>{services.aiWeeklyPoster ? "Enabled" : "Not Enabled"}</b>
          </div>

          <div className="client-detail-item">
            <span>Auto Posting</span>
            <b>{posting.autoPostEnabled ? "Enabled" : "Not Enabled"}</b>
          </div>
        </div>
      </div>

      <div className="client-info-card">
        <h2>Posting Settings</h2>

        <div className="client-detail-grid">
          <div className="client-detail-item">
            <span>Frequency</span>
            <b>{posting.postFrequency || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Posting Day</span>
            <b>{posting.postDay || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Language</span>
            <b>{posting.language || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Tone</span>
            <b>{posting.tone || "-"}</b>
          </div>

          <div className="client-detail-item">
            <span>Monthly Post Limit</span>
            <b>{posting.monthlyPostLimit || "-"}</b>
          </div>
        </div>
      </div>

      <div className="client-info-card">
        <h2>Note</h2>
        <p>
          Posting plan details are managed by CTS based on the selected service
          package. Contact CTS support for any change request.
        </p>
      </div>
    </div>
  );
};

export default ClientPostingPlan;