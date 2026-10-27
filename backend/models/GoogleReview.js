const mongoose = require("mongoose");

const googleReviewSchema = new mongoose.Schema(
  {
    // =========================
    // CTS CLIENT
    // =========================

    clientId: {
      type: String,
      required: true,
      index: true,
    },

    businessName: {
      type: String,
      default: "",
      trim: true,
    },

    // =========================
    // GOOGLE LOCATION
    // =========================

    googleAccountName: {
      type: String,
      default: "",
    },

    googleLocationName: {
      type: String,
      default: "",
    },

    googleLocationId: {
      type: String,
      default: "",
    },

    // =========================
    // GOOGLE REVIEW
    // =========================

    reviewName: {
      type: String,
      required: true,
      trim: true,
    },

    reviewId: {
      type: String,
      required: true,
      trim: true,
    },

    reviewer: {
      displayName: {
        type: String,
        default: "",
      },

      profilePhotoUrl: {
        type: String,
        default: "",
      },

      isAnonymous: {
        type: Boolean,
        default: false,
      },
    },

    starRating: {
      type: String,
      default: "",
    },

    ratingNumber: {
      type: Number,
      default: 0,
    },

    comment: {
      type: String,
      default: "",
    },

    reviewCreateTime: {
      type: Date,
      default: null,
    },

    reviewUpdateTime: {
      type: Date,
      default: null,
    },

    // =========================
    // EXISTING GOOGLE REPLY
    // =========================

    googleReply: {
      comment: {
        type: String,
        default: "",
      },

      updateTime: {
        type: Date,
        default: null,
      },

      state: {
        type: String,
        default: "",
      },

      reviewReplyUrl: {
        type: String,
        default: "",
      },

      policyViolation: {
        type: mongoose.Schema.Types.Mixed,
        default: null,
      },
    },

    // =========================
    // CTS AI REPLY
    // =========================

    aiReply: {
      generatedText: {
        type: String,
        default: "",
      },

      editedText: {
        type: String,
        default: "",
      },

      status: {
        type: String,
        enum: [
          "not_generated",
          "generated",
          "edited",
          "approved",
          "posted",
          "failed",
        ],
        default: "not_generated",
      },

      generatedAt: {
        type: Date,
        default: null,
      },

      approvedAt: {
        type: Date,
        default: null,
      },

      postedAt: {
  type: Date,
  default: null,
},

replySource: {
  type: String,
  enum: [
    "",
    "automatic",
    "manual_bulk",
    "individual",
  ],
  default: "",
},

lastError: {
  type: String,
  default: "",
},
    },

    negativeReviewCase: {
  status: {
    type: String,
    enum: [
      "not_checked",
      "genuine_review",
      "suspected_fake",
      "reported_to_google",
      "escalated_to_google_support",
      "resolved_removed",
    ],
    default: "not_checked",
  },

  internalNotes: {
    type: String,
    default: "",
    trim: true,
  },

  reportedAt: {
    type: Date,
    default: null,
  },

  escalatedAt: {
    type: Date,
    default: null,
  },

  resolvedAt: {
    type: Date,
    default: null,
  },

  lastUpdatedAt: {
    type: Date,
    default: null,
  },

  lastUpdatedBy: {
    type: String,
    default: "",
  },
},

    // =========================
    // SYNC DETAILS
    // =========================

    lastSyncedAt: {
      type: Date,
      default: null,
    },

    rawGoogleData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// One Google review should exist only once per CTS client.
googleReviewSchema.index(
  {
    clientId: 1,
    reviewId: 1,
  },
  {
    unique: true,
  }
);

googleReviewSchema.index({
  clientId: 1,
  reviewCreateTime: -1,
});

googleReviewSchema.index({
  clientId: 1,
  "aiReply.status": 1,
});

googleReviewSchema.index({
  "aiReply.postedAt": -1,
});

googleReviewSchema.index({
  "aiReply.replySource": 1,
  "aiReply.postedAt": -1,
});

module.exports = mongoose.model(
  "GoogleReview",
  googleReviewSchema
);