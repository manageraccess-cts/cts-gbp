const cron =
  require("node-cron");

const {
  syncAllMappedClients,
} = require(
  "../services/syncService"
);

const {
  getCurrentIndiaMonth,
} = require(
  "../utils/reportUtils"
);


// =====================================================
// AUTOMATIC REPORT SYNC
// Monday + Thursday at 9:00 AM IST
// =====================================================

const startReportSyncJob =
  () => {

    cron.schedule(
      "0 9 * * 1,4",

      async () => {
        try {

          const {
            year,
            month,
          } =
            getCurrentIndiaMonth();


          console.log(
            "SCHEDULED AUTO SYNC STARTED"
          );


          await syncAllMappedClients({
            year,
            month,

            syncType:
              "scheduled-auto",

            triggeredBy:
              "system-cron",
          });


          console.log(
            "SCHEDULED AUTO SYNC FINISHED"
          );

        } catch (error) {

          console.log(
            "SCHEDULED AUTO SYNC FAILED:",
            error.message
          );
        }
      },

      {
        timezone:
          "Asia/Kolkata",
      }
    );


    console.log(
      "Report sync scheduler active: Monday and Thursday at 9:00 AM IST"
    );
  };


module.exports =
  startReportSyncJob;