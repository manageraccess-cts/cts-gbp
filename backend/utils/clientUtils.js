// =====================================================
// CLIENT INPUT HELPERS
// =====================================================

const normalizeNested = (value) => {
  if (!value) return {};

  if (
    typeof value.toObject ===
    "function"
  ) {
    return value.toObject();
  }

  return value;
};


const normalizeArrayInput = (
  value
) => {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (
    typeof value === "string"
  ) {
    return value
      .split(",")
      .map((item) =>
        item.trim()
      )
      .filter(Boolean);
  }

  return [];
};


// =====================================================
// SERVICE DATE FIELDS
// =====================================================

const buildServiceDateFields = (
  serviceStartedDate
) => {
  if (!serviceStartedDate) {
    return {
      serviceStartedDate:
        null,

      serviceExpiryDate:
        null,

      renewalReminderDate:
        null,

      renewalReminderShown:
        false,
    };
  }

  const startedDate =
    serviceStartedDate
      instanceof Date
      ? new Date(
          serviceStartedDate
        )
      : new Date(
          `${serviceStartedDate}T00:00:00.000+05:30`
        );

  if (
    Number.isNaN(
      startedDate.getTime()
    )
  ) {
    throw new Error(
      "Invalid service started date"
    );
  }

  const expiryDate =
    new Date(startedDate);

  expiryDate.setFullYear(
    expiryDate.getFullYear() +
      1
  );

  const reminderDate =
    new Date(expiryDate);

  reminderDate.setDate(
    reminderDate.getDate() - 5
  );

  return {
    serviceStartedDate:
      startedDate,

    serviceExpiryDate:
      expiryDate,

    renewalReminderDate:
      reminderDate,

    renewalReminderShown:
      false,
  };
};


// =====================================================
// CLIENT SERVICE SETTINGS
// =====================================================

const buildClientServiceFields = (
  body = {},
  existingClient = null
) => {
  const oldServices =
    normalizeNested(
      existingClient?.services
    );

  const oldPostingSettings =
    normalizeNested(
      existingClient
        ?.postingSettings
    );

  const oldBusinessProfile =
    normalizeNested(
      existingClient
        ?.businessProfile
    );

  const inputServices = {
    ...oldServices,
    ...(body.services || {}),
  };

  const gbpOptimization =
    !!inputServices
      .gbpOptimization;

  const services = {
    contactUpdate:
      !!inputServices
        .contactUpdate,

    photoshootUpdate:
      !!inputServices
        .photoshootUpdate,

    gbpOptimization,

    gbpMonthlyPosting:
      gbpOptimization
        ? true
        : !!inputServices
            .gbpMonthlyPosting,

    aiWeeklyPoster:
      gbpOptimization
        ? true
        : !!inputServices
            .aiWeeklyPoster,

    reviewReplyManagement:
      !!inputServices
        .reviewReplyManagement,

    performanceReport:
      inputServices
        .performanceReport ===
      undefined
        ? true
        : !!inputServices
            .performanceReport,
  };

  const inputPostingSettings = {
    ...oldPostingSettings,
    ...(body.postingSettings ||
      {}),
  };

  const postingSettings = {
    autoPostEnabled:
      gbpOptimization
        ? inputPostingSettings
            .autoPostEnabled !==
          false
        : false,

    postFrequency:
      inputPostingSettings
        .postFrequency ||
      "weekly",

    postDay:
      inputPostingSettings
        .postDay ||
      "Monday",

    language:
      inputPostingSettings
        .language ||
      "English",

    tone:
      inputPostingSettings
        .tone ||
      "professional",

    monthlyPostLimit:
      Number(
        inputPostingSettings
          .monthlyPostLimit ||
          4
      ),
  };

  const inputBusinessProfile = {
    ...oldBusinessProfile,
    ...(body.businessProfile ||
      {}),
  };

  const businessProfile = {
    businessNature:
      inputBusinessProfile
        .businessNature ||
      "",

    targetKeywords:
      normalizeArrayInput(
        inputBusinessProfile
          .targetKeywords
      ),

    servicesOffered:
      normalizeArrayInput(
        inputBusinessProfile
          .servicesOffered
      ),

    targetArea:
      inputBusinessProfile
        .targetArea ||
      "",
  };

  return {
    services,
    postingSettings,
    businessProfile,
  };
};


module.exports = {
  normalizeNested,
  normalizeArrayInput,
  buildServiceDateFields,
  buildClientServiceFields,
};