const {
  POSTER_STYLE_PLAN,
} = require("./posterStylePlan");


// =====================================================
// EXTRACT JSON FROM AI RESPONSE
// =====================================================

const extractJsonFromText = (text = "") => {
  try {
    return JSON.parse(text);
  } catch (error) {
    const firstBrace =
      text.indexOf("{");

    const lastBrace =
      text.lastIndexOf("}");

    if (
      firstBrace !== -1 &&
      lastBrace !== -1 &&
      lastBrace > firstBrace
    ) {
      const jsonText =
        text.slice(
          firstBrace,
          lastBrace + 1
        );

      return JSON.parse(
        jsonText
      );
    }

    throw new Error(
      "AI response was not valid JSON"
    );
  }
};


// =====================================================
// CHECK UNSUPPORTED SERVICES
// =====================================================

const findUnsupportedServicePhrases = (
  aiContent = {},
  client = {}
) => {
  const profile =
    client.businessProfile ||
    {};

  const allowedText = [
    ...(
      Array.isArray(
        profile.servicesOffered
      )
        ? profile.servicesOffered
        : []
    ),

    profile.businessNature ||
      "",

    client.businessCategory ||
      "",
  ]
    .join(" ")
    .toLowerCase();

  const generatedText = [
    aiContent.weeklyTheme ||
      "",

    aiContent.headline ||
      "",

    aiContent.posterSubheading ||
      "",

    aiContent.posterText ||
      "",

    ...(
      Array.isArray(
        aiContent.featurePoints
      )
        ? aiContent.featurePoints
        : []
    ),

    aiContent.caption ||
      "",

    aiContent.ctaText ||
      "",
  ]
    .join(" ")
    .toLowerCase();

  const sensitivePhrases = [
    "missed-call recovery",
    "missed call recovery",
    "sms auto-replies",
    "sms auto replies",
    "whatsapp auto-replies",
    "whatsapp auto replies",
    "real-time alerts",
    "real time alerts",
    "call tracking",
    "source tagging",
    "response playbooks",
    "booking automation",
    "appointment automation",
    "chatbot",
    "crm automation",
    "lead automation",
  ];

  return sensitivePhrases.filter(
    (phrase) => {
      return (
        generatedText.includes(
          phrase
        ) &&
        !allowedText.includes(
          phrase
        )
      );
    }
  );
};


// =====================================================
// AI POST ELIGIBILITY
// =====================================================

const checkAiPostEligibility = (
  client
) => {
  if (!client) {
    return "Client not found";
  }

  if (
    client.clientStatus !==
    "active"
  ) {
    return "Client is inactive";
  }

  if (
    client.serviceStatus !==
    "active"
  ) {
    return "Client service is not active";
  }

  if (
    !client.services
      ?.gbpOptimization
  ) {
    return "GBP Optimization service is not enabled";
  }

  if (
    !client.services
      ?.gbpMonthlyPosting
  ) {
    return "GBP Monthly Posting service is not enabled";
  }

  if (
    !client.services
      ?.aiWeeklyPoster
  ) {
    return "AI Weekly Poster service is not enabled";
  }

  if (
    !client.postingSettings
      ?.autoPostEnabled
  ) {
    return "Auto posting is not enabled";
  }

  if (
    !client.apiConnected ||
    !client.googleLocationId
  ) {
    return "Google Business Profile is not mapped";
  }

  if (
    client.serviceExpiryDate &&
    new Date(
      client.serviceExpiryDate
    ) < new Date()
  ) {
    return "Client service has expired";
  }

  return "";
};


// =====================================================
// POSTER VARIANT ROTATION
// =====================================================

const getRecentVariantIds = (
  previousPosts = []
) => {
  return previousPosts
    .map(
      (post) =>
        post?.content?.variantId
    )
    .filter(Boolean);
};


const selectNextPosterVariant = (
  previousPosts = []
) => {
  const usedVariantIds =
    getRecentVariantIds(
      previousPosts
    );

  if (
    !usedVariantIds.length
  ) {
    const fallbackIndex =
      previousPosts.length %
      POSTER_STYLE_PLAN.length;

    return POSTER_STYLE_PLAN[
      fallbackIndex
    ];
  }

  const lastVariantId =
    usedVariantIds[0];

  const currentIndex =
    POSTER_STYLE_PLAN
      .findIndex(
        (item) =>
          item.variantId ===
          lastVariantId
      );

  if (
    currentIndex === -1
  ) {
    return POSTER_STYLE_PLAN[0];
  }

  const nextIndex =
    (
      currentIndex + 1
    ) %
    POSTER_STYLE_PLAN.length;

  return POSTER_STYLE_PLAN[
    nextIndex
  ];
};


