import { useState } from "react";
import api from "../api/axiosInstance";

const AdminSyncCenter = () => {
  const [year, setYear] = useState("2026");
  const [month, setMonth] = useState("6");
  const [message, setMessage] = useState("");
  const [syncResult, setSyncResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const syncAllNow = async () => {
    try {
      setLoading(true);
      setMessage("Syncing all mapped clients. Please wait...");
      setSyncResult(null);

      const res = await api.post("/admin/sync-all-now", {
        year: Number(year),
        month: Number(month),
      });

      setSyncResult(res.data);
      setMessage(res.data.message || "Sync completed");
    } catch (error) {
      setMessage(error.response?.data?.message || "Sync failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Admin Sync Center</h1>
      <p>
        Sync Google performance data and keyword data for all mapped clients.
      </p>

      {message && <div className="info-box">{message}</div>}

      <div className="content-card">
        <h2>Sync All Mapped Clients</h2>

        <div className="form-grid">
          <input
            type="number"
            placeholder="Year"
            value={year}
            onChange={(e) => setYear(e.target.value)}
          />

          <input
            type="number"
            placeholder="Month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />

          <button type="button" onClick={syncAllNow} disabled={loading}>
            {loading ? "Syncing..." : "Sync All Clients Now"}
          </button>
        </div>
      </div>

      {syncResult && (
        <>
          <div className="cards-grid">
            <div className="stat-card">
              <h3>Total Clients</h3>
              <p>{syncResult.totalClients}</p>
            </div>

            <div className="stat-card">
              <h3>Success</h3>
              <p>{syncResult.successCount}</p>
            </div>

            <div className="stat-card">
              <h3>Failed</h3>
              <p>{syncResult.failedCount}</p>
            </div>

            <div className="stat-card">
              <h3>Report Month</h3>
              <p>
                {syncResult.month}-{syncResult.year}
              </p>
            </div>
          </div>

          <div className="content-card">
            <h2>Sync Result Details</h2>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Client ID</th>
                    <th>Business Name</th>
                    <th>Location ID</th>
                    <th>Saved Days</th>
                    <th>Keyword Status</th>
                    <th>Error</th>
                  </tr>
                </thead>

                <tbody>
                  {(syncResult.results || []).map((item, index) => (
                    <tr key={index}>
                      <td>
                        {item.success ? (
                          <span className="status-success">Success</span>
                        ) : (
                          <span className="status-pending">Failed</span>
                        )}
                      </td>

                      <td>{item.clientId}</td>
                      <td>{item.businessName}</td>
                      <td>{item.googleLocationId || "-"}</td>
                      <td>{item.performanceResult?.savedDays || "-"}</td>
                      <td>
                        {item.keywordResult?.success === true
                          ? "Synced"
                          : item.keywordResult?.success === false
                            ? "Failed"
                            : "-"}
                      </td>
                      <td>
                        {typeof item.error === "string"
                          ? item.error
                          : item.error
                            ? JSON.stringify(item.error)
                            : item.keywordResult?.error
                              ? JSON.stringify(item.keywordResult.error)
                              : "-"}
                      </td>
                    </tr>
                  ))}

                  {(!syncResult.results || syncResult.results.length === 0) && (
                    <tr>
                      <td colSpan="7">No sync result found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminSyncCenter;