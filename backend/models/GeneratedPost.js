const mongoose = require("mongoose");

const generatedPostSchema = new mongoose.Schema(
  {
    clientId: { type: String, required: true, index: true },

    businessName: { type: String, required: true },
    businessCategory: { type: String, default: "" },
    businessLocation: { type: String, default: "" },

    googleAccountName: { type: String, default: "" },
    googleLocationName: { type: String, default: "" },
    googleLocationId: { type: String, default: "" },
    googleBusinessTitle: { type: String, default: "" },

    postType: {
      type: String,
      enum: ["manual", "weekly-auto"],
      default: "manual",
    },

    status: {
  type: String,
  enum: [
    "content_generated",
    "poster_generated",
    "google_processing",
    "posted_to_google",
    "google_rejected",
    "failed",
  ],
  default: "content_generated",
},

    content: {
        weeklyTheme: { type: String, default: "" },
        layoutType: { type: String, default: "" },
        visualScene: { type: String, default: "" },
        colorPalette: { type: String, default: "" },
        posterStyle: { type: String, default: "" },

        posterBusinessName: { type: String, default: "",},
        posterLocation: { type: String, default: "",},

        headline: { type: String, default: "" },
        posterSubheading: { type: String, default: "" },
        posterText: { type: String, default: "" },
        featurePoints: { type: [String], default: [] },

        caption: { type: String, default: "" },
        ctaText: { type: String, default: "" },
        hashtags: { type: [String], default: [] },

        imagePrompt: { type: String, default: "" },
        noRepeatReason: { type: String, default: "" },

        variantId: { type: String, default: "" },
        designFamily: { type: String, default: "" },
        layoutTemplate: { type: String, default: "" },
        visualCategory: { type: String, default: "" },
        backgroundScene: { type: String, default: "" },
        compositionStyle: { type: String, default: "" },
        captionOpeningId: { type: String, default: "" },
        captionOpeningInstruction: { type: String, default: "" },
    },

    poster: {
  fileName: { type: String, default: "" },
  localPath: { type: String, default: "" },
  publicUrl: { type: String, default: "" },

  // Stores the AI decision made after inspecting
  // the actual generated background image.
  layoutPlan: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
},

    googlePost: {
        postName: { type: String, default: "" },
        state: { type: String, default: "" },
        searchUrl: { type: String, default: "" },
        response: { type: mongoose.Schema.Types.Mixed, default: null },
        postedAt: { type: Date, default: null },
        lastCheckedAt: { type: Date, default: null },
    },

    // =====================================================
// AUTOMATION TRACKING
// =====================================================

automation: {
  // Example: 2026-W44
  // Used to prevent more than one automatic poster
  // for the same client in the same week.
  weekKey: {
    type: String,
    default: "",
  },

  // Example: 2026-10
  // Used for monthly post-limit checks.
  monthKey: {
    type: String,
    default: "",
  },

  // Example: 27/10/2026
  scheduledDateKey: {
    type: String,
    default: "",
  },

  scheduledDay: {
    type: String,
    default: "",
  },

  startedAt: {
    type: Date,
    default: null,
  },

  completedAt: {
    type: Date,
    default: null,
  },
},

rawAiOutput: {
  type: String,
  default: "",
},

error: {
  type: String,
  default: "",
},

generatedBy: {
  type: String,
  default: "admin",
},
  },
  { timestamps: true }
);

generatedPostSchema.index({ clientId: 1, createdAt: -1 });
generatedPostSchema.index({ status: 1, createdAt: -1 });

generatedPostSchema.index({
  clientId: 1,
  postType: 1,
  "automation.weekKey": 1,
});

generatedPostSchema.index({
  clientId: 1,
  postType: 1,
  "automation.monthKey": 1,
});

module.exports = mongoose.model("GeneratedPost", generatedPostSchema);