// =====================================================
// CAPTION OPENING ROTATION
// =====================================================

const CAPTION_OPENING_PLAN = [
  {
    openingId:
      "welcome_intro",

    openingInstruction:
      "Start with: Welcome to [Business Name], your trusted [Business Category] in [Location].",
  },

  {
    openingId:
      "brand_first",

    openingInstruction:
      "Start directly with the business name and what it helps customers achieve. Do not start with Looking for.",
  },

  {
    openingId:
      "service_first",

    openingInstruction:
      "Start with the main service benefit first, then mention the business name in the same sentence. Do not start with Looking for.",
  },

  {
    openingId:
      "local_intro",

    openingInstruction:
      "Start with the local area/business need first, then introduce the business. Do not start with Looking for.",
  },

  {
    openingId:
      "trusted_partner",

    openingInstruction:
      "Start with: For businesses/customers in [Location], [Business Name] offers trusted [Business Category] services.",
  },

  {
    openingId:
      "need_question",

    openingInstruction:
      "Start with: Need a trusted [Business Category] in [Location]? Do not use Looking for.",
  },

  {
    openingId:
      "searching_question",

    openingInstruction:
      "Start with: Searching for reliable [Business Category] services in [Location]? Do not use Looking for.",
  },
];


const selectNextCaptionOpening = ({
  previousPosts = [],
  totalPreviousPostCount = 0,
} = {}) => {
  const lastOpeningId =
    previousPosts[0]
      ?.content
      ?.captionOpeningId ||
    previousPosts[0]
      ?.content
      ?.captionOpeningStyle
      ?.openingId ||
    "";

  if (
    lastOpeningId
  ) {
    const lastIndex =
      CAPTION_OPENING_PLAN
        .findIndex(
          (item) =>
            item.openingId ===
            lastOpeningId
        );

    if (
      lastIndex !== -1
    ) {
      const nextIndex =
        (
          lastIndex + 1
        ) %
        CAPTION_OPENING_PLAN
          .length;

      return CAPTION_OPENING_PLAN[
        nextIndex
      ];
    }
  }

  const index =
    totalPreviousPostCount %
    CAPTION_OPENING_PLAN.length;

  return CAPTION_OPENING_PLAN[
    index
  ];
};


// =====================================================
// CAPTION OPENING HELPERS
// =====================================================

const getCaptionOpeningWords = (
  caption = "",
  wordCount = 3
) => {
  return String(
    caption
  )
    .trim()
    .split(/\s+/)
    .slice(
      0,
      wordCount
    )
    .join(" ")
    .toLowerCase();
};


const hasRepeatedCaptionOpening = (
  aiContent = {},
  previousPosts = []
) => {
  if (
    !previousPosts.length
  ) {
    return false;
  }

  const newOpening =
    getCaptionOpeningWords(
      aiContent.caption ||
        "",
      3
    );

  const lastOpening =
    getCaptionOpeningWords(
      previousPosts[0]
        ?.content
        ?.caption ||
        "",
      3
    );

  if (
    !newOpening ||
    !lastOpening
  ) {
    return false;
  }

  return (
    newOpening ===
    lastOpening
  );
};


// =====================================================
// BUILD FORCED CAPTION OPENING
// =====================================================

const buildForcedCaptionOpening = ({
  client,
  selectedCaptionOpening,
  aiContent = {},
  totalPreviousPostCount = 0,
}) => {
  const businessName =
    client.googleBusinessTitle ||
    client.businessName;

  const category =
    client.businessCategory ||
    "local business";

  const location =
    client.businessLocation ||
    "Bengaluru";

  const openingId =
    selectedCaptionOpening
      ?.openingId ||
    "brand_first";

  const variationIndex =
    totalPreviousPostCount % 3;

  const openingTemplates = {
    welcome_intro: [
      `Welcome to ${businessName}, a ${category} serving customers in ${location}.`,

      `Welcome to ${businessName} in ${location}, where customers can explore our ${category} offering based on their needs.`,

      `Welcome to ${businessName}, your local ${category} in ${location}.`,
    ],

    brand_first: [
      `${businessName} serves customers in ${location} with its ${category} offering.`,

      `${businessName} in ${location} focuses on providing customers with a reliable ${category} experience.`,

      `${businessName} brings its ${category} offering to customers in and around ${location}.`,
    ],

    service_first: [
      `Choose a ${category} in ${location} that fits your needs with ${businessName}.`,

      `For customers looking for a ${category} in ${location}, ${businessName} offers a convenient local option.`,

      `Explore a practical ${category} option in ${location} with ${businessName}.`,
    ],

    local_intro: [
      `In ${location}, ${businessName} offers a local ${category} option for customers looking for the right fit.`,

      `For customers around ${location}, ${businessName} provides a convenient ${category} option.`,

      `Serving ${location}, ${businessName} offers its ${category} experience to local customers.`,
    ],

    trusted_partner: [
      `For customers in ${location}, ${businessName} is a local ${category} focused on a dependable customer experience.`,

      `${businessName} serves ${location} as a local ${category} focused on practical customer needs.`,

      `Customers in ${location} can explore ${businessName} for a reliable ${category} option.`,
    ],

    need_question: [
      `Need a ${category} in ${location}? Explore what ${businessName} has to offer.`,

      `Need a reliable ${category} around ${location}? ${businessName} offers a convenient local option.`,

      `Need the right ${category} in ${location}? ${businessName} is ready to help you explore the available options.`,
    ],

    searching_question: [
      `Searching for a ${category} in ${location}? Explore ${businessName}.`,

      `Searching for a reliable ${category} around ${location}? Take a look at what ${businessName} offers.`,

      `Searching for ${category} options in ${location}? ${businessName} offers a local choice worth exploring.`,
    ],
  };

  const selectedTemplates =
    openingTemplates[openingId] ||
    openingTemplates.brand_first;

  return selectedTemplates[
    variationIndex %
      selectedTemplates.length
  ];
};


