const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const CtsClient = require("./models/CtsClient");

const KeywordImpression = require("./models/KeywordImpression");

const GeneratedPost = require("./models/GeneratedPost");
const {protect, adminOnly,} = require("./middleware/authMiddleware");
const authRoutes = require("./routes/authRoutes");
const googleAuthRoutes = require("./routes/googleAuthRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const posterHistoryRoutes = require("./routes/posterHistoryRoutes");
const clientRoutes = require("./routes/clientRoutes");
const performanceRoutes = require("./routes/performanceRoutes");
const keywordRoutes = require("./routes/keywordRoutes");
const syncRoutes = require("./routes/syncRoutes");
const reportRoutes = require("./routes/reportRoutes");
const workReportRoutes = require("./routes/workReportRoutes");
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
const {googleApiAgent, getConnectedOAuthClient,} = require("./config/googleClient");
const openai = require("./config/openaiClient");
const startJobs = require("./jobs/startJobs");
const startReviewAutomationJob = require("./jobs/reviewAutomationJob");
const startPosterAutomationJob = require("./jobs/posterAutomationJob");

const {
  normalizeLocationId,
  getCurrentIndiaMonth,
} = require("./utils/reportUtils");

const {
  buildKeywordReport,
} = require("./services/keywordService");

const {
  extractJsonFromText,
  findUnsupportedServicePhrases,
  checkAiPostEligibility,
  selectNextPosterVariant,
  selectNextCaptionOpening,
  applyCaptionOpeningStyle,
  findSimilarPreviousCaption,
  buildDuplicateCaptionRetryInstruction,
  buildBackendUniqueCaption,
  buildAiPostPrompt,
} = require("./utils/aiPostUtils");

const {
  resolveBusinessVisualProfile,
  buildAiPosterBackgroundPrompt,
  getPosterOverlaySvg,
} = require("./services/posterService");

const {
  generateAiContentForClient,
  generatePosterForPost,
  publishGeneratedPostToGoogle,
} = require("./services/aiPosterService");

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(googleAuthRoutes);
app.use(reviewRoutes);
app.use(posterHistoryRoutes);
app.use(clientRoutes);
app.use(performanceRoutes);
app.use(keywordRoutes);
app.use(syncRoutes);
app.use(reportRoutes);
app.use(workReportRoutes);
app.use(adminDashboardRoutes);
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/", (req, res) => {
  res.send(`
    <h1>CTS GBP API Test Backend Running</h1>
    <p><a href="/api/google/connect">Connect Google Account</a></p>
    <p><a href="/api/google/accounts">Get GBP Accounts</a></p>
  `);
});

app.get("/api/ai/test", protect, adminOnly, async (req, res) => {
  try {
    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        message: "OPENAI_API_KEY is missing in .env file",
      });
    }

    const response = await openai.responses.create({
      model: "gpt-5",
      input:
        "Write one short Google Business Profile post caption for a beauty salon in Bengaluru.",
    });

    res.json({
      message: "OpenAI API connected successfully",
      output: response.output_text,
    });
  } catch (error) {
    res.status(500).json({
      message: "OpenAI API test failed",
      error: error.message,
    });
  }
});

// =====================================================
// AI DYNAMIC POSTER PLACEMENT ANALYSIS
// AI DECIDES WHERE.
// BACKEND DECIDES HOW.
// =====================================================

