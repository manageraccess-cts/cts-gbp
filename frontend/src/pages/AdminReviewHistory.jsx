import {
  useEffect,
  useMemo,
  useState,
} from "react";

import api from "../api/axiosInstance";

import "../css/adminReviewHistory.css";

const getIndiaDateValue = () => {
  return new Intl.DateTimeFormat(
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
  ).format(
    new Date()
  );
};

const AdminReviewHistory =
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
      useState(
        "all"
      );

    const [
      rating,
      setRating,
    ] =
      useState(
        ""
      );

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
          setLoading(
            true
          );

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

          if (rating) {
            params.set(
              "rating",
              rating
            );
          }

          const response =
            await api.get(
              `/admin/review-reply-history?${params.toString()}`
            );

          setHistory(
            response.data
          );
        } catch (
          requestError
        ) {
          console.error(
            "Failed to load review reply history:",
            requestError
          );

          setError(
            requestError
              .response
              ?.data
              ?.message ||
            "Failed to load review reply history"
          );
        } finally {
          setLoading(
            false
          );
        }
      };

    useEffect(() => {
      loadHistory();
    }, [
      selectedDate,
      source,
      rating,
    ]);

    // ==========================================
    // DATA
    // ==========================================

    const summary =
      history?.summary ||
      {};

    const businesses =
      history?.businesses ||
      [];

    const totalAutomated =
      Number(
        summary.automatic ||
          0
      );

    const totalManual =
      Number(
        summary.manualBulk ||
          0
      ) +
      Number(
        summary.individual ||
          0
      );

    const filteredBusinessCount =
      businesses.length;

    // ==========================================
    // DATE
    // ==========================================

    const formatDisplayDate =
      (value) => {
        if (!value) {
          return "-";
        }

        const date =
          new Date(
            `${value}T00:00:00`
          );

        if (
          Number.isNaN(
            date.getTime()
          )
        ) {
          return value;
        }

        return date
          .toLocaleDateString(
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
          new Date(
            value
          );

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
        const date =
          new Date(
            `${selectedDate}T00:00:00`
          );

        date.setDate(
          date.getDate() +
            offset
        );

        const year =
          date.getFullYear();

        const month =
          String(
            date.getMonth() +
              1
          ).padStart(
            2,
            "0"
          );

        const day =
          String(
            date.getDate()
          ).padStart(
            2,
            "0"
          );

        setSelectedDate(
          `${year}-${month}-${day}`
        );
      };

    // ==========================================
    // SOURCE LABEL
    // ==========================================

    const getSourceLabel =
      (value) => {
        if (
          value ===
          "automatic"
        ) {
          return "Automatic";
        }

        if (
          value ===
          "manual_bulk"
        ) {
          return "Manual Bulk";
        }

        if (
          value ===
          "individual"
        ) {
          return "Individual";
        }

        return "Older Record";
      };

    // ==========================================
    // STARS
    // ==========================================

    const renderStars =
      (value = 0) => {
        const safeRating =
          Math.max(
            0,
            Math.min(
              5,
              Number(
                value ||
                  0
              )
            )
          );

        return (
          <span className="review-history-stars">
            {"★".repeat(
              safeRating
            )}

            <span>
              {"★".repeat(
                5 -
                  safeRating
              )}
            </span>
          </span>
        );
      };

    // ==========================================
    // PAGE
    // ==========================================

    return (
      <div className="review-history-page">
        <div className="review-history-header">
          <div>
            <h1>
              Review Reply History
            </h1>

            <p>
              View which businesses and Google reviews were replied to on each day.
            </p>
          </div>

          <button
            type="button"
            className="review-history-refresh"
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
          <div className="review-history-error">
            {error}
          </div>
        )}

        <div className="review-history-controls">
          <div className="review-history-date-controls">
            <button
              type="button"
              onClick={() =>
                changeDay(
                  -1
                )
              }
            >
              ← Previous
            </button>

            <div className="review-history-field">
              <label>
                Reply Date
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
                changeDay(
                  1
                )
              }
            >
              Next →
            </button>
          </div>

          <div className="review-history-filter-controls">
            <div className="review-history-field">
              <label>
                Reply Type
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
                  All Reply Types
                </option>

                <option value="automatic">
                  Automatic
                </option>

                <option value="manual_bulk">
                  Manual Bulk
                </option>

                <option value="individual">
                  Individual
                </option>

                <option value="legacy">
                  Older Records
                </option>
              </select>
            </div>

            <div className="review-history-field">
              <label>
                Rating
              </label>

              <select
                value={
                  rating
                }
                onChange={(
                  event
                ) =>
                  setRating(
                    event
                      .target
                      .value
                  )
                }
              >
                <option value="">
                  All Ratings
                </option>

                <option value="5">
                  5 Star
                </option>

                <option value="4">
                  4 Star
                </option>

                <option value="3">
                  3 Star
                </option>

                <option value="2">
                  2 Star
                </option>

                <option value="1">
                  1 Star
                </option>
              </select>
            </div>
          </div>
        </div>

        <div className="review-history-date-title">
          <span>
            Showing replies for
          </span>

          <strong>
            {formatDisplayDate(
              selectedDate
            )}
          </strong>
        </div>

        <div className="review-history-summary">
          <div className="review-history-summary-card">
            <span>
              Total Replies
            </span>

            <strong>
              {Number(
                summary.totalReplies ||
                  0
              )}
            </strong>
          </div>

          <div className="review-history-summary-card">
            <span>
              Businesses Replied
            </span>

            <strong>
              {filteredBusinessCount}
            </strong>
          </div>

          <div className="review-history-summary-card">
            <span>
              Automatic
            </span>

            <strong>
              {totalAutomated}
            </strong>
          </div>

          <div className="review-history-summary-card">
            <span>
              Manual
            </span>

            <strong>
              {totalManual}
            </strong>
          </div>
        </div>

        {loading ? (
          <div className="review-history-empty">
            Loading review reply history...
          </div>
        ) : businesses.length ===
          0 ? (
          <div className="review-history-empty">
            No review replies were posted for the selected date and filters.
          </div>
        ) : (
          <div className="review-history-business-list">
            {businesses.map(
              (
                business
              ) => (
                <section
                  className="review-history-business-card"
                  key={
                    business.clientId
                  }
                >
                  <div className="review-history-business-header">
                    <div>
                      <h2>
                        {business.businessName}
                      </h2>

                      <span>
                        {business.clientId}
                      </span>
                    </div>

                    <div className="review-history-business-count">
                      {business.totalReplies}{" "}
                      {business.totalReplies ===
                      1
                        ? "reply"
                        : "replies"}
                    </div>
                  </div>

                  <div className="review-history-review-list">
                    {business.reviews.map(
                      (
                        review
                      ) => (
                        <article
                          className="review-history-review"
                          key={
                            review.mongoReviewId
                          }
                        >
                          <div className="review-history-review-top">
                            <div>
                              <h3>
                                {review.reviewerName}
                              </h3>

                              <div className="review-history-review-meta">
                                {renderStars(
                                  review.rating
                                )}

                                <span>
                                  Replied{" "}
                                  {formatDateTime(
                                    review.postedAt
                                  )}
                                </span>
                              </div>
                            </div>

                            <span
                              className={`review-history-source ${review.replySource}`}
                            >
                              {getSourceLabel(
                                review.replySource
                              )}
                            </span>
                          </div>

                          <div className="review-history-original">
                            <strong>
                              Customer Review
                            </strong>

                            <p>
                              {review.reviewComment ||
                                "Rating only — no written comment."}
                            </p>
                          </div>

                          <div className="review-history-reply">
                            <strong>
                              Reply Sent
                            </strong>

                            <p>
                              {review.replyText ||
                                "-"}
                            </p>
                          </div>

                          {review.googleState && (
                            <div className="review-history-google-state">
                              Google status:{" "}
                              {review.googleState}
                            </div>
                          )}
                        </article>
                      )
                    )}
                  </div>
                </section>
              )
            )}
          </div>
        )}
      </div>
    );
  };

export default AdminReviewHistory;