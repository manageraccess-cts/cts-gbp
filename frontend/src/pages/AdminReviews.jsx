import { useEffect, useMemo, useState } from "react";
import api from "../api/axiosInstance";
import "../css/adminReviews.css";

const AdminReviews = () => {
    const [clients, setClients] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState("");

    const [reviews, setReviews] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        limit: 20,
        totalReviews: 0,
        totalPages: 0,
    });

    const [filter, setFilter] = useState("all");

    const [replyDrafts, setReplyDrafts] = useState({});

    const [loadingClients, setLoadingClients] = useState(false);
    const [loadingReviews, setLoadingReviews] = useState(false);
    const [syncing, setSyncing] = useState(false);
    const [syncingAll, setSyncingAll] = useState(false);

const [
    replyingAllEligible,
    setReplyingAllEligible,
] = useState(false);

const [actionLoading, setActionLoading] = useState({});

    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        loadClients();
    }, []);

    useEffect(() => {
        if (selectedClientId) {
            loadReviews(1);
        }
    }, [selectedClientId]);

    const setReviewLoading = (reviewId, action = "") => {
        setActionLoading((prev) => ({
            ...prev,
            [reviewId]: action,
        }));
    };

    const clearReviewLoading = (reviewId) => {
        setActionLoading((prev) => ({
            ...prev,
            [reviewId]: "",
        }));
    };

    const showSuccess = (text) => {
        setMessage(text);
        setErrorMessage("");
    };

    const showError = (text) => {
        setErrorMessage(text);
        setMessage("");
    };

    const loadClients = async () => {
        try {
            setLoadingClients(true);

            const res = await api.get("/cts/clients");

            const allClients = res.data.clients || [];

            const reviewClients = allClients.filter(
                (client) =>
                    client.services?.reviewReplyManagement &&
                    client.apiConnected &&
                    client.googleLocationId
            );

            setClients(reviewClients);

            if (reviewClients.length > 0) {
                setSelectedClientId(reviewClients[0].clientId);
            }
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to load review management clients"
            );
        } finally {
            setLoadingClients(false);
        }
    };

    const loadReviews = async (page = 1) => {
        if (!selectedClientId) return;

        try {
            setLoadingReviews(true);

            const res = await api.get(
                `/google/clients/${selectedClientId}/reviews?page=${page}&limit=20`
            );

            const loadedReviews = res.data.reviews || [];

            setReviews(loadedReviews);

            setPagination(
                res.data.pagination || {
                    page,
                    limit: 20,
                    totalReviews: loadedReviews.length,
                    totalPages: 1,
                }
            );

            const drafts = {};

            loadedReviews.forEach((review) => {
                drafts[review._id] =
                    review.aiReply?.editedText ||
                    review.aiReply?.generatedText ||
                    "";
            });

            setReplyDrafts(drafts);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to load Google reviews"
            );
        } finally {
            setLoadingReviews(false);
        }
    };

    const syncReviews = async () => {
        if (!selectedClientId) return;

        try {
            setSyncing(true);
            setMessage("");
            setErrorMessage("");

            const res = await api.post(
                `/google/clients/${selectedClientId}/reviews/sync`
            );

            showSuccess(
                `${res.data.sync?.reviewsFetched || 0} Google reviews synced successfully`
            );

            await loadReviews(1);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to sync Google reviews"
            );
        } finally {
            setSyncing(false);
        }
    };

    const syncAllReviews = async () => {
        try {
            setSyncingAll(true);
            setMessage("");
            setErrorMessage("");

            const res = await api.post(
                "/google/reviews/sync-all"
            );

            const totalClients =
                res.data.totalClients || 0;

            const successCount =
                res.data.successCount || 0;

            const failedCount =
                res.data.failedCount || 0;

            const reviewsFetched =
                res.data.totals?.reviewsFetched || 0;

            const unrepliedReviews =
                res.data.totals?.unrepliedReviews || 0;

            showSuccess(
                `Review sync completed. ${successCount}/${totalClients} businesses synced, ${reviewsFetched} reviews fetched, ${unrepliedReviews} reviews need replies${failedCount > 0
                    ? `, ${failedCount} business sync failed`
                    : ""
                }.`
            );

            if (selectedClientId) {
                await loadReviews(1);
            }
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to sync reviews for all businesses"
            );
        } finally {
            setSyncingAll(false);
        }
    };

    const replyAllEligibleReviews =
    async () => {
        if (
            !selectedClientId
        ) {
            showError(
                "Please select a business first"
            );

            return;
        }

        const selectedBusiness =
            clients.find(
                (client) =>
                    client.clientId ===
                    selectedClientId
            );

        const businessName =
            selectedBusiness
                ?.googleBusinessTitle ||
            selectedBusiness
                ?.businessName ||
            selectedClientId;

        const confirmed =
            window.confirm(
                `Reply to all eligible reviews for ${businessName}?\n\nThis will:\n• Sync the latest Google reviews\n• Generate AI replies\n• Automatically approve them\n• Post them directly to Google\n\n1-star and 2-star reviews still inside the 30-day hold period will be skipped.`
            );

        if (!confirmed) {
            return;
        }

        try {
            setReplyingAllEligible(
                true
            );

            setMessage("");
            setErrorMessage("");

            const res =
                await api.post(
                    `/admin/review-automation/run-client/${selectedClientId}`
                );

            const eligibleCount =
                Number(
                    res.data
                        .eligibleCount ||
                    0
                );

            const generatedCount =
                Number(
                    res.data
                        .generatedCount ||
                    0
                );

            const retriedCount =
                Number(
                    res.data
                        .retriedCount ||
                    0
                );

            const postedCount =
                Number(
                    res.data
                        .postedCount ||
                    0
                );

            const skippedCount =
                Number(
                    res.data
                        .skippedCount ||
                    0
                );

            const failedCount =
                Number(
                    res.data
                        .failedCount ||
                    0
                );

            showSuccess(
                `Review reply completed for ${businessName}. ${eligibleCount} eligible, ${generatedCount} generated, ${retriedCount} retried, ${postedCount} posted, ${skippedCount} skipped${failedCount > 0
                    ? `, ${failedCount} failed`
                    : ""
                }.`
            );

            await loadReviews(1);
        } catch (error) {
            console.error(
                "MANUAL REVIEW REPLY ERROR:",
                error.response?.data ||
                error
            );

            showError(
                error.response?.data
                    ?.message ||
                "Failed to reply to eligible reviews"
            );
        } finally {
            setReplyingAllEligible(
                false
            );
        }
    };

    const generateReply = async (review) => {
        try {
            setReviewLoading(review._id, "generate");

            const res = await api.post(
                `/ai/reviews/${review._id}/generate-reply`
            );

            const generatedText =
                res.data.review?.aiReply?.generatedText || "";

            setReplyDrafts((prev) => ({
                ...prev,
                [review._id]: generatedText,
            }));

            showSuccess("AI reply generated successfully");

            await loadReviews(pagination.page);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to generate AI reply"
            );
        } finally {
            clearReviewLoading(review._id);
        }
    };

    const saveEditedReply = async (review) => {
        const replyText = String(
            replyDrafts[review._id] || ""
        ).trim();

        if (!replyText) {
            showError("Reply text cannot be empty");
            return;
        }

        try {
            setReviewLoading(review._id, "edit");

            await api.patch(
                `/ai/reviews/${review._id}/edit-reply`,
                {
                    replyText,
                }
            );

            showSuccess("Review reply saved successfully");

            await loadReviews(pagination.page);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to save edited reply"
            );
        } finally {
            clearReviewLoading(review._id);
        }
    };

    const approveReply = async (review) => {
        try {
            setReviewLoading(review._id, "approve");

            const res = await api.post(
                `/ai/reviews/${review._id}/approve-reply`
            );

            showSuccess(
                res.data.message ||
                "Review reply approved successfully"
            );

            await loadReviews(pagination.page);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to approve review reply"
            );
        } finally {
            clearReviewLoading(review._id);
        }
    };

    const postReplyToGoogle = async (review) => {
        const confirmPost = window.confirm(
            `Post this approved reply to Google for ${review.reviewer?.displayName || "this customer"}?`
        );

        if (!confirmPost) return;

        try {
            setReviewLoading(review._id, "post");

            const res = await api.post(
                `/google/reviews/${review._id}/post-reply`
            );

            showSuccess(
                res.data.message ||
                "Review reply posted to Google successfully"
            );

            await loadReviews(pagination.page);
        } catch (error) {
            showError(
                error.response?.data?.message ||
                "Failed to post reply to Google"
            );
        } finally {
            clearReviewLoading(review._id);
        }
    };

    const handleDraftChange = (reviewId, value) => {
        setReplyDrafts((prev) => ({
            ...prev,
            [reviewId]: value,
        }));
    };

    const hasGoogleReply = (review) => {
        return !!String(
            review.googleReply?.comment || ""
        ).trim();
    };

    const filteredReviews = useMemo(() => {
        return reviews.filter((review) => {
            const replied = hasGoogleReply(review);

            if (filter === "unreplied") {
                return !replied;
            }

            if (filter === "replied") {
                return replied;
            }

            if (filter === "five") {
                return review.ratingNumber === 5;
            }

            if (filter === "four") {
                return review.ratingNumber === 4;
            }

            if (filter === "three") {
                return review.ratingNumber === 3;
            }

            if (filter === "low") {
                return review.ratingNumber <= 2;
            }

            return true;
        });
    }, [reviews, filter]);

    const currentClient = clients.find(
        (client) => client.clientId === selectedClientId
    );

    const pageRepliedCount = reviews.filter(
        hasGoogleReply
    ).length;

    const pageUnrepliedCount =
        reviews.length - pageRepliedCount;

    const formatReviewDate = (dateValue) => {
        if (!dateValue) return "Date unavailable";

        const date = new Date(dateValue);

        if (Number.isNaN(date.getTime())) {
            return "Date unavailable";
        }

        return date.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
        });
    };

    const renderStars = (rating = 0) => {
        return (
            <span className="review-stars">
                {"★".repeat(rating)}
                <span className="review-stars-empty">
                    {"★".repeat(Math.max(0, 5 - rating))}
                </span>
            </span>
        );
    };

    return (
        <div className="admin-reviews-page">
            <div className="reviews-header">
                <div>
                    <h1>Review Management</h1>
                    <p>
                        Fetch Google reviews, generate AI replies,
                        approve them, and publish responses to Google.
                    </p>
                </div>

                <div className="review-header-actions">
    <button
        className="review-secondary-btn"
        onClick={syncAllReviews}
        disabled={
            syncingAll ||
            syncing ||
            replyingAllEligible
        }
    >
        {syncingAll
            ? "Syncing All..."
            : "Sync All Businesses"}
    </button>

    <button
        className="review-secondary-btn"
        onClick={syncReviews}
        disabled={
            !selectedClientId ||
            syncing ||
            syncingAll ||
            replyingAllEligible
        }
    >
        {syncing
            ? "Syncing..."
            : "Sync Selected Business"}
    </button>

    <button
        className="review-primary-btn"
        onClick={
            replyAllEligibleReviews
        }
        disabled={
            !selectedClientId ||
            syncing ||
            syncingAll ||
            replyingAllEligible
        }
    >
        {replyingAllEligible
            ? "Replying..."
            : "Reply All Eligible Reviews"}
    </button>
</div>
            </div>

            {message && (
                <div className="review-success-box">
                    {message}
                </div>
            )}

            {errorMessage && (
                <div className="review-error-box">
                    {errorMessage}
                </div>
            )}

            <div className="review-control-card">
                <div className="review-client-selector">
                    <label>Select Business</label>

                    <select
                        value={selectedClientId}
                        onChange={(e) => {
                            setSelectedClientId(e.target.value);
                            setFilter("all");
                        }}
                        disabled={
    loadingClients ||
    replyingAllEligible
}
                    >
                        {clients.length === 0 && (
                            <option value="">
                                No review management clients
                            </option>
                        )}

                        {clients.map((client) => (
                            <option
                                key={client.clientId}
                                value={client.clientId}
                            >
                                {client.businessName} ({client.clientId})
                            </option>
                        ))}
                    </select>
                </div>

                {currentClient && (
                    <div className="review-business-info">
                        <strong>
                            {currentClient.googleBusinessTitle ||
                                currentClient.businessName}
                        </strong>

                        <span>
                            {currentClient.businessLocation || ""}
                        </span>
                    </div>
                )}
            </div>

            <div className="review-summary-grid">
                <div className="review-summary-card">
                    <span>Total Reviews</span>
                    <strong>
                        {pagination.totalReviews || 0}
                    </strong>
                </div>

                <div className="review-summary-card">
                    <span>Visible on Page</span>
                    <strong>{reviews.length}</strong>
                </div>

                <div className="review-summary-card">
                    <span>Replied on Page</span>
                    <strong>{pageRepliedCount}</strong>
                </div>

                <div className="review-summary-card">
                    <span>Unreplied on Page</span>
                    <strong>{pageUnrepliedCount}</strong>
                </div>
            </div>

            <div className="review-filter-row">
                <button
                    className={filter === "all" ? "active" : ""}
                    onClick={() => setFilter("all")}
                >
                    All
                </button>

                <button
                    className={
                        filter === "unreplied" ? "active" : ""
                    }
                    onClick={() => setFilter("unreplied")}
                >
                    Unreplied
                </button>

                <button
                    className={
                        filter === "replied" ? "active" : ""
                    }
                    onClick={() => setFilter("replied")}
                >
                    Replied
                </button>

                <button
                    className={filter === "five" ? "active" : ""}
                    onClick={() => setFilter("five")}
                >
                    5 Star
                </button>

                <button
                    className={filter === "four" ? "active" : ""}
                    onClick={() => setFilter("four")}
                >
                    4 Star
                </button>

                <button
                    className={filter === "three" ? "active" : ""}
                    onClick={() => setFilter("three")}
                >
                    3 Star
                </button>

                <button
                    className={filter === "low" ? "active" : ""}
                    onClick={() => setFilter("low")}
                >
                    1–2 Star
                </button>
            </div>

            {loadingReviews ? (
                <div className="review-loading">
                    Loading reviews...
                </div>
            ) : filteredReviews.length === 0 ? (
                <div className="review-empty">
                    No reviews found for this filter.
                </div>
            ) : (
                <div className="review-list">
                    {filteredReviews.map((review) => {
                        const replied = hasGoogleReply(review);

                        const aiStatus =
                            review.aiReply?.status ||
                            "not_generated";

                        const busy =
                            !!actionLoading[review._id];

                        const replyHold =
                            review.replyHold || {};

                        const replyLocked =
                            !!replyHold.isLocked;

                        const replyUnlockDate =
                            replyHold.unlockAt
                                ? new Date(
                                    replyHold.unlockAt
                                ).toLocaleDateString(
                                    "en-IN",
                                    {
                                        day: "2-digit",
                                        month: "short",
                                        year: "numeric",
                                    }
                                )
                                : "";

                        return (
                            <div
                                className="review-card"
                                key={review._id}
                            >
                                <div className="review-card-header">
                                    <div className="review-customer">
                                        {review.reviewer
                                            ?.profilePhotoUrl ? (
                                            <img
                                                src={
                                                    review.reviewer
                                                        .profilePhotoUrl
                                                }
                                                alt={
                                                    review.reviewer
                                                        ?.displayName ||
                                                    "Reviewer"
                                                }
                                            />
                                        ) : (
                                            <div className="review-avatar-placeholder">
                                                {String(
                                                    review.reviewer
                                                        ?.displayName || "C"
                                                )
                                                    .charAt(0)
                                                    .toUpperCase()}
                                            </div>
                                        )}

                                        <div>
                                            <h3>
                                                {review.reviewer
                                                    ?.displayName ||
                                                    "Google Customer"}
                                            </h3>

                                            <div className="review-rating-date">
                                                <div>
                                                    {renderStars(
                                                        review.ratingNumber || 0
                                                    )}
                                                </div>

                                                <div className="review-date">
                                                    Reviewed on{" "}
                                                    {formatReviewDate(
                                                        review.reviewCreateTime
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div>
                                        {replied ? (
                                            <span className="review-status replied">
                                                Replied
                                            </span>
                                        ) : (
                                            <span className="review-status unreplied">
                                                Needs Reply
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="review-comment">
                                    {review.comment ? (
                                        <p>{review.comment}</p>
                                    ) : (
                                        <p className="review-no-comment">
                                            Rating only — no written comment.
                                        </p>
                                    )}
                                </div>

                                {replied ? (
                                    <div className="google-reply-box">
                                        <div className="reply-box-title">
                                            Google Reply
                                        </div>

                                        <p>
                                            {review.googleReply.comment}
                                        </p>

                                        {review.googleReply.state && (
                                            <span className="google-reply-state">
                                                Google status:{" "}
                                                {review.googleReply.state}
                                            </span>
                                        )}
                                    </div>
                                ) : replyLocked ? (
                                    <div className="review-hold-box">
                                        <div className="review-hold-title">
                                            Reply Temporarily On Hold
                                        </div>

                                        <p>
                                            This is a {review.ratingNumber}-star
                                            review. Replies to 1-star and 2-star
                                            reviews are held for 30 days before
                                            the reply workflow becomes available.
                                        </p>

                                        {replyUnlockDate ? (
                                            <div className="review-hold-date">
                                                Reply available from:
                                                <strong>
                                                    {" "}
                                                    {replyUnlockDate}
                                                </strong>
                                            </div>
                                        ) : (
                                            <div className="review-hold-date">
                                                Reply is locked because the
                                                original review date is unavailable.
                                            </div>
                                        )}

                                        {replyHold.daysRemaining !== null &&
                                            replyHold.daysRemaining > 0 && (
                                                <div className="review-hold-days">
                                                    {replyHold.daysRemaining} day
                                                    {replyHold.daysRemaining === 1
                                                        ? ""
                                                        : "s"}{" "}
                                                    remaining
                                                </div>
                                            )}
                                    </div>
                                ) : (
                                    <div className="ai-reply-section">
                                        {aiStatus ===
                                            "not_generated" && (
                                                <button
                                                    className="review-primary-btn"
                                                    onClick={() =>
                                                        generateReply(review)
                                                    }
                                                    disabled={busy}
                                                >
                                                    {actionLoading[
                                                        review._id
                                                    ] === "generate"
                                                        ? "Generating..."
                                                        : "Generate AI Reply"}
                                                </button>
                                            )}

                                        {aiStatus !==
                                            "not_generated" && (
                                                <>
                                                    <div className="ai-status-row">
                                                        <span>
                                                            AI Reply Status:
                                                        </span>

                                                        <strong>
                                                            {aiStatus}
                                                        </strong>
                                                    </div>

                                                    <textarea
                                                        className="review-reply-textarea"
                                                        value={
                                                            replyDrafts[
                                                            review._id
                                                            ] || ""
                                                        }
                                                        onChange={(e) =>
                                                            handleDraftChange(
                                                                review._id,
                                                                e.target.value
                                                            )
                                                        }
                                                        disabled={
                                                            aiStatus ===
                                                            "posted"
                                                        }
                                                        rows="5"
                                                    />

                                                    <div className="review-action-row">
                                                        {[
                                                            "generated",
                                                            "edited",
                                                        ].includes(
                                                            aiStatus
                                                        ) && (
                                                                <button
                                                                    className="review-secondary-btn"
                                                                    onClick={() =>
                                                                        saveEditedReply(
                                                                            review
                                                                        )
                                                                    }
                                                                    disabled={busy}
                                                                >
                                                                    {actionLoading[
                                                                        review._id
                                                                    ] === "edit"
                                                                        ? "Saving..."
                                                                        : "Save Edit"}
                                                                </button>
                                                            )}

                                                        {[
                                                            "generated",
                                                            "edited",
                                                        ].includes(
                                                            aiStatus
                                                        ) && (
                                                                <button
                                                                    className="review-approve-btn"
                                                                    onClick={() =>
                                                                        approveReply(
                                                                            review
                                                                        )
                                                                    }
                                                                    disabled={busy}
                                                                >
                                                                    {actionLoading[
                                                                        review._id
                                                                    ] === "approve"
                                                                        ? "Approving..."
                                                                        : "Approve Reply"}
                                                                </button>
                                                            )}

                                                        {[
                                                            "approved",
                                                            "failed",
                                                        ].includes(
                                                            aiStatus
                                                        ) && (
                                                                <button
                                                                    className="review-post-btn"
                                                                    onClick={() =>
                                                                        postReplyToGoogle(
                                                                            review
                                                                        )
                                                                    }
                                                                    disabled={busy}
                                                                >
                                                                    {actionLoading[
                                                                        review._id
                                                                    ] === "post"
                                                                        ? "Posting..."
                                                                        : aiStatus ===
                                                                            "failed"
                                                                            ? "Retry Google Post"
                                                                            : "Post to Google"}
                                                                </button>
                                                            )}
                                                    </div>

                                                    {review.aiReply
                                                        ?.lastError && (
                                                            <div className="review-inline-error">
                                                                {
                                                                    review.aiReply
                                                                        .lastError
                                                                }
                                                            </div>
                                                        )}
                                                </>
                                            )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}

            {pagination.totalPages > 1 && (
                <div className="review-pagination">
                    <button
                        disabled={pagination.page <= 1}
                        onClick={() =>
                            loadReviews(
                                pagination.page - 1
                            )
                        }
                    >
                        Previous
                    </button>

                    <span>
                        Page {pagination.page} of{" "}
                        {pagination.totalPages}
                    </span>

                    <button
                        disabled={
                            pagination.page >=
                            pagination.totalPages
                        }
                        onClick={() =>
                            loadReviews(
                                pagination.page + 1
                            )
                        }
                    >
                        Next
                    </button>
                </div>
            )}
        </div>
    );
};

export default AdminReviews;