const analyzePosterImageAndPlanLayout = async ({
  imageBase64,
  generatedPost,
}) => {
  const content =
    generatedPost.content || {};

  const prompt = `
You are a senior advertising poster layout director.

You are looking at the ACTUAL FINAL BACKGROUND IMAGE
that will be used for a square 1080x1080 business poster.

Your responsibility is ONLY to decide WHERE the poster
content should be positioned on THIS PARTICULAR IMAGE.

You are NOT responsible for visual styling.

The backend design engine will handle:
- typography
- font sizes
- text colors
- gradients
- shadows
- accent colors
- feature styling
- visual hierarchy

There are NO predefined text templates.

Do NOT choose templateA, templateB, templateC,
or any other fixed template.

=====================================================
CANVAS
=====================================================

Canvas:
1080 x 1080 pixels.

Coordinate system:

x = 0
far left

x = 1080
far right

y = 0
top

y = 1080
bottom

Keep important text approximately 50px or more
away from the canvas edges.

=====================================================
BUSINESS / POST CONTENT
=====================================================

Business Category:
${generatedPost.businessCategory || "-"}

Business Name:
${
  content.posterBusinessName ||
  generatedPost.businessName ||
  "-"
}

Headline:
${content.headline || "-"}

Subheading:
${content.posterSubheading || "-"}

Supporting Poster Text:
${content.posterText || "-"}

Feature Points:
${
  Array.isArray(
    content.featurePoints
  )
    ? content.featurePoints.join(
        " | "
      )
    : "-"
}

Location:
${
  content.posterLocation ||
  generatedPost.businessLocation ||
  "-"
}

Creative Family:
${content.designFamily || "-"}

Visual Scene:
${content.visualScene || "-"}

=====================================================
YOUR ONLY JOB
=====================================================

Study the ACTUAL image carefully.

Identify the positions of:

- every visible face
- heads
- bodies
- hands
- people
- products
- vehicles
- food
- rooms
- furniture
- tools
- equipment
- service activity
- important objects
- main focal subject
- strong highlights
- visually busy areas
- low-detail areas
- negative space

Protect the photograph first.

Never place important text over:

- a person's face
- an important product
- a vehicle focal point
- important food
- important business equipment
- meaningful hands
- important service activity
- the main business subject

=====================================================
AI DECIDES WHERE — NOT HOW
=====================================================

You decide ONLY:

1. Main text region:
   - x
   - y
   - width
   - height

2. Text alignment:
   - left
   - center
   - right

3. Which optional content can fit:
   - showCategory
   - showSubheading
   - showPosterText
   - showFeatures

4. Maximum feature points:
   - 0 to 4

5. Content density:
   - minimal
   - compact
   - standard

6. Location position:
   - x
   - y
   - width
   - align

DO NOT decide:

- font family
- font size
- font weight
- text color
- dark/light typography
- gradient
- gradient strength
- panel style
- graphic styling
- button style
- accent color

The backend handles all styling.

=====================================================
TEXT REGION
=====================================================

Choose ONE useful region for the main poster content.

The region may naturally be:

- left
- right
- upper-left
- upper-right
- lower-left
- lower-right
- centered

but do NOT force any predefined position.

The layout must follow the photograph.

IMPORTANT:

Prefer a substantial usable text region.

Avoid extremely narrow columns.

The headline should have enough width
to look strong and premium.

When possible:

- region width should normally be at least
  around 380px

- width between 420px and 560px is often useful

But image safety is more important than these numbers.

The region must:

- fit the supplied content
- avoid faces
- avoid focal subjects
- remain inside the canvas
- maintain professional margins
- create balanced composition

=====================================================
ALIGNMENT
=====================================================

Choose:

"left"
"center"
or
"right"

based on the actual image.

Do NOT automatically use left alignment.

=====================================================
CONTENT DENSITY
=====================================================

The poster should NOT look like
a document placed over a photograph.

Business name should normally remain.

Headline should normally remain.

Location should normally remain.

CATEGORY:

Set:

showCategory = false

when the category:

- is too long
- is redundant
- creates clutter
- does not fit naturally

SUBHEADING / SUPPORTING TEXT:

For busy images:

normally show either:

- subheading

OR

- supporting poster text

rather than forcing both.

Show both only when sufficient clean space exists.

FEATURES:

maxFeaturePoints must be:

0
1
2
3
or
4

Use:

0 or 1
for very minimal layouts

2 or 3
for compact layouts

4
only when enough clean space exists

=====================================================
LOCATION
=====================================================

Location may be positioned separately
from the main text region.

Choose:

x
y
width
align

Avoid placing location over:

- faces
- people
- products
- important visual details

=====================================================
IMPORTANT RULES
=====================================================

- No CTA button.
- No fake button.
- Do not invent text.
- Do not modify supplied text.
- Do not redraw the image.
- Do not choose visual styling.
- Do not choose font sizes.
- Do not choose colors.
- Do not choose gradient strength.
- Protect focal subjects above everything else.

=====================================================
RETURN JSON ONLY
=====================================================

Return exactly:

{
  "facesPresent": true,

  "facePositions": [
    "center-right"
  ],

  "mainSubjectPosition": "center-right",

  "cleanRegions": [
    "left"
  ],

  "unsafeRegions": [
    "center",
    "right"
  ],

  "layoutPlan": {

    "contentRegion": {
      "x": 60,
      "y": 70,
      "width": 470,
      "height": 820
    },

    "alignment": "left",

    "showCategory": true,

    "showSubheading": true,

    "showPosterText": true,

    "showFeatures": true,

    "maxFeaturePoints": 4,

    "contentDensity": "standard",

    "location": {
      "x": 65,
      "y": 995,
      "width": 360,
      "align": "left"
    }
  },

  "reason":
    "Explain briefly why this placement protects the important subjects."
}
`;

  try {
    const response =
      await openai.responses.create({
        model:
          process.env
            .OPENAI_VISION_MODEL ||
          process.env
            .OPENAI_TEXT_MODEL ||
          "gpt-5",

        input: [
          {
            role: "user",

            content: [
              {
                type:
                  "input_text",

                text:
                  prompt,
              },

              {
                type:
                  "input_image",

                image_url:
                  `data:image/png;base64,${imageBase64}`,

                detail:
                  "high",
              },
            ],
          },
        ],
      });

    const rawText =
      response.output_text || "";

    const result =
      extractJsonFromText(
        rawText
      );

    if (
      !result.layoutPlan ||
      !result.layoutPlan
        .contentRegion
    ) {
      throw new Error(
        "AI did not return a valid poster placement plan"
      );
    }

    return {
      facesPresent:
        Boolean(
          result.facesPresent
        ),

      facePositions:
        Array.isArray(
          result.facePositions
        )
          ? result.facePositions
          : [],

      mainSubjectPosition:
        result
          .mainSubjectPosition ||
        "",

      cleanRegions:
        Array.isArray(
          result.cleanRegions
        )
          ? result.cleanRegions
          : [],

      unsafeRegions:
        Array.isArray(
          result.unsafeRegions
        )
          ? result.unsafeRegions
          : [],

      layoutPlan:
        result.layoutPlan,

      reason:
        result.reason || "",
    };
  } catch (error) {
    console.log(
      "DYNAMIC POSTER PLACEMENT ANALYSIS FAILED:",
      error.message
    );

    // Emergency fallback only.
    return {
      facesPresent:
        false,

      facePositions:
        [],

      mainSubjectPosition:
        "",

      cleanRegions:
        [],

      unsafeRegions:
        [],

      layoutPlan: {
        contentRegion: {
          x: 60,
          y: 70,
          width: 470,
          height: 820,
        },

        alignment:
          "left",

        showCategory:
          true,

        showSubheading:
          true,

        showPosterText:
          true,

        showFeatures:
          true,

        maxFeaturePoints:
          4,

        contentDensity:
          "standard",

        location: {
          x: 65,
          y: 995,
          width: 360,
          align: "left",
        },
      },

      reason:
        "AI placement analysis failed; emergency safe left placement used.",
    };
  }
};

