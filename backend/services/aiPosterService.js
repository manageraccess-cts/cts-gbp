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
// FULL AI POSTER MODE
//
// AI will generate the complete poster:
// background + text + layout + visual styling.
// Current overlay-based flow remains as fallback.
// =====================================================

const getAiPosterRenderMode =
  () => {
    const mode =
      (
        process.env
          .AI_POSTER_RENDER_MODE ||
        "structured_overlay"
      )
        .trim()
        .toLowerCase();

    return [
      "full_ai",
      "structured_overlay",
    ].includes(mode)
      ? mode
      : "structured_overlay";
  };

const FULL_AI_POSTER_SCENES =
{
  beauty: [
    "luxury nail salon service in progress with elegant manicure close-up and soft beauty lighting",
    "premium beauty salon scene with polished hands, soft blush tones and elegant decor",
    "nail art service close-up with refined feminine styling and premium salon ambience",
    "soft editorial beauty setup with manicured hands and sophisticated pastel background",
    "modern beauty studio scene with nail service and clean premium atmosphere",
    "high-end salon close-up with stylish nail treatment and warm elegant lighting",
    "beauty care poster scene with clean manicure visuals and graceful luxury mood",
    "premium salon poster scene with feminine styling, soft textures and polished hands",
    "nail extension or manicure service scene with beauty-focused composition and clean copy space",
    "elegant salon promotional scene with hand care focus and subtle luxury styling",
  ],

  restaurant: [
    "restaurant hero dish close-up with warm lighting and premium dining ambience",
    "north indian food served on a table with restaurant interior softly visible in background",
    "premium dining scene with plated food and elegant restaurant atmosphere",
    "chef-style plating scene with rich food styling and clean promotional composition",
    "restaurant interior with featured signature dish in the foreground",
    "appetizing food close-up with warm golden lighting and premium dining mood",
    "table dining scene with fresh food presentation and tasteful restaurant ambience",
    "food poster scene with plated curry, breads and elegant serving style",
    "casual fine dining promotional scene with dish focus and soft background blur",
    "restaurant poster composition with delicious meal and welcoming ambience",
  ],

  medical: [
    "modern diagnostic center scene with medical imaging equipment and clean healthcare ambience",
    "professional healthcare scene with patient care and advanced medical scan setup",
    "diagnostic clinic poster scene with MRI or imaging equipment in a premium hospital environment",
    "modern medical facility interior with technician assisting patient during scan",
    "clean healthcare poster scene with patient support and advanced imaging technology",
    "hospital-grade diagnostic setup with calm environment and caring medical assistance",
    "radiology or diagnostic scene with clean clinical environment and professional care",
    "patient-friendly imaging center scene with modern equipment and warm lighting",
    "advanced medical technology poster scene with patient and technician interaction",
    "healthcare diagnostics promotional scene with premium clinic atmosphere",
  ],

  automotive: [
    "professional auto repair workshop scene with mechanic handling vehicle component",
    "garage service poster scene with tools, spare parts and technical repair focus",
    "automotive service center scene with driveshaft or axle repair in progress",
    "mechanic workshop with vehicle servicing and clean industrial composition",
    "car repair or spare parts scene with expert mechanic and premium workshop ambience",
    "professional garage poster scene with automotive maintenance and technical focus",
    "vehicle service bay scene with mechanic inspecting parts and clean promotional layout",
    "auto component repair close-up with workshop tools and realistic service environment",
    "automotive poster scene with car maintenance action and structured industrial background",
    "technical garage promotional scene with hands-on repair and clean copy space",
  ],

  interiors: [
    "premium tiles or interiors showcase with stylish wall or floor design and elegant lighting",
    "modern tile showroom scene with decorative textures and interior inspiration",
    "bathroom or wall tile close-up with premium interior styling and soft lighting",
    "interior decor poster scene with texture-rich tiles and clean showroom ambience",
    "home improvement promotional scene with modern tiled wall and sophisticated styling",
    "showroom-style ceramic tile composition with elegant decor and visual depth",
    "interior materials poster scene with premium tile display and clean copy space",
    "modern home surface design scene with tasteful interior styling",
    "decorative tile inspiration scene with elegant textures and refined background",
    "premium wall tile poster scene with showroom-quality styling",
  ],

  housing: [
    "furnished studio room with modern furniture and premium rental lifestyle ambience",
    "clean co-living or rental room scene with bed, study area and inviting lighting",
    "modern interior accommodation poster scene with furnished room and lifestyle appeal",
    "comfortable living space with work desk, bed and clean premium atmosphere",
    "rental property promotional scene with elegant furnished room and warm tones",
    "co-living poster scene with stylish room setup and cozy modern feel",
    "interior room composition with functional furniture and welcoming residential mood",
    "premium stay or studio poster scene with comfortable lifestyle presentation",
    "furnished accommodation promotional scene with clean interior aesthetics",
    "modern room showcase with practical furniture and polished ambience",
  ],

  general: [
    "professional business promotional scene with clean commercial styling and realistic environment",
    "modern branded poster scene with category-relevant setting and premium lighting",
    "business service promotional poster scene with realistic subject and clean composition",
    "attractive commercial poster setup with premium background and copy-friendly layout",
    "professional advertising scene tailored to the business category with realistic details",
    "clean modern promotional scene with business-relevant visuals and strong composition",
    "brand-friendly marketing poster setup with realistic environment and premium finish",
    "commercial poster background with category-focused subject and polished visual style",
    "service-oriented promotional scene with attractive composition and clean branding feel",
    "business poster scene with realistic environment, premium mood and clean structure",
  ],
};

