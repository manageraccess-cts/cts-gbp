const CtsClient =
  require("../models/CtsClient");

const SyncHistory =
  require("../models/SyncHistory");

const {
  fetchAndSavePerformanceMonth,
} = require(
  "./performanceService"
);

const {
  fetchAndSaveKeywordMonth,
} = require(
  "./keywordService"
);

const {
  getLastMonths,
} = require(
  "../utils/reportUtils"
);


// =====================================================
// SYNC FULL REPORT FOR ONE CLIENT
// =====================================================

const syncFullReportForClient =
  async ({
    client,
    year,
    month,
  }) => {
    if (
      !client.googleLocationId
    ) {
      throw new Error(
        "Client does not have Google Location ID"
      );
    }

    const performanceResult =
      await fetchAndSavePerformanceMonth({
        locationId:
          client.googleLocationId,

        year,
        month,
      });

    let keywordResult =
      null;

    try {
      const monthList =
        getLastMonths(
          Number(year),
          Number(month),
          6
        );

      let totalSavedKeywords =
        0;

      for (
        const monthItem
        of monthList
      ) {
        const saved =
          await fetchAndSaveKeywordMonth({
            locationId:
              client.googleLocationId,

            year:
              monthItem.year,

            month:
              monthItem.month,
          });

        totalSavedKeywords +=
          saved.length;
      }

      keywordResult = {
        success: true,
        totalSavedKeywords,
      };
    } catch (
    keywordError
    ) {
      keywordResult = {
        success: false,

        error:
          keywordError.response
            ?.data ||
          keywordError.message,
      };
    }

    return {
      clientId:
        client.clientId,

      businessName:
        client.businessName,

      googleLocationId:
        client.googleLocationId,

      performanceResult,

      keywordResult,
    };
  };


// =====================================================
// SYNC ALL MAPPED CLIENTS
// =====================================================

const syncAllMappedClients =
  async ({
    year,
    month,
    syncType = "manual",
    triggeredBy = "admin",
  }) => {
    const startedAt =
      new Date();

    const syncLog =
      await SyncHistory.create({
        syncType,

        status:
          "running",

        year,

        month,

        startedAt,

        triggeredBy,
      });

    try {
      const now =
  new Date();


const mappedClients =
  await CtsClient.find({
    clientStatus:
      "active",

    serviceStatus:
      "active",

    apiConnected:
      true,

    googleLocationId: {
      $exists:
        true,

      $nin: [
        "",
        null,
      ],
    },

    $or: [
      {
        serviceExpiryDate:
          null,
      },

      {
        serviceExpiryDate: {
          $exists:
            false,
        },
      },

      {
        serviceExpiryDate: {
          $gte:
            now,
        },
      },
    ],
  });

      const results = [];

      console.log(
        `SYNC STARTED: ${mappedClients.length} mapped clients, ${month}-${year}`
      );

      for (
        const client
        of mappedClients
      ) {
        try {
          console.log(
            `Syncing: ${client.clientId} - ${client.businessName}`
          );

          const result =
            await syncFullReportForClient({
              client,
              year,
              month,
            });


          const fullSyncSuccess =
            result.keywordResult
              ?.success !== false;


          results.push({
            success:
              fullSyncSuccess,

            ...result,

            error:
              fullSyncSuccess
                ? undefined
                : result
                  .keywordResult
                  ?.error,
          });


          if (fullSyncSuccess) {

            console.log(
              `Synced successfully: ${client.clientId}`
            );

          } else {

            console.log(
              `Performance synced but keyword sync failed: ${client.clientId}`
            );
          }
        } catch (error) {
          results.push({
            success: false,

            clientId:
              client.clientId,

            businessName:
              client.businessName,

            googleLocationId:
              client.googleLocationId ||
              "",

            error:
              error.response?.data ||
              error.message,
          });

          console.log(
            `Sync failed: ${client.clientId}`,
            error.message
          );
        }
      }

      const endedAt =
        new Date();

      const durationSeconds =
        Math.round(
          (
            endedAt -
            startedAt
          ) / 1000
        );

      const successCount =
        results.filter(
          (item) =>
            item.success
        ).length;

      const failedCount =
        results.filter(
          (item) =>
            !item.success
        ).length;

      await SyncHistory
        .findByIdAndUpdate(
          syncLog._id,
          {
            status:
              "completed",

            totalClients:
              mappedClients.length,

            successCount,

            failedCount,

            endedAt,

            durationSeconds,

            results,
          }
        );

      console.log(
        "SYNC COMPLETED"
      );

      return {
        syncHistoryId:
          syncLog._id,

        year,

        month,

        syncType,

        totalClients:
          mappedClients.length,

        successCount,

        failedCount,

        durationSeconds,

        results,
      };
    } catch (error) {
      const endedAt =
        new Date();

      const durationSeconds =
        Math.round(
          (
            endedAt -
            startedAt
          ) / 1000
        );

      await SyncHistory
        .findByIdAndUpdate(
          syncLog._id,
          {
            status:
              "failed",

            endedAt,

            durationSeconds,

            error:
              error.response?.data
                ? JSON.stringify(
                  error.response
                    .data
                )
                : error.message,
          }
        );

      throw error;
    }
  };


module.exports = {
  syncFullReportForClient,
  syncAllMappedClients,
};