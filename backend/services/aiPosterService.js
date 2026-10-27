const path = require("path");
const fs = require("fs");
const sharp = require("sharp");

const CtsClient = require("../models/CtsClient");
const KeywordImpression = require("../models/KeywordImpression");
const GeneratedPost = require("../models/GeneratedPost");

const openai = require("../config/openaiClient");

const {
  googleApiAgent,
  getConnectedOAuthClient,
} = require("../config/googleClient");

const {
  normalizeLocationId,
  getCurrentIndiaMonth,
} = require("../utils/reportUtils");

const {
  buildKeywordReport,
} = require("./keywordService");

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
} = require("../utils/aiPostUtils");

const {
  resolveBusinessVisualProfile,
  buildAiPosterBackgroundPrompt,
  getPosterOverlaySvg,
} = require("./posterService");


// =====================================================
// AI DYNAMIC POSTER PLACEMENT ANALYSIS
//
// AI DECIDES WHERE.
// BACKEND DECIDES HOW.
// =====================================================

const analyzePosterImageAndPlanLayout =
  async ({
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

- width between 420px and 520px is often useful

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


// =====================================================
// GENERATE AI GBP CONTENT
// =====================================================

const generateAiContentForClient =
  async ({
    clientId,
    postType = "manual",
    year = null,
    month = null,
    generatedBy = "admin",
    automation = null,
  }) => {
    if (!clientId) {
      throw new Error(
        "clientId is required"
      );
    }

    if (
      !process.env.OPENAI_API_KEY
    ) {
      throw new Error(
        "OPENAI_API_KEY is missing in .env file"
      );
    }

    const client =
      await CtsClient
        .findOne({
          clientId,
        })
        .lean();

    const eligibilityError =
      checkAiPostEligibility(
        client
      );

    if (eligibilityError) {
      throw new Error(
        `Client is not eligible for AI GBP content generation: ${eligibilityError}`
      );
    }

    const currentMonth =
      getCurrentIndiaMonth();

    let selectedYear =
      Number(
        year ||
        currentMonth.year
      );

    let selectedMonth =
      Number(
        month ||
        currentMonth.month
      );

    let keywordReport = null;

    try {
      keywordReport =
        await buildKeywordReport(
          client.googleLocationId,
          selectedYear,
          selectedMonth
        );

      if (
        !keywordReport
          .topKeywords ||
        keywordReport
          .topKeywords
          .length === 0
      ) {
        const latestKeyword =
          await KeywordImpression
            .findOne({
              googleLocationId:
                normalizeLocationId(
                  client.googleLocationId
                ),
            })
            .sort({
              year: -1,
              month: -1,
            })
            .lean();

        if (latestKeyword) {
          selectedYear =
            latestKeyword.year;

          selectedMonth =
            latestKeyword.month;

          keywordReport =
            await buildKeywordReport(
              client.googleLocationId,
              selectedYear,
              selectedMonth
            );
        }
      }
    } catch (keywordError) {
      console.log(
        "AI POST KEYWORD REPORT FALLBACK:",
        clientId,
        keywordError.message
      );

      keywordReport = {
        topKeywords: [],

        keywordTrend: {
          series: [],
          data: [],
        },
      };
    }

    const previousPosts =
      await GeneratedPost
        .find({
          clientId,
        })
        .sort({
          createdAt: -1,
        })
        .limit(8)
        .lean();

    const totalPreviousPostCount =
      await GeneratedPost
        .countDocuments({
          clientId,
        });

    const selectedVariant =
      selectNextPosterVariant(
        previousPosts
      );

    const selectedCaptionOpening =
      selectNextCaptionOpening({
        previousPosts,
        totalPreviousPostCount,
      });

    const prompt =
      buildAiPostPrompt({
        client,
        previousPosts,
        keywordReport,
        year:
          selectedYear,
        month:
          selectedMonth,
        selectedVariant,
        selectedCaptionOpening,
      });

    let rawText = "";
    let aiContent = null;
    let duplicateCaptionIssue =
      null;

    for (
      let attempt = 1;
      attempt <= 2;
      attempt++
    ) {
      const retryInstruction =
        attempt === 1
          ? ""
          : buildDuplicateCaptionRetryInstruction(
              duplicateCaptionIssue
            );

      const response =
        await openai.responses.create({
          model:
            process.env
              .OPENAI_TEXT_MODEL ||
            "gpt-5",

          input:
            `${prompt}\n\n${retryInstruction}`,
        });

      rawText =
        response.output_text ||
        "";

      aiContent =
        extractJsonFromText(
          rawText
        );

      const unsupportedServicePhrases =
        findUnsupportedServicePhrases(
          aiContent,
          client
        );

      if (
        unsupportedServicePhrases
          .length > 0
      ) {
        throw new Error(
          `AI generated unsupported service claims: ${unsupportedServicePhrases.join(
            ", "
          )}`
        );
      }

      applyCaptionOpeningStyle({
        aiContent,
        client,
        selectedCaptionOpening,
        totalPreviousPostCount,
      });

      duplicateCaptionIssue =
        findSimilarPreviousCaption(
          aiContent,
          previousPosts
        );

      if (
        !duplicateCaptionIssue
      ) {
        break;
      }
    }

    if (
      duplicateCaptionIssue
    ) {
      aiContent.caption =
        buildBackendUniqueCaption({
          client,
          aiContent,
          selectedCaptionOpening,
          selectedVariant,
          keywordReport,
          totalPreviousPostCount,
        });

      aiContent.noRepeatReason =
        `${
          aiContent
            .noRepeatReason ||
          ""
        } Backend detected similarity with a previous caption and rebuilt the caption using a fresh local SEO structure.`;
    }

    const generatedPost =
      await GeneratedPost.create({
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        businessCategory:
          client.businessCategory ||
          "",

        businessLocation:
          client.businessLocation ||
          "",

        googleAccountName:
          client.googleAccountName ||
          "",

        googleLocationName:
          client.googleLocationName ||
          "",

        googleLocationId:
          client.googleLocationId ||
          "",

        googleBusinessTitle:
          client.googleBusinessTitle ||
          "",

        postType:
          postType ||
          "manual",

        status:
          "content_generated",

        content: {
          variantId:
            aiContent.variantId ||
            selectedVariant
              .variantId,

          designFamily:
            aiContent
              .designFamily ||
            selectedVariant
              .designFamily,

          layoutTemplate:
            "",

          visualCategory:
            aiContent
              .visualCategory ||
            selectedVariant
              .visualCategory,

          backgroundScene:
            aiContent
              .backgroundScene ||
            selectedVariant
              .backgroundScene,

          compositionStyle:
            aiContent
              .compositionStyle ||
            "",

          captionOpeningId:
            selectedCaptionOpening
              .openingId,

          captionOpeningInstruction:
            selectedCaptionOpening
              .openingInstruction,

          weeklyTheme:
            aiContent
              .weeklyTheme ||
            "",

          layoutType:
            aiContent
              .layoutType ||
            "",

          visualScene:
            aiContent
              .visualScene ||
            "",

          colorPalette:
            aiContent
              .colorPalette ||
            "",

          posterStyle:
            aiContent
              .posterStyle ||
            "",

          posterBusinessName:
            aiContent
              .posterBusinessName ||
            client
              .googleBusinessTitle ||
            client.businessName ||
            "",

          posterLocation:
            aiContent
              .posterLocation ||
            client
              .businessLocation ||
            "",

          headline:
            aiContent.headline ||
            "",

          posterSubheading:
            aiContent
              .posterSubheading ||
            "",

          posterText:
            aiContent
              .posterText ||
            "",

          featurePoints:
            Array.isArray(
              aiContent
                .featurePoints
            )
              ? aiContent
                  .featurePoints
                  .slice(0, 4)
              : [],

          caption:
            aiContent.caption ||
            "",

          ctaText:
            aiContent.ctaText ||
            "",

          hashtags:
            Array.isArray(
              aiContent.hashtags
            )
              ? aiContent
                  .hashtags
              : [],

          imagePrompt:
            aiContent
              .imagePrompt ||
            "",

          noRepeatReason:
            aiContent
              .noRepeatReason ||
            "",
        },

        rawAiOutput:
          rawText,

        generatedBy:
          generatedBy ||
          "admin",

          ...(postType === "weekly-auto" &&
automation
  ? {
      automation: {
        weekKey:
          automation.weekKey ||
          "",

        monthKey:
          automation.monthKey ||
          "",

        scheduledDateKey:
          automation.scheduledDateKey ||
          "",

        scheduledDay:
          automation.scheduledDay ||
          "",

        startedAt:
          automation.startedAt ||
          new Date(),

        completedAt:
          null,
      },
    }
  : {}),
      });

    return {
      generatedPost,

      aiSourceData: {
        selectedYear,

        selectedMonth,

        selectedCaptionOpening,

        previousPostsChecked:
          previousPosts.length,

        totalPreviousPostCount,

        topKeywordsUsed:
          keywordReport
            ?.topKeywords ||
          [],

        targetKeywordsUsed:
          client
            .businessProfile
            ?.targetKeywords ||
          [],

        servicesUsed:
          client
            .businessProfile
            ?.servicesOffered ||
          [],

        selectedPosterStyle:
          selectedVariant,
      },
    };
  };


// =====================================================
// GENERATE POSTER
// =====================================================

const generatePosterForPost =
  async ({
    postId,
  }) => {
    if (!postId) {
      throw new Error(
        "postId is required"
      );
    }

    const generatedPost =
      await GeneratedPost.findById(
        postId
      );

    if (!generatedPost) {
      throw new Error(
        "Generated post not found"
      );
    }

    if (
      !process.env.OPENAI_API_KEY
    ) {
      throw new Error(
        "OPENAI_API_KEY is missing in .env file"
      );
    }

    const uploadsDir =
      path.join(
        __dirname,
        "..",
        "uploads",
        "posts"
      );

    if (
      !fs.existsSync(
        uploadsDir
      )
    ) {
      fs.mkdirSync(
        uploadsDir,
        {
          recursive: true,
        }
      );
    }

    const baseFileName =
      `gbp-post-${generatedPost.clientId}-${generatedPost._id}`;

    const backgroundFileName =
      `${baseFileName}-ai-bg.png`;

    const finalFileName =
      `${baseFileName}.png`;

    const backgroundPath =
      path.join(
        uploadsDir,
        backgroundFileName
      );

    const finalPath =
      path.join(
        uploadsDir,
        finalFileName
      );

    const client =
      await CtsClient
        .findOne({
          clientId:
            generatedPost
              .clientId,
        })
        .lean();

    if (!client) {
      throw new Error(
        "CTS client not found for this generated post"
      );
    }

    const visualProfile =
      resolveBusinessVisualProfile(
        client
      );

    console.log(
      "POSTER VISUAL PROFILE:",
      generatedPost.clientId,
      visualProfile
    );

    const imagePrompt =
      buildAiPosterBackgroundPrompt(
        generatedPost,
        client
      );

    const imageResponse =
      await openai.images.generate({
        model:
          process.env
            .OPENAI_IMAGE_MODEL ||
          "gpt-image-2",

        prompt:
          imagePrompt,

        size:
          "1024x1024",

        quality:
          "high",

        background:
          "opaque",

        output_format:
          "png",

        n:
          1,
      });

    const imageBase64 =
      imageResponse
        .data?.[0]
        ?.b64_json;

    if (!imageBase64) {
      throw new Error(
        "AI image generation did not return image data"
      );
    }

    const aiBackgroundBuffer =
      Buffer.from(
        imageBase64,
        "base64"
      );

    await sharp(
      aiBackgroundBuffer
    )
      .resize(
        1080,
        1080,
        {
          fit: "cover",
        }
      )
      .png()
      .toFile(
        backgroundPath
      );

    // =====================================================
    // ANALYZE ACTUAL GENERATED IMAGE
    // =====================================================

    const layoutAnalysis =
      await analyzePosterImageAndPlanLayout({
        imageBase64,
        generatedPost,
      });

    console.log(
      "DYNAMIC POSTER LAYOUT ANALYSIS:",
      generatedPost.clientId,
      layoutAnalysis
    );

    generatedPost
      .content
      .layoutTemplate =
      "";

    generatedPost.markModified(
      "content"
    );

    // =====================================================
    // CREATE EXACT SVG TEXT OVERLAY
    // =====================================================

    const overlaySvg =
      getPosterOverlaySvg({
        post:
          generatedPost,

        layoutPlan:
          layoutAnalysis
            .layoutPlan,
      });

    await sharp(
      backgroundPath
    )
      .composite([
        {
          input:
            Buffer.from(
              overlaySvg
            ),

          top: 0,
          left: 0,
        },
      ])
      .png()
      .toFile(
        finalPath
      );

    const backendPublicUrl =
      (
        process.env
          .BACKEND_PUBLIC_URL ||
        "http://localhost:5000"
      ).replace(
        /\/+$/,
        ""
      );

    const publicUrl =
      `${backendPublicUrl}/uploads/posts/${finalFileName}`;

    generatedPost.poster = {
      fileName:
        finalFileName,

      localPath:
        finalPath,

      publicUrl,

      layoutPlan:
        layoutAnalysis,
    };

    generatedPost.status =
      "poster_generated";

    generatedPost.error =
      "";

    await generatedPost.save();

    return {
      generatedPost,

      posterUrl:
        publicUrl,

      backgroundUrl:
        `${backendPublicUrl}/uploads/posts/${backgroundFileName}`,

      layoutAnalysis,
    };
  };


// =====================================================
// PUBLISH GENERATED POST TO GOOGLE
// =====================================================

const publishGeneratedPostToGoogle =
  async ({
    postId,
  }) => {
    if (!postId) {
      throw new Error(
        "postId is required"
      );
    }

    const generatedPost =
      await GeneratedPost.findById(
        postId
      );

    if (!generatedPost) {
      throw new Error(
        "Generated post not found"
      );
    }

    if (
      !generatedPost
        .poster
        ?.publicUrl
    ) {
      throw new Error(
        "Poster is not generated yet. Generate poster before posting to GBP."
      );
    }

    if (
      generatedPost
        .poster
        .publicUrl
        .includes(
          "localhost"
        ) ||
      generatedPost
        .poster
        .publicUrl
        .includes(
          "127.0.0.1"
        )
    ) {
      throw new Error(
        "Poster URL is localhost. Google cannot fetch localhost images. Set BACKEND_PUBLIC_URL to a public HTTPS domain, regenerate poster, then publish."
      );
    }

    if (
      !generatedPost
        .googleAccountName ||
      !generatedPost
        .googleLocationName
    ) {
      throw new Error(
        "Google account/location is missing for this generated post."
      );
    }

    try {
      const oauth2Client =
        await getConnectedOAuthClient();

      const content =
        generatedPost.content ||
        {};

      const hashtags =
        Array.isArray(
          content.hashtags
        )
          ? content
              .hashtags
              .join(" ")
          : "";

      const summary =
        `${content.caption || ""}\n\n${hashtags}`
          .trim();

      if (!summary) {
        throw new Error(
          "Post caption is empty. Generate content again."
        );
      }

      const safeSummary =
        summary.length > 1400
          ? `${summary.slice(
              0,
              1397
            )}...`
          : summary;

      const postBody = {
        languageCode:
          "en-US",

        summary:
          safeSummary,

        topicType:
          "STANDARD",

        callToAction: {
          actionType:
            "CALL",
        },

        media: [
          {
            mediaFormat:
              "PHOTO",

            sourceUrl:
              generatedPost
                .poster
                .publicUrl,
          },
        ],
      };

      const url =
        `https://mybusiness.googleapis.com/v4/${generatedPost.googleAccountName}/${generatedPost.googleLocationName}/localPosts`;

      const response =
        await oauth2Client.request({
          url,

          method:
            "POST",

          data:
            postBody,

          agent:
            googleApiAgent,
        });

      const googleState =
        response
          .data
          .state ||
        "PROCESSING";

      let appStatus =
        "google_processing";

      if (
        googleState ===
          "LIVE" ||
        googleState ===
          "RECURRING"
      ) {
        appStatus =
          "posted_to_google";
      }

      if (
        googleState ===
        "REJECTED"
      ) {
        appStatus =
          "google_rejected";
      }

      generatedPost.status =
        appStatus;

      generatedPost.googlePost =
        {
          postName:
            response
              .data
              .name ||
            "",

          state:
            googleState,

          searchUrl:
            response
              .data
              .searchUrl ||
            "",

          response:
            response.data,

          postedAt:
            new Date(),

          lastCheckedAt:
            new Date(),
        };

      generatedPost.error =
        "";

      await generatedPost.save();

      return {
        generatedPost,
        googleState,
        googleResponse:
          response.data,
      };
    } catch (error) {
      const errorMessage =
        error.response?.data
          ? JSON.stringify(
              error.response.data
            )
          : error.message;

      generatedPost.status =
        "failed";

      generatedPost.error =
        errorMessage;

      await generatedPost.save();

      throw error;
    }
  };


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  analyzePosterImageAndPlanLayout,
  generateAiContentForClient,
  generatePosterForPost,
  publishGeneratedPostToGoogle,
};