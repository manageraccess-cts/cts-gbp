const cron = require("node-cron");

const {
  runTodayPosterAutomation,
} = require(
  "../services/posterAutomationService"
);


// =====================================================
// AI WEEKLY POSTER AUTOMATION JOB
// =====================================================

const startPosterAutomationJob = () => {

  // ===================================================
  // SAFETY SWITCH
  //
  // false = job will NOT run
  // true  = automatic GBP posting enabled
  // ===================================================

  const enabled =
    String(
      process.env
        .AI_POSTER_AUTOMATION_ENABLED ||
      "false"
    ).toLowerCase() ===
    "true";


  if (!enabled) {
    console.log(
      "AI poster automation job is DISABLED"
    );

    return;
  }


  console.log(
    "AI poster automation job scheduled: every day at 11:00 AM IST"
  );


  cron.schedule(
    "0 11 * * *",

    async () => {

      console.log(
        "=============================================="
      );

      console.log(
        "SCHEDULED AI POSTER AUTOMATION STARTED"
      );


      try {

        const result =
          await runTodayPosterAutomation({
            publish: true,
          });


        console.log(
          "SCHEDULED AI POSTER AUTOMATION COMPLETED",
          {
            day:
              result.schedule
                ?.dayName ||
              "",

            scheduledClients:
              result
                .scheduledClients ||
              0,

            processedClients:
              result
                .processedClients ||
              0,

            published:
              result
                .publishedCount ||
              0,

            alreadyCompleted:
              result
                .alreadyCompletedCount ||
              0,

            skipped:
              result
                .skippedCount ||
              0,

            reviewRequired:
              result
                .reviewRequiredCount ||
              0,

            failed:
              result
                .failedCount ||
              0,
          }
        );

      } catch (error) {

        console.log(
          "SCHEDULED AI POSTER AUTOMATION FAILED:",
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
  startPosterAutomationJob;