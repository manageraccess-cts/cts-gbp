const mongoose = require("mongoose");

const keywordImpressionSchema = new mongoose.Schema(
  {
    googleLocationId: {
      type: String,
      required: true,
    },

    keyword: {
      type: String,
      required: true,
      trim: true,
    },

    year: {
      type: Number,
      required: true,
    },

    month: {
      type: Number,
      required: true,
    },

    monthKey: {
      type: String,
      required: true,
    },

    impressions: {
      type: Number,
      default: 0,
    },

    displayValue: {
      type: String,
      default: "0",
    },

    valueType: {
      type: String,
      enum: ["value", "threshold"],
      default: "value",
    },
  },
  { timestamps: true }
);

keywordImpressionSchema.index(
  { googleLocationId: 1, keyword: 1, monthKey: 1 },
  { unique: true }
);

module.exports = mongoose.model("KeywordImpression", keywordImpressionSchema);