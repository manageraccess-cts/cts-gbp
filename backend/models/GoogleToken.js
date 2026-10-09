const mongoose = require("mongoose");

const googleTokenSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "cts-main",
      unique: true,
    },
    accessToken: {
      type: String,
      required: true,
    },
    refreshToken: {
      type: String,
      default: "",
    },
    scope: {
      type: String,
      default: "",
    },
    tokenType: {
      type: String,
      default: "",
    },
    expiryDate: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("GoogleToken", googleTokenSchema);