// =====================================================
// FULL AI POSTER DESIGN VARIATIONS
//
// These control the overall poster composition.
// Scene and layout are intentionally separate so
// repeated businesses do not receive nearly identical
// poster designs.
// =====================================================

const FULL_AI_POSTER_DESIGNS = [
  {
    id: "editorial_split",

    direction: `
Use an editorial split composition.

Keep the main photographic subject on one side
and create a clearly designed information area
on the opposite side.

Use strong headline hierarchy.

The design should feel like a premium magazine advertisement.

Do not use the standard left-column brochure layout
unless the photograph naturally requires it.
`,
  },

  {
    id: "bottom_information_panel",

    direction: `
Use a full-bleed photographic composition.

Keep the main image visually dominant.

Place the primary marketing information inside
a sophisticated information panel toward the lower
portion of the poster.

The panel may use a soft solid color, translucent
treatment, or premium graphic shape.

Keep the upper area visually clean.
`,
  },

  {
    id: "top_story_layout",

    direction: `
Use a strong top-led advertising composition.

Place the business identity and headline in the
upper portion of the poster.

Allow the main photograph to dominate the middle
and lower areas.

Supporting information should be compact and
well organised.

Do not create a large left-side text column.
`,
  },

  {
    id: "floating_cards",

    direction: `
Use a modern photographic poster with small,
well-designed information cards.

The main photograph should remain dominant.

Business name and headline should form one clear
visual group.

Use compact floating cards or badges for the
supplied feature points.

Do not overcrowd the image.
`,
  },

  {
    id: "bold_typography",

    direction: `
Use bold advertising typography integrated with
the photograph.

Make the headline an important visual element.

Use large typography with strong hierarchy while
keeping the important photographic subject visible.

Supporting information should remain small,
clean and secondary.

Avoid a traditional brochure-style text column.
`,
  },

  {
    id: "premium_minimal",

    direction: `
Create a premium minimal poster.

Use generous negative space.

Show only the most important marketing information
with elegant typography and restrained graphic
elements.

The image should feel sophisticated and uncluttered.

Use subtle premium accents rather than many boxes.
`,
  },

  {
    id: "asymmetric_magazine",

    direction: `
Use an asymmetrical magazine-style composition.

Create an intentionally off-centre layout with
interesting visual balance.

Business name, headline, supporting information
and location should feel editorial rather than
template-based.

Avoid perfectly stacked left-aligned sections.
`,
  },

  {
    id: "framed_campaign",

    direction: `
Create a polished campaign poster using a tasteful
frame or graphic border system.

Keep the photograph integrated inside the design.

Use a distinctive headline treatment and compact
supporting information.

The poster should feel like a branded advertising
campaign rather than a basic social post.
`,
  },

  {
    id: "graphic_shapes",

    direction: `
Use modern graphic shapes integrated with the
photographic scene.

Use curves, color blocks, soft geometric forms,
or layered shapes to create visual movement.

Place text naturally within those graphic regions.

Do not cover important people, products, rooms,
food, vehicles or equipment.
`,
  },

  {
    id: "photo_first",

    direction: `
Use a highly photographic composition.

Let the business scene occupy most of the poster.

Keep text concise and strategically positioned
around available negative space.

Use elegant small supporting elements and allow
the visual itself to sell the business.

Avoid large permanent side panels.
`,
  },
];

