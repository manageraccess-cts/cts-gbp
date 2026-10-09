// =====================================================
// GOOGLE REVIEW RATING HELPERS
// =====================================================

const GOOGLE_STAR_RATING_NUMBER = {
  STAR_RATING_UNSPECIFIED: 0,
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

const getGoogleStarRatingNumber = (
  starRating = ""
) => {
  return (
    GOOGLE_STAR_RATING_NUMBER[
      starRating
    ] || 0
  );
};


// =====================================================
// LOW RATING REPLY HOLD
// =====================================================

const LOW_RATING_REPLY_HOLD_DAYS =
  30;

const getReviewReplyHoldStatus = (
  review = {}
) => {
  const rating = Number(
    review.ratingNumber || 0
  );

  const isLowRating =
    rating === 1 ||
    rating === 2;

  if (!isLowRating) {
    return {
      applies: false,
      isLocked: false,
      holdDays: 0,
      unlockAt: null,
      daysRemaining: 0,
    };
  }

  const reviewCreateTime =
    review.reviewCreateTime
      ? new Date(
          review.reviewCreateTime
        )
      : null;

  if (
    !reviewCreateTime ||
    Number.isNaN(
      reviewCreateTime.getTime()
    )
  ) {
    return {
      applies: true,
      isLocked: true,
      holdDays:
        LOW_RATING_REPLY_HOLD_DAYS,
      unlockAt: null,
      daysRemaining: null,
      reason:
        "Original Google review date is unavailable",
    };
  }

  const holdDurationMs =
    LOW_RATING_REPLY_HOLD_DAYS *
    24 *
    60 *
    60 *
    1000;

  const unlockAt =
    new Date(
      reviewCreateTime.getTime() +
        holdDurationMs
    );

  const now = new Date();

  const remainingMs =
    unlockAt.getTime() -
    now.getTime();

  const isLocked =
    remainingMs > 0;

  const daysRemaining =
    isLocked
      ? Math.ceil(
          remainingMs /
            (
              24 *
              60 *
              60 *
              1000
            )
        )
      : 0;

  return {
    applies: true,
    isLocked,
    holdDays:
      LOW_RATING_REPLY_HOLD_DAYS,
    unlockAt,
    daysRemaining,
    reviewCreateTime,
  };
};


// =====================================================
// BLOCK REPLY DURING HOLD
// =====================================================

const blockReviewReplyDuringHold = (
  review,
  res
) => {
  const replyHold =
    getReviewReplyHoldStatus(
      review
    );

  if (!replyHold.isLocked) {
    return false;
  }

  const rating = Number(
    review.ratingNumber || 0
  );

  let message =
    `This ${rating}-star review is inside the 30-day reply hold period.`;

  if (replyHold.unlockAt) {
    message +=
      ` Replying will be available after ${replyHold.unlockAt.toISOString()}.`;
  } else {
    message +=
      " Replying is locked because the original review date is unavailable.";
  }

  res.status(423).json({
    message,
    replyHold,
  });

  return true;
};


module.exports = {
  GOOGLE_STAR_RATING_NUMBER,
  LOW_RATING_REPLY_HOLD_DAYS,
  getGoogleStarRatingNumber,
  getReviewReplyHoldStatus,
  blockReviewReplyDuringHold,
};