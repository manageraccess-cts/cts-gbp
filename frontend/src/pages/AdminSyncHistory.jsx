import { useEffect, useState } from "react";
import api from "../api/axiosInstance";

const AdminSyncHistory = () => {
  const [logs, setLogs] = useState([]);
  const [selectedLog, setSelectedLog] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setMessage("");
      const res = await api.get("/admin/sync-history");
      setLogs(res.data.logs || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load sync history");
    }
  };

  const formatDateTime = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  const getStatusClass = (status) => {
    if (status === "completed") return "status-success";
    if (status === "failed") return "status-danger";
    return "status-pending";
  };

  return (
    <div>
      <h1>Sync History Log</h1>
      <p>Track manual sync and scheduled auto-sync status.</p>

      {message && <div className="info-box">{message}</div>}

      <div className="content-card">
        <div className="section-header">
          <h2>Recent Sync Logs</h2>
          <button className="small-btn" onClick={loadHistory}>
            Refresh
          </button>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Status</th>
                <th>Month</th>
                <th>Total</th>
                <th>Success</th>
                <th>Failed</th>
                <th>Duration</th>
                <th>Triggered By</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {logs.map((log) => (
                <tr key={log._id}>
                  <td>{formatDateTime(log.startedAt)}</td>
                  <td>{log.syncType}</td>
                  <td>
                    <span className={getStatusClass(log.status)}>
                      {log.status}
                    </span>
                  </td>
                  <td>
                    {log.month}-{log.year}
                  </td>
                  <td>{log.totalClients}</td>
                  <td>{log.successCount}</td>
                  <td>{log.failedCount}</td>
                  <td>{log.durationSeconds}s</td>
                  <td>{log.triggeredBy}</td>
                  <td>
                    <button
                      className="mini-btn"
                      onClick={() => setSelectedLog(log)}
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {logs.length === 0 && (
                <tr>
                  <td colSpan="10">No sync history found yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedLog && (
        <div className="content-card">
          <div className="section-header">
            <h2>Sync Details</h2>
            <button className="mini-btn danger" onClick={() => setSelectedLog(null)}>
              Close
            </button>
          </div>

          <div className="cards-grid">
            <div className="stat-card">
              <h3>Status</h3>
              <p>{selectedLog.status}</p>
            </div>

            <div className="stat-card">
              <h3>Total Clients</h3>
              <p>{selectedLog.totalClients}</p>
            </div>

            <div className="stat-card">
              <h3>Success</h3>
              <p>{selectedLog.successCount}</p>
            </div>

            <div className="stat-card">
              <h3>Failed</h3>
              <p>{selectedLog.failedCount}</p>
            </div>
          </div>

          {selectedLog.error && (
            <div className="error-box">
              <b>Error:</b> {selectedLog.error}
            </div>
          )}

          <h3>Client-wise Results</h3>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Client ID</th>
                  <th>Business</th>
                  <th>Location ID</th>
                  <th>Saved Days</th>
                  <th>Keyword Status</th>
                  <th>Error</th>
                </tr>
              </thead>

              <tbody>
                {(selectedLog.results || []).map((item, index) => (
                  <tr key={index}>
                    <td>
                      {item.success ? (
                        <span className="status-success">Success</span>
                      ) : (
                        <span className="status-danger">Failed</span>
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

                {(!selectedLog.results || selectedLog.results.length === 0) && (
                  <tr>
                    <td colSpan="7">No client-wise result found.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSyncHistory;