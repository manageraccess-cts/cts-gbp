const cron =
  require("node-cron");

const {
  runTodayReviewAutomation,
} = require(
  "../services/reviewAutomationService"
);


// =====================================================
// REVIEW REPLY AUTOMATION JOB
// =====================================================

const startReviewAutomationJob =
  () => {

    console.log(
      "Review automation job scheduled: every day at 10:00 AM IST"
    );


    cron.schedule(
      "0 10 * * *",

      async () => {

        console.log(
          "=============================================="
        );

        console.log(
          "SCHEDULED REVIEW AUTOMATION STARTED"
        );


        try {

          const result =
            await runTodayReviewAutomation();


          console.log(
            "SCHEDULED REVIEW AUTOMATION COMPLETED",
            {
              day:
                result.day,

              clients:
                result.sync
                  ?.totalClients ||
                0,

              reviewsFetched:
                result.sync
                  ?.totals
                  ?.reviewsFetched ||
                0,

              generated:
                result.generation
                  ?.generatedCount ||
                0,

              posted:
                result.posting
                  ?.postedCount ||
                0,

              failed:
                (
                  result.sync
                    ?.failedCount ||
                  0
                ) +
                (
                  result.generation
                    ?.failedCount ||
                  0
                ) +
                (
                  result.posting
                    ?.failedCount ||
                  0
                ),
            }
          );

        } catch (error) {

          console.log(
            "SCHEDULED REVIEW AUTOMATION FAILED:",
            error.response?.data ||
              error.message
          );
        }


        console.log(
          "=============================================="
        );
      },

      {
        timezone:
          "Asia/Kolkata",
      }
    );
  };


module.exports =
  startReviewAutomationJob;