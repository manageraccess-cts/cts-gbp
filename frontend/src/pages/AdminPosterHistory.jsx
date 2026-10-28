import {
  useEffect,
  useState,
} from "react";

import api from "../api/axiosInstance";

import "../css/adminPosterHistory.css";


const getIndiaDateValue =
  () => {
    const parts =
      new Intl.DateTimeFormat(
        "en-CA",
        {
          timeZone:
            "Asia/Kolkata",

          year:
            "numeric",

          month:
            "2-digit",

          day:
            "2-digit",
        }
      ).formatToParts(
        new Date()
      );

    const values = {};

    for (
      const part of parts
    ) {
      if (
        part.type !==
        "literal"
      ) {
        values[
          part.type
        ] = part.value;
      }
    }

    return `${values.year}-${values.month}-${values.day}`;
  };


const AdminPosterHistory =
  () => {
    const [
      selectedDate,
      setSelectedDate,
    ] =
      useState(
        getIndiaDateValue()
      );

    const [
      source,
      setSource,
    ] =
      useState("all");

    const [
      status,
      setStatus,
    ] =
      useState("all");

    const [
      history,
      setHistory,
    ] =
      useState(null);

    const [
      loading,
      setLoading,
    ] =
      useState(false);

    const [
      error,
      setError,
    ] =
      useState("");


    // ==========================================
    // LOAD HISTORY
    // ==========================================

    const loadHistory =
      async () => {
        try {
          setLoading(true);
          setError("");

          const params =
            new URLSearchParams();

          params.set(
            "date",
            selectedDate
          );

          if (
            source !==
            "all"
          ) {
            params.set(
              "source",
              source
            );
          }

          if (
            status !==
            "all"
          ) {
            params.set(
              "status",
              status
            );
          }


          const response =
            await api.get(
              `/admin/poster-history?${params.toString()}`
            );

          setHistory(
            response.data
          );

        } catch (
          requestError
        ) {
          console.error(
            "Failed to load poster history:",
            requestError
          );

          setError(
            requestError
              .response
              ?.data
              ?.message ||
              "Failed to load poster history"
          );

        } finally {
          setLoading(false);
        }
      };


    useEffect(() => {
      loadHistory();
    }, [
      selectedDate,
      source,
      status,
    ]);


    const summary =
      history?.summary ||
      {};

    const posts =
      history?.posts ||
      [];


    // ==========================================
    // DATE DISPLAY
    // ==========================================

    const formatDisplayDate =
      (value) => {
        if (!value) {
          return "-";
        }

        const [
          year,
          month,
          day,
        ] =
          value.split("-");

        return new Date(
          Number(year),
          Number(month) - 1,
          Number(day)
        ).toLocaleDateString(
          "en-IN",
          {
            day:
              "2-digit",

            month:
              "long",

            year:
              "numeric",
          }
        );
      };


    const formatDateTime =
      (value) => {
        if (!value) {
          return "-";
        }

        const date =
          new Date(value);

        if (
          Number.isNaN(
            date.getTime()
          )
        ) {
          return "-";
        }

        return date
          .toLocaleString(
            "en-IN",
            {
              timeZone:
                "Asia/Kolkata",

              day:
                "2-digit",

              month:
                "short",

              year:
                "numeric",

              hour:
                "2-digit",

              minute:
                "2-digit",

              hour12:
                true,
            }
          );
      };


    const changeDay =
      (offset) => {
        const [
          year,
          month,
          day,
        ] =
          selectedDate
            .split("-")
            .map(Number);

        const date =
          new Date(
            year,
            month - 1,
            day
          );

        date.setDate(
          date.getDate() +
            offset
        );

        const newYear =
          date.getFullYear();

        const newMonth =
          String(
            date.getMonth() +
              1
          ).padStart(
            2,
            "0"
          );

        const newDay =
          String(
            date.getDate()
          ).padStart(
            2,
            "0"
          );

        setSelectedDate(
          `${newYear}-${newMonth}-${newDay}`
        );
      };


    const getStatusLabel =
      (value) => {
        switch (value) {
          case "posted":
            return "Posted";

          case "processing":
            return "Processing";

          case "generated":
            return "Generated";

          case "rejected":
            return "Rejected";

          case "failed":
            return "Failed";

          default:
            return value;
        }
      };


    return (
      <div className="poster-history-page">

        {/* HEADER */}

        <div className="poster-history-header">
          <div>
            <h1>
              Poster History
            </h1>

            <p>
              View which businesses had posters generated and posted to Google Business Profile each day.
            </p>
          </div>

          <button
            type="button"
            className="poster-history-refresh"
            onClick={
              loadHistory
            }
            disabled={
              loading
            }
          >
            {loading
              ? "Refreshing..."
              : "Refresh History"}
          </button>
        </div>


        {error && (
          <div className="poster-history-error">
            {error}
          </div>
        )}


        {/* FILTERS */}

        <div className="poster-history-controls">

          <div className="poster-history-date-controls">

            <button
              type="button"
              onClick={() =>
                changeDay(-1)
              }
            >
              ← Previous
            </button>


            <div className="poster-history-field">
              <label>
                Poster Date
              </label>

              <input
                type="date"
                value={
                  selectedDate
                }
                onChange={(
                  event
                ) =>
                  setSelectedDate(
                    event
                      .target
                      .value
                  )
                }
              />
            </div>


            <button
              type="button"
              onClick={() =>
                setSelectedDate(
                  getIndiaDateValue()
                )
              }
            >
              Today
            </button>


            <button
              type="button"
              onClick={() =>
                changeDay(1)
              }
            >
              Next →
            </button>

          </div>


          <div className="poster-history-filter-controls">

            <div className="poster-history-field">
              <label>
                Poster Type
              </label>

              <select
                value={
                  source
                }
                onChange={(
                  event
                ) =>
                  setSource(
                    event
                      .target
                      .value
                  )
                }
              >
                <option value="all">
                  All Poster Types
                </option>

                <option value="automatic">
                  Automatic
                </option>

                <option value="manual">
                  Manual
                </option>
              </select>
            </div>


            <div className="poster-history-field">
              <label>
                Status
              </label>

              <select
                value={
                  status
                }
                onChange={(
                  event
                ) =>
                  setStatus(
                    event
                      .target
                      .value
                  )
                }
              >
                <option value="all">
                  All Statuses
                </option>

                <option value="posted">
                  Posted
                </option>

                <option value="processing">
                  Processing
                </option>

                <option value="generated">
                  Generated
                </option>

                <option value="rejected">
                  Rejected
                </option>

                <option value="failed">
                  Failed
                </option>
              </select>
            </div>

          </div>
        </div>


        {/* DATE */}

        <div className="poster-history-date-title">
          <span>
            Showing poster activity for
          </span>

          <strong>
            {formatDisplayDate(
              selectedDate
            )}
          </strong>
        </div>


        {/* SUMMARY */}

        <div className="poster-history-summary">

          <div className="poster-history-summary-card">
            <span>
              Total Posters
            </span>

            <strong>
              {Number(
                summary.totalPosts ||
                  0
              )}
            </strong>
          </div>


          <div className="poster-history-summary-card">
            <span>
              Businesses
            </span>

            <strong>
              {Number(
                summary.totalBusinesses ||
                  0
              )}
            </strong>
          </div>


          <div className="poster-history-summary-card posted">
            <span>
              Posted
            </span>

            <strong>
              {Number(
                summary.posted ||
                  0
              )}
            </strong>
          </div>


          <div className="poster-history-summary-card processing">
            <span>
              Processing
            </span>

            <strong>
              {Number(
                summary.processing ||
                  0
              )}
            </strong>
          </div>


          <div className="poster-history-summary-card automatic">
            <span>
              Automatic
            </span>

            <strong>
              {Number(
                summary.automatic ||
                  0
              )}
            </strong>
          </div>


          <div className="poster-history-summary-card failed">
            <span>
              Failed
            </span>

            <strong>
              {Number(
                summary.failed ||
                  0
              )}
            </strong>
          </div>

        </div>


        {/* POSTS */}

        {loading ? (
          <div className="poster-history-empty">
            Loading poster history...
          </div>

        ) : posts.length ===
          0 ? (

          <div className="poster-history-empty">
            No poster activity found for the selected date and filters.
          </div>

        ) : (

          <div className="poster-history-list">

            {posts.map(
              (post) => (

                <article
                  className="poster-history-card"
                  key={
                    post.postId
                  }
                >

                  {/* IMAGE */}

                  <div className="poster-history-image-wrap">

                    {post.posterUrl ? (
                      <img
                        src={
                          post.posterUrl
                        }
                        alt={
                          post.businessName
                        }
                      />
                    ) : (
                      <div className="poster-history-no-image">
                        Poster image not available
                      </div>
                    )}

                  </div>


                  {/* DETAILS */}

                  <div className="poster-history-content">

                    <div className="poster-history-card-top">

                      <div>
                        <h2>
                          {post.businessName}
                        </h2>

                        <span className="poster-history-client-id">
                          {post.clientId}
                        </span>
                      </div>


                      <div className="poster-history-badges">

                        <span
                          className={`poster-history-source ${post.source}`}
                        >
                          {post.source ===
                          "automatic"
                            ? "Automatic"
                            : "Manual"}
                        </span>

                        <span
                          className={`poster-history-status ${post.status}`}
                        >
                          {getStatusLabel(
                            post.status
                          )}
                        </span>

                      </div>
                    </div>


                    {post.headline && (
                      <div className="poster-history-headline">
                        {post.headline}
                      </div>
                    )}


                    <div className="poster-history-info-grid">

                      <div>
                        <span>
                          Generated
                        </span>

                        <strong>
                          {formatDateTime(
                            post.createdAt
                          )}
                        </strong>
                      </div>


                      <div>
                        <span>
                          Posted
                        </span>

                        <strong>
                          {formatDateTime(
                            post.postedAt
                          )}
                        </strong>
                      </div>


                      <div>
                        <span>
                          Google Status
                        </span>

                        <strong>
                          {post.googleState ||
                            "-"}
                        </strong>
                      </div>


                      <div>
                        <span>
                          Scheduled Day
                        </span>

                        <strong>
                          {post.scheduledDay ||
                            "-"}
                        </strong>
                      </div>

                    </div>


                    {post.error && (
                      <div className="poster-history-error-box">
                        <strong>
                          Error
                        </strong>

                        <p>
                          {post.error}
                        </p>
                      </div>
                    )}


                    <div className="poster-history-actions">

                      {post.posterUrl && (
                        <a
                          href={
                            post.posterUrl
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          View Poster
                        </a>
                      )}


                      {post.googleSearchUrl && (
                        <a
                          href={
                            post.googleSearchUrl
                          }
                          target="_blank"
                          rel="noreferrer"
                          className="google"
                        >
                          View on Google
                        </a>
                      )}

                    </div>

                  </div>

                </article>
              )
            )}

          </div>
        )}

      </div>
    );
  };


export default AdminPosterHistory;