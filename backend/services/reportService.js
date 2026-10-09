const CtsClient =
  require("../models/CtsClient");

const DailyPerformance =
  require("../models/DailyPerformance");

const {
  calculateSummary,
} = require(
  "../utils/reportUtils"
);

const {
  buildKeywordReport,
} = require(
  "./keywordService"
);


// =====================================================
// GET CLIENT
// =====================================================

const getReportClient =
  async (clientId) => {
    return CtsClient.findOne({
      clientId,
    });
  };


// =====================================================
// GET SAVED PERFORMANCE FOR ONE MONTH
// =====================================================

const getReportPerformance =
  async ({
    googleLocationId,
    year,
    month,
  }) => {
    return DailyPerformance
      .find({
        googleLocationId,

        year:
          Number(year),

        month:
          Number(month),
      })
      .sort({
        date: 1,
      });
  };


// =====================================================
// BUILD DASHBOARD DATA
// =====================================================

const getClientDashboardData =
  async ({
    client,
    year,
    month,
  }) => {
    const dailyData =
      await getReportPerformance({
        googleLocationId:
          client.googleLocationId,

        year,
        month,
      });

    const summary =
      calculateSummary(
        dailyData
      );

    const keywordReport =
      await buildKeywordReport(
        client.googleLocationId,
        Number(year),
        Number(month)
      );

    return {
      summary,
      dailyData,

      topKeywords:
        keywordReport.topKeywords,

      keywordTrend:
        keywordReport.keywordTrend,
    };
  };


module.exports = {
  getReportClient,
  getReportPerformance,
  getClientDashboardData,
};