// =====================================================
// APPLY CAPTION OPENING
// =====================================================

const applyCaptionOpeningStyle = ({
  aiContent,
}) => {
  if (
    !aiContent ||
    !aiContent.caption
  ) {
    return aiContent;
  }

  aiContent.caption =
    String(
      aiContent.caption
    ).trim();

  return aiContent;
};


// =====================================================
// CAPTION DUPLICATE CHECK
// =====================================================

const normalizeCaptionForDuplicateCheck = (
  text = ""
) => {
  return String(
    text
  )
    .toLowerCase()
    .replace(
      /https?:\/\/\S+/g,
      " "
    )
    .replace(
      /#[a-z0-9_]+/g,
      " "
    )
    .replace(
      /[^a-z0-9\s]/g,
      " "
    )
    .replace(
      /\s+/g,
      " "
    )
    .trim();
};


const getCaptionShingles = (
  text = "",
  size = 5
) => {
  const words =
    normalizeCaptionForDuplicateCheck(
      text
    )
      .split(" ")
      .filter(Boolean);

  if (
    words.length <
    size
  ) {
    return new Set(
      words
    );
  }

  const shingles =
    new Set();

  for (
    let i = 0;
    i <=
      words.length -
        size;
    i++
  ) {
    shingles.add(
      words
        .slice(
          i,
          i + size
        )
        .join(" ")
    );
  }

  return shingles;
};


const getCaptionSimilarityScore = (
  newCaption = "",
  oldCaption = ""
) => {
  const newSet =
    getCaptionShingles(
      newCaption,
      5
    );

  const oldSet =
    getCaptionShingles(
      oldCaption,
      5
    );

  if (
    !newSet.size ||
    !oldSet.size
  ) {
    return 0;
  }

  let common = 0;

  newSet.forEach(
    (item) => {
      if (
        oldSet.has(
          item
        )
      ) {
        common += 1;
      }
    }
  );

  return (
    common /
    Math.min(
      newSet.size,
      oldSet.size
    )
  );
};


const findSimilarPreviousCaption = (
  aiContent = {},
  previousPosts = []
) => {
  const newCaption =
    aiContent.caption ||
    "";

  if (
    !newCaption ||
    !previousPosts.length
  ) {
    return null;
  }

  const normalizedNewCaption =
    normalizeCaptionForDuplicateCheck(
      newCaption
    );

  for (
    const post
    of previousPosts
  ) {
    const oldCaption =
      post?.content
        ?.caption ||
      "";

    if (
      !oldCaption
    ) {
      continue;
    }

    const normalizedOldCaption =
      normalizeCaptionForDuplicateCheck(
        oldCaption
      );

    const similarityScore =
      getCaptionSimilarityScore(
        newCaption,
        oldCaption
      );

    if (
      normalizedNewCaption ===
        normalizedOldCaption ||
      similarityScore >=
        0.55
    ) {
      return {
        postId:
          post._id,

        status:
          post.status ||
          "",

        weeklyTheme:
          post.content
            ?.weeklyTheme ||
          "",

        similarityScore,

        oldCaption,
      };
    }
  }

  return null;
};


// =====================================================
// DUPLICATE RETRY PROMPT
// =====================================================

const buildDuplicateCaptionRetryInstruction = (
  duplicateIssue
) => {
  if (
    !duplicateIssue
  ) {
    return "";
  }

  return `
CRITICAL RETRY REQUIRED:
The caption you generated is too similar to a previous Google Business Profile post.

Blocked previous caption:
${duplicateIssue.oldCaption}

You must now create a completely different caption:
- Do not reuse the same sentence order.
- Do not reuse the same opening paragraph.
- Do not reuse the same middle paragraph examples.
- Do not reuse the same CTA sentence.
- Keep the same business accuracy, but use a new content angle.
- Mention different benefits, different service ordering, and different conversion focus.
- Still keep caption between 900 and 1300 characters.
- Return JSON only.
`;
};


// =====================================================
// BACKEND UNIQUE CAPTION FALLBACK
// =====================================================

const buildBackendUniqueCaption = ({
  client,
  aiContent,
  selectedCaptionOpening,
  selectedVariant,
  keywordReport,
  totalPreviousPostCount = 0,
}) => {
  const profile =
    client.businessProfile ||
    {};

  const businessName =
    client.googleBusinessTitle ||
    client.businessName;

  const category =
    client.businessCategory ||
    "local business";

  const location =
    client.businessLocation ||
    "Bengaluru";

  const servicesList =
    Array.isArray(
      profile.servicesOffered
    )
      ? profile.servicesOffered
          .filter(Boolean)
          .slice(0, 6)
      : [];

  const servicesText =
    servicesList.length
      ? servicesList.join(", ")
      : category;

  const featurePoints =
    Array.isArray(
      aiContent.featurePoints
    )
      ? aiContent.featurePoints
          .filter(Boolean)
          .slice(0, 5)
      : [];

  const targetKeywords =
    Array.isArray(
      profile.targetKeywords
    )
      ? profile.targetKeywords
          .filter(Boolean)
          .slice(0, 2)
      : [];

  const targetArea =
    profile.targetArea ||
    location;

  const businessNature =
    profile.businessNature ||
    "";

  const weeklyTheme =
    aiContent.weeklyTheme ||
    "this week's business update";

  const posterText =
    String(
      aiContent.posterText ||
      ""
    ).trim();

  const ctaText =
    String(
      aiContent.ctaText ||
      "Contact us today"
    ).trim();

  const opening =
    buildForcedCaptionOpening({
      client,
      selectedCaptionOpening,
      aiContent,
      totalPreviousPostCount,
    });

  const serviceSentence =
    servicesList.length
      ? `${businessName} offers ${servicesText}.`
      : `${businessName} provides its ${category} offering to customers in ${location}.`;

  const natureSentence =
    businessNature
      ? `Our focus includes ${businessNature}.`
      : "";

  const featureSentence =
    featurePoints.length
      ? `Key highlights include ${featurePoints.join(
          ", "
        )}.`
      : "";

  const keywordSentence =
    targetKeywords.length
      ? `If you are searching for ${targetKeywords.join(
          " or "
        )} around ${targetArea}, you can explore what ${businessName} offers and choose the option that best matches your needs.`
      : "";

  const posterSentence =
    posterText
      ? `${posterText}`
      : "";

  return `
${opening}

This week's focus is ${weeklyTheme}. ${posterSentence}

${serviceSentence} ${natureSentence} ${featureSentence}

Customers in and around ${targetArea} can learn more about the available services, facilities, products, or options directly from ${businessName}. We keep our communication focused on the actual offerings of the business so customers can understand what is available and make an informed choice.

${keywordSentence}

Whether you are comparing nearby options or already know what you need, contact ${businessName} in ${location} for more information. ${ctaText}.
`
    .replace(/\s+/g, " ")
    .trim();
};


// =====================================================
// PREVIOUS POST SUMMARY
// =====================================================

const buildPreviousPostSummary = (
  previousPosts = []
) => {
  if (
    !previousPosts.length
  ) {
    return "No previous posts found. Create a fresh first post.";
  }

  return previousPosts
    .map(
      (
        post,
        index
      ) => {
        const content =
          post.content ||
          {};

        const caption =
          String(
            content.caption ||
              ""
          ).trim();

        return `
Previous Post ${index + 1}:
Status: ${post.status || "-"}
Google State: ${post.googlePost?.state || "-"}
Caption Opening ID: ${content.captionOpeningId || "-"}
Caption Opening Instruction: ${content.captionOpeningInstruction || "-"}
Variant ID: ${content.variantId || "-"}
Design Family: ${content.designFamily || "-"}
Layout Template: ${content.layoutTemplate || "-"}
Visual Category: ${content.visualCategory || "-"}
Background Scene: ${content.backgroundScene || "-"}
Composition Style: ${content.compositionStyle || "-"}
Theme: ${content.weeklyTheme || "-"}
Layout Type: ${content.layoutType || "-"}
Visual Scene: ${content.visualScene || "-"}
Color Palette: ${content.colorPalette || "-"}
Poster Style: ${content.posterStyle || "-"}
Headline: ${content.headline || "-"}
Poster Text: ${content.posterText || "-"}
Feature Points: ${
  (
    content.featurePoints ||
    []
  ).join(", ") ||
  "-"
}
CTA: ${content.ctaText || "-"}
Previous Caption Full Text:
${caption || "-"}
`;
      }
    )
    .join("\n");
};


// =====================================================
// KEYWORD CONTEXT FOR AI
// =====================================================

const buildKeywordContextForAi = ({
  client,
  keywordReport,
}) => {
  const profile =
    client.businessProfile ||
    {};

  const targetKeywords =
    Array.isArray(
      profile.targetKeywords
    )
      ? profile.targetKeywords
      : [];

  const servicesOffered =
    Array.isArray(
      profile.servicesOffered
    )
      ? profile.servicesOffered
      : [];

  const topSearchKeywords =
    (
      keywordReport
        ?.topKeywords ||
      []
    ).map(
      (item) => {
        return `${item.keyword} (${
          item.displayValue ||
          item.impressions ||
          0
        })`;
      }
    );

  const trendKeywords =
    (
      keywordReport
        ?.keywordTrend
        ?.series ||
      []
    ).map(
      (item) =>
        item.keyword
    );

  return `
Business Profile Keywords Given by CTS:
${
  targetKeywords.length
    ? targetKeywords.join(", ")
    : "-"
}

Services Offered:
${
  servicesOffered.length
    ? servicesOffered.join(", ")
    : "-"
}

Business Nature:
${profile.businessNature || "-"}

Target Area:
${
  profile.targetArea ||
  client.businessLocation ||
  "-"
}

Top Monthly Search Keywords from Google Performance:
${
  topSearchKeywords.length
    ? topSearchKeywords.join(", ")
    : "-"
}

Keyword Trend Focus:
${
  trendKeywords.length
    ? trendKeywords.join(", ")
    : "-"
}
`;
};


// =====================================================
// ALLOWED SERVICE GUARD
// =====================================================

const buildAllowedServiceGuardForAi = (
  client
) => {
  const profile =
    client.businessProfile ||
    {};

  const servicesOffered =
    Array.isArray(
      profile.servicesOffered
    )
      ? profile.servicesOffered
      : [];

  const allowedServicesText =
    servicesOffered.length
      ? servicesOffered.join(
          ", "
        )
      : "No specific services added. Use only the business category and very general promotion.";

  return `
Allowed Services Guard:
The AI must only promote services that are actually offered by this business.

Allowed services for this business:
${allowedServicesText}

Strict service accuracy rules:
- Do not invent any service.
- Do not add services only because they are common in the industry.
- Do not assume automation services unless they are clearly listed in allowed services.
- Do not mention missed-call recovery unless it is listed in allowed services.
- Do not mention SMS auto-replies unless it is listed in allowed services.
- Do not mention WhatsApp auto-replies unless it is listed in allowed services.
- Do not mention real-time alerts unless it is listed in allowed services.
- Do not mention call tracking unless it is listed in allowed services.
- Do not mention CRM, lead automation, booking automation, source tagging, response playbooks, appointment automation, or chatbot automation unless those exact services are listed in allowed services.
- Previous posts are only for avoiding repetition, not for creating new service claims.
- Keywords from Google Performance are only search context, not proof that the business offers that service.
- Caption, poster text, headline, feature points, and CTA must stay within the allowed services.
`;
};


// =====================================================
// BUILD AI POST PROMPT
// =====================================================

const buildAiPostPrompt = ({
  client,
  previousPosts = [],
  keywordReport = null,
  year,
  month,
  selectedVariant,
  selectedCaptionOpening,
}) => {
  const profile =
    client.businessProfile ||
    {};

  const posting =
    client.postingSettings ||
    {};

  const previousPostSummary =
    buildPreviousPostSummary(
      previousPosts
    );

  const keywordContext =
    buildKeywordContextForAi({
      client,
      keywordReport,
    });

  const allowedServiceGuard =
    buildAllowedServiceGuardForAi(
      client
    );

  const creativeSeed =
    `${Date.now()}-${Math.floor(
      Math.random() *
        100000
    )}`;

  return `
You are a senior Indian local business poster designer, Google Business Profile content strategist, and local SEO copywriter.

Your task:
Create a completely fresh weekly Google Business Profile post and poster concept for this exact business.

The content must be generated dynamically from:
1. Business profile
2. Services offered
3. Target keywords given by CTS
4. Top monthly search keywords from Google performance
5. Previous generated posts, to avoid repetition

Business Details:
Business Name: ${client.businessName}
Google Business Name: ${
  client.googleBusinessTitle ||
  client.businessName
}
Business Category: ${
  client.businessCategory ||
  "-"
}
Business Subcategory: ${
  client.businessSubCategory ||
  "-"
}
Business Location: ${
  client.businessLocation ||
  "-"
}
Report Keyword Month: ${
  month ||
  "-"
}-${year || "-"}
Language: ${
  posting.language ||
  "English"
}
Tone: ${
  posting.tone ||
  "professional"
}
Creative Seed: ${creativeSeed}

Keyword and Business Context:
${keywordContext}

${allowedServiceGuard}

Previous generated posts for this business:
${previousPostSummary}

Assigned caption opening style for this post:
- Opening ID: ${selectedCaptionOpening.openingId}
- Instruction: ${selectedCaptionOpening.openingInstruction}

Assigned creative mode for this post:
- Creative Mode ID: ${selectedVariant.variantId}
- Rotation Position: ${selectedVariant.weekLabel}
- Creative Family: ${selectedVariant.designFamily}
- Visual Strategy: ${selectedVariant.visualCategory}
- Creative Direction: ${selectedVariant.backgroundScene}
- Visual Guidance: ${selectedVariant.imagePromptGuide}

IMPORTANT:
The creative mode controls WHAT KIND OF VISUAL STORY this week's poster should tell.

It does NOT control the final text layout or overlay template.

Do not choose the final poster template at this stage.

The final layout will be selected later after the generated background image is analysed.

IMPORTANT:
The creative mode controls HOW this week's poster should be approached.

It does NOT decide WHAT business subject must be shown.

You must analyze the actual business details and create the visual subject from:
- business name
- business category
- business subcategory
- business nature
- services offered
- target keywords
- target area
- customer type

The selected creative mode must be interpreted specifically for this exact business.

Very Important Goal:
Do not create the same type of post every week.

Strict no-repeat rules:
- Do not repeat previous weekly themes.
- Do not repeat previous headline structure.
- Do not repeat the same visual scene from any of the recent previous posts.
- Do not repeat the same main visual subject when a genuinely different relevant visual is possible.
- Do not repeat the same camera angle or composition style unnecessarily.
- Do not repeat the same CTA style.
- Do not use the same feature points in the same order.
- Every new post must feel like a fresh campaign idea.

CRITICAL VISUAL RULE:
- Follow the assigned creative MODE, but interpret it according to the actual business.
- The creative mode must never change the business category.
- A PG must remain visually identifiable as accommodation.
- A restaurant must remain visually identifiable as food/dining.
- A salon must remain visually identifiable as salon/beauty/grooming.
- A retail business must remain visually related to its actual products.
- A repair business must remain visually related to its actual repair/service environment.
- A professional service must use a scene genuinely related to that profession.

The final poster layout will be decided only after the background image is generated.

At this stage, focus only on creating the strongest business-relevant visual concept.

The image should have a natural professional composition and should ideally contain at least one reasonably uncluttered region that can later support poster text.

Before choosing visualScene and imagePrompt:
1. Read the actual business category.
2. Read the business subcategory.
3. Read business nature.
4. Read services offered.
5. Understand what customers actually visit or contact this business for.
6. Review the visual scenes from the recent previous posts.
7. Create a new category-accurate visual that matches the assigned creative mode.

Do not default to:
- corporate office
- business team with laptop
- futuristic dashboard
- analytics graphs
- SaaS UI
- digital marketing graphics
- map/search graphics

unless those visuals genuinely make sense for the actual business.

Caption style strict rule:
- Previous captions are listed above under "Previous Caption Full Text".
- Treat every previous caption as blocked text.
- Do not repeat any previous caption exactly.
- Do not repeat the same sentence order from previous captions.
- Do not reuse the same opening paragraph, same middle paragraph, or same closing CTA sentence.
- Previous captions may be checked only to avoid repetition, but every new caption must remain long-form local SEO optimization content.
- Do not reduce the caption into a short creative campaign message.
- Do not write captions like an advertisement slogan only.
- New caption must be meaningfully different from all previous captions while staying accurate to the same business.
- Do not reduce the caption into a short creative campaign message.
- Do not write captions like an advertisement slogan only.

How to choose this week's content:
- Give priority to high-value top monthly search keywords from Google performance.
- Use CTS target keywords naturally.
- Use only the allowed services listed in the Allowed Services Guard. Do not create or assume any extra service.
- Select one focused weekly angle for poster design, but the caption must still explain the full business, main services, location, and important SEO keywords.
- Example angles: comfort, safety, nearby search, premium service, trust, speed, hygiene, convenience, expert team, local speciality, customer action, seasonal relevance, value, facilities, experience.
- Use keywords naturally; do not keyword-stuff.

Poster business-analysis rules:
- First understand what this exact business actually sells, provides, serves, repairs, rents, teaches, manufactures, or offers.
- The poster visual must make sense even if all poster text were removed.
- Someone looking only at the image should be able to broadly understand the type of business.
- Use business category, subcategory, business nature, services, keywords, and location context together.
- Do not invent products, facilities, services, amenities, equipment, offers, or customer types.
- The selected creative mode changes the visual perspective, not the business identity.
- Generate the visual specifically for this business, not for a generic company.
- Prefer realistic business-specific environments, products, services, activities, facilities, or customer experiences.
- If the business has a physical environment, use that environment when relevant.
- If the business sells products, show the correct product category when relevant.
- If the business provides a physical service, show that service or service environment when relevant.
- If the business provides an intangible professional service, use an appropriate professional scene, process, result, or symbolic visual directly related to that service.
- Never reuse a visual concept simply because it worked for another client or another business category.
- For scenes involving people, place people naturally according to the strongest visual composition.
- Do not force people to the left or right just because of a preselected template.
- Avoid filling every part of the image with important faces, bodies, products, or service action.
- Prefer a professional composition that naturally leaves at least one usable low-detail area somewhere in the frame for later text placement.

Poster quality rules:
- Poster should look like a real professional social media poster for an Indian local business.
- Generate 3 or 4 short feature points.
- Never generate more than 4 feature points for the poster.
- Each feature point should normally be 2 to 6 words.
- Text should be short and clear.
- Do not add fake offer, fake discount, fake guarantee, or fake ranking claim.
- Do not add fake services or services not actually offered by the business.
- Do not mention automation, missed-call recovery, SMS/WhatsApp auto-replies, call tracking, CRM, chatbot, booking automation, source tagging, or response playbooks unless those exact services are listed in allowed services.
- Do not claim official Google partnership.

Google Business Profile caption rules:
- Caption must read naturally as a customer-facing Google Business Profile post.
- Caption should promote the actual business clearly while naturally supporting local search relevance.
- Caption length should normally be between 700 and 1100 characters.
- Never make the caption sound like it was written for a search engine.
- Customer usefulness and natural readability are more important than inserting every keyword.
- Caption must start using the assigned caption opening style only.
- Do not start every caption with "Looking for".
- Do not start with "Looking for" unless the assigned caption opening style specifically asks for it.
- Never use the same first 3 words as the most recent previous caption.
- Rotate caption beginnings naturally across posts.
- Mention the business name clearly in the first sentence.
- Mention the business category naturally.
- Mention location naturally, but do not overuse exact landmarks, building names, floor numbers, or pin-code style details unless they are already part of the business location.
- Include main services offered by the business.
- Use only a small number of highly relevant target keywords, and blend them naturally into normal customer-facing sentences.
- Do not write phrases such as "your search includes", "we match queries", "search terms", or "keywords".
- Do not force "near me" phrases into the caption. Use them only if they fit naturally in a real sentence.
- Never list multiple keyword variations just for SEO.
- Do not repeat the same service, category, or location using several slightly different keyword phrases.
- Write as the business speaking to a potential customer, not as an SEO agency describing how the business will rank.
- Use useful customer-search keyword phrases only when they are relevant to this exact business category, services, target keywords, and Google search keyword data. Never introduce digital marketing, SEO, Google Ads, website development, lead generation, or any other unrelated service unless this business actually offers it.
- Do not make the caption poetic, abstract, or overly creative.
- Do not write hyperlocal storytelling like "landmark-first searches" or "capture your corner".
- Do not focus only on one narrow weekly theme.
- The caption should promote the full business and its services while still matching this week's topic.
- Caption must sound human, trustworthy, professional, and conversion-focused.
- End with a clear customer action such as visit us, contact us, book a consultation, call today, or get started.
- Image prompt must create the visual background only.
- Image prompt must say: no readable text, no logo, no watermark.
- Image prompt should leave proper empty area for backend text overlay.

Return JSON only. No markdown. No explanation.

Return exactly this JSON structure:
{
  "variantId": "",
  "designFamily": "",
  "layoutTemplate": "",
  "visualCategory": "",
  "backgroundScene": "",
  "compositionStyle": "",
  "weeklyTheme": "",
  "layoutType": "",
  "visualScene": "",
  "colorPalette": "",
  "posterStyle": "",
"posterBusinessName": "",
"posterLocation": "",
"headline": "",
  "posterSubheading": "",
  "posterText": "",
  "featurePoints": [],
  "caption": "",
  "ctaText": "",
  "hashtags": [],
  "imagePrompt": "",
  "noRepeatReason": ""
}

Field rules:
- variantId: must be exactly "${selectedVariant.variantId}".
- designFamily: must be exactly "${selectedVariant.designFamily}".
- layoutTemplate:
  Return an empty string "".
  Do NOT choose the final overlay template during content generation.
  The backend will choose the final template later after analysing the generated image.
- visualCategory: must be exactly "${selectedVariant.visualCategory}".

- backgroundScene:
  Create a BUSINESS-SPECIFIC background scene that fulfills the assigned creative mode.
  Do not simply copy the generic creative direction.
  The result must clearly relate to the actual business.

- compositionStyle:
  Describe the natural visual composition of the business-specific scene itself.
  Examples include right-weighted subject, left-weighted subject, centered subject, wide environmental composition, close-up detail composition, or balanced lifestyle scene.
  Do not design the scene around any fixed poster template.

- weeklyTheme:
  Create one fresh campaign angle that is relevant to the actual business and different from recent previous posts.

- layoutType:
  Describe how this exact poster should visually arrange the business-specific image and content.

- visualScene:
  Describe the exact scene that should appear in the image.
  It must be strongly related to the actual business.
  It must be visibly different from the visual scenes used in recent previous posts.
  Include the main subject, environment, activity, viewpoint, and overall visual treatment.

- colorPalette:
  Choose colors suitable for this exact business, creative mode, and scene.
  Do not automatically reuse navy, teal, cyan, or corporate technology colors.

- posterStyle:
  Choose a visual style appropriate to both the actual business and this week's creative mode.

- posterBusinessName:
  Create a SHORT display name for use inside the poster image only.
  Preserve the real business identity.
  Prefer the brand name plus the most useful category word when needed.
  Remove unnecessary repeated gender/category variations, slash-separated wording, legal suffixes, and excessive descriptive words.
  Keep it ideally within 24 characters and never more than about 30 characters.
  Do not invent a new brand name.
  Examples:
  "Devaki ladies/girls/women's luxury PG" → "Devaki Ladies PG"
  "Paul salon" → "Paul Salon"
  "Avila Co-Living" → "Avila Co-Living"

- posterLocation:
  Create a SHORT location label for use inside the poster image only.
  Use only a real locality or area supported by the provided business location or target area.
  Do not show the complete postal address.
  Do not include door number, building number, street number, PIN code, or a long chain of areas.
  Prefer one locality, or at most locality + city when necessary.
  Keep it ideally within 24 characters and never more than about 30 characters.
  Examples:
  "Karthik Nagar, Wasa Layout, Doddanekundi, Marathahalli, Bengaluru..." → "Karthik Nagar"
  "Marathahalli, Bengaluru, Karnataka 560037" → "Marathahalli"

- headline:
  Create a short, strong poster headline relevant to this exact business.
  Prefer 3 to 7 words.
  Keep it concise enough for a poster.
  Avoid long sentence-style headlines.
  Do not repeat the business name unnecessarily.

- posterSubheading:
  Short supporting line.
  Prefer 4 to 9 words.
  Avoid full-address wording.

- posterText:
  One concise benefit sentence.
  Prefer roughly 6 to 14 words.
  Do not repeat information already present in the headline.

- featurePoints:
  Generate 3 or 4 short feature points only.
  Never return more than 4.
  Each feature should normally be 2 to 6 words.
  Use only real services, benefits, features, or facilities supported by the business data.
  Avoid long sentence-style feature points.

- caption:
  Google Business Profile caption.

- ctaText:
  Short relevant CTA.

- hashtags:
  6 to 10 relevant hashtags.

- imagePrompt:
  Create a detailed AI image-generation prompt for THIS exact business and THIS week's visualScene.
  The prompt must describe the actual subject, environment, activity, camera composition, lighting, mood, and visual hierarchy.

Do not design the image around a fixed overlay template.

Create the strongest natural advertising image first.

Where possible, leave at least one substantial low-detail or uncluttered area somewhere in the composition that could later accommodate poster text, but do not force a specific left, right, center, top, or bottom text zone.
  It must not copy the image prompt from another business category.
  It must not repeat the same visual treatment used in recent previous posts.
  No readable text.
  No logos.
  No watermark.

- noRepeatReason:
  Clearly explain how this visual concept, scene, composition, and campaign angle differ from the recent previous posts.
`;
};


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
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
};