const {
  fetchAndSavePerformanceMonth,
  getSavedPerformanceMonth,
} = require(
  "../services/performanceService"
);


// =====================================================
// FETCH GOOGLE PERFORMANCE
// =====================================================

const fetchPerformance = async (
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
            "locationId, year, and month are required. Example: /api/google/performance?locationId=123456789&year=2026&month=6",
        });
    }

    const result =
      await fetchAndSavePerformanceMonth({
        locationId,
        year:
          Number(year),
        month:
          Number(month),
      });

    res.json({
      message:
        "Performance data fetched and saved successfully",

      ...result,
    });
  } catch (error) {
    res
      .status(500)
      .json({
        message:
          "Failed to fetch performance",

        error:
          error.response?.data ||
          error.message,
      });
  }
};


// =====================================================
// GET SAVED PERFORMANCE
// =====================================================

const getSavedPerformance =
  async (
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
              "locationId, year, and month are required. Example: /api/google/saved-performance?locationId=123456789&year=2026&month=6",
          });
      }

      const result =
        await getSavedPerformanceMonth({
          locationId,

          year:
            Number(year),

          month:
            Number(month),
        });

      res.json(
        result
      );
    } catch (error) {
      res
        .status(500)
        .json({
          message:
            "Failed to fetch saved performance",

          error:
            error.message,
        });
    }
  };


module.exports = {
  fetchPerformance,
  getSavedPerformance,
};