import {
  useEffect,
  useState,
} from "react";

import api from "../api/axiosInstance";

import "../css/adminSyncCenter.css";

const AdminSyncCenter = () => {
  /* =========================================================
     SYNC FORM
  ========================================================= */

  const getCurrentIndiaPeriod =
  () => {
    const indiaDate =
      new Date(
        new Date().toLocaleString(
          "en-US",
          {
            timeZone:
              "Asia/Kolkata",
          }
        )
      );

    return {
      year:
        String(
          indiaDate.getFullYear()
        ),

      month:
        String(
          indiaDate.getMonth() + 1
        ),
    };
  };


const currentIndiaPeriod =
  getCurrentIndiaPeriod();


const [year, setYear] =
  useState(
    currentIndiaPeriod.year
  );

const [month, setMonth] =
  useState(
    currentIndiaPeriod.month
  );

  const [message, setMessage] =
    useState("");

  const [
    syncResult,
    setSyncResult,
  ] = useState(null);

  const [loading, setLoading] =
    useState(false);

  /* =========================================================
     SYNC HISTORY
  ========================================================= */

  const [logs, setLogs] =
    useState([]);

  const [
    selectedLog,
    setSelectedLog,
  ] = useState(null);

  const [
    historyLoading,
    setHistoryLoading,
  ] = useState(false);

  const [
    detailLoadingId,
    setDetailLoadingId,
  ] = useState(null);

  /* =========================================================
     LOAD HISTORY
  ========================================================= */

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      setHistoryLoading(true);
      setMessage("");

      const res =
        await api.get(
          "/admin/sync-history"
        );

      setLogs(
        res.data.logs || []
      );
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
        "Failed to load sync history"
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const openHistoryDetails =
    async (
      logId
    ) => {
      try {
        setDetailLoadingId(
          logId
        );

        setMessage("");

        const res =
          await api.get(
            `/admin/sync-history/${logId}`
          );

        setSelectedLog(
          res.data.log ||
          null
        );
      } catch (error) {
        console.error(
          "LOAD SYNC DETAILS ERROR:",
          error.response?.data ||
          error
        );

        setMessage(
          error.response?.data
            ?.message ||
          "Failed to load sync details"
        );
      } finally {
        setDetailLoadingId(
          null
        );
      }
    };

  /* =========================================================
     SYNC ALL CLIENTS
  ========================================================= */

  const syncAllNow = async () => {
    try {
      setLoading(true);

      setMessage(
        "Syncing all mapped clients. Please wait..."
      );

      setSyncResult(null);

      const res =
        await api.post(
          "/admin/sync-all-now",
          {
            year:
              Number(year),

            month:
              Number(month),
          }
        );

      setSyncResult(
        res.data
      );

      setMessage(
        res.data.message ||
        "Sync completed"
      );

      /*
        Refresh history immediately after
        a successful manual sync.
      */

      await loadHistory();
    } catch (error) {
      setMessage(
        error.response?.data
          ?.message ||
        "Sync failed"
      );
    } finally {
      setLoading(false);
    }
  };

  /* =========================================================
     HELPERS
  ========================================================= */

  const formatDateTime = (
    value
  ) => {
    if (!value) {
      return "-";
    }

    return new Date(
      value
    ).toLocaleString(
      "en-IN",
      {
        dateStyle:
          "medium",

        timeStyle:
          "short",
      }
    );
  };

  const getStatusClass = (
    status
  ) => {
    if (
      status ===
      "completed"
    ) {
      return "status-success";
    }

    if (
      status === "failed"
    ) {
      return "status-danger";
    }

    return "status-pending";
  };

  const formatSyncType = (
    value
  ) => {
    if (!value) {
      return "-";
    }

    return String(value)
      .replace(/_/g, " ")
      .replace(/-/g, " ")
      .replace(
        /\b\w/g,
        (character) =>
          character.toUpperCase()
      );
  };

  const formatReportMonth = (
    monthValue,
    yearValue
  ) => {
    if (
      !monthValue ||
      !yearValue
    ) {
      return "-";
    }

    const date =
      new Date(
        Number(yearValue),
        Number(monthValue) -
        1,
        1
      );

    if (
      Number.isNaN(
        date.getTime()
      )
    ) {
      return `${monthValue}-${yearValue}`;
    }

    return date.toLocaleDateString(
      "en-IN",
      {
        month: "short",
        year: "numeric",
      }
    );
  };

  /* =========================================================
     PAGE
  ========================================================= */

  return (
    <div className="admin-sync-page">
      {/* =====================================================
          HEADER
      ====================================================== */}

      <div className="sync-page-header">
        <div>
          <h1>
            Admin Sync Center
          </h1>

          <p>
            Sync Google performance
            and keyword data for all
            mapped clients and monitor
            previous sync operations
            from one place.
          </p>
        </div>

        <button
          type="button"
          className="sync-history-refresh"
          onClick={
            loadHistory
          }
          disabled={
            historyLoading
          }
        >
          {historyLoading
            ? "Refreshing..."
            : "Refresh History"}
        </button>
      </div>

      {/* =====================================================
          MESSAGE
      ====================================================== */}

      {message && (
        <div className="info-box">
          {message}
        </div>
      )}

      {/* =====================================================
          RUN SYNC
      ====================================================== */}

      <div className="content-card sync-control-card">
        <div className="sync-card-heading">
          <div>
            <span className="sync-step-label">
              MANUAL SYNC
            </span>

            <h2>
              Sync All Mapped
              Clients
            </h2>

            <p>
              Select the reporting
              month and run performance
              and keyword synchronization
              for every mapped client.
            </p>
          </div>
        </div>

        <div className="form-grid">
          <div className="sync-field">
            <label>
              Report Year
            </label>

            <input
              type="number"
              placeholder="Year"
              value={year}
              onChange={(e) =>
                setYear(
                  e.target.value
                )
              }
            />
          </div>

          <div className="sync-field">
            <label>
              Report Month
            </label>

            <select
              value={month}
              onChange={(e) =>
                setMonth(
                  e.target.value
                )
              }
            >
              <option value="1">
                January
              </option>

              <option value="2">
                February
              </option>

              <option value="3">
                March
              </option>

              <option value="4">
                April
              </option>

              <option value="5">
                May
              </option>

              <option value="6">
                June
              </option>

              <option value="7">
                July
              </option>

              <option value="8">
                August
              </option>

              <option value="9">
                September
              </option>

              <option value="10">
                October
              </option>

              <option value="11">
                November
              </option>

              <option value="12">
                December
              </option>
            </select>
          </div>

          <button
            type="button"
            onClick={
              syncAllNow
            }
            disabled={loading}
          >
            {loading
              ? "Syncing..."
              : "Sync All Clients Now"}
          </button>
        </div>
      </div>

      {/* =====================================================
          CURRENT SYNC RESULT
      ====================================================== */}

      {syncResult && (
        <>
          <div className="sync-section-title">
            <div>
              <span>
                LATEST RESULT
              </span>

              <h2>
                Current Sync Result
              </h2>
            </div>
          </div>

          <div className="cards-grid">
            <div className="stat-card">
              <h3>
                Total Clients
              </h3>

              <p>
                {syncResult.totalClients ||
                  0}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Success
              </h3>

              <p>
                {syncResult.successCount ||
                  0}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Failed
              </h3>

              <p>
                {syncResult.failedCount ||
                  0}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Report Month
              </h3>

              <p className="sync-month-value">
                {formatReportMonth(
                  syncResult.month,
                  syncResult.year
                )}
              </p>
            </div>
          </div>

          <div className="content-card">
            <div className="section-header">
              <div>
                <h2>
                  Sync Result
                  Details
                </h2>

                <p>
                  Client-level result
                  from the latest
                  manual sync.
                </p>
              </div>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>
                      Status
                    </th>

                    <th>
                      Client ID
                    </th>

                    <th>
                      Business Name
                    </th>

                    <th>
                      Location ID
                    </th>

                    <th>
                      Saved Days
                    </th>

                    <th>
                      Keyword Status
                    </th>

                    <th>
                      Error
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {(syncResult.results ||
                    []).map(
                      (
                        item,
                        index
                      ) => (
                        <tr
                          key={
                            item.clientId ||
                            index
                          }
                        >
                          <td>
                            {item.success ? (
                              <span className="status-success">
                                Success
                              </span>
                            ) : (
                              <span className="status-danger">
                                Failed
                              </span>
                            )}
                          </td>

                          <td>
                            {item.clientId ||
                              "-"}
                          </td>

                          <td>
                            {item.businessName ||
                              "-"}
                          </td>

                          <td>
                            {item.googleLocationId ||
                              "-"}
                          </td>

                          <td>
                            {item
                              .performanceResult
                              ?.savedDays ||
                              "-"}
                          </td>

                          <td>
                            {item
                              .keywordResult
                              ?.success ===
                              true ? (
                              <span className="sync-text-success">
                                Synced
                              </span>
                            ) : item
                              .keywordResult
                              ?.success ===
                              false ? (
                              <span className="sync-text-danger">
                                Failed
                              </span>
                            ) : (
                              "-"
                            )}
                          </td>

                          <td>
                            {typeof item.error ===
                              "string"
                              ? item.error
                              : item.error
                                ? JSON.stringify(
                                  item.error
                                )
                                : item
                                  .keywordResult
                                  ?.error
                                  ? JSON.stringify(
                                    item
                                      .keywordResult
                                      .error
                                  )
                                  : "-"}
                          </td>
                        </tr>
                      )
                    )}

                  {(!syncResult.results ||
                    syncResult
                      .results
                      .length ===
                    0) && (
                      <tr>
                        <td
                          colSpan="7"
                          className="sync-empty-row"
                        >
                          No sync result
                          found.
                        </td>
                      </tr>
                    )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* =====================================================
          SYNC HISTORY
      ====================================================== */}

      <div className="content-card sync-history-card">
        <div className="section-header">
          <div>
            <span className="sync-section-eyebrow">
              SYNC HISTORY
            </span>

            <h2>
              Recent Sync Logs
            </h2>

            <p>
              Track manual syncs and
              twice-weekly scheduled
              synchronization activity.
            </p>
          </div>

          <button
            type="button"
            className="small-btn"
            onClick={
              loadHistory
            }
            disabled={
              historyLoading
            }
          >
            {historyLoading
              ? "Refreshing..."
              : "Refresh"}
          </button>
        </div>

        <div className="table-wrapper sync-history-table">
          <table>
            <thead>
              <tr>
                <th>
                  Date
                </th>

                <th>
                  Type
                </th>

                <th>
                  Status
                </th>

                <th>
                  Report Month
                </th>

                <th>
                  Total
                </th>

                <th>
                  Success
                </th>

                <th>
                  Failed
                </th>

                <th>
                  Duration
                </th>

                <th>
                  Triggered By
                </th>

                <th>
                  Details
                </th>
              </tr>
            </thead>

            <tbody>
              {historyLoading &&
                logs.length ===
                0 ? (
                <tr>
                  <td
                    colSpan="10"
                    className="sync-empty-row"
                  >
                    Loading sync
                    history...
                  </td>
                </tr>
              ) : (
                logs.map(
                  (log) => (
                    <tr
                      key={
                        log._id
                      }
                    >
                      <td>
                        {formatDateTime(
                          log.startedAt
                        )}
                      </td>

                      <td>
                        <span className="sync-type-pill">
                          {formatSyncType(
                            log.syncType
                          )}
                        </span>
                      </td>

                      <td>
                        <span
                          className={getStatusClass(
                            log.status
                          )}
                        >
                          {log.status ||
                            "-"}
                        </span>
                      </td>

                      <td>
                        {formatReportMonth(
                          log.month,
                          log.year
                        )}
                      </td>

                      <td>
                        {log.totalClients ??
                          0}
                      </td>

                      <td className="sync-success-number">
                        {log.successCount ??
                          0}
                      </td>

                      <td className="sync-failed-number">
                        {log.failedCount ??
                          0}
                      </td>

                      <td>
                        {log.durationSeconds !=
                          null
                          ? `${log.durationSeconds}s`
                          : "-"}
                      </td>

                      <td>
                        {log.triggeredBy ||
                          "-"}
                      </td>

                      <td>
                        <button
                          type="button"
                          className="mini-btn"
                          onClick={() =>
                            openHistoryDetails(
                              log._id
                            )
                          }
                          disabled={
                            detailLoadingId ===
                            log._id
                          }
                        >
                          {detailLoadingId ===
                            log._id
                            ? "Loading..."
                            : "View Details"}
                        </button>
                      </td>
                    </tr>
                  )
                )
              )}

              {!historyLoading &&
                logs.length ===
                0 && (
                  <tr>
                    <td
                      colSpan="10"
                      className="sync-empty-row"
                    >
                      No sync history
                      found yet.
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>
      </div>

      {/* =====================================================
          SELECTED HISTORY DETAIL
      ====================================================== */}

      {selectedLog && (
        <div className="content-card sync-log-detail-card">
          <div className="section-header">
            <div>
              <span className="sync-section-eyebrow">
                LOG DETAILS
              </span>

              <h2>
                Sync Details
              </h2>

              <p>
                {formatDateTime(
                  selectedLog.startedAt
                )}
                {" · "}
                {formatSyncType(
                  selectedLog.syncType
                )}
              </p>
            </div>

            <button
              type="button"
              className="mini-btn danger"
              onClick={() =>
                setSelectedLog(
                  null
                )
              }
            >
              Close Details
            </button>
          </div>

          <div className="cards-grid sync-detail-stats">
            <div className="stat-card">
              <h3>
                Status
              </h3>

              <p className="sync-status-value">
                {selectedLog.status ||
                  "-"}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Total Clients
              </h3>

              <p>
                {selectedLog.totalClients ??
                  0}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Success
              </h3>

              <p>
                {selectedLog.successCount ??
                  0}
              </p>
            </div>

            <div className="stat-card">
              <h3>
                Failed
              </h3>

              <p>
                {selectedLog.failedCount ??
                  0}
              </p>
            </div>
          </div>

          {selectedLog.error && (
            <div className="error-box">
              <b>
                Sync Error:
              </b>{" "}
              {typeof selectedLog.error ===
                "string"
                ? selectedLog.error
                : JSON.stringify(
                  selectedLog.error
                )}
            </div>
          )}

          <div className="sync-detail-heading">
            <h3>
              Client-wise Results
            </h3>

            <span>
              {
                (
                  selectedLog.results ||
                  []
                ).length
              }{" "}
              client results
            </span>
          </div>

          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>
                    Status
                  </th>

                  <th>
                    Client ID
                  </th>

                  <th>
                    Business
                  </th>

                  <th>
                    Location ID
                  </th>

                  <th>
                    Saved Days
                  </th>

                  <th>
                    Keyword Status
                  </th>

                  <th>
                    Error
                  </th>
                </tr>
              </thead>

              <tbody>
                {(selectedLog.results ||
                  []).map(
                    (
                      item,
                      index
                    ) => (
                      <tr
                        key={
                          item.clientId ||
                          index
                        }
                      >
                        <td>
                          {item.success ? (
                            <span className="status-success">
                              Success
                            </span>
                          ) : (
                            <span className="status-danger">
                              Failed
                            </span>
                          )}
                        </td>

                        <td>
                          {item.clientId ||
                            "-"}
                        </td>

                        <td>
                          {item.businessName ||
                            "-"}
                        </td>

                        <td>
                          {item.googleLocationId ||
                            "-"}
                        </td>

                        <td>
                          {item
                            .performanceResult
                            ?.savedDays ||
                            "-"}
                        </td>

                        <td>
                          {item
                            .keywordResult
                            ?.success ===
                            true ? (
                            <span className="sync-text-success">
                              Synced
                            </span>
                          ) : item
                            .keywordResult
                            ?.success ===
                            false ? (
                            <span className="sync-text-danger">
                              Failed
                            </span>
                          ) : (
                            "-"
                          )}
                        </td>

                        <td>
                          {typeof item.error ===
                            "string"
                            ? item.error
                            : item.error
                              ? JSON.stringify(
                                item.error
                              )
                              : item
                                .keywordResult
                                ?.error
                                ? JSON.stringify(
                                  item
                                    .keywordResult
                                    .error
                                )
                                : "-"}
                        </td>
                      </tr>
                    )
                  )}

                {(!selectedLog.results ||
                  selectedLog
                    .results
                    .length ===
                  0) && (
                    <tr>
                      <td
                        colSpan="7"
                        className="sync-empty-row"
                      >
                        No client-wise
                        result found.
                      </td>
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

export default AdminSyncCenter;