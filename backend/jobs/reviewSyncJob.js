const cron =
  require("node-cron");

const {
  syncAllReviewManagementClients,
} = require(
  "../services/googleReviewService"
);


const startReviewSyncJob =
  () => {
    cron.schedule(
      "15 9,13,17,21 * * *",

      async () => {
        try {
          console.log(
            "AUTOMATIC GOOGLE REVIEW SYNC STARTED"
          );

          const result =
            await syncAllReviewManagementClients();

          console.log(
            "AUTOMATIC GOOGLE REVIEW SYNC FINISHED",
            {
              totalClients:
                result.totalClients,

              successCount:
                result.successCount,

              failedCount:
                result.failedCount,

              reviewsFetched:
                result.totals
                  .reviewsFetched,

              unrepliedReviews:
                result.totals
                  .unrepliedReviews,
            }
          );
        } catch (error) {
          console.log(
            "AUTOMATIC GOOGLE REVIEW SYNC FAILED:",
            error.response?.data ||
              error.message
          );
        }
      },

      {
        timezone:
          "Asia/Kolkata",
      }
    );
  };


module.exports =
  startReviewSyncJob;