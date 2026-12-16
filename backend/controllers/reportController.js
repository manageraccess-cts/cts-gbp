const {
  getReportClient,
  getReportPerformance,
  getClientDashboardData,
} = require(
  "../services/reportService"
);

const {
  calculateSummary,
} = require(
  "../utils/reportUtils"
);

const {
  buildClientDashboardHtml,
} = require(
  "../services/dashboardHtmlService"
);

const {
  generateClientPdfReport,
} = require(
  "../services/pdfReportService"
);

const GeneratedPost =
  require(
    "../models/GeneratedPost"
  );

const GoogleReview =
  require(
    "../models/GoogleReview"
  );

// =====================================================
// CHECK CLIENT BUSINESS ACCESS
// =====================================================

const hasClientAccess = (
  user,
  clientId
) => {
  // Admin / non-client users can access any business.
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
// CLIENT DASHBOARD API
// =====================================================

const getClientDashboard =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;


      // ===============================================
      // CLIENT ACCESS SECURITY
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
              "You are not allowed to view this client dashboard",
          });
      }


      const {
        year,
        month,
      } = req.query;


      if (
        !year ||
        !month
      ) {
        return res
          .status(400)
          .json({
            message:
              "year and month are required. Example: /api/cts/clients/CTS-GBP-0001/dashboard?year=2026&month=6",
          });
      }


      const client =
        await getReportClient(
          clientId
        );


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

            client,
          });
      }


      const dashboardData =
        await getClientDashboardData({
          client,

          year:
            Number(year),

          month:
            Number(month),
        });


      res.json({
        client,

        year:
          Number(year),

        month:
          Number(month),

        summary:
          dashboardData.summary,

        dailyData:
          dashboardData.dailyData,

        topKeywords:
          dashboardData.topKeywords,

        keywordTrend:
          dashboardData.keywordTrend,
      });
    } catch (error) {
      res
        .status(500)
        .json({
          message:
            "Failed to load client dashboard",

          error:
            error.message,
        });
    }
  };


// =====================================================
// SIMPLE HTML CLIENT DASHBOARD
// =====================================================

const getClientDashboardHtml =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;


      // ===============================================
      // CLIENT ACCESS SECURITY
      // ===============================================

      if (
        !hasClientAccess(
          req.user,
          clientId
        )
      ) {
        return res
          .status(403)
          .send(`
            <h2>Access denied</h2>

            <p>
              You are not allowed to view this client dashboard.
            </p>
          `);
      }


      const {
        year = "2026",
        month = "6",
      } = req.query;


      const client =
        await getReportClient(
          clientId
        );


      if (!client) {
        return res
          .status(404)
          .send(
            "<h2>Client not found</h2>"
          );
      }


      if (
        !client.apiConnected ||
        !client.googleLocationId
      ) {
        return res
          .status(400)
          .send(`
            <h2>
              ${client.businessName}
            </h2>

            <p>
              Google location is not mapped yet.
            </p>
          `);
      }


      const dailyData =
        await getReportPerformance({
          googleLocationId:
            client.googleLocationId,

          year:
            Number(year),

          month:
            Number(month),
        });


      const summary =
        calculateSummary(
          dailyData
        );


      if (
        dailyData.length ===
        0
      ) {
        return res
          .status(404)
          .send(`
            <h2>
              ${client.businessName}
            </h2>

            <p>
              No saved performance data found for ${month}-${year}.
            </p>
          `);
      }


      const html =
        buildClientDashboardHtml({
          client,
          dailyData,
          summary,
          year,
          month,
        });


      res.send(
        html
      );
    } catch (error) {
      res
        .status(500)
        .send(
          `<h2>Dashboard error</h2><pre>${error.message}</pre>`
        );
    }
  };


// =====================================================
// DOWNLOAD CLIENT PDF REPORT
// =====================================================

const downloadClientPdfReport =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;


      // ===============================================
      // CLIENT ACCESS SECURITY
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
              "You are not allowed to download this report",
          });
      }


      const {
        year,
        month,
      } = req.query;


      if (
        !year ||
        !month
      ) {
        return res
          .status(400)
          .json({
            message:
              "year and month are required. Example: /api/cts/clients/CTS-GBP-0001/report-pdf?year=2026&month=6",
          });
      }


      const client =
        await getReportClient(
          clientId
        );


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


      const dashboardData =
        await getClientDashboardData({
          client,

          year:
            Number(year),

          month:
            Number(month),
        });

        // ===============================================
// WORK COMPLETED THIS MONTH
// ===============================================

const selectedYear =
  Number(year);

const selectedMonth =
  Number(month);


const monthText =
  String(
    selectedMonth
  ).padStart(
    2,
    "0"
  );


const nextMonth =
  selectedMonth === 12
    ? 1
    : selectedMonth + 1;


const nextYear =
  selectedMonth === 12
    ? selectedYear + 1
    : selectedYear;


const nextMonthText =
  String(
    nextMonth
  ).padStart(
    2,
    "0"
  );


const monthStart =
  new Date(
    `${selectedYear}-${monthText}-01T00:00:00.000+05:30`
  );


const nextMonthStart =
  new Date(
    `${nextYear}-${nextMonthText}-01T00:00:00.000+05:30`
  );


const [
  postsPublished,
  reviewsReplied,
] =
  await Promise.all([

    GeneratedPost.countDocuments({
      clientId:
        client.clientId,

      "googlePost.postedAt": {
        $gte:
          monthStart,

        $lt:
          nextMonthStart,
      },

      "googlePost.postName": {
        $exists:
          true,

        $nin: [
          "",
          null,
        ],
      },
    }),


    GoogleReview.countDocuments({
      clientId:
        client.clientId,

      "aiReply.status":
        "posted",

      "aiReply.postedAt": {
        $gte:
          monthStart,

        $lt:
          nextMonthStart,
      },
    }),

  ]);


const workSummary = {
  postsPublished,

  reviewsReplied,

  totalWorkDone:
    postsPublished +
    reviewsReplied,
};


      if (
        dashboardData
          .dailyData
          .length === 0
      ) {
        return res
          .status(404)
          .json({
            message:
              "No saved performance data found for this month",
          });
      }


      generateClientPdfReport({
        res,

        client,

        dailyData:
          dashboardData.dailyData,

        summary:
          dashboardData.summary,

        topKeywords:
          dashboardData.topKeywords ||
          [],

        workSummary,

        year:
          Number(year),

        month:
          Number(month),
      });
    } catch (error) {
      console.error(
        "PDF REPORT ERROR:",
        error
      );

      if (
        !res.headersSent
      ) {
        return res
          .status(500)
          .json({
            message:
              "Failed to generate PDF report",

            error:
              error.message,
          });
      }

      res.end();
    }
  };


module.exports = {
  getClientDashboard,
  getClientDashboardHtml,
  downloadClientPdfReport,
};