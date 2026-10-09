const POSTER_STYLE_PLAN = [
  // =====================================================
  // CREATIVE 1
  // PRIMARY OFFERING HERO
  // =====================================================
  {
    variantId: "primary_offering_hero",

    weekLabel: "Creative 1 of 8",

    designFamily: "Primary Offering Hero",

    visualCategory: "primary_business_offering",

    backgroundScene:
      "Create a strong hero visual centered on the main product, service, space, experience, or offering of this exact business.",

    imagePromptGuide: `
Analyze the exact business first.

Create a premium hero visual showing the PRIMARY thing this business actually offers.

Examples:
- accommodation → room, property, stay experience
- restaurant → signature dish or dining experience
- salon → grooming or beauty service
- repair → relevant repair/service activity
- retail → actual product category
- professional service → real profession-related environment or activity

The visual must immediately make sense for this exact business.

Do not choose a poster layout here.
Focus only on creating the strongest business-specific hero image.
`,
  },

  // =====================================================
  // CREATIVE 2
  // CUSTOMER EXPERIENCE
  // =====================================================
  {
    variantId: "customer_experience",

    weekLabel: "Creative 2 of 8",

    designFamily: "Customer Experience",

    visualCategory: "customer_lifestyle_experience",

    backgroundScene:
      "Show how a real customer, resident, guest, client, buyer, or user naturally experiences this business.",

    imagePromptGuide: `
Analyze who normally uses this business.

Create a realistic customer-experience or lifestyle scene.

Examples:
- PG / co-living → resident studying, dining, relaxing, or using facilities
- restaurant → customers dining naturally
- salon → customer receiving an actual grooming or beauty service
- fitness → customer exercising
- retail → customer interacting with relevant products
- service business → customer receiving the real service

The people, environment, activity, and objects must match the actual business.

Do not choose or force any final text layout.
Create the strongest natural lifestyle composition first.
`,
  },

  // =====================================================
  // CREATIVE 3
  // BUSINESS ENVIRONMENT
  // =====================================================
  {
    variantId: "business_environment",

    weekLabel: "Creative 3 of 8",

    designFamily: "Business Environment",

    visualCategory: "business_place_environment",

    backgroundScene:
      "Focus on the real physical environment, premises, interior, facility, showroom, property, studio, service centre, or setting associated with this business.",

    imagePromptGuide: `
Analyze the physical environment associated with this exact business.

Create a premium environment-led image.

Examples:
- accommodation → bedroom, lounge, reception, dining space, corridor
- restaurant → dining interior, food counter, kitchen environment
- salon → salon interior or treatment environment
- gym → workout floor
- retail → showroom or store
- repair → workshop or service centre
- professional service → actual professional environment when relevant

The setting itself should communicate the business category.

Do not design the image around a predefined overlay position.
`,
  },

  // =====================================================
  // CREATIVE 4
  // SERVICE / OFFERING IN ACTION
  // =====================================================
  {
    variantId: "service_in_action",

    weekLabel: "Creative 4 of 8",

    designFamily: "Service In Action",

    visualCategory: "service_action_process",

    backgroundScene:
      "Show the actual service, offering, facility, preparation, activity, or business process in action.",

    imagePromptGuide: `
Show this exact business IN ACTION.

First understand what the business genuinely does.

Then depict a realistic activity connected to that offering.

Examples:
- accommodation → housekeeping, resident using facilities, dining, room preparation
- restaurant → chef preparing or serving food
- salon → haircut, grooming, facial, styling, beauty care
- repair → technician repairing the relevant item
- car detailing → washing, polishing, detailing
- fitness → active workout or training
- retail → product demonstration or customer interaction

Do not invent a service.

Do not force the subject to the left, right, center, top, or bottom because of a template.

Create the most natural professional advertising composition.
`,
  },

  // =====================================================
  // CREATIVE 5
  // FEATURE / DETAIL FOCUS
  // =====================================================
  {
    variantId: "feature_detail_focus",

    weekLabel: "Creative 5 of 8",

    designFamily: "Feature Detail Focus",

    visualCategory: "business_feature_detail",

    backgroundScene:
      "Create a premium close-up or focused visual highlighting one meaningful real feature, amenity, product detail, service detail, material, or facility.",

    imagePromptGuide: `
Choose one meaningful REAL detail from this exact business.

Create a close-up or focused advertising visual.

Examples:
- PG → bed setup, wardrobe, study desk, storage, dining detail
- restaurant → food detail, texture, plating
- salon → haircut detail, grooming tools, facial care, beauty station
- retail → product close-up
- repair → tools, technical work, device detail
- interiors → material, finish, furniture texture
- fitness → equipment or training detail

The detail must be recognizable and relevant.

Do not choose the final poster layout here.
`,
  },

  // =====================================================
  // CREATIVE 6
  // MULTI-FEATURE SHOWCASE
  // =====================================================
  {
    variantId: "multi_feature_showcase",

    weekLabel: "Creative 6 of 8",

    designFamily: "Multi Feature Showcase",

    visualCategory: "multi_feature_business_showcase",

    backgroundScene:
      "Create a visually balanced scene that communicates several real features, services, facilities, products, or experiences of this exact business.",

    imagePromptGuide: `
Analyze the actual services, amenities, products, or features of this business.

Create one coherent premium commercial scene that communicates multiple genuine features.

Do NOT create a cheap random collage.

Examples:
- accommodation → room plus study or common-area context
- restaurant → several signature dishes presented cohesively
- salon → multiple relevant grooming/beauty elements within one real environment
- service company → several related service cues
- retail → multiple products from the actual product category

Only use supported business information.

The image itself should remain professionally unified and natural.
`,
  },

  // =====================================================
  // CREATIVE 7
  // PREMIUM CINEMATIC
  // =====================================================
  {
    variantId: "premium_cinematic",

    weekLabel: "Creative 7 of 8",

    designFamily: "Premium Cinematic",

    visualCategory: "cinematic_business_hero",

    backgroundScene:
      "Create a high-end cinematic advertising visual of the actual business offering using premium lighting, depth, composition, and realistic commercial photography.",

    imagePromptGuide: `
Create a cinematic advertisement for THIS exact business.

The subject must remain completely category-accurate.

Use:
- premium commercial lighting
- realistic depth
- strong framing
- natural shadows
- high-end advertising photography
- category-appropriate environment
- polished but believable styling

Do not change the business category just to make the image cinematic.

A PG must still look like accommodation.
A salon must still look like grooming or beauty care.
A restaurant must still look like food or dining.
A car business must still look automotive.

Do not choose the final overlay layout yet.
`,
  },

  // =====================================================
  // CREATIVE 8
  // LOCAL / REAL-WORLD CONTEXT
  // =====================================================
  {
    variantId: "local_context",

    weekLabel: "Creative 8 of 8",

    designFamily: "Local Context",

    visualCategory: "local_real_world_context",

    backgroundScene:
      "Create a realistic contextual scene showing the actual business offering in a believable local Indian environment relevant to its customers and category.",

    imagePromptGuide: `
Analyze:
- business category
- business nature
- target audience
- location
- target area

Create a realistic local-context visual.

The location should influence the atmosphere naturally,
but do not fabricate landmarks or exact buildings.

Examples:
- accommodation → believable urban residential/co-living environment
- restaurant → realistic local dining experience
- salon → neighborhood salon/grooming experience
- retail → realistic local shopping environment
- professional service → appropriate local professional setting

The business offering must remain the primary subject.

Do not choose the final poster template during this stage.
`,
  },
];

module.exports = {
  POSTER_STYLE_PLAN,
};