const normalizeFullAiSceneCategory =
  (
    categoryValue = ""
  ) => {
    const value =
      String(
        categoryValue || ""
      )
        .trim()
        .toLowerCase();

    // =====================================================
    // BEAUTY / SALON / SPA
    // =====================================================

    if (
      value.includes("nail") ||
      value.includes("salon") ||
      value.includes("beauty") ||
      value.includes("spa") ||
      value.includes("makeup") ||
      value.includes("parlour")
    ) {
      return "beauty";
    }

    // =====================================================
    // RESTAURANT / FOOD
    // =====================================================

    if (
      value.includes("restaurant") ||
      value.includes("cafe") ||
      value.includes("food") ||
      value.includes("bakery") ||
      value.includes("catering") ||
      value.includes("kitchen")
    ) {
      return "restaurant";
    }

    // =====================================================
    // MEDICAL / HEALTHCARE
    // =====================================================

    if (
      value.includes("clinic") ||
      value.includes("hospital") ||
      value.includes("medical") ||
      value.includes("diagnostic") ||
      value.includes("radiology") ||
      value.includes("imaging") ||
      value.includes("health") ||
      value.includes("physiotherapy") ||
      value.includes("dental") ||
      value.includes("dentist")
    ) {
      return "medical";
    }

    // =====================================================
    // AUTOMOTIVE
    // =====================================================

    if (
      value.includes("car") ||
      value.includes("auto") ||
      value.includes("garage") ||
      value.includes("vehicle") ||
      value.includes("mechanic") ||
      value.includes("driveshaft") ||
      value.includes("axle") ||
      value.includes("steering") ||
      value.includes("motorcycle") ||
      value.includes("bike")
    ) {
      return "automotive";
    }

    // =====================================================
    // INTERIORS / TILES / FURNITURE
    // =====================================================

    if (
      value.includes("tile") ||
      value.includes("interior") ||
      value.includes("furniture") ||
      value.includes("curtain") ||
      value.includes("blind") ||
      value.includes("furnishing") ||
      value.includes("decor") ||
      value.includes("home improvement")
    ) {
      return "interiors";
    }

    // =====================================================
    // PG / COLIVING / ACCOMMODATION
    // =====================================================

    if (
      value.includes("pg") ||
      value.includes("paying guest") ||
      value.includes("hostel") ||
      value.includes("coliving") ||
      value.includes("co-living") ||
      value.includes("co living") ||
      value.includes("accommodation") ||
      value.includes("lodging") ||
      value.includes("guest house")
    ) {
      return "housing";
    }

    return "general";
  };

const pickFullAiPosterScene =
  (
    categoryGroup = "",
    variantIndex = 0
  ) => {
    const key =
      normalizeFullAiSceneCategory(
        categoryGroup
      );

    const scenes =
      FULL_AI_POSTER_SCENES[
      key
      ] ||
      FULL_AI_POSTER_SCENES
        .general;

    const safeIndex =
      Math.abs(
        Number(
          variantIndex
        ) || 0
      ) %
      scenes.length;

    return scenes[
      safeIndex
    ];
  };

const pickFullAiPosterDesign =
  (
    variantIndex = 0
  ) => {
    const safeIndex =
      Math.abs(
        Number(
          variantIndex
        ) || 0
      ) %
      FULL_AI_POSTER_DESIGNS
        .length;

    return FULL_AI_POSTER_DESIGNS[
      safeIndex
    ];
  };

