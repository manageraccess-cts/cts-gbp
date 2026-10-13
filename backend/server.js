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
const clientRoutes = require("./routes/clientRoutes");
const performanceRoutes = require("./routes/performanceRoutes");
const keywordRoutes = require("./routes/keywordRoutes");
const syncRoutes = require("./routes/syncRoutes");
const reportRoutes = require("./routes/reportRoutes");
const adminDashboardRoutes = require("./routes/adminDashboardRoutes");
const {googleApiAgent, getConnectedOAuthClient,} = require("./config/googleClient");
const openai = require("./config/openaiClient");
const startJobs = require("./jobs/startJobs");
const startReviewAutomationJob = require("./jobs/reviewAutomationJob");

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

const app = express();

app.use(cors());
app.use(express.json());
app.use("/api/auth", authRoutes);
app.use(googleAuthRoutes);
app.use(reviewRoutes);
app.use(clientRoutes);
app.use(performanceRoutes);
app.use(keywordRoutes);
app.use(syncRoutes);
app.use(reportRoutes);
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

const VALID_POSTER_TEMPLATES = [
  "templateA",
  "templateB",
  "templateC",
  "templateD",
  "templateE",
  "templateF",
  "templateG",
  "templateH",
];

const analyzePosterImageAndChooseLayout = async ({
  imageBase64,
  generatedPost,
  previousPosts = [],
}) => {
  const content =
    generatedPost.content || {};

  const previousLayouts =
    previousPosts
      .map(
        (post) =>
          post?.content?.layoutTemplate
      )
      .filter(Boolean);

  const previousLayoutText =
    previousLayouts.length
      ? previousLayouts.join(", ")
      : "None";

  const prompt = `
You are a senior advertising poster layout director.

You are being shown the ACTUAL FINAL BACKGROUND IMAGE that will be used for a square 1080x1080 business poster.

Your job is NOT to redesign the image.

Your only job is to study the image and select the safest text-overlay template.

=====================================================
BUSINESS / POST CONTEXT
=====================================================

Business:
${generatedPost.businessName}

Category:
${generatedPost.businessCategory || "-"}

Weekly Theme:
${content.weeklyTheme || "-"}

Headline:
${content.headline || "-"}

Poster Text:
${content.posterText || "-"}

Features:
${
  Array.isArray(content.featurePoints)
    ? content.featurePoints.join(", ")
    : "-"
}

Creative Family:
${content.designFamily || "-"}

Visual Scene:
${content.visualScene || "-"}

Recent final templates used:
${previousLayoutText}

=====================================================
MOST IMPORTANT RULE
=====================================================

LOOK AT THE ACTUAL IMAGE.

Choose the template according to the REAL positions of:
- faces
- heads
- people
- products
- food
- vehicles
- equipment
- important furniture
- important service activity
- focal subjects
- empty / low-detail regions

TEXT MUST NOT COVER A PERSON'S FACE OR OTHER IMPORTANT SUBJECT.

Image safety has higher priority than layout variety.

Do NOT choose a template just because it matches the creative mode.

=====================================================
AVAILABLE TEMPLATES
=====================================================

templateA:
- Heavy text content on the LEFT.
- Best when the LEFT side is relatively clean.
- Main visual subject should preferably be on the RIGHT.
- Do not choose if important faces or focal objects occupy the left side.

templateB:
- Headline and promotional content are heavily CENTERED.
- Feature boxes also occupy the middle/lower portion.
- Choose ONLY when the central region is genuinely clear.
- Avoid this template when faces or important people occupy the center.
- This is a risky template for people-centered photographs.

templateC:
- Dedicated text panel on the RIGHT.
- Best when the RIGHT side is clear.
- Main visual subject can remain on the LEFT.
- Strong choice when people or focal objects occupy the left half.

templateD:
- Dense text and feature content primarily on the LEFT.
- Best only when the LEFT side is genuinely clear.
- Main activity should preferably be on the RIGHT.

templateE:
- Editorial full-frame layout.
- Headline mainly upper-left.
- Supporting text and feature cards occupy significant lower areas.
- Choose only when those regions do not cover faces or critical subjects.

templateF:
- Headline toward upper-left.
- Multiple feature cards occupy much of the LOWER half.
- Choose when the lower half has enough safe background space.
- Avoid when important people or products fill the lower half.

templateG:
- Minimal cinematic layout.
- Most headline content occupies the LOWER portion.
- Top and middle remain visually open.
- Best when the important subject is primarily in the upper or middle area and the lower region is comparatively safe.

templateH:
- Strong dedicated LEFT-side content panel.
- Best when the LEFT half is clean and the main subject is on the RIGHT.
- Good for lifestyle or contextual scenes with right-side focal subjects.

=====================================================
SELECTION RULES
=====================================================

1. First identify every visible face and important focal subject.

2. Estimate where they are:
   - left
   - center
   - right
   - upper
   - middle
   - lower

3. Identify the largest safe low-detail area.

4. Choose the template whose text region overlaps the LEAST with important subjects.

5. Never place headline text across a visible face.

6. Never place feature boxes across a visible face.

7. Never choose templateB simply for visual variety if people occupy the center.

8. If several templates are equally safe, prefer one that has been used less recently.

9. Layout variety is desirable, but readability and subject protection come first.

10. If the image is visually busy everywhere, prefer the template that causes the least damage rather than forcing a different design.

Return JSON only:

{
  "layoutTemplate": "templateA",
  "facesPresent": true,
  "facePositions": ["center-right"],
  "mainSubjectPosition": "right",
  "cleanRegions": ["left"],
  "unsafeRegions": ["center-right"],
  "reason": "Short explanation of why this template avoids important subjects."
}
`;

  try {
    const response =
      await openai.responses.create({
        model:
          process.env.OPENAI_VISION_MODEL ||
          process.env.OPENAI_TEXT_MODEL ||
          "gpt-5",

        input: [
          {
            role: "user",

            content: [
              {
                type: "input_text",
                text: prompt,
              },

              {
                type: "input_image",

                image_url:
                  `data:image/png;base64,${imageBase64}`,

                detail: "high",
              },
            ],
          },
        ],
      });

    const rawText =
      response.output_text || "";

    const result =
      extractJsonFromText(rawText);

    const selectedTemplate =
      String(
        result.layoutTemplate || ""
      ).trim();

    if (
      !VALID_POSTER_TEMPLATES.includes(
        selectedTemplate
      )
    ) {
      throw new Error(
        `Invalid layout template returned by AI: ${selectedTemplate}`
      );
    }

    return {
      layoutTemplate:
        selectedTemplate,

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
        result.mainSubjectPosition ||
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

      reason:
        result.reason ||
        "",
    };
  } catch (error) {
    console.log(
      "POSTER LAYOUT ANALYSIS FAILED:",
      error.message
    );

    return {
      layoutTemplate:
        "templateG",

      facesPresent:
        false,

      facePositions: [],

      mainSubjectPosition:
        "",

      cleanRegions: [],

      unsafeRegions: [],

      reason:
        "AI layout analysis failed. Used the minimal cinematic fallback template.",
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

app.post("/api/ai/generate-gbp-content", protect, adminOnly, async (req, res) => {
  try {
    const { clientId, postType, year, month } = req.body;

    if (!clientId) {
      return res.status(400).json({
        message: "clientId is required",
      });
    }

    if (!process.env.OPENAI_API_KEY) {
      return res.status(500).json({
        message: "OPENAI_API_KEY is missing in .env file",
      });
    }

    const client = await CtsClient.findOne({ clientId }).lean();

    const eligibilityError = checkAiPostEligibility(client);

    if (eligibilityError) {
      return res.status(400).json({
        message: "Client is not eligible for AI GBP content generation",
        reason: eligibilityError,
      });
    }

    const currentMonth = getCurrentIndiaMonth();

    let selectedYear = Number(year || currentMonth.year);
    let selectedMonth = Number(month || currentMonth.month);

    let keywordReport = null;

    try {
      keywordReport = await buildKeywordReport(
        client.googleLocationId,
        selectedYear,
        selectedMonth
      );

      if (!keywordReport.topKeywords || keywordReport.topKeywords.length === 0) {
        const latestKeyword = await KeywordImpression.findOne({
          googleLocationId: normalizeLocationId(client.googleLocationId),
        })
          .sort({ year: -1, month: -1 })
          .lean();

        if (latestKeyword) {
          selectedYear = latestKeyword.year;
          selectedMonth = latestKeyword.month;

          keywordReport = await buildKeywordReport(
            client.googleLocationId,
            selectedYear,
            selectedMonth
          );
        }
      }
    } catch (keywordError) {
      keywordReport = {
        topKeywords: [],
        keywordTrend: {
          series: [],
          data: [],
        },
      };
    }

    const previousPosts = await GeneratedPost.find({ clientId })
      .sort({ createdAt: -1 })
      .limit(8)
      .lean();

    const totalPreviousPostCount = await GeneratedPost.countDocuments({
      clientId,
    });

    const selectedVariant = selectNextPosterVariant(previousPosts);
    const selectedCaptionOpening = selectNextCaptionOpening({
      previousPosts,
      totalPreviousPostCount,
    });

    const prompt = buildAiPostPrompt({
      client,
      previousPosts,
      keywordReport,
      year: selectedYear,
      month: selectedMonth,
      selectedVariant,
      selectedCaptionOpening,
    });

    let rawText = "";
    let aiContent = null;
    let duplicateCaptionIssue = null;

    for (let attempt = 1; attempt <= 2; attempt++) {
      const retryInstruction =
        attempt === 1
          ? ""
          : buildDuplicateCaptionRetryInstruction(duplicateCaptionIssue);

      const response = await openai.responses.create({
        model: process.env.OPENAI_TEXT_MODEL || "gpt-5",
        input: `${prompt}\n\n${retryInstruction}`,
      });

      rawText = response.output_text || "";
      aiContent = extractJsonFromText(rawText);

      const unsupportedServicePhrases = findUnsupportedServicePhrases(aiContent, client);

      if (unsupportedServicePhrases.length > 0) {
        return res.status(400).json({
          message:
            "AI generated unsupported service claims. Please regenerate content after checking the client's allowed services.",
          unsupportedServicePhrases,
        });
      }

      applyCaptionOpeningStyle({
        aiContent,
        client,
        selectedCaptionOpening,
        totalPreviousPostCount,
      });

      duplicateCaptionIssue = findSimilarPreviousCaption(aiContent, previousPosts);

      if (!duplicateCaptionIssue) {
        break;
      }
    }

    if (duplicateCaptionIssue) {
      aiContent.caption = buildBackendUniqueCaption({
        client,
        aiContent,
        selectedCaptionOpening,
        selectedVariant,
        keywordReport,
        totalPreviousPostCount,
      });

      aiContent.noRepeatReason = `${aiContent.noRepeatReason || ""} Backend detected similarity with a previous caption and rebuilt the caption using a fresh local SEO structure.`;
    }

    const generatedPost = await GeneratedPost.create({
      clientId: client.clientId,

      businessName: client.businessName,
      businessCategory: client.businessCategory || "",
      businessLocation: client.businessLocation || "",

      googleAccountName: client.googleAccountName || "",
      googleLocationName: client.googleLocationName || "",
      googleLocationId: client.googleLocationId || "",
      googleBusinessTitle: client.googleBusinessTitle || "",

      postType: postType || "manual",
      status: "content_generated",

      content: {
        variantId: aiContent.variantId || selectedVariant.variantId,
        designFamily: aiContent.designFamily || selectedVariant.designFamily,
        layoutTemplate: "",
        visualCategory: aiContent.visualCategory || selectedVariant.visualCategory,
        backgroundScene: aiContent.backgroundScene || selectedVariant.backgroundScene,
        compositionStyle: aiContent.compositionStyle || "",

        captionOpeningId: selectedCaptionOpening.openingId,
        captionOpeningInstruction: selectedCaptionOpening.openingInstruction,

        weeklyTheme: aiContent.weeklyTheme || "",
        layoutType: aiContent.layoutType || "",
        visualScene: aiContent.visualScene || "",
        colorPalette: aiContent.colorPalette || "",
        posterStyle: aiContent.posterStyle || "",

posterBusinessName:
  aiContent.posterBusinessName ||
  client.googleBusinessTitle ||
  client.businessName ||
  "",

posterLocation:
  aiContent.posterLocation ||
  client.businessLocation ||
  "",

headline: aiContent.headline || "",
        posterSubheading: aiContent.posterSubheading || "",
        posterText: aiContent.posterText || "",
        featurePoints: Array.isArray(aiContent.featurePoints)
  ? aiContent.featurePoints.slice(0, 4)
  : [],

        caption: aiContent.caption || "",
        ctaText: aiContent.ctaText || "",
        hashtags: Array.isArray(aiContent.hashtags) ? aiContent.hashtags : [],

        imagePrompt: aiContent.imagePrompt || "",
        noRepeatReason: aiContent.noRepeatReason || "",
      },

      rawAiOutput: rawText,
      generatedBy: req.user?.phone || req.user?.name || "admin",
    });

    res.json({
      message: "AI GBP content generated successfully",
      generatedPost,
      aiSourceData: {
        selectedYear,
        selectedMonth,
        selectedCaptionOpening,
        previousPostsChecked: previousPosts.length,
        totalPreviousPostCount,
        topKeywordsUsed: keywordReport?.topKeywords || [],
        targetKeywordsUsed: client.businessProfile?.targetKeywords || [],
        servicesUsed: client.businessProfile?.servicesOffered || [],
        selectedPosterStyle: selectedVariant,
      },
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to generate AI GBP content",
      error: error.message,
    });
  }
});

app.post(
  "/api/ai/generated-posts/:postId/generate-poster",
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

      if (!process.env.OPENAI_API_KEY) {
        return res.status(500).json({
          message: "OPENAI_API_KEY is missing in .env file",
        });
      }

      const uploadsDir = path.join(__dirname, "uploads", "posts");

      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }

      const baseFileName = `gbp-post-${generatedPost.clientId}-${generatedPost._id}`;
      const backgroundFileName = `${baseFileName}-ai-bg.png`;
      const finalFileName = `${baseFileName}.png`;

      const backgroundPath = path.join(uploadsDir, backgroundFileName);
      const finalPath = path.join(uploadsDir, finalFileName);

      const client = await CtsClient.findOne({
        clientId: generatedPost.clientId,
      }).lean();

      if (!client) {
        return res.status(404).json({
          message: "CTS client not found for this generated post",
        });
      }

      const visualProfile =
        resolveBusinessVisualProfile(client);

      console.log(
        "POSTER VISUAL PROFILE:",
        generatedPost.clientId,
        visualProfile
      );

      const imagePrompt = buildAiPosterBackgroundPrompt(
        generatedPost,
        client
      );

      const imageResponse = await openai.images.generate({
        model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
        prompt: imagePrompt,
        size: "1024x1024",
        quality: "high",
        background: "opaque",
        output_format: "png",
        n: 1,
      });

      const imageBase64 = imageResponse.data?.[0]?.b64_json;

      if (!imageBase64) {
        throw new Error("AI image generation did not return image data");
      }

      const aiBackgroundBuffer = Buffer.from(imageBase64, "base64");

      await sharp(aiBackgroundBuffer)
  .resize(1080, 1080, {
    fit: "cover",
  })
  .png()
  .toFile(backgroundPath);

// =====================================================
// ANALYZE ACTUAL GENERATED IMAGE BEFORE CHOOSING LAYOUT
// =====================================================

const previousPosterPosts =
  await GeneratedPost.find({
    clientId:
      generatedPost.clientId,

    _id: {
      $ne: generatedPost._id,
    },
  })
    .sort({
      createdAt: -1,
    })
    .limit(8)
    .select(
      "content.layoutTemplate content.weeklyTheme content.designFamily"
    )
    .lean();

const layoutAnalysis =
  await analyzePosterImageAndChooseLayout({
    imageBase64,
    generatedPost,
    previousPosts:
      previousPosterPosts,
  });

console.log(
  "POSTER LAYOUT ANALYSIS:",
  generatedPost.clientId,
  layoutAnalysis
);

// =====================================================
// SAVE FINAL AI-SELECTED TEMPLATE
// =====================================================

generatedPost.content.layoutTemplate =
  layoutAnalysis.layoutTemplate;

generatedPost.markModified(
  "content"
);

await generatedPost.save();

// =====================================================
// NOW CREATE OVERLAY USING THE SELECTED TEMPLATE
// =====================================================

const overlaySvg =
  getPosterOverlaySvg({
    post: generatedPost,
  });

      await sharp(backgroundPath)
        .composite([
          {
            input: Buffer.from(overlaySvg),
            top: 0,
            left: 0,
          },
        ])
        .png()
        .toFile(finalPath);

      const backendPublicUrl =
        process.env.BACKEND_PUBLIC_URL || "http://localhost:5000";

      const publicUrl = `${backendPublicUrl}/uploads/posts/${finalFileName}`;

      generatedPost.poster = {
        fileName: finalFileName,
        localPath: finalPath,
        publicUrl,
      };

      generatedPost.status = "poster_generated";
      await generatedPost.save();

      res.json({
  message:
    "AI background poster generated successfully",

  generatedPost,

  posterUrl:
    publicUrl,

  backgroundUrl:
    `${backendPublicUrl}/uploads/posts/${backgroundFileName}`,

  layoutAnalysis,
});
    } catch (error) {
      console.log("POSTER GENERATION ERROR START");
      console.log("Error message:", error.message);
      console.log("OpenAI error data:", error.response?.data || error.error || "");
      console.log("Full error:", error);
      console.log("POSTER GENERATION ERROR END");

      res.status(500).json({
        message: "Failed to generate AI background poster",
        error:
          error.response?.data ||
          error.error?.message ||
          error.message ||
          "Unknown poster generation error",
      });
    }
  }
);