app.get(
  "/api/admin/ai-poster-eligible-clients",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const clients = await CtsClient.find({
        clientStatus: "active",
        serviceStatus: "active",
        apiConnected: true,
        googleLocationId: { $exists: true, $ne: "" },

        "services.gbpOptimization": true,
        "services.gbpMonthlyPosting": true,
        "services.aiWeeklyPoster": true,
        "postingSettings.autoPostEnabled": true,

        serviceExpiryDate: { $gte: new Date() },
      }).sort({ businessName: 1 });

      res.json({
        message: "Eligible AI poster clients fetched successfully",
        count: clients.length,
        clients,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to fetch eligible AI poster clients",
        error: error.message,
      });
    }
  }
);

app.get("/api/ai/generated-posts", protect, adminOnly, async (req, res) => {
  try {
    const { clientId, limit = 30 } = req.query;

    const filter = {};

    if (clientId) {
      filter.clientId = clientId;
    }

    const posts = await GeneratedPost.find(filter)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json({
      message: "Generated posts fetched successfully",
      count: posts.length,
      posts,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch generated posts",
      error: error.message,
    });
  }
});

// =====================================================
// GENERATE AI GBP CONTENT
// MANUAL ADMIN ROUTE
// =====================================================

app.post(
  "/api/ai/generate-gbp-content",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const {
        clientId,
        postType,
        year,
        month,
      } = req.body;

      const result =
        await generateAiContentForClient({
          clientId,

          postType:
            postType ||
            "manual",

          year,

          month,

          generatedBy:
            req.user?.phone ||
            req.user?.name ||
            "admin",
        });

      res.json({
        message:
          "AI GBP content generated successfully",

        generatedPost:
          result.generatedPost,

        aiSourceData:
          result.aiSourceData,
      });
    } catch (error) {
      console.log(
        "AI CONTENT GENERATION ERROR:",
        error.message
      );

      const isClientError =
        String(
          error.message ||
          ""
        ).includes(
          "not eligible"
        ) ||
        String(
          error.message ||
          ""
        ).includes(
          "clientId is required"
        ) ||
        String(
          error.message ||
          ""
        ).includes(
          "unsupported service claims"
        );

      res
        .status(
          isClientError
            ? 400
            : 500
        )
        .json({
          message:
            "Failed to generate AI GBP content",

          error:
            error.message,
        });
    }
  }
);

// =====================================================
// GENERATE AI POSTER
// MANUAL ADMIN ROUTE
// =====================================================

app.post(
  "/api/ai/generated-posts/:postId/generate-poster",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const {
        postId,
      } = req.params;

      const result =
        await generatePosterForPost({
          postId,
        });

      res.json({
        message:
          "AI background poster generated successfully",

        generatedPost:
          result.generatedPost,

        posterUrl:
          result.posterUrl,

        backgroundUrl:
          result.backgroundUrl,

        layoutAnalysis:
          result.layoutAnalysis,
      });
    } catch (error) {
      console.log(
        "POSTER GENERATION ERROR START"
      );

      console.log(
        "Error message:",
        error.message
      );

      console.log(
        "OpenAI error data:",
        error.response?.data ||
          error.error ||
          ""
      );

      console.log(
        "POSTER GENERATION ERROR END"
      );

      res.status(500).json({
        message:
          "Failed to generate AI background poster",

        error:
          error.response?.data ||
          error.error?.message ||
          error.message ||
          "Unknown poster generation error",
      });
    }
  }
);

// =====================================================
// PUBLISH GENERATED POST TO GOOGLE
// MANUAL ADMIN ROUTE
// =====================================================

app.post(
  "/api/google/generated-posts/:postId/publish",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const {
        postId,
      } = req.params;

      const result =
        await publishGeneratedPostToGoogle({
          postId,
        });

      const appStatus =
        result.generatedPost
          .status;

      res.json({
        message:
          appStatus ===
          "posted_to_google"
            ? "Post is live on Google Business Profile"
            : appStatus ===
                "google_rejected"
              ? "Post was submitted but rejected by Google"
              : "Post submitted successfully. Google is still processing it.",

        generatedPost:
          result.generatedPost,

        googleState:
          result.googleState,

        googleResponse:
          result.googleResponse,
      });
    } catch (error) {
      console.log(
        "GOOGLE POST PUBLISH ERROR:",
        error.response?.data ||
          error.message
      );

      res.status(500).json({
        message:
          "Failed to publish post to Google Business Profile",

        error:
          error.response?.data ||
          error.message,
      });
    }
  }
);

app.get(
  "/api/google/generated-posts/:postId/status",
  protect,
  adminOnly,
  async (req, res) => {
    try {
      const { postId } = req.params;

      const generatedPost = await GeneratedPost.findById(postId);

      if (!generatedPost) {
        return res.status(404).json({
          message: "Generated post not found",
        });
      }

      if (!generatedPost.googlePost?.postName) {
        return res.status(400).json({
          message: "Google post name is missing. Publish the post first.",
        });
      }

      const oauth2Client = await getConnectedOAuthClient();

      const response = await oauth2Client.request({
        url: `https://mybusiness.googleapis.com/v4/${generatedPost.googlePost.postName}`,
        method: "GET",
        agent: googleApiAgent,
      });

      const googleState = response.data.state || "PROCESSING";

      let appStatus = "google_processing";

      if (googleState === "LIVE" || googleState === "RECURRING") {
        appStatus = "posted_to_google";
      }

      if (googleState === "REJECTED") {
        appStatus = "google_rejected";
      }

      generatedPost.status = appStatus;
      generatedPost.googlePost = {
        ...generatedPost.googlePost,
        state: googleState,
        searchUrl: response.data.searchUrl || generatedPost.googlePost.searchUrl || "",
        response: response.data,
        lastCheckedAt: new Date(),
      };

      await generatedPost.save();

      res.json({
        message:
          appStatus === "posted_to_google"
            ? "Post is live on Google"
            : appStatus === "google_rejected"
              ? "Post was rejected by Google"
              : "Post is still processing in Google",
        generatedPost,
        googleState,
        googleResponse: response.data,
      });
    } catch (error) {
      res.status(500).json({
        message: "Failed to refresh Google post status",
        error: error.response?.data || error.message,
      });
    }
  }
);

const PORT = process.env.PORT || 5000;

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected successfully");

    startJobs();
    startReviewAutomationJob();
    startPosterAutomationJob();

    app.listen(PORT, () => {
      console.log(`CTS GBP API test backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
  });