const GoogleToken =
  require("../models/GoogleToken");

const jwt =
  require("jsonwebtoken");

const {
  googleApiAgent,
  createOAuthClient,
  getConnectedOAuthClient,
} = require("../config/googleClient");


// =====================================================
// CONNECT GOOGLE ACCOUNT
// =====================================================

const connectGoogle = async (
  req,
  res
) => {
  try {
    const oauth2Client =
      createOAuthClient();

    // This signed state proves that the OAuth
    // process was started by an authenticated admin.
    const state =
      jwt.sign(
        {
          purpose:
            "google-oauth",

          adminId:
            req.user.id,
        },
        process.env.JWT_SECRET,
        {
          expiresIn:
            "10m",
        }
      );

    const url =
      oauth2Client.generateAuthUrl({
        access_type:
          "offline",

        prompt:
          "consent",

        scope: [
          "https://www.googleapis.com/auth/business.manage",
        ],

        state,
      });

    // Do not redirect here.
    // Frontend will receive this URL
    // and then redirect the browser to Google.
    res.json({
      message:
        "Google authorization URL created successfully",

      url,
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to start Google connection",

      error:
        error.message,
    });
  }
};


// =====================================================
// GOOGLE OAUTH CALLBACK
// =====================================================

const googleCallback = async (
  req,
  res
) => {
  try {
    const {
      code,
      state,
      error: googleError,
    } = req.query;


    // ---------------------------------------------
    // GOOGLE AUTHORIZATION CANCELLED / FAILED
    // ---------------------------------------------

    if (googleError) {
      return res
        .status(400)
        .send(`
          <h2>
            Google connection cancelled
          </h2>

          <p>
            ${googleError}
          </p>
        `);
    }


    // ---------------------------------------------
    // CHECK AUTHORIZATION CODE
    // ---------------------------------------------

    if (!code) {
      return res
        .status(400)
        .send(
          "Authorization code missing"
        );
    }


    // ---------------------------------------------
    // CHECK OAUTH STATE
    // ---------------------------------------------

    if (!state) {
      return res
        .status(403)
        .send(`
          <h2>
            Google connection blocked
          </h2>

          <p>
            OAuth security state is missing.
          </p>
        `);
    }


    let decodedState;

    try {
      decodedState =
        jwt.verify(
          state,
          process.env.JWT_SECRET
        );
    } catch (error) {
      return res
        .status(403)
        .send(`
          <h2>
            Google connection blocked
          </h2>

          <p>
            OAuth security state is invalid or expired.
          </p>
        `);
    }


    if (
      decodedState.purpose !==
      "google-oauth"
    ) {
      return res
        .status(403)
        .send(`
          <h2>
            Google connection blocked
          </h2>

          <p>
            Invalid OAuth request.
          </p>
        `);
    }


    // ---------------------------------------------
    // EXCHANGE GOOGLE CODE FOR TOKENS
    // ---------------------------------------------

    const oauth2Client =
      createOAuthClient();

    const {
      tokens,
    } =
      await oauth2Client.getToken(
        code
      );


    const existingToken =
      await GoogleToken.findOne({
        name:
          "cts-main",
      });


    await GoogleToken.findOneAndUpdate(
      {
        name:
          "cts-main",
      },
      {
        name:
          "cts-main",

        accessToken:
          tokens.access_token,

        refreshToken:
          tokens.refresh_token ||
          existingToken
            ?.refreshToken ||
          "",

        scope:
          tokens.scope ||
          "",

        tokenType:
          tokens.token_type ||
          "",

        expiryDate:
          tokens.expiry_date ||
          0,
      },
      {
        upsert:
          true,

        new:
          true,
      }
    );


    res.send(`
      <div
        style="
          font-family: Arial, sans-serif;
          max-width: 600px;
          margin: 80px auto;
          padding: 30px;
          text-align: center;
        "
      >
        <h2>
          Google account connected successfully
        </h2>

        <p>
          The Google Business Profile connection
          has been saved successfully.
        </p>

        <p>
          You can now close this tab and return
          to the CTS Admin Portal.
        </p>
      </div>
    `);
  } catch (error) {
    console.log(
      "GOOGLE OAUTH CALLBACK ERROR:",
      error.response?.data ||
        error.message
    );

    res
      .status(500)
      .send(`
        <h2>
          Google connection failed
        </h2>

        <pre>
${error.response?.data
  ? JSON.stringify(
      error.response.data,
      null,
      2
    )
  : error.message}
        </pre>
      `);
  }
};

// =====================================================
// GET GOOGLE BUSINESS ACCOUNTS
// =====================================================

const getGoogleAccounts = async (
  req,
  res
) => {
  try {
    const oauth2Client =
      await getConnectedOAuthClient();

    const response =
      await oauth2Client.request({
        url:
          "https://mybusinessaccountmanagement.googleapis.com/v1/accounts",

        method: "GET",

        agent:
          googleApiAgent,
      });

    res.json(
      response.data
    );
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to fetch accounts",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


// =====================================================
// GET GOOGLE BUSINESS LOCATIONS
// =====================================================

const getGoogleLocations = async (
  req,
  res
) => {
  try {
    const {
      accountName,
    } = req.query;

    if (!accountName) {
      return res.status(400).json({
        message:
          "accountName is required. Example: /api/google/locations?accountName=accounts/123456789",
      });
    }

    const oauth2Client =
      await getConnectedOAuthClient();

    let allLocations = [];
    let pageToken = "";
    let pageCount = 0;

    do {
      const params = {
        readMask:
          "name,title,storeCode,metadata,phoneNumbers,storefrontAddress,websiteUri",

        pageSize: 100,
      };

      if (pageToken) {
        params.pageToken =
          pageToken;
      }

      const response =
        await oauth2Client.request({
          url:
            `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations`,

          method: "GET",

          params,

          agent:
            googleApiAgent,
        });

      const locations =
        response.data.locations ||
        [];

      allLocations = [
        ...allLocations,
        ...locations,
      ];

      pageToken =
        response.data
          .nextPageToken || "";

      pageCount += 1;

      console.log(
        `Fetched locations page ${pageCount}: ${locations.length}, total: ${allLocations.length}`
      );
    } while (pageToken);

    res.json({
      message:
        "All locations fetched successfully",

      accountName,

      count:
        allLocations.length,

      pagesFetched:
        pageCount,

      locations:
        allLocations,
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to fetch locations",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


module.exports = {
  connectGoogle,
  googleCallback,
  getGoogleAccounts,
  getGoogleLocations,
};