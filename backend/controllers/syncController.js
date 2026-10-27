const SyncHistory =
  require(
    "../models/SyncHistory"
  );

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
// MANUAL SYNC ALL
// =====================================================

const syncAllNow = async (
  req,
  res
) => {
  try {
    const currentMonth =
      getCurrentIndiaMonth();

    const year =
      Number(
        req.body.year ||
        currentMonth.year
      );

    const month =
      Number(
        req.body.month ||
        currentMonth.month
      );

    const result =
      await syncAllMappedClients({
        year,
        month,

        syncType:
          "manual",

        triggeredBy:
          req.user.phone ||
          "admin",
      });

    res.json({
      message:
        "All mapped clients synced successfully",

      ...result,
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to sync all clients",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


// =====================================================
// GET SYNC HISTORY
// Lightweight list only.
// Full client-wise results are loaded separately by ID.
// =====================================================

const getSyncHistory =
  async (
    req,
    res
  ) => {
    try {
      const logs =
        await SyncHistory
          .find()
          .select(
            "-results"
          )
          .sort({
            _id: -1,
          })
          .limit(50)
          .lean();

      res.json({
        count:
          logs.length,

        logs,
      });
    } catch (error) {
      console.error(
        "SYNC HISTORY LIST ERROR:",
        error
      );

      res.status(500).json({
        message:
          "Failed to fetch sync history",

        error:
          error.message,
      });
    }
  };


// =====================================================
// GET ONE SYNC HISTORY
// =====================================================

const getSyncHistoryById =
  async (
    req,
    res
  ) => {
    try {
      const log =
        await SyncHistory
          .findById(
            req.params.id
          )
          .lean();

      if (!log) {
        return res
          .status(404)
          .json({
            message:
              "Sync history not found",
          });
      }

      res.json({
        log,
      });
    } catch (error) {
      res.status(500).json({
        message:
          "Failed to fetch sync history details",

        error:
          error.message,
      });
    }
  };


module.exports = {
  syncAllNow,
  getSyncHistory,
  getSyncHistoryById,
};