const buildFullAiPosterPrompt =
  ({
    businessName = "",
    categoryLabel = "",
    locationText = "",
    headline = "",
    subheading = "",
    description = "",
    features = [],

    generatedScene = "",
    backgroundScene = "",
    scenePrompt = "",
    noRepeatReason = "",

    designDirection = "",
    accentColor = "blue",
  }) => {
    const cleanFeatures =
      Array.isArray(features)
        ? features
          .map((item) =>
            String(
              item || ""
            ).trim()
          )
          .filter(Boolean)
          .slice(0, 4)
        : [];

    const featureLines =
      cleanFeatures.length
        ? cleanFeatures
          .map(
            (
              item,
              index
            ) =>
              `${index + 1}. ${item}`
          )
          .join("\n")
        : "No feature points supplied. Do not invent any.";

    return `
Create a complete final 1:1 promotional poster for a local business.

IMPORTANT:
- Generate the entire poster as one complete design.
- Do NOT rely on a separate overlay template.
- Render all poster text directly inside the image.
- Spell the text correctly and clearly.
- Keep all text fully visible inside the canvas.
- Use clean hierarchy, balanced spacing, and attractive poster composition.
- Avoid clutter, random floating text, or cropped text.
- Make it look like a real marketing poster.

BUSINESS DETAILS:
Business Name: ${businessName}
Category: ${categoryLabel}
Location: ${locationText}

POSTER COPY:
Headline: ${headline}
Subheading: ${subheading}
Description: ${description}

FEATURE POINTS:
${featureLines}

PRIMARY VISUAL SCENE:
${generatedScene || "Use a category-relevant realistic business scene."}

BACKGROUND / CONTEXT:
${backgroundScene || "Use an appropriate realistic environment for this business."}

SECONDARY SCENE VARIATION:
${scenePrompt}

ANTI-REPETITION INSTRUCTION:
${noRepeatReason || "Create a visibly different composition from a typical generic business poster."}

CRITICAL SCENE RULES:
- The PRIMARY VISUAL SCENE has the highest priority.
- Follow the specific people, activities, objects, environment and camera direction described there.
- The SECONDARY SCENE VARIATION is only for additional creative variation.
- Never replace the primary scene with a generic category image.
- If the primary scene describes people, show those people.
- If it describes a specific activity, clearly show that activity.
- If it describes a specific number or type of important objects, preserve them where practical.
- Do not default to an empty room when the supplied scene describes residents or human activity.
- Do not default to a generic product shot when a specific service interaction is supplied.
- Follow the anti-repetition instruction and visibly avoid the previously used concepts mentioned there.
- Do not invent amenities, services, facilities, products or offers.

DESIGN / LAYOUT DIRECTION:
${designDirection}

IMPORTANT VARIATION RULE:
- Follow this layout direction clearly.
- Do not default to the same left-side information column.
- Do not make every poster look like the same brochure template.
- The composition should visibly differ from previous posters for the same business.

DESIGN DIRECTION:
- Square poster, 1:1 ratio.
- Professional promotional poster style.
- Category-relevant realistic scene.
- Use a strong but clean visual hierarchy.
- Use accent color touches in ${accentColor}.
- Show business name clearly.
- Show headline prominently.
- Show subheading and short description in a readable way.
- Show supplied feature points only when they are available.
- Never invent services, offers, facilities, prices, claims, or feature points.
- Show the location clearly near the bottom or in a clean position.
- Make the overall layout feel polished, readable, and social-media ready.
`;
  };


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
${content.posterBusinessName ||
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
${Array.isArray(
        content.featurePoints
      )
        ? content.featurePoints.join(
          " | "
        )
        : "-"
      }

Location:
${content.posterLocation ||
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
                    "auto",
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
        `${aiContent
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

    // =====================================================
    // POSTER VARIATION INDEX
    //
    // Count previously generated posters for this client.
    // This makes scene/layout selection deterministic
    // and avoids repeating the same design immediately.
    // =====================================================

    const previousPosterCount =
      await GeneratedPost.countDocuments({
        clientId:
          generatedPost.clientId,

        _id: {
          $ne:
            generatedPost._id,
        },

        "poster.generatedAt": {
          $ne: null,
        },
      });


    console.log(
      "FULL AI PREVIOUS POSTER COUNT:",
      generatedPost.clientId,
      previousPosterCount
    );

    const visualProfile =
      resolveBusinessVisualProfile(
        client
      );

    console.log(
      "POSTER VISUAL PROFILE:",
      generatedPost.clientId,
      visualProfile
    );

    // =====================================================
    // POSTER RENDER MODE
    //
    // full_ai:
    // AI creates the complete poster including:
    // image + text + layout.
    //
    // structured_overlay:
    // Existing background + SVG overlay.
    //
    // If full_ai fails, structured_overlay is used
    // automatically as fallback.
    // =====================================================

    const renderMode =
      getAiPosterRenderMode();

    let usedFullAiPoster =
      false;

    let layoutAnalysis =
      null;


    // =====================================================
    // FULL AI POSTER
    // =====================================================

    if (
      renderMode === "full_ai"
    ) {
      try {
        const content =
          generatedPost.content ||
          {};


        const sceneIndex =
          previousPosterCount;


        const designIndex =
          previousPosterCount * 3;


        const scenePrompt =
          pickFullAiPosterScene(
            generatedPost
              .businessCategory ||
            "general",

            sceneIndex
          );


        const selectedDesign =
          pickFullAiPosterDesign(
            designIndex
          );


        const fullPosterPrompt =
          buildFullAiPosterPrompt({
            businessName:
              content
                .posterBusinessName ||
              generatedPost
                .businessName ||
              client
                .businessName ||
              "",

            categoryLabel:
              generatedPost
                .businessCategory ||
              client
                .businessCategory ||
              "",

            locationText:
              content
                .posterLocation ||
              generatedPost
                .businessLocation ||
              client
                .businessLocation ||
              "",

            headline:
              content.headline ||
              "",

            subheading:
              content
                .posterSubheading ||
              "",

            description:
              content
                .posterText ||
              "",

            features:
              Array.isArray(
                content
                  .featurePoints
              )
                ? content
                  .featurePoints
                : [],

            generatedScene:
              content
                .visualScene ||
              "",

            backgroundScene:
              content
                .backgroundScene ||
              "",

            noRepeatReason:
              content
                .noRepeatReason ||
              "",

            scenePrompt,

            designDirection:
              selectedDesign
                .direction,

            accentColor:
              content
                .colorPalette ||
              "category-appropriate tones",
          });


        console.log(
          "FULL AI POSTER MODE:",
          generatedPost.clientId
        );

        console.log(
          "FULL AI POSTER SCENE:",
          scenePrompt
        );
        console.log(
          "FULL AI POSTER DESIGN:",
          selectedDesign.id
        );


        const fullPosterResponse =
          await openai.images.generate({
            model:
              process.env
                .OPENAI_IMAGE_MODEL ||
              "gpt-image-2",

            prompt:
              fullPosterPrompt,

            size:
              "1024x1024",

            quality:
              "low",

            background:
              "opaque",

            output_format:
              "png",

            n:
              1,
          });


        const fullPosterBase64 =
          fullPosterResponse
            .data?.[0]
            ?.b64_json;


        if (
          !fullPosterBase64
        ) {
          throw new Error(
            "Full AI poster generation did not return image data"
          );
        }


        const fullPosterBuffer =
          Buffer.from(
            fullPosterBase64,
            "base64"
          );


        await sharp(
          fullPosterBuffer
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
            finalPath
          );


        usedFullAiPoster =
          true;


        console.log(
          "FULL AI POSTER GENERATED:",
          generatedPost.clientId
        );
      } catch (
      fullAiError
      ) {
        console.log(
          "FULL AI POSTER FAILED:",
          generatedPost.clientId,
          fullAiError.message
        );

        console.log(
          "USING STRUCTURED OVERLAY FALLBACK"
        );

        usedFullAiPoster =
          false;
      }
    }


    // =====================================================
    // STRUCTURED OVERLAY FALLBACK
    // =====================================================

    if (
      !usedFullAiPoster
    ) {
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
            "low",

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


      if (
        !imageBase64
      ) {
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
      // ANALYZE GENERATED BACKGROUND
      // =====================================================

      layoutAnalysis =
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
      // APPLY EXISTING SVG OVERLAY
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

            top:
              0,

            left:
              0,
          },
        ])
        .png()
        .toFile(
          finalPath
        );
    }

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

      generatedAt:
        new Date(),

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
        usedFullAiPoster
          ? null
          : `${backendPublicUrl}/uploads/posts/${backgroundFileName}`,

      renderMode:
        usedFullAiPoster
          ? "full_ai"
          : "structured_overlay",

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