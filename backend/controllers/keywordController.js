const CtsClient =
  require(
    "../models/CtsClient"
  );

const {
  fetchAndSaveKeywordMonth,
  buildKeywordReport,
} = require(
  "../services/keywordService"
);

const {
  getLastMonths,
  normalizeLocationId,
} = require(
  "../utils/reportUtils"
);


// =====================================================
// CHECK CLIENT BUSINESS ACCESS
// =====================================================

const hasClientAccess = (
  user,
  clientId
) => {
  // Admin or other non-client roles
  // are not restricted by clientId.
  if (
    user.role !== "client"
  ) {
    return true;
  }

  const allowedClientIds = [
    user.clientId,

    ...(
      Array.isArray(
        user.clientIds
      )
        ? user.clientIds
        : []
    ),
  ]
    .filter(Boolean)
    .map(String);

  return allowedClientIds.includes(
    String(clientId)
  );
};


// =====================================================
// FETCH ONE MONTH KEYWORDS
// =====================================================

const fetchKeywords = async (
  req,
  res
) => {
  try {
    const {
      locationId,
      year,
      month,
    } = req.query;

    if (
      !locationId ||
      !year ||
      !month
    ) {
      return res
        .status(400)
        .json({
          message:
            "locationId, year, and month are required. Example: /api/google/keywords?locationId=123456789&year=2026&month=6",
        });
    }

    const keywords =
      await fetchAndSaveKeywordMonth({
        locationId,

        year:
          Number(year),

        month:
          Number(month),
      });

    res.json({
      message:
        "Keyword impressions fetched and saved successfully",

      locationId:
        normalizeLocationId(
          locationId
        ),

      year:
        Number(year),

      month:
        Number(month),

      savedKeywords:
        keywords.length,

      topKeywords:
        keywords.slice(
          0,
          10
        ),
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message:
          "Failed to fetch keyword impressions",

        error:
          error.response?.data ||
          error.message,
      });
  }
};


// =====================================================
// FETCH KEYWORD TREND
// =====================================================

const fetchKeywordTrend =
  async (
    req,
    res
  ) => {
    try {
      const {
        locationId,
        year,
        month,
        months = 6,
      } = req.query;

      if (
        !locationId ||
        !year ||
        !month
      ) {
        return res
          .status(400)
          .json({
            message:
              "locationId, year, and month are required. Example: /api/google/keywords-trend?locationId=123456789&year=2026&month=6&months=6",
          });
      }

      const monthList =
        getLastMonths(
          Number(year),
          Number(month),
          Number(months)
        );

      let totalSavedKeywords =
        0;

      for (
        const monthItem
        of monthList
      ) {
        const saved =
          await fetchAndSaveKeywordMonth({
            locationId,

            year:
              monthItem.year,

            month:
              monthItem.month,
          });

        totalSavedKeywords +=
          saved.length;
      }

      const keywordReport =
        await buildKeywordReport(
          normalizeLocationId(
            locationId
          ),
          Number(year),
          Number(month)
        );

      res.json({
        message:
          "Keyword trend fetched and saved successfully",

        locationId:
          normalizeLocationId(
            locationId
          ),

        year:
          Number(year),

        month:
          Number(month),

        months:
          Number(months),

        totalSavedKeywords,

        ...keywordReport,
      });
    } catch (error) {
      res
        .status(500)
        .json({
          message:
            "Failed to fetch keyword trend",

          error:
            error.response?.data ||
            error.message,
        });
    }
  };


// =====================================================
// GET CLIENT KEYWORD REPORT
// =====================================================

const getClientKeywords =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const {
        year,
        month,
      } = req.query;


      // ===============================================
      // MULTI-BUSINESS CLIENT ACCESS CHECK
      // ===============================================

      if (
        !hasClientAccess(
          req.user,
          clientId
        )
      ) {
        return res
          .status(403)
          .json({
            message:
              "You are not allowed to view this keyword report",
          });
      }


      if (
        !year ||
        !month
      ) {
        return res
          .status(400)
          .json({
            message:
              "year and month are required. Example: /api/cts/clients/CTS-GBP-0001/keywords?year=2026&month=6",
          });
      }


      const client =
        await CtsClient
          .findOne({
            clientId,
          });


      if (!client) {
        return res
          .status(404)
          .json({
            message:
              "CTS client not found",
          });
      }


      if (
        !client.apiConnected ||
        !client.googleLocationId
      ) {
        return res
          .status(400)
          .json({
            message:
              "Google location is not mapped for this client yet",
          });
      }


      const keywordReport =
        await buildKeywordReport(
          client.googleLocationId,
          Number(year),
          Number(month)
        );


      res.json({
        client,

        year:
          Number(year),

        month:
          Number(month),

        ...keywordReport,
      });
    } catch (error) {
      res
        .status(500)
        .json({
          message:
            "Failed to load keyword report",

          error:
            error.message,
        });
    }
  };


module.exports = {
  fetchKeywords,
  fetchKeywordTrend,
  getClientKeywords,
};