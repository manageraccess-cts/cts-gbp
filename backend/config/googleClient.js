const dns = require("dns");
const https = require("https");

const { google } = require("googleapis");

const GoogleToken = require("../models/GoogleToken");

// =====================================================
// GOOGLE NETWORK / DNS CONFIGURATION
// =====================================================

dns.setServers([
  "8.8.8.8",
  "1.1.1.1",
]);

dns.setDefaultResultOrder("ipv4first");

const googleApiAgent = new https.Agent({
  lookup: (
    hostname,
    options,
    callback
  ) => {
    if (
      typeof options === "function"
    ) {
      callback = options;
      options = {};
    }

    dns.resolve4(
      hostname,
      (err, addresses) => {
        if (
          err ||
          !addresses ||
          addresses.length === 0
        ) {
          return dns.lookup(
            hostname,
            options,
            callback
          );
        }

        if (
          options &&
          options.all
        ) {
          return callback(
            null,
            addresses.map(
              (address) => ({
                address,
                family: 4,
              })
            )
          );
        }

        return callback(
          null,
          addresses[0],
          4
        );
      }
    );
  },
});


// =====================================================
// CREATE GOOGLE OAUTH CLIENT
// =====================================================

const createOAuthClient = () => {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );
};


// =====================================================
// GET CONNECTED GOOGLE OAUTH CLIENT
// =====================================================

const getConnectedOAuthClient =
  async () => {
    const savedToken =
      await GoogleToken.findOne({
        name: "cts-main",
      });

    if (!savedToken) {
      throw new Error(
        "Google account not connected. First open /api/google/connect"
      );
    }

    const oauth2Client =
      createOAuthClient();

    oauth2Client.setCredentials({
      access_token:
        savedToken.accessToken,

      refresh_token:
        savedToken.refreshToken,

      scope:
        savedToken.scope,

      token_type:
        savedToken.tokenType,

      expiry_date:
        savedToken.expiryDate,
    });

    oauth2Client.on(
      "tokens",
      async (tokens) => {
        const updateData = {};

        if (tokens.access_token) {
          updateData.accessToken =
            tokens.access_token;
        }

        if (tokens.refresh_token) {
          updateData.refreshToken =
            tokens.refresh_token;
        }

        if (tokens.scope) {
          updateData.scope =
            tokens.scope;
        }

        if (tokens.token_type) {
          updateData.tokenType =
            tokens.token_type;
        }

        if (tokens.expiry_date) {
          updateData.expiryDate =
            tokens.expiry_date;
        }

        if (
          Object.keys(updateData)
            .length > 0
        ) {
          await GoogleToken.findOneAndUpdate(
            {
              name: "cts-main",
            },
            updateData,
            {
              new: true,
            }
          );
        }
      }
    );

    return oauth2Client;
  };


module.exports = {
  googleApiAgent,
  createOAuthClient,
  getConnectedOAuthClient,
};