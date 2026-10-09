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


const startReportSyncJob =
  () => {
    cron.schedule(
      "0 9 * * 1",

      async () => {
        try {
          const {
            year,
            month,
          } =
            getCurrentIndiaMonth();

          console.log(
            "WEEKLY AUTO SYNC STARTED"
          );

          await syncAllMappedClients({
            year,
            month,

            syncType:
              "weekly-auto",

            triggeredBy:
              "system-cron",
          });

          console.log(
            "WEEKLY AUTO SYNC FINISHED"
          );
        } catch (error) {
          console.log(
            "WEEKLY AUTO SYNC FAILED:",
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
  startReportSyncJob;