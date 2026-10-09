const mongoose = require("mongoose");

const ctsClientSchema = new mongoose.Schema(
  {
    clientId: {
      type: String,
      required: true,
      unique: true,
    },

    businessName: {
      type: String,
      required: true,
      trim: true,
    },

    clientName: {
      type: String,
      required: true,
      trim: true,
    },

    clientPhone: {
      type: String,
      required: true,
      trim: true,
    },

    clientEmail: {
      type: String,
      default: "",
      trim: true,
    },

    businessCategory: {
      type: String,
      default: "",
      trim: true,
    },

    businessSubCategory: {
      type: String,
      default: "",
      trim: true,
    },

    businessLocation: {
      type: String,
      default: "",
      trim: true,
    },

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

    googleBusinessTitle: {
      type: String,
      default: "",
    },

    apiConnected: {
      type: Boolean,
      default: false,
    },

    clientStatus: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

    serviceStatus: {
      type: String,
      enum: ["active", "expired", "renewed", "stopped"],
      default: "active",
    },

    serviceStartedDate: {
      type: Date,
      default: null,
    },

    serviceExpiryDate: {
      type: Date,
      default: null,
    },

    renewalReminderDate: {
      type: Date,
      default: null,
    },

    renewalReminderShown: {
      type: Boolean,
      default: false,
    },

    services: {
      contactUpdate: {
        type: Boolean,
        default: false,
      },

      photoshootUpdate: {
        type: Boolean,
        default: false,
      },

      gbpOptimization: {
        type: Boolean,
        default: false,
      },

      gbpMonthlyPosting: {
        type: Boolean,
        default: false,
      },

      aiWeeklyPoster: {
        type: Boolean,
        default: false,
      },

      reviewReplyManagement: {
        type: Boolean,
        default: false,
      },

      performanceReport: {
        type: Boolean,
        default: true,
      },
    },

    postingSettings: {
      autoPostEnabled: {
        type: Boolean,
        default: false,
      },

      postFrequency: {
        type: String,
        enum: ["weekly", "monthly"],
        default: "weekly",
      },

      postDay: {
        type: String,
        default: "Monday",
      },

      language: {
        type: String,
        default: "English",
      },

      tone: {
        type: String,
        default: "professional",
      },

      monthlyPostLimit: {
        type: Number,
        default: 4,
      },
    },

    businessProfile: {
      businessNature: {
        type: String,
        default: "",
        trim: true,
      },

      targetKeywords: {
        type: [String],
        default: [],
      },

      servicesOffered: {
        type: [String],
        default: [],
      },

      targetArea: {
        type: String,
        default: "",
        trim: true,
      },
    },
  },
  { timestamps: true }
);

ctsClientSchema.index({
  clientStatus: 1,
  serviceStatus: 1,
  serviceExpiryDate: 1,
});

ctsClientSchema.index({
  "services.gbpOptimization": 1,
  "services.aiWeeklyPoster": 1,
  "postingSettings.autoPostEnabled": 1,
  apiConnected: 1,
});

module.exports = mongoose.model("CtsClient", ctsClientSchema);