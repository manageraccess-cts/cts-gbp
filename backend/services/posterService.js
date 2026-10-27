const escapeSvgText = (text = "") => {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
};

const wrapText = (text = "", maxChars = 34, maxLines = 3) => {
  const words = String(text).split(" ");
  const lines = [];
  let currentLine = "";

  words.forEach((word) => {
    const testLine = currentLine ? `${currentLine} ${word}` : word;

    if (testLine.length <= maxChars) {
      currentLine = testLine;
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
    }
  });

  if (currentLine) lines.push(currentLine);

  return lines.slice(0, maxLines);
};

const getPosterBusinessName = (post = {}) => {
  let name = String(
    post.content?.posterBusinessName ||
    post.googleBusinessTitle ||
    post.businessName ||
    "Local Business"
  )
    .replace(/\s+/g, " ")
    .trim();

  // Clean common repeated gender/category wording.
  name = name
    .replace(
      /\bladies\s*\/\s*girls\s*\/\s*women'?s?\b/gi,
      "Ladies"
    )
    .replace(
      /\bgirls\s*\/\s*ladies\s*\/\s*women'?s?\b/gi,
      "Ladies"
    )
    .replace(
      /\bgents\s*\/\s*boys\s*\/\s*men'?s?\b/gi,
      "Gents"
    )
    .replace(
      /\bboys\s*\/\s*gents\s*\/\s*men'?s?\b/gi,
      "Gents"
    )
    .replace(/\s+/g, " ")
    .trim();

  if (name.length <= 32) {
    return name;
  }

  const words = name.split(" ");
  let shortened = "";

  for (const word of words) {
    const next = shortened
      ? `${shortened} ${word}`
      : word;

    if (next.length > 30) {
      break;
    }

    shortened = next;
  }

  return shortened || name.slice(0, 30).trim();
};


const getPosterLocation = (post = {}) => {
  const rawLocation = String(
    post.content?.posterLocation ||
    post.businessLocation ||
    "Bengaluru"
  )
    .replace(/\s+/g, " ")
    .trim();

  // Poster only needs one clear locality.
  const firstArea = rawLocation
    .split(",")[0]
    .trim();

  if (firstArea.length <= 30) {
    return firstArea;
  }

  return firstArea
    .slice(0, 30)
    .trim();
};

// =====================================================
// SHORT POSTER CATEGORY LABEL
// =====================================================

const getPosterCategoryLabel = (
  post = {}
) => {
  const rawCategory =
    String(
      post.businessCategory ||
      "Local Business"
    )
      .replace(/\s+/g, " ")
      .trim();

  if (!rawCategory) {
    return "LOCAL BUSINESS";
  }

  const parts =
    rawCategory
      .split(
        /\s*[\/|,]\s*/
      )
      .map((item) =>
        item.trim()
      )
      .filter(Boolean);

  if (!parts.length) {
    return "LOCAL BUSINESS";
  }

  // Keep only two useful category parts.
  const uniqueParts = [];

  for (const part of parts) {
    const normalized =
      part.toLowerCase();

    if (
      !uniqueParts.some(
        (existing) =>
          existing
            .toLowerCase() ===
          normalized
      )
    ) {
      uniqueParts.push(part);
    }

    if (
      uniqueParts.length >= 2
    ) {
      break;
    }
  }

  let label =
    uniqueParts.join(" • ");

  if (label.length > 42) {
    label =
      uniqueParts[0] ||
      rawCategory;
  }

  if (label.length > 42) {
    label =
      label
        .slice(0, 40)
        .trim();
  }

  return label.toUpperCase();
};

// =====================================================
// DYNAMIC POSTER THEME
// =====================================================

const POSTER_THEME_BY_VARIANT = {
  primary_offering_hero: {
    primary: "#2563eb",
    secondary: "#f59e0b",
    tertiary: "#60a5fa",
    soft: "#dbeafe",
  },

  customer_experience: {
    primary: "#e11d48",
    secondary: "#f59e0b",
    tertiary: "#fb7185",
    soft: "#ffe4e6",
  },

  business_environment: {
    primary: "#15803d",
    secondary: "#d97706",
    tertiary: "#4ade80",
    soft: "#dcfce7",
  },

  service_in_action: {
    primary: "#f97316",
    secondary: "#2563eb",
    tertiary: "#fb923c",
    soft: "#ffedd5",
  },

  feature_detail_focus: {
    primary: "#9333ea",
    secondary: "#db2777",
    tertiary: "#c084fc",
    soft: "#f3e8ff",
  },

  multi_feature_showcase: {
    primary: "#1d4ed8",
    secondary: "#84cc16",
    tertiary: "#60a5fa",
    soft: "#dbeafe",
  },

  premium_cinematic: {
    primary: "#d97706",
    secondary: "#fbbf24",
    tertiary: "#fde68a",
    soft: "#fef3c7",
  },

  local_context: {
    primary: "#16a34a",
    secondary: "#ea580c",
    tertiary: "#86efac",
    soft: "#dcfce7",
  },
};

const resolvePosterTheme = (post = {}) => {
  const variantId =
    String(
      post.content?.variantId ||
        ""
    ).trim();

  return (
    POSTER_THEME_BY_VARIANT[
      variantId
    ] || {
      primary: "#2563eb",
      secondary: "#14b8a6",
      tertiary: "#60a5fa",
      soft: "#dbeafe",
    }
  );
};

// =====================================================
// APPLY THEME TO EXISTING SVG TEMPLATE
// =====================================================

const applyPosterThemeToSvg = ({
  svg,
  post,
}) => {
  const theme =
    resolvePosterTheme(post);

  let themedSvg =
    String(svg || "");

  const replacements = [
    // Cyan / blue accents
    [
      /#22d3ee/gi,
      theme.primary,
    ],
    [
      /#38bdf8/gi,
      theme.primary,
    ],
    [
      /#67e8f9/gi,
      theme.tertiary,
    ],
    [
      /#7dd3fc/gi,
      theme.tertiary,
    ],

    // Green / teal accents
    [
      /#10b981/gi,
      theme.secondary,
    ],
    [
      /#2dd4bf/gi,
      theme.secondary,
    ],
    [
      /#22c55e/gi,
      theme.secondary,
    ],
    [
      /#0f766e/gi,
      theme.secondary,
    ],
    [
      /#a3e635/gi,
      theme.secondary,
    ],

    // Yellow / orange accents
    [
      /#f59e0b/gi,
      theme.secondary,
    ],
    [
      /#facc15/gi,
      theme.secondary,
    ],
    [
      /#fbbf24/gi,
      theme.secondary,
    ],

    // Pale accent text
    [
      /#bae6fd/gi,
      theme.soft,
    ],
    [
      /#e0f2fe/gi,
      theme.soft,
    ],
    [
      /#ccfbf1/gi,
      theme.soft,
    ],
    [
      /#bbf7d0/gi,
      theme.soft,
    ],
    [
      /#d1fae5/gi,
      theme.soft,
    ],
    [
      /#fde68a/gi,
      theme.soft,
    ],
    [
      /#fef3c7/gi,
      theme.soft,
    ],
  ];

  for (
    const [
      pattern,
      replacement,
    ] of replacements
  ) {
    themedSvg =
      themedSvg.replace(
        pattern,
        replacement
      );
  }

  return themedSvg;
};

// =====================================================
// RESPONSIVE SVG TEXT FITTING
// =====================================================

const estimateSvgTextWidth = (
  text = "",
  fontSize = 32,
  fontWeight = 700
) => {
  const value = String(text);

  const weightFactor =
    fontWeight >= 900
      ? 1.05
      : fontWeight >= 800
        ? 1.03
        : 1;

  let units = 0;

  for (const char of value) {
    if (char === " ") {
      units += 0.28;
    } else if (
      "ilI1|.,'`:;!".includes(char)
    ) {
      units += 0.30;
    } else if (
      "MW@#%&".includes(char)
    ) {
      units += 0.90;
    } else if (
      /[A-Z0-9]/.test(char)
    ) {
      units += 0.65;
    } else {
      units += 0.55;
    }
  }

  return (
    units *
    fontSize *
    weightFactor
  );
};