app.post(
  "/api/google/generated-posts/:postId/publish",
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

      if (!generatedPost.poster?.publicUrl) {
        return res.status(400).json({
          message: "Poster is not generated yet. Generate poster before posting to GBP.",
        });
      }

      if (
        generatedPost.poster.publicUrl.includes("localhost") ||
        generatedPost.poster.publicUrl.includes("127.0.0.1")
      ) {
        return res.status(400).json({
          message:
            "Poster URL is localhost. Google cannot fetch localhost images. Set BACKEND_PUBLIC_URL to a public HTTPS domain, regenerate poster, then publish.",
          currentPosterUrl: generatedPost.poster.publicUrl,
        });
      }

      if (!generatedPost.googleAccountName || !generatedPost.googleLocationName) {
        return res.status(400).json({
          message: "Google account/location is missing for this generated post.",
        });
      }

      const oauth2Client = await getConnectedOAuthClient();

      const content = generatedPost.content || {};

      const hashtags = Array.isArray(content.hashtags)
        ? content.hashtags.join(" ")
        : "";

      const summary = `${content.caption || ""}\n\n${hashtags}`.trim();

      if (!summary) {
        return res.status(400).json({
          message: "Post caption is empty. Generate content again.",
        });
      }

      const safeSummary =
        summary.length > 1400 ? `${summary.slice(0, 1397)}...` : summary;

      const postBody = {
        languageCode: "en-US",
        summary: safeSummary,
        topicType: "STANDARD",
        callToAction: {
          actionType: "CALL",
        },
        media: [
          {
            mediaFormat: "PHOTO",
            sourceUrl: generatedPost.poster.publicUrl,
          },
        ],
      };

      const url = `https://mybusiness.googleapis.com/v4/${generatedPost.googleAccountName}/${generatedPost.googleLocationName}/localPosts`;

      const response = await oauth2Client.request({
        url,
        method: "POST",
        data: postBody,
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
        postName: response.data.name || "",
        state: googleState,
        searchUrl: response.data.searchUrl || "",
        response: response.data,
        postedAt: new Date(),
        lastCheckedAt: new Date(),
      };
      generatedPost.error = "";

      await generatedPost.save();

      res.json({
        message:
          appStatus === "posted_to_google"
            ? "Post is live on Google Business Profile"
            : appStatus === "google_rejected"
              ? "Post was submitted but rejected by Google"
              : "Post submitted successfully. Google is still processing it.",
        generatedPost,
        googleState,
        googleResponse: response.data,
      });
    } catch (error) {
      const errorMessage = error.response?.data
        ? JSON.stringify(error.response.data)
        : error.message;

      await GeneratedPost.findByIdAndUpdate(req.params.postId, {
        status: "failed",
        error: errorMessage,
      });

      res.status(500).json({
        message: "Failed to publish post to Google Business Profile",
        error: error.response?.data || error.message,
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

    app.listen(PORT, () => {
      console.log(`CTS GBP API test backend running on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error("MongoDB connection error:", error.message);
  });