const wrapTextByPixelWidth = (
  text = "",
  maxWidth = 500,
  fontSize = 32,
  fontWeight = 700
) => {
  const words = String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const lines = [];
  let currentLine = "";

  for (const word of words) {
    const testLine =
      currentLine
        ? `${currentLine} ${word}`
        : word;

    const testWidth =
      estimateSvgTextWidth(
        testLine,
        fontSize,
        fontWeight
      );

    if (
      !currentLine ||
      testWidth <= maxWidth
    ) {
      currentLine = testLine;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }

  if (currentLine) {
    lines.push(currentLine);
  }

  return lines;
};


const fitTextBlock = (
  text = "",
  {
    maxWidth = 500,
    maxLines = 3,
    startFontSize = 60,
    minFontSize = 18,
    fontWeight = 900,
  } = {}
) => {
  const cleanText = String(text)
    .replace(/\s+/g, " ")
    .trim();

  if (!cleanText) {
    return {
      lines: [],
      fontSize: startFontSize,
    };
  }

  for (
    let fontSize = startFontSize;
    fontSize >= minFontSize;
    fontSize -= 2
  ) {
    const lines =
      wrapTextByPixelWidth(
        cleanText,
        maxWidth,
        fontSize,
        fontWeight
      );

    const widthFits =
      lines.every(
        (line) =>
          estimateSvgTextWidth(
            line,
            fontSize,
            fontWeight
          ) <= maxWidth
      );

    if (
      lines.length <= maxLines &&
      widthFits
    ) {
      return {
        lines,
        fontSize,
      };
    }
  }

  // Very rare fallback for unusually long text.
  const emergencyFontSize = 16;

  return {
    lines: wrapTextByPixelWidth(
      cleanText,
      maxWidth,
      emergencyFontSize,
      fontWeight
    ),
    fontSize: emergencyFontSize,
  };
};

const createPosterSvg = ({ post }) => {
  const content = post.content || {};

  const headlineLines = wrapText(content.headline || getPosterBusinessName(post), 28, 3);
  const posterTextLines = wrapText(content.posterText || "", 36, 2);
  const subheadingLines = wrapText(content.posterSubheading || getPosterLocation(post) || "", 38, 2);

  const headlineSvg = headlineLines
    .map(
      (line, index) =>
        `<text x="72" y="${310 + index * 78}" class="headline">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const posterTextSvg = posterTextLines
    .map(
      (line, index) =>
        `<text x="72" y="${575 + index * 42}" class="posterText">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const subheadingSvg = subheadingLines
    .map(
      (line, index) =>
        `<text x="72" y="${690 + index * 34}" class="subheading">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  return `
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07111f"/>
      <stop offset="48%" stop-color="#0b1b33"/>
      <stop offset="100%" stop-color="#0f3a4a"/>
    </linearGradient>

    <linearGradient id="accent" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>

    <filter id="glow">
      <feGaussianBlur stdDeviation="16" result="coloredBlur"/>
      <feMerge>
        <feMergeNode in="coloredBlur"/>
        <feMergeNode in="SourceGraphic"/>
      </feMerge>
    </filter>

    <style>
      .brandSmall {
        font-family: Arial, sans-serif;
        font-size: 24px;
        font-weight: 800;
        letter-spacing: 3px;
        fill: #67e8f9;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 34px;
        font-weight: 900;
        fill: #ffffff;
      }

      .businessCategory {
        font-family: Arial, sans-serif;
        font-size: 22px;
        font-weight: 700;
        fill: #bae6fd;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 68px;
        font-weight: 900;
        fill: #ffffff;
        letter-spacing: -2px;
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 34px;
        font-weight: 800;
        fill: #dbeafe;
      }

      .subheading {
        font-family: Arial, sans-serif;
        font-size: 25px;
        font-weight: 700;
        fill: #a7f3d0;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 900;
        fill: #02101f;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 23px;
        font-weight: 800;
        fill: #cbd5e1;
      }
    </style>
  </defs>

  <rect width="1080" height="1080" fill="url(#bg)"/>

  <circle cx="900" cy="120" r="260" fill="#22d3ee" opacity="0.15" filter="url(#glow)"/>
  <circle cx="120" cy="980" r="300" fill="#10b981" opacity="0.15" filter="url(#glow)"/>
  <circle cx="930" cy="880" r="180" fill="#2563eb" opacity="0.12" filter="url(#glow)"/>

  <g opacity="0.15">
    <path d="M0 170 H1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M0 340 H1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M0 510 H1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M0 680 H1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M0 850 H1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M170 0 V1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M340 0 V1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M510 0 V1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M680 0 V1080" stroke="#ffffff" stroke-width="1"/>
    <path d="M850 0 V1080" stroke="#ffffff" stroke-width="1"/>
  </g>

  <rect x="56" y="56" width="968" height="968" rx="42" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.16)" stroke-width="2"/>

  <text x="72" y="120" class="brandSmall">CTS DIGITAL GROWTH</text>
  <text x="72" y="172" class="businessName">${escapeSvgText(getPosterBusinessName(post))}</text>
  <text x="72" y="212" class="businessCategory">${escapeSvgText(post.businessCategory || "Digital Growth Service")}</text>

  <rect x="72" y="244" width="150" height="8" rx="4" fill="url(#accent)"/>

  ${headlineSvg}

  <rect x="72" y="520" width="650" height="2" fill="rgba(255,255,255,0.18)"/>

  ${posterTextSvg}

  ${subheadingSvg}

  <text x="72" y="970" class="footer">${escapeSvgText(getPosterBusinessName(post))}</text>
  <text x="72" y="1010" class="footer">${escapeSvgText(getPosterLocation(post))}</text>

  <circle cx="875" cy="805" r="95" fill="none" stroke="#22d3ee" stroke-width="4" opacity="0.55"/>
  <circle cx="875" cy="805" r="48" fill="none" stroke="#10b981" stroke-width="4" opacity="0.7"/>
  <circle cx="875" cy="805" r="10" fill="#67e8f9"/>
</svg>
`;
};

const resolveBusinessVisualProfile = (business = {}) => {
  const businessName = String(business.businessName || "").toLowerCase();
  const category = String(business.businessCategory || "").toLowerCase();
  const subCategory = String(
    business.businessSubCategory || ""
  ).toLowerCase();

  const combined = `${businessName} ${category}`;

  const isPg =
    combined.includes("pg") ||
    combined.includes("paying guest") ||
    combined.includes("hostel") ||
    combined.includes("coliving") ||
    combined.includes("co-living") ||
    combined.includes("co living");

  if (!isPg) {
    return {
      categoryGroup: "general",
      subCategory: "general",
      peoplePolicy: "category_appropriate",
      promptDirection: "",
    };
  }

  // First priority: value selected by admin
  if (subCategory === "ladies_pg") {
    return {
      categoryGroup: "pg",
      subCategory: "ladies_pg",
      peoplePolicy: "women_only",
      promptDirection: `
This business is a LADIES / WOMEN'S PG.

CRITICAL VISUAL RULE:
If people are shown, every visible resident must be an ADULT WOMAN.

Allowed:
- adult women students
- adult women working professionals
- women relaxing or studying in the PG
- furnished room without people

Strictly forbidden:
- men
- boys
- male residents
- male models
- mixed-gender residents
- couples

If there is any uncertainty, show NO PEOPLE and use a premium furnished ladies PG room.
`,
    };
  }

  if (subCategory === "gents_pg") {
    return {
      categoryGroup: "pg",
      subCategory: "gents_pg",
      peoplePolicy: "men_only",
      promptDirection: `
This business is a GENTS / MEN'S PG.

CRITICAL VISUAL RULE:
If people are shown, every visible resident must be an ADULT MAN.

Allowed:
- adult male students
- adult male working professionals
- men studying or relaxing in the PG
- furnished room without people

Strictly forbidden:
- women
- girls
- female residents
- female models
- mixed-gender residents
- couples

If there is any uncertainty, show NO PEOPLE and use a premium furnished gents PG room.
`,
    };
  }

  if (subCategory === "coliving_mixed") {
    return {
      categoryGroup: "pg",
      subCategory: "coliving_mixed",
      peoplePolicy: "mixed_adults_allowed",
      promptDirection: `
This business is a MIXED / CO-LIVING PG.

Allowed:
- adult men and women
- young working professionals
- students
- mixed adults in a normal common area
- furnished co-living room
- lounge
- study area

Avoid:
- romantic couple-focused imagery
- party or nightclub atmosphere
- suggestive imagery

Keep the environment clean, safe, professional, residential and realistic.
`,
    };
  }

  if (subCategory === "unspecified_pg") {
    return {
      categoryGroup: "pg",
      subCategory: "unspecified_pg",
      peoplePolicy: "no_people",
      promptDirection: `
This is a PG, but the target gender is unspecified.

STRICT RULE:
DO NOT SHOW ANY PEOPLE.

Only show:
- furnished bedroom
- clean beds
- wardrobe
- study table
- common area
- clean interior
- safe residential environment

Do not guess whether the PG is for ladies or gents.
`,
    };
  }

  // Fallback for old clients where subtype has not been selected yet
  if (
    combined.includes("ladies") ||
    combined.includes("girls") ||
    combined.includes("women")
  ) {
    return {
      categoryGroup: "pg",
      subCategory: "ladies_pg",
      peoplePolicy: "women_only",
      promptDirection: `
This appears to be a LADIES / WOMEN'S PG.

If people are shown, show ADULT WOMEN ONLY.
Never show men or mixed-gender residents.

If uncertain, show a furnished room without people.
`,
    };
  }

  if (
    combined.includes("gents") ||
    combined.includes("boys") ||
    combined.includes("men")
  ) {
    return {
      categoryGroup: "pg",
      subCategory: "gents_pg",
      peoplePolicy: "men_only",
      promptDirection: `
This appears to be a GENTS / MEN'S PG.

If people are shown, show ADULT MEN ONLY.
Never show women or mixed-gender residents.

If uncertain, show a furnished room without people.
`,
    };
  }

  if (
    combined.includes("coliving") ||
    combined.includes("co-living") ||
    combined.includes("co living")
  ) {
    return {
      categoryGroup: "pg",
      subCategory: "coliving_mixed",
      peoplePolicy: "mixed_adults_allowed",
      promptDirection: `
This appears to be a MIXED / CO-LIVING property.

Adult men and women may be shown together in a normal professional residential environment.
`,
    };
  }

  // Safest possible fallback
  return {
    categoryGroup: "pg",
    subCategory: "unspecified_pg",
    peoplePolicy: "no_people",
    promptDirection: `
This is a PG but the subtype is unknown.

STRICT RULE:
DO NOT SHOW PEOPLE.

Use only a premium furnished PG room or common-area interior.
`,
  };
};

// =====================================================
// LAYOUT COMPOSITION DIRECTION
// =====================================================

const getPosterVariantBackgroundDirection = (post) => {
  const content = post.content || {};

  const template =
    content.layoutTemplate ||
    "templateA";

  const directions = {
    templateA: `
Layout composition direction:
- Use a strong hero composition.
- Reserve the LEFT 40% of the canvas as CLEAN NEGATIVE SPACE for text.
- Keep the main visual subject primarily on the RIGHT side only.
- No face, body, hands, tools, furniture, products, or important objects should enter the left 40% text zone.
- The left text zone should remain visually calm, uncluttered, and free from distractions.
- The image must still feel natural and premium.
`,

    templateB: `
Layout composition direction:
- Use a balanced CENTER-FOCUSED commercial composition.
- Keep enough readable negative space around the central title area.
- Place supporting visual interest around the sides, background, or lower portions.
- Do not place the most important subject directly behind headline text.
`,

    templateC: `
Layout composition direction:
- Use a strong SPLIT composition.
- Keep the main visual subject primarily on the LEFT half.
- Keep the RIGHT half cleaner for the content panel.
- Maintain clear visual separation between subject and text area.
`,

    templateD: `
Layout composition direction:
- Use an action-oriented hero scene.
- Reserve the LEFT 38% to 42% of the canvas as CLEAN NEGATIVE SPACE for poster text.
- Keep the main subject, person, service activity, and all important details on the RIGHT side.
- No face, hands, body, or key visual action should appear inside the left text-safe area.
- The left side should remain simple, readable, and unobstructed.
- Use depth and foreground/background separation while protecting the text area.
`,

    templateE: `
Layout composition direction:
- Use an EDITORIAL premium composition.
- Keep the main visual attraction around the CENTER-RIGHT or upper-right area.
- Preserve enough clean space around the upper-left and lower feature area.
- Avoid clutter behind text.
`,

    templateF: `
Layout composition direction:
- Create a MULTI-FEATURE visual composition.
- Show several relevant business features in one cohesive commercial scene.
- Use depth or natural spatial separation instead of a cheap collage.
- Keep central and lower text areas sufficiently readable.
`,

    templateG: `
Layout composition direction:
- Create a PREMIUM CINEMATIC HERO composition.
- Let one powerful category-relevant subject dominate the image.
- Use dramatic depth, lighting, foreground/background separation, and premium advertising framing.
- Preserve selective clean space for minimal typography.
`,

    templateH: `
Layout composition direction:
- Create a REAL-WORLD CONTEXTUAL composition.
- Show the actual business offering naturally within a believable local environment.
- Use environmental depth and lifestyle context.
- Keep sufficient negative space for promotional text without weakening the realism.
`,
  };

  return (
    directions[template] ||
    `
Layout composition direction:
Create a clean professional composition with enough negative space for poster text.
`
  );
};


// =====================================================
// BUSINESS CATEGORY ACCURACY GUARD
// =====================================================

const getPremiumCategoryDirection = (business = {}) => {
  const visualProfile =
    resolveBusinessVisualProfile(
      business
    );

  if (
    visualProfile.categoryGroup ===
    "pg"
  ) {
    return `
BUSINESS CATEGORY ACCURACY GUARD:

This business is a PG / co-living / accommodation business.

${visualProfile.promptDirection}

The final visual must remain unmistakably related to:
- residential accommodation
- PG living
- co-living
- furnished residential spaces
- resident lifestyle
- real accommodation facilities

Use the AI-generated visualScene and imagePrompt when they match the business.

Do NOT transform this business into:
- corporate office
- marketing agency
- conference room
- technology company
- SaaS dashboard
- analytics interface
- generic business meeting

The selected creative mode may change the perspective,
camera style,
scene type,
visual storytelling,
and composition,

but it must never change the business identity.

People shown must strictly follow the resolved people policy.

No readable text.
No logos.
No watermark.
`;
  }

  return `
BUSINESS CATEGORY ACCURACY GUARD:

The generated visual must remain directly and visibly related to this exact business.

Use the business information together with the AI-generated:
- weeklyTheme
- backgroundScene
- visualScene
- imagePrompt
- services
- business nature
- category
- subcategory

as the basis for the visual.

The image should make broad sense for the business even if all poster text were removed.

Do not replace the business with:
- a generic corporate office
- random people with laptops
- futuristic dashboards
- analytics graphs
- SaaS interfaces
- digital marketing imagery
- unrelated technology visuals

unless those subjects are genuinely relevant to this exact business.

Do not invent unsupported services, facilities, products, or activities.

No readable text.
No logos.
No watermark.
`;
};


// =====================================================
// BUILD FINAL AI BACKGROUND PROMPT
// =====================================================

const buildAiPosterBackgroundPrompt = (
  post,
  client = null
) => {
  const content =
    post.content || {};

  const businessSource =
    client || post;

  const profile =
    businessSource.businessProfile ||
    {};

  const visualProfile =
    resolveBusinessVisualProfile(
      businessSource
    );

  const categoryDirection =
    getPremiumCategoryDirection(
      businessSource
    );

  const servicesOffered =
    Array.isArray(
      profile.servicesOffered
    ) &&
    profile.servicesOffered.length
      ? profile.servicesOffered
          .slice(0, 8)
          .join(", ")
      : "-";

  const businessNature =
    profile.businessNature ||
    "-";

  const targetArea =
    profile.targetArea ||
    post.businessLocation ||
    "-";

  return `
Create a premium square social media advertising background for this exact Indian local business.

=====================================================
BUSINESS
=====================================================

Business Name:
${post.businessName}

Business Category:
${post.businessCategory || "Local business"}

Business Subcategory:
${businessSource.businessSubCategory || visualProfile.subCategory || "-"}

Business Location:
${post.businessLocation || "Bengaluru"}

Business Nature:
${businessNature}

Services / Offerings:
${servicesOffered}

Target Area:
${targetArea}


=====================================================
THIS WEEK'S CREATIVE ROTATION
=====================================================

Creative Mode ID:
${content.variantId || "-"}

Creative Family:
${content.designFamily || "-"}

Visual Strategy:
${content.visualCategory || "-"}

Weekly Theme:
${content.weeklyTheme || "-"}


=====================================================
AI BUSINESS-SPECIFIC CREATIVE DECISION
=====================================================

Background Scene:
${content.backgroundScene || "-"}

Exact Visual Scene:
${content.visualScene || "-"}

Layout Type:
${content.layoutType || "-"}

Poster Style:
${content.posterStyle || "-"}

Color Palette:
${content.colorPalette || "-"}

Detailed Image Direction:
${content.imagePrompt || "-"}


IMPORTANT:

The visualScene and imagePrompt above were generated specifically after analysing this business.

Use them as the PRIMARY creative direction.

However, they must still obey the business-category accuracy guard below.

The creative rotation controls the TYPE OF VISUAL STORYTELLING.

It must not replace the actual business subject with something unrelated.

The creative rotation is responsible for visual variety across posts.

Final poster text placement is NOT part of the creative rotation and will be decided only after the generated image is available.


=====================================================
CATEGORY ACCURACY
=====================================================

${categoryDirection}


=====================================================
IMAGE QUALITY
=====================================================

Create a visually distinctive image for this week's creative mode.

The result should feel noticeably different from an ordinary generic stock image.

Use when suitable:
- realistic premium commercial photography
- cinematic lighting
- natural material textures
- believable Indian environment
- depth
- foreground/background separation
- professional advertising composition
- category-appropriate props
- realistic architecture or interiors
- realistic human activity when permitted

Do NOT default to the same:
- camera angle
- room angle
- background composition
- object placement
- lighting treatment
- generic stock-photo appearance

The selected creative mode should produce a noticeably different visual character from recent weekly posters.

The difference should come from meaningful visual changes such as:
- main subject
- environment
- activity
- viewpoint
- camera distance
- visual storytelling
- lighting
- mood
- scene structure
- customer interaction
- product/service focus

Do not create essentially the same image with only a different text area or minor camera shift.


=====================================================
STRICT OUTPUT RULES
=====================================================

- Generate background imagery only.
- No readable text.
- No letters.
- No numbers.
- No business name inside the generated image.
- No logos.
- No watermark.
- No fake brand names.
- No distorted text.
- No random UI labels.
- No unnecessary icons.
- No irrelevant dashboards.
- No irrelevant charts.
- No unrelated office meetings.
- Avoid cartoon style.
- Avoid childish illustrations.
- Avoid cheap stock-photo appearance.
- Avoid clutter.

FLEXIBLE POSTER COMPOSITION RULES:

- Create the strongest natural advertising composition for the actual business and this week's creative concept.
- Do NOT design the image around a predefined left, right, center, top, or bottom text layout.
- Do NOT deliberately move the main subject to one side purely for poster text placement.
- Faces, people, products, rooms, food, equipment, vehicles, and service activity should be positioned naturally for the strongest image.
- Avoid filling every part of the canvas with important visual subjects.
- Where naturally possible, preserve at least one reasonably large low-detail or uncluttered region somewhere in the image.
- That clean region may be on the left, right, top, bottom, or center depending on the natural composition.
- The final text layout will be selected later after the finished background image is analysed.

ANTI-TEXT RULES FOR BACKGROUND IMAGE:
- Do not generate any readable text inside the image.
- Do not generate signs, labels, posters, menu boards, mirror text, wall quotes, shop boards, interface text, service lists, or decorative lettering.
- Do not generate faint background words.
- Do not generate typographic design elements in the image itself.

The finished image must look suitable for a professionally designed paid social media advertisement.
`;
};

const createAiPosterOverlaySvg = ({ post }) => {
  const content = post.content || {};

  const businessNameFit = fitTextBlock(
    getPosterBusinessName(post),
    {
      maxWidth: 610,
      maxLines: 1,
      startFontSize: 32,
      minFontSize: 20,
      fontWeight: 900,
    }
  );

  const headlineFit = fitTextBlock(
    content.headline ||
      getPosterBusinessName(post),
    {
      maxWidth: 610,
      maxLines: 3,
      startFontSize: 62,
      minFontSize: 38,
      fontWeight: 900,
    }
  );

  const posterTextFit = fitTextBlock(
    content.posterText || "",
    {
      maxWidth: 590,
      maxLines: 2,
      startFontSize: 30,
      minFontSize: 20,
      fontWeight: 800,
    }
  );

  const featurePoints =
    Array.isArray(content.featurePoints)
      ? content.featurePoints.slice(0, 4)
      : [];

  const headlineLineHeight =
    Math.round(
      headlineFit.fontSize * 1.12
    );

  const headlineSvg =
    headlineFit.lines
      .map(
        (line, index) => `
          <text
            x="74"
            y="${
              260 +
              index *
                headlineLineHeight
            }"
            class="headline"
            style="font-size:${headlineFit.fontSize}px"
          >
            ${escapeSvgText(line)}
          </text>
        `
      )
      .join("");

  const posterTextLineHeight =
    Math.round(
      posterTextFit.fontSize * 1.25
    );

  const posterTextSvg =
    posterTextFit.lines
      .map(
        (line, index) => `
          <text
            x="78"
            y="${
              500 +
              index *
                posterTextLineHeight
            }"
            class="posterText"
            style="font-size:${posterTextFit.fontSize}px"
          >
            ${escapeSvgText(line)}
          </text>
        `
      )
      .join("");

  const featureSvg =
    featurePoints
      .map((point, index) => {
        const y =
          645 +
          index * 58;

        const featureFit =
          fitTextBlock(
            point,
            {
              maxWidth: 510,
              maxLines: 1,
              startFontSize: 28,
              minFontSize: 17,
              fontWeight: 850,
            }
          );

        const featureText =
          featureFit.lines[0] ||
          point;

        return `
          <g>
            <circle
              cx="94"
              cy="${y - 8}"
              r="17"
              fill="#ffffff"
              opacity="0.94"
            />

            <path
              d="M86 ${y - 8} L92 ${y - 2} L103 ${y - 16}"
              fill="none"
              stroke="#0f766e"
              stroke-width="4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <text
              x="128"
              y="${y}"
              class="featureText"
              style="font-size:${featureFit.fontSize}px"
            >
              ${escapeSvgText(
                featureText
              )}
            </text>
          </g>
        `;
      })
      .join("");

  return `
<svg
  width="1080"
  height="1080"
  viewBox="0 0 1080 1080"
  xmlns="http://www.w3.org/2000/svg"
>
  <defs>

    <linearGradient
      id="readability"
      x1="0"
      y1="0"
      x2="1"
      y2="0"
    >
      <stop
        offset="0%"
        stop-color="#000000"
        stop-opacity="0.82"
      />

      <stop
        offset="38%"
        stop-color="#000000"
        stop-opacity="0.62"
      />

      <stop
        offset="65%"
        stop-color="#000000"
        stop-opacity="0.18"
      />

      <stop
        offset="100%"
        stop-color="#000000"
        stop-opacity="0"
      />
    </linearGradient>


    <linearGradient
      id="bottomShade"
      x1="0"
      y1="0"
      x2="0"
      y2="1"
    >
      <stop
        offset="0%"
        stop-color="#000000"
        stop-opacity="0"
      />

      <stop
        offset="100%"
        stop-color="#000000"
        stop-opacity="0.60"
      />
    </linearGradient>


    <linearGradient
      id="accent"
      x1="0"
      y1="0"
      x2="1"
      y2="0"
    >
      <stop
        offset="0%"
        stop-color="#22d3ee"
      />

      <stop
        offset="100%"
        stop-color="#10b981"
      />
    </linearGradient>


    <filter id="shadow">
      <feDropShadow
        dx="0"
        dy="7"
        stdDeviation="10"
        flood-color="#000000"
        flood-opacity="0.48"
      />
    </filter>


    <style>

      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 22px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #67e8f9;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 32px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 62px;
        font-weight: 900;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadow);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 800;
        fill: #e2e8f0;
        filter: url(#shadow);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 850;
        fill: #ffffff;
        filter: url(#shadow);
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 22px;
        font-weight: 800;
        fill: #f1f5f9;
        filter: url(#shadow);
      }

    </style>
  </defs>


  <rect
    x="0"
    y="0"
    width="820"
    height="1080"
    fill="url(#readability)"
  />

  <rect
    x="0"
    y="760"
    width="1080"
    height="320"
    fill="url(#bottomShade)"
  />


  <text
    x="74"
    y="112"
    class="brandTag"
  >
    ${escapeSvgText(
      post.businessCategory ||
        "LOCAL BUSINESS"
    ).toUpperCase()}
  </text>


  <text
    x="74"
    y="164"
    class="businessName"
    style="font-size:${businessNameFit.fontSize}px"
  >
    ${escapeSvgText(
      businessNameFit.lines[0] ||
        getPosterBusinessName(post)
    )}
  </text>


  <rect
    x="74"
    y="198"
    width="155"
    height="7"
    rx="4"
    fill="url(#accent)"
  />


  ${headlineSvg}


  <rect
    x="74"
    y="455"
    width="610"
    height="2"
    fill="#ffffff"
    opacity="0.20"
  />


  ${posterTextSvg}


  ${featureSvg}


  <text
    x="74"
    y="1005"
    class="footer"
  >
    ${escapeSvgText(
      getPosterLocation(post)
    )}
  </text>

</svg>
`;
};

const createTemplateBOverlaySvg = ({ post }) => {
  const content = post.content || {};

  const headlineLines = wrapText(content.headline || getPosterBusinessName(post), 24, 3);
  const posterTextLines = wrapText(content.posterText || "", 36, 2);

  const featurePoints = Array.isArray(content.featurePoints)
    ? content.featurePoints.slice(0, 4)
    : [];

  const headlineSvg = headlineLines
    .map(
      (line, index) =>
        `<text x="540" y="${310 + index * 72}" text-anchor="middle" class="headline">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const posterTextSvg = posterTextLines
    .map(
      (line, index) =>
        `<text x="540" y="${555 + index * 38}" text-anchor="middle" class="posterText">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const featureSvg = featurePoints
    .map((point, index) => {
      const x = index % 2 === 0 ? 150 : 570;
      const y = index < 2 ? 690 : 785;

      return `
        <g>
          <rect x="${x}" y="${y}" width="360" height="64" rx="22" fill="#ffffff" opacity="0.14" stroke="#ffffff" stroke-opacity="0.28"/>
          <circle cx="${x + 38}" cy="${y + 32}" r="14" fill="#22d3ee" opacity="0.95"/>
          <text x="${x + 66}" y="${y + 40}" class="featureText">${escapeSvgText(point)}</text>
        </g>
      `;
    })
    .join("");

  return `
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="centerShade" cx="50%" cy="45%" r="75%">
      <stop offset="0%" stop-color="#020617" stop-opacity="0.18"/>
      <stop offset="62%" stop-color="#020617" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="0.86"/>
    </radialGradient>

    <linearGradient id="accentB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8"/>
      <stop offset="100%" stop-color="#2dd4bf"/>
    </linearGradient>

    <filter id="shadowB">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.48"/>
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 22px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #7dd3fc;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 32px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 64px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowB);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 800;
        fill: #e0f2fe;
        filter: url(#shadowB);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 23px;
        font-weight: 850;
        fill: #ffffff;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 29px;
        font-weight: 950;
        fill: #02101f;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>
  </defs>

  <rect width="1080" height="1080" fill="url(#centerShade)"/>

  <rect x="48" y="48" width="984" height="984" rx="46" fill="#020617" opacity="0.18" stroke="#ffffff" stroke-opacity="0.24" stroke-width="2"/>

  <text x="540" y="110" text-anchor="middle" class="brandTag">${escapeSvgText(
    post.businessCategory || "LOCAL BUSINESS"
  ).toUpperCase()}</text>

  <text x="540" y="162" text-anchor="middle" class="businessName">${escapeSvgText(getPosterBusinessName(post))}</text>

  <rect x="420" y="195" width="240" height="8" rx="4" fill="url(#accentB)"/>

  ${headlineSvg}

  ${posterTextSvg}

  ${featureSvg}


  <text x="540" y="1018" text-anchor="middle" class="footer">${escapeSvgText(getPosterLocation(post))}</text>
</svg>
`;
};

const createTemplateCOverlaySvg = ({ post }) => {
  const content = post.content || {};

  const headlineFit =
  fitTextBlock(
    content.headline ||
      getPosterBusinessName(post),
    {
      maxWidth: 370,
      maxLines: 3,
      startFontSize: 60,
      minFontSize: 38,
      fontWeight: 950,
    }
  );

const headlineLines =
  headlineFit.lines;


const subheadingFit =
  fitTextBlock(
    content.posterSubheading ||
  getPosterLocation(post) ||
  "",
    {
      maxWidth: 360,
      maxLines: 2,
      startFontSize: 24,
      minFontSize: 17,
      fontWeight: 850,
    }
  );

const subheadingLines =
  subheadingFit.lines;

  const featurePoints = Array.isArray(content.featurePoints)
    ? content.featurePoints.slice(0, 4)
    : [];

  const headlineLineHeight =
  Math.round(
    headlineFit.fontSize * 1.15
  );

const headlineSvg =
  headlineLines
    .map(
      (line, index) => `
        <text
          x="610"
          y="${
            255 +
            index *
              headlineLineHeight
          }"
          class="headline"
          style="font-size:${headlineFit.fontSize}px"
        >
          ${escapeSvgText(line)}
        </text>
      `
    )
    .join("");

  const subheadingLineHeight =
  Math.round(
    subheadingFit.fontSize * 1.25
  );

const subheadingSvg =
  subheadingLines
    .map(
      (line, index) => `
        <text
          x="610"
          y="${
            480 +
            index *
              subheadingLineHeight
          }"
          class="subheading"
          style="font-size:${subheadingFit.fontSize}px"
        >
          ${escapeSvgText(line)}
        </text>
      `
    )
    .join("");

  const featureSvg =
  featurePoints
    .map((point, index) => {
      const y =
        620 +
        index * 54;

      const featureFit =
        fitTextBlock(
          point,
          {
            maxWidth: 330,
            maxLines: 1,
            startFontSize: 27,
            minFontSize: 14,
            fontWeight: 850,
          }
        );

      const featureText =
        featureFit.lines[0] ||
        point;

      return `
        <g>
          <circle
            cx="626"
            cy="${y - 8}"
            r="15"
            fill="#ffffff"
            opacity="0.96"
          />

          <path
            d="M619 ${y - 8} L625 ${y - 2} L636 ${y - 16}"
            fill="none"
            stroke="#0f766e"
            stroke-width="4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <text
            x="660"
            y="${y}"
            class="featureText"
            style="font-size:${featureFit.fontSize}px"
          >
            ${escapeSvgText(
              featureText
            )}
          </text>
        </g>
      `;
    })
    .join("");

  return `
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="rightPanel" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0%" stop-color="#000000" stop-opacity="0"/>
  <stop offset="45%" stop-color="#000000" stop-opacity="0.10"/>
  <stop offset="72%" stop-color="#000000" stop-opacity="0.48"/>
  <stop offset="100%" stop-color="#000000" stop-opacity="0.82"/>
</linearGradient>

    <linearGradient id="accentC" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#10b981"/>
    </linearGradient>

    <filter id="shadowC">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.50"/>
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #67e8f9;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 60px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowC);
      }

      .subheading {
        font-family: Arial, sans-serif;
        font-size: 24px;
        font-weight: 850;
        fill: #ccfbf1;
        filter: url(#shadowC);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 27px;
        font-weight: 850;
        fill: #ffffff;
        filter: url(#shadowC);
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 950;
        fill: #02101f;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>
  </defs>

  <rect width="1080" height="1080" fill="url(#rightPanel)"/>

  <text x="610" y="120" class="brandTag">${escapeSvgText(
    post.businessCategory || "LOCAL BUSINESS"
  ).toUpperCase()}</text>

  <text x="610" y="168" class="businessName">${escapeSvgText(getPosterBusinessName(post))}</text>

  <rect x="610" y="198" width="150" height="8" rx="4" fill="url(#accentC)"/>

  ${headlineSvg}

  ${subheadingSvg}

  ${featureSvg}


  <text x="610" y="1020" class="footer">${escapeSvgText(getPosterLocation(post))}</text>
</svg>
`;
};

const createTemplateDOverlaySvg = ({ post }) => {
  const content = post.content || {};

  const headlineLines = wrapText(content.headline || getPosterBusinessName(post), 26, 3);
  const posterTextLines = wrapText(content.posterText || "", 34, 2);

  const featurePoints = Array.isArray(content.featurePoints)
    ? content.featurePoints.slice(0, 4)
    : [];

  const headlineSvg = headlineLines
    .map(
      (line, index) =>
        `<text x="80" y="${250 + index * 66}" class="headline">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const posterTextSvg = posterTextLines
    .map(
      (line, index) =>
        `<text x="82" y="${475 + index * 38}" class="posterText">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const featureSvg = featurePoints
    .map((point, index) => {
      const y = 625 + index * 68;

      return `
  <g>
    <rect
      x="78"
      y="${y - 36}"
      width="560"
      height="54"
      rx="18"
      fill="#ffffff"
      opacity="0.15"
      stroke="#ffffff"
      stroke-opacity="0.20"
    />

    <circle
      cx="108"
      cy="${y - 8}"
      r="14"
      fill="#facc15"
    />

    <path
      d="M101 ${y - 8} L107 ${y - 2} L117 ${y - 16}"
      fill="none"
      stroke="#111827"
      stroke-width="4"
      stroke-linecap="round"
      stroke-linejoin="round"
    />

    <text
      x="138"
      y="${y}"
      class="featureText"
    >
      ${escapeSvgText(point)}
    </text>
  </g>
`;
    })
    .join("");

  return `
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="leftShadeD" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#020617" stop-opacity="0.94"/>
      <stop offset="58%" stop-color="#020617" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="0.18"/>
    </linearGradient>

    <linearGradient id="accentD" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#facc15"/>
      <stop offset="100%" stop-color="#22d3ee"/>
    </linearGradient>

    <filter id="shadowD">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.52"/>
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #fde68a;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 31px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 60px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowD);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 850;
        fill: #e0f2fe;
        filter: url(#shadowD);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 25px;
        font-weight: 850;
        fill: #ffffff;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 950;
        fill: #02101f;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>
  </defs>

  <rect width="1080" height="1080" fill="url(#leftShadeD)"/>
  <rect x="48" y="48" width="984" height="984" rx="42" fill="#020617" opacity="0.10" stroke="#ffffff" stroke-opacity="0.20" stroke-width="2"/>

  <text x="80" y="112" class="brandTag">${escapeSvgText(
    post.businessCategory || "LOCAL BUSINESS"
  ).toUpperCase()}</text>

  <text x="80" y="162" class="businessName">${escapeSvgText(getPosterBusinessName(post))}</text>

  <rect x="80" y="195" width="155" height="8" rx="4" fill="url(#accentD)"/>

  ${headlineSvg}

  ${posterTextSvg}

  ${featureSvg}


  <text x="430" y="950" class="footer">${escapeSvgText(getPosterLocation(post))}</text>
</svg>
`;
};

const createTemplateEOverlaySvg = ({ post }) => {
  const content = post.content || {};

  const headlineLines = wrapText(content.headline || getPosterBusinessName(post), 28, 3);
  const posterTextLines = wrapText(content.posterText || "", 38, 2);
  const subheadingLines = wrapText(
    content.posterSubheading || getPosterLocation(post) || "",
    42,
    2
  );

  const featurePoints = Array.isArray(content.featurePoints)
    ? content.featurePoints.slice(0, 4)
    : [];

  const headlineSvg = headlineLines
    .map(
      (line, index) =>
        `<text x="78" y="${315 + index * 66}" class="headline">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const posterTextSvg = posterTextLines
    .map(
      (line, index) =>
        `<text x="80" y="${535 + index * 38}" class="posterText">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const subheadingSvg = subheadingLines
    .map(
      (line, index) =>
        `<text x="80" y="${625 + index * 31}" class="subheading">${escapeSvgText(
          line
        )}</text>`
    )
    .join("");

  const featureSvg = featurePoints
    .map((point, index) => {
      const x = 80 + index * 185;

      return `
        <g>
          <rect x="${x}" y="740" width="160" height="112" rx="24" fill="#ffffff" opacity="0.15" stroke="#ffffff" stroke-opacity="0.25"/>
          <circle cx="${x + 80}" cy="778" r="17" fill="#22d3ee"/>
          <text x="${x + 80}" y="824" text-anchor="middle" class="featureText">${escapeSvgText(
        wrapText(point, 13, 1)[0] || point
      )}</text>
        </g>
      `;
    })
    .join("");

  return `
<svg width="1080" height="1080" viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="topShadeE" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#020617" stop-opacity="0.86"/>
      <stop offset="55%" stop-color="#020617" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#020617" stop-opacity="0.82"/>
    </linearGradient>

    <linearGradient id="accentE" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#22d3ee"/>
      <stop offset="100%" stop-color="#a3e635"/>
    </linearGradient>

    <filter id="shadowE">
      <feDropShadow dx="0" dy="8" stdDeviation="12" flood-color="#000000" flood-opacity="0.48"/>
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 22px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #a7f3d0;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 32px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 61px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowE);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 30px;
        font-weight: 850;
        fill: #e0f2fe;
        filter: url(#shadowE);
      }

      .subheading {
        font-family: Arial, sans-serif;
        font-size: 23px;
        font-weight: 850;
        fill: #ccfbf1;
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 900;
        fill: #ffffff;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 950;
        fill: #02101f;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>
  </defs>

  <rect width="1080" height="1080" fill="url(#topShadeE)"/>
  <rect x="48" y="48" width="984" height="984" rx="42" fill="#020617" opacity="0.12" stroke="#ffffff" stroke-opacity="0.22" stroke-width="2"/>

  <text x="78" y="112" class="brandTag">${escapeSvgText(
    post.businessCategory || "LOCAL BUSINESS"
  ).toUpperCase()}</text>

  <text x="78" y="162" class="businessName">${escapeSvgText(getPosterBusinessName(post))}</text>

  <rect x="78" y="198" width="155" height="8" rx="4" fill="url(#accentE)"/>

  ${headlineSvg}

  ${posterTextSvg}

  ${subheadingSvg}

  ${featureSvg}

  <text
  x="78"
  y="990"
  class="footer"
>
  ${escapeSvgText(
    getPosterLocation(post)
  )}
</text>
</svg>
`;
};

// =====================================================
// TEMPLATE F
// MULTI-FEATURE SHOWCASE
// =====================================================

const createTemplateFOverlaySvg = ({ post }) => {
  const content =
    post.content || {};

  const headlineLines =
    wrapText(
      content.headline ||
  getPosterBusinessName(post),
      25,
      2
    );

  const posterTextLines =
    wrapText(
      content.posterText || "",
      42,
      2
    );

  const featurePoints =
    Array.isArray(
      content.featurePoints
    )
      ? content.featurePoints.slice(
          0,
          4
        )
      : [];

  const headlineSvg =
    headlineLines
      .map(
        (line, index) => `
          <text
            x="72"
            y="${230 + index * 68}"
            class="headline"
          >
            ${escapeSvgText(line)}
          </text>
        `
      )
      .join("");

  const posterTextSvg =
    posterTextLines
      .map(
        (line, index) => `
          <text
            x="74"
            y="${390 + index * 36}"
            class="posterText"
          >
            ${escapeSvgText(line)}
          </text>
        `
      )
      .join("");

  const featureSvg =
    featurePoints
      .map((point, index) => {
        const positions = [
          {
            x: 72,
            y: 570,
          },
          {
            x: 555,
            y: 570,
          },
          {
            x: 72,
            y: 720,
          },
          {
            x: 555,
            y: 720,
          },
        ];

        const position =
          positions[index];

        if (!position) {
          return "";
        }

        const lines =
          wrapText(
            point,
            22,
            2
          );

        return `
          <g>
            <rect
              x="${position.x}"
              y="${position.y}"
              width="420"
              height="120"
              rx="28"
              fill="#020617"
              opacity="0.72"
              stroke="#ffffff"
              stroke-opacity="0.22"
              stroke-width="2"
            />

            <circle
              cx="${position.x + 42}"
              cy="${position.y + 42}"
              r="18"
              fill="#f59e0b"
            />

            <path
              d="
                M${position.x + 33}
                ${position.y + 42}
                L${position.x + 40}
                ${position.y + 49}
                L${position.x + 52}
                ${position.y + 33}
              "
              fill="none"
              stroke="#ffffff"
              stroke-width="4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            ${lines
              .map(
                (
                  line,
                  lineIndex
                ) => `
                  <text
                    x="${
                      position.x + 78
                    }"
                    y="${
                      position.y +
                      43 +
                      lineIndex * 30
                    }"
                    class="featureText"
                  >
                    ${escapeSvgText(
                      line
                    )}
                  </text>
                `
              )
              .join("")}
          </g>
        `;
      })
      .join("");

  return `
<svg
  width="1080"
  height="1080"
  viewBox="0 0 1080 1080"
  xmlns="http://www.w3.org/2000/svg"
>
  <defs>

    <linearGradient
      id="shadeF"
      x1="0"
      y1="0"
      x2="0"
      y2="1"
    >
      <stop
        offset="0%"
        stop-color="#020617"
        stop-opacity="0.70"
      />
      <stop
        offset="48%"
        stop-color="#020617"
        stop-opacity="0.28"
      />
      <stop
        offset="100%"
        stop-color="#020617"
        stop-opacity="0.90"
      />
    </linearGradient>

    <linearGradient
      id="accentF"
      x1="0"
      y1="0"
      x2="1"
      y2="0"
    >
      <stop
        offset="0%"
        stop-color="#f59e0b"
      />
      <stop
        offset="100%"
        stop-color="#22d3ee"
      />
    </linearGradient>

    <filter id="shadowF">
      <feDropShadow
        dx="0"
        dy="8"
        stdDeviation="12"
        flood-color="#000000"
        flood-opacity="0.50"
      />
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #fef3c7;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 31px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 61px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowF);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 29px;
        font-weight: 800;
        fill: #f8fafc;
        filter: url(#shadowF);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 24px;
        font-weight: 850;
        fill: #ffffff;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 29px;
        font-weight: 950;
        fill: #111827;
      }

      .footer {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>

  </defs>

  <rect
    width="1080"
    height="1080"
    fill="url(#shadeF)"
  />

  <rect
    x="42"
    y="42"
    width="996"
    height="996"
    rx="44"
    fill="#020617"
    opacity="0.10"
    stroke="#ffffff"
    stroke-opacity="0.20"
    stroke-width="2"
  />

  <text
    x="72"
    y="100"
    class="brandTag"
  >
    ${escapeSvgText(
      post.businessCategory ||
        "LOCAL BUSINESS"
    ).toUpperCase()}
  </text>

  <text
    x="72"
    y="150"
    class="businessName"
  >
    ${escapeSvgText(
  getPosterBusinessName(post)
)}
  </text>

  <rect
  x="72"
  y="178"
  width="190"
  height="7"
  rx="4"
  fill="url(#accentF)"
/>

${headlineSvg}

${posterTextSvg}

${featureSvg}

  <text
  x="72"
  y="970"
  class="footer"
>
  ${escapeSvgText(
    getPosterLocation(post)
  )}
</text>

</svg>
`;
};


// =====================================================
// TEMPLATE G
// PREMIUM CINEMATIC HERO
// =====================================================

const createTemplateGOverlaySvg = ({ post }) => {
  const content =
    post.content || {};

  const headlineLines =
    wrapText(
      content.headline ||
  getPosterBusinessName(post),
      25,
      3
    );

  const subheadingLines =
    wrapText(
      content.posterSubheading ||
        "",
      42,
      2
    );

  const headlineSvg =
    headlineLines
      .map(
        (line, index) => `
          <text
            x="78"
            y="${
              720 +
              index * 70
            }"
            class="headline"
          >
            ${escapeSvgText(
              line
            )}
          </text>
        `
      )
      .join("");

  const subheadingSvg =
    subheadingLines
      .map(
        (line, index) => `
          <text
            x="82"
            y="${
              925 +
              index * 32
            }"
            class="subheading"
          >
            ${escapeSvgText(
              line
            )}
          </text>
        `
      )
      .join("");

  return `
<svg
  width="1080"
  height="1080"
  viewBox="0 0 1080 1080"
  xmlns="http://www.w3.org/2000/svg"
>
  <defs>

    <linearGradient
      id="cinematicG"
      x1="0"
      y1="0"
      x2="0"
      y2="1"
    >
      <stop
        offset="0%"
        stop-color="#000000"
        stop-opacity="0.10"
      />
      <stop
        offset="45%"
        stop-color="#000000"
        stop-opacity="0.05"
      />
      <stop
        offset="72%"
        stop-color="#020617"
        stop-opacity="0.70"
      />
      <stop
        offset="100%"
        stop-color="#020617"
        stop-opacity="0.96"
      />
    </linearGradient>

    <linearGradient
      id="goldG"
      x1="0"
      y1="0"
      x2="1"
      y2="0"
    >
      <stop
        offset="0%"
        stop-color="#fbbf24"
      />
      <stop
        offset="100%"
        stop-color="#fef3c7"
      />
    </linearGradient>

    <filter id="shadowG">
      <feDropShadow
        dx="0"
        dy="10"
        stdDeviation="14"
        flood-color="#000000"
        flood-opacity="0.60"
      />
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 4px;
        fill: #fef3c7;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 32px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 66px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowG);
      }

      .subheading {
        font-family: Arial, sans-serif;
        font-size: 24px;
        font-weight: 800;
        fill: #f8fafc;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 27px;
        font-weight: 950;
        fill: #111827;
      }

      .location {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #e2e8f0;
      }
    </style>

  </defs>

  <rect
    width="1080"
    height="1080"
    fill="url(#cinematicG)"
  />

  <rect
    x="54"
    y="52"
    width="972"
    height="976"
    rx="40"
    fill="none"
    stroke="#ffffff"
    stroke-opacity="0.22"
    stroke-width="2"
  />

  <text
    x="78"
    y="110"
    class="brandTag"
  >
    ${escapeSvgText(
      post.businessCategory ||
        "LOCAL BUSINESS"
    ).toUpperCase()}
  </text>

  <text
    x="78"
    y="158"
    class="businessName"
  >
    ${escapeSvgText(
  getPosterBusinessName(post)
)}
  </text>

  <rect
  x="78"
  y="184"
  width="130"
  height="6"
  rx="3"
  fill="url(#goldG)"
/>

${headlineSvg}

${subheadingSvg}

  <text
    x="80"
    y="1010"
    class="location"
  >
    ${escapeSvgText(
  getPosterLocation(post)
)}
  </text>

</svg>
`;
};


// =====================================================
// TEMPLATE H
// LOCAL / REAL-WORLD CONTEXT
// =====================================================

const createTemplateHOverlaySvg = ({ post }) => {
  const content =
    post.content || {};

  const headlineLines =
  wrapText(
    content.headline ||
      getPosterBusinessName(post),
    23,
    3
  );

  const posterTextLines =
    wrapText(
      content.posterText ||
        "",
      31,
      3
    );

  const featurePoints =
    Array.isArray(
      content.featurePoints
    )
      ? content.featurePoints.slice(
          0,
          3
        )
      : [];

  const headlineSvg =
    headlineLines
      .map(
        (line, index) => `
          <text
            x="105"
            y="${
              300 +
              index * 65
            }"
            class="headline"
          >
            ${escapeSvgText(
              line
            )}
          </text>
        `
      )
      .join("");

  const posterTextSvg =
    posterTextLines
      .map(
        (line, index) => `
          <text
            x="108"
            y="${
              530 +
              index * 36
            }"
            class="posterText"
          >
            ${escapeSvgText(
              line
            )}
          </text>
        `
      )
      .join("");

  const featureSvg =
    featurePoints
      .map(
        (
          point,
          index
        ) => {
          const y =
            675 +
            index * 62;

          return `
          <g>
            <circle
              cx="120"
              cy="${y - 8}"
              r="15"
              fill="#22c55e"
            />

            <path
              d="
                M113 ${y - 8}
                L119 ${y - 2}
                L129 ${y - 16}
              "
              fill="none"
              stroke="#ffffff"
              stroke-width="4"
              stroke-linecap="round"
              stroke-linejoin="round"
            />

            <text
              x="152"
              y="${y}"
              class="featureText"
            >
              ${escapeSvgText(
                point
              )}
            </text>
          </g>
        `;
        }
      )
      .join("");


  return `
<svg
  width="1080"
  height="1080"
  viewBox="0 0 1080 1080"
  xmlns="http://www.w3.org/2000/svg"
>
  <defs>

    <linearGradient
  id="contextH"
  x1="0"
  y1="0"
  x2="1"
  y2="0"
>
  <stop
    offset="0%"
    stop-color="#000000"
    stop-opacity="0.82"
  />

  <stop
    offset="52%"
    stop-color="#000000"
    stop-opacity="0.52"
  />

  <stop
    offset="78%"
    stop-color="#000000"
    stop-opacity="0.12"
  />

  <stop
    offset="100%"
    stop-color="#000000"
    stop-opacity="0"
  />
</linearGradient>

    <linearGradient
      id="accentH"
      x1="0"
      y1="0"
      x2="1"
      y2="0"
    >
      <stop
        offset="0%"
        stop-color="#22c55e"
      />
      <stop
        offset="100%"
        stop-color="#f59e0b"
      />
    </linearGradient>

    <filter id="shadowH">
      <feDropShadow
        dx="0"
        dy="8"
        stdDeviation="12"
        flood-color="#000000"
        flood-opacity="0.50"
      />
    </filter>

    <style>
      .brandTag {
        font-family: Arial, sans-serif;
        font-size: 20px;
        font-weight: 900;
        letter-spacing: 3px;
        fill: #bbf7d0;
      }

      .businessName {
        font-family: Arial, sans-serif;
        font-size: 31px;
        font-weight: 900;
        fill: #ffffff;
      }

      .headline {
        font-family: Arial, sans-serif;
        font-size: 58px;
        font-weight: 950;
        fill: #ffffff;
        letter-spacing: -2px;
        filter: url(#shadowH);
      }

      .posterText {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 800;
        fill: #f8fafc;
        filter: url(#shadowH);
      }

      .featureText {
        font-family: Arial, sans-serif;
        font-size: 26px;
        font-weight: 850;
        fill: #ffffff;
      }

      .cta {
        font-family: Arial, sans-serif;
        font-size: 28px;
        font-weight: 950;
        fill: #111827;
      }

      .location {
        font-family: Arial, sans-serif;
        font-size: 21px;
        font-weight: 800;
        fill: #d1fae5;
      }
    </style>

  </defs>

  <rect
    width="1080"
    height="1080"
    fill="url(#contextH)"
  />

  <text
    x="105"
    y="120"
    class="brandTag"
  >
    ${escapeSvgText(
      post.businessCategory ||
        "LOCAL BUSINESS"
    ).toUpperCase()}
  </text>

  <text
    x="105"
    y="170"
    class="businessName"
  >
    ${escapeSvgText(
  getPosterBusinessName(post)
)}
  </text>

  <rect
  x="105"
  y="200"
  width="165"
  height="7"
  rx="4"
  fill="url(#accentH)"
/>

${headlineSvg}

${posterTextSvg}

${featureSvg}

  <text
  x="105"
  y="965"
  class="location"
>
    ${escapeSvgText(
  getPosterLocation(post)
)}
  </text>

</svg>
`;
};

// =====================================================
// FREE-FORM AI-DIRECTED POSTER OVERLAY
// =====================================================

const clampPosterNumber = (
  value,
  min,
  max,
  fallback
) => {
  const number =
    Number(value);

  if (!Number.isFinite(number)) {
    return fallback;
  }

  return Math.min(
    max,
    Math.max(min, number)
  );
};


const normalizePosterAlignment = (
  value = "left"
) => {
  const alignment =
    String(value).toLowerCase();

  if (
    alignment === "center" ||
    alignment === "right"
  ) {
    return alignment;
  }

  return "left";
};

// =====================================================
// FREE-FORM AI PLACEMENT
// CTS PROFESSIONAL DESIGN ENGINE
//
// AI DECIDES WHERE.
// BACKEND DECIDES HOW.
// =====================================================

const createDynamicPosterOverlaySvg = ({
  post,
  layoutPlan = {},
}) => {
  const content =
    post.content || {};

  const theme =
    resolvePosterTheme(post);

  // =====================================================
  // 1. AI-SUPPLIED POSITION
  // =====================================================

  const rawRegion =
    layoutPlan.contentRegion ||
    {};

  const regionX =
    clampPosterNumber(
      rawRegion.x,
      45,
      760,
      60
    );

  const regionY =
    clampPosterNumber(
      rawRegion.y,
      45,
      760,
      70
    );

  const availableRegionWidth =
  Math.max(
    320,
    1035 - regionX
  );

// Prevent a headline from stretching
// across the entire photograph.
const maxRegionWidth =
  Math.min(
    520,
    availableRegionWidth
  );

  const maxRegionHeight =
    Math.max(
      320,
      1035 - regionY
    );

  const regionWidth =
    clampPosterNumber(
      rawRegion.width,
      340,
      maxRegionWidth,
      Math.min(
        480,
        maxRegionWidth
      )
    );

  const regionHeight =
    clampPosterNumber(
      rawRegion.height,
      360,
      maxRegionHeight,
      Math.min(
        820,
        maxRegionHeight
      )
    );

  const alignment =
    normalizePosterAlignment(
      layoutPlan.alignment
    );

  // =====================================================
  // 2. INTERNAL SPACING
  // =====================================================

  const padding =
    26;

  const usableWidth =
    Math.max(
      260,
      regionWidth -
        padding * 2
    );

  let textX;

  let textAnchor;

  if (
    alignment === "center"
  ) {
    textX =
      regionX +
      regionWidth / 2;

    textAnchor =
      "middle";
  } else if (
    alignment === "right"
  ) {
    textX =
      regionX +
      regionWidth -
      padding;

    textAnchor =
      "end";
  } else {
    textX =
      regionX +
      padding;

    textAnchor =
      "start";
  }

  // =====================================================
  // 3. CTS DESIGN SYSTEM
  //
  // AI DOES NOT CONTROL THESE.
  // =====================================================

  const mainTextColor =
    "#ffffff";

  const secondaryTextColor =
    "#f1f5f9";

  const accentColor =
    theme.primary;

  const categoryColor =
    theme.tertiary;

  // Starting sizes only.
  // fitTextBlock() may reduce them
  // when required.

  const categoryFontSize =
    18;

  const businessFontSize =
    31;

  const headlineFontSize =
    72;

  const subheadingFontSize =
    27;

  const bodyFontSize =
    25;

  const featureFontSize =
    23;

  const locationFontSize =
    19;

  // =====================================================
  // 4. AI MAY CONTROL CONTENT DENSITY
  // =====================================================

  const showCategory =
    layoutPlan.showCategory !==
    false;

  const showSubheading =
    layoutPlan.showSubheading !==
    false;

  const showPosterText =
    layoutPlan.showPosterText !==
    false;

  const showFeatures =
    layoutPlan.showFeatures !==
    false;

  const maxFeaturePoints =
    Math.round(
      clampPosterNumber(
        layoutPlan.maxFeaturePoints,
        0,
        4,
        4
      )
    );

  // =====================================================
  // 5. RESPONSIVE TEXT FITTING
  // =====================================================

  const categoryFit =
    fitTextBlock(
      getPosterCategoryLabel(
        post
      ),
      {
        maxWidth:
          usableWidth,

        maxLines:
          1,

        startFontSize:
          categoryFontSize,

        minFontSize:
          13,

        fontWeight:
          900,
      }
    );

  const businessNameFit =
    fitTextBlock(
      getPosterBusinessName(
        post
      ),
      {
        maxWidth:
          usableWidth,

        maxLines:
          1,

        startFontSize:
          businessFontSize,

        minFontSize:
          19,

        fontWeight:
          900,
      }
    );

  const headlineFit =
    fitTextBlock(
      content.headline ||
        getPosterBusinessName(
          post
        ),
      {
        maxWidth:
          usableWidth,

        maxLines:
          3,

        startFontSize:
          headlineFontSize,

        minFontSize:
          38,

        fontWeight:
          950,
      }
    );

  const subheadingFit =
    fitTextBlock(
      content.posterSubheading ||
        "",
      {
        maxWidth:
          usableWidth,

        maxLines:
          2,

        startFontSize:
          subheadingFontSize,

        minFontSize:
          18,

        fontWeight:
          850,
      }
    );

  const posterTextFit =
    fitTextBlock(
      content.posterText ||
        "",
      {
        maxWidth:
          usableWidth,

        maxLines:
          3,

        startFontSize:
          bodyFontSize,

        minFontSize:
          17,

        fontWeight:
          750,
      }
    );

  const featurePoints =
    Array.isArray(
      content.featurePoints
    )
      ? content.featurePoints
          .filter(Boolean)
          .slice(
            0,
            maxFeaturePoints
          )
      : [];

  // =====================================================
  // 6. VERTICAL FLOW
  // =====================================================

  let cursorY =
    regionY +
    padding;

  const regionBottom =
    regionY +
    regionHeight -
    padding;

  const renderTextLines = ({
    fit,
    fill,
    weight,
    lineHeightMultiplier = 1.18,
    letterSpacing = 0,
    extraBottom = 0,
  }) => {
    if (
      !fit ||
      !fit.lines ||
      !fit.lines.length
    ) {
      return "";
    }

    const lineHeight =
      Math.round(
        fit.fontSize *
          lineHeightMultiplier
      );

    const svg =
      fit.lines
        .map(
          (
            line,
            index
          ) => {
            const baseline =
              cursorY +
              fit.fontSize +
              index *
                lineHeight;

            return `
              <text
                x="${textX}"
                y="${baseline}"
                text-anchor="${textAnchor}"
                font-family="Arial, Helvetica, sans-serif"
                font-size="${fit.fontSize}"
                font-weight="${weight}"
                letter-spacing="${letterSpacing}"
                fill="${fill}"
                filter="url(#premiumTextShadow)"
              >
                ${escapeSvgText(
                  line
                )}
              </text>
            `;
          }
        )
        .join("");

    cursorY +=
      fit.lines.length *
        lineHeight +
      extraBottom;

    return svg;
  };

  let textSvg =
    "";

  // =====================================================
  // 7. CATEGORY
  // =====================================================

  if (
    showCategory &&
    categoryFit.lines.length
  ) {
    textSvg +=
      renderTextLines({
        fit:
          categoryFit,

        fill:
          categoryColor,

        weight:
          900,

        lineHeightMultiplier:
          1.03,

        letterSpacing:
          2.4,

        extraBottom:
          9,
      });
  }

  // =====================================================
  // 8. BUSINESS NAME
  // =====================================================

  textSvg +=
    renderTextLines({
      fit:
        businessNameFit,

      fill:
        mainTextColor,

      weight:
        900,

      lineHeightMultiplier:
        1.08,

      extraBottom:
        13,
    });

  // =====================================================
  // 9. ACCENT LINE
  // =====================================================

  const accentWidth =
    Math.min(
      145,
      usableWidth * 0.34
    );

  let accentX =
    textX;

  if (
    alignment === "center"
  ) {
    accentX =
      textX -
      accentWidth / 2;
  } else if (
    alignment === "right"
  ) {
    accentX =
      textX -
      accentWidth;
  }

  textSvg += `
    <rect
      x="${accentX}"
      y="${cursorY}"
      width="${accentWidth}"
      height="6"
      rx="3"
      fill="${accentColor}"
    />
  `;

  cursorY +=
    28;

  // =====================================================
  // 10. PREMIUM HEADLINE
  //
  // FINAL LINE GETS ACCENT COLOR.
  // =====================================================

  if (
    headlineFit.lines.length
  ) {
    const headlineLineHeight =
      Math.round(
        headlineFit.fontSize *
          1.06
      );

    const lastHeadlineIndex =
      headlineFit.lines.length -
      1;

    textSvg +=
      headlineFit.lines
        .map(
          (
            line,
            index
          ) => {
            const baseline =
              cursorY +
              headlineFit.fontSize +
              index *
                headlineLineHeight;

            const fill =
              index ===
              lastHeadlineIndex
                ? accentColor
                : mainTextColor;

            return `
              <text
                x="${textX}"
                y="${baseline}"
                text-anchor="${textAnchor}"
                font-family="Arial, Helvetica, sans-serif"
                font-size="${headlineFit.fontSize}"
                font-weight="950"
                letter-spacing="-1.5"
                fill="${fill}"
                filter="url(#premiumTextShadow)"
              >
                ${escapeSvgText(
                  line
                )}
              </text>
            `;
          }
        )
        .join("");

    cursorY +=
      headlineFit.lines.length *
        headlineLineHeight +
      18;
  }

  // =====================================================
  // 11. SUBHEADING
  // =====================================================

  if (
    showSubheading &&
    subheadingFit.lines.length &&
    cursorY <
      regionBottom - 60
  ) {
    textSvg +=
      renderTextLines({
        fit:
          subheadingFit,

        fill:
          mainTextColor,

        weight:
          850,

        lineHeightMultiplier:
          1.12,

        extraBottom:
          15,
      });
  }

  // =====================================================
  // 12. SUPPORTING TEXT
  // =====================================================

  if (
    showPosterText &&
    posterTextFit.lines.length &&
    cursorY <
      regionBottom - 80
  ) {
    textSvg += `
      <rect
        x="${accentX}"
        y="${cursorY}"
        width="${Math.min(
          72,
          accentWidth
        )}"
        height="4"
        rx="2"
        fill="${accentColor}"
        opacity="0.95"
      />
    `;

    cursorY +=
      18;

    textSvg +=
      renderTextLines({
        fit:
          posterTextFit,

        fill:
          secondaryTextColor,

        weight:
          750,

        lineHeightMultiplier:
          1.20,

        extraBottom:
          18,
      });
  }

  // =====================================================
  // 13. FEATURES
  // =====================================================

  if (
    showFeatures &&
    featurePoints.length
  ) {
    for (
      const featurePoint
      of featurePoints
    ) {
      if (
        cursorY >
        regionBottom - 40
      ) {
        break;
      }

      const featureFit =
        fitTextBlock(
          featurePoint,
          {
            maxWidth:
              alignment === "left"
                ? Math.max(
                    180,
                    usableWidth -
                      36
                  )
                : usableWidth,

            maxLines:
              1,

            startFontSize:
              featureFontSize,

            minFontSize:
              15,

            fontWeight:
              800,
          }
        );

      const featureLine =
        featureFit.lines[0] ||
        featurePoint;

      const featureY =
        cursorY +
        featureFit.fontSize;

      if (
        alignment === "left"
      ) {
        textSvg += `
          <circle
            cx="${textX + 9}"
            cy="${featureY - 7}"
            r="9"
            fill="${accentColor}"
          />

          <path
            d="
              M${textX + 4}
              ${featureY - 7}

              L${textX + 8}
              ${featureY - 3}

              L${textX + 15}
              ${featureY - 12}
            "
            fill="none"
            stroke="#ffffff"
            stroke-width="2.5"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          <text
            x="${textX + 30}"
            y="${featureY}"
            text-anchor="start"
            font-family="Arial, Helvetica, sans-serif"
            font-size="${featureFit.fontSize}"
            font-weight="800"
            fill="#ffffff"
            filter="url(#premiumTextShadow)"
          >
            ${escapeSvgText(
              featureLine
            )}
          </text>
        `;

        cursorY +=
          Math.round(
            featureFit.fontSize *
              1.40
          );
      } else {
        textSvg +=
          renderTextLines({
            fit:
              featureFit,

            fill:
              mainTextColor,

            weight:
              800,

            lineHeightMultiplier:
              1.12,

            extraBottom:
              8,
          });
      }
    }
  }

  // =====================================================
  // 14. READABILITY GRADIENT
  //
  // THIS IS NOT A GREY BOX.
  // IT IS A SEAMLESS SIDE GRADIENT LIKE
  // A PREMIUM COMMERCIAL POSTER.
  // =====================================================

  let backdropSvg =
    "";

  if (
    alignment === "right"
  ) {
    const gradientStartX =
      Math.max(
        0,
        regionX - 180
      );

    const gradientWidth =
      1080 -
      gradientStartX;

    backdropSvg = `
      <rect
        x="${gradientStartX}"
        y="0"
        width="${gradientWidth}"
        height="1080"
        fill="url(#rightReadability)"
      />
    `;
  } else if (
    alignment === "center"
  ) {
    backdropSvg = `
      <rect
        x="${Math.max(
          25,
          regionX - 30
        )}"
        y="${Math.max(
          25,
          regionY - 30
        )}"
        width="${Math.min(
          1030,
          regionWidth + 60
        )}"
        height="${Math.min(
          1030,
          regionHeight + 60
        )}"
        rx="34"
        fill="#020817"
        opacity="0.58"
      />
    `;
  } else {
    const gradientWidth =
      Math.min(
        1080,
        regionX +
          regionWidth +
          150
      );

    backdropSvg = `
      <rect
        x="0"
        y="0"
        width="${gradientWidth}"
        height="1080"
        fill="url(#leftReadability)"
      />
    `;
  }

  // =====================================================
  // 15. LOCATION
  // =====================================================

  const locationPlan =
    layoutPlan.location ||
    {};

  const locationX =
    clampPosterNumber(
      locationPlan.x,
      50,
      950,
      regionX
    );

  const locationY =
    clampPosterNumber(
      locationPlan.y,
      60,
      1020,
      990
    );

  const maxLocationWidth =
    Math.max(
      120,
      1030 - locationX
    );

  const locationWidth =
    clampPosterNumber(
      locationPlan.width,
      150,
      maxLocationWidth,
      Math.min(
        400,
        maxLocationWidth
      )
    );

  const locationAlign =
    normalizePosterAlignment(
      locationPlan.align
    );

  let locationTextX =
    locationX;

  let locationAnchor =
    "start";

  if (
    locationAlign === "center"
  ) {
    locationTextX =
      locationX +
      locationWidth / 2;

    locationAnchor =
      "middle";
  } else if (
    locationAlign === "right"
  ) {
    locationTextX =
      locationX +
      locationWidth;

    locationAnchor =
      "end";
  }

  const locationFit =
    fitTextBlock(
      getPosterLocation(
        post
      ),
      {
        maxWidth:
          locationWidth,

        maxLines:
          1,

        startFontSize:
          locationFontSize,

        minFontSize:
          15,

        fontWeight:
          800,
      }
    );

  const locationSvg =
    locationFit.lines.length
      ? `
        <text
          x="${locationTextX}"
          y="${locationY}"
          text-anchor="${locationAnchor}"
          font-family="Arial, Helvetica, sans-serif"
          font-size="${locationFit.fontSize}"
          font-weight="800"
          fill="#ffffff"
          filter="url(#premiumTextShadow)"
        >
          ${escapeSvgText(
            locationFit.lines[0]
          )}
        </text>
      `
      : "";

  // =====================================================
  // 16. FINAL SVG
  // =====================================================

  return `
    <svg
      width="1080"
      height="1080"
      viewBox="0 0 1080 1080"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>

        <linearGradient
          id="leftReadability"
          x1="0%"
          y1="0%"
          x2="100%"
          y2="0%"
        >
          <stop
            offset="0%"
            stop-color="#020817"
            stop-opacity="0.94"
          />

          <stop
            offset="42%"
            stop-color="#061326"
            stop-opacity="0.78"
          />

          <stop
            offset="72%"
            stop-color="#061326"
            stop-opacity="0.34"
          />

          <stop
            offset="100%"
            stop-color="#061326"
            stop-opacity="0"
          />
        </linearGradient>


        <linearGradient
          id="rightReadability"
          x1="100%"
          y1="0%"
          x2="0%"
          y2="0%"
        >
          <stop
            offset="0%"
            stop-color="#020817"
            stop-opacity="0.94"
          />

          <stop
            offset="42%"
            stop-color="#061326"
            stop-opacity="0.78"
          />

          <stop
            offset="72%"
            stop-color="#061326"
            stop-opacity="0.34"
          />

          <stop
            offset="100%"
            stop-color="#061326"
            stop-opacity="0"
          />
        </linearGradient>


        <filter
          id="premiumTextShadow"
        >
          <feDropShadow
            dx="0"
            dy="3"
            stdDeviation="5"
            flood-color="#000000"
            flood-opacity="0.68"
          />
        </filter>

      </defs>

      ${backdropSvg}

      ${textSvg}

      ${locationSvg}

    </svg>
  `;
};

const getPosterOverlaySvg = ({
  post,
  layoutPlan = {},
}) => {
  return createDynamicPosterOverlaySvg({
    post,
    layoutPlan,
  });
};

module.exports = {
  resolveBusinessVisualProfile,
  buildAiPosterBackgroundPrompt,
  getPosterOverlaySvg,
};