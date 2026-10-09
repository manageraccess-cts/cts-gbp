const DailyPerformance =
  require(
    "../models/DailyPerformance"
  );

const {
  googleApiAgent,
  getConnectedOAuthClient,
} = require(
  "../config/googleClient"
);

const {
  calculateSummary,
  normalizeLocationId,
} = require(
  "../utils/reportUtils"
);


// =====================================================
// FETCH + SAVE GOOGLE PERFORMANCE
// =====================================================

const fetchAndSavePerformanceMonth =
  async ({
    locationId,
    year,
    month,
  }) => {
    const cleanLocationId =
      normalizeLocationId(
        locationId
      );

    const startYear =
      Number(year);

    const startMonth =
      Number(month);

    const startDay = 1;

    const lastDay =
      new Date(
        startYear,
        startMonth,
        0
      ).getDate();

    const metrics = [
      "BUSINESS_IMPRESSIONS_DESKTOP_SEARCH",
      "BUSINESS_IMPRESSIONS_MOBILE_SEARCH",
      "BUSINESS_IMPRESSIONS_DESKTOP_MAPS",
      "BUSINESS_IMPRESSIONS_MOBILE_MAPS",
      "CALL_CLICKS",
      "WEBSITE_CLICKS",
      "BUSINESS_DIRECTION_REQUESTS",
    ];

    const params =
      new URLSearchParams();

    metrics.forEach(
      (metric) => {
        params.append(
          "dailyMetrics",
          metric
        );
      }
    );

    params.append(
      "dailyRange.start_date.year",
      String(startYear)
    );

    params.append(
      "dailyRange.start_date.month",
      String(startMonth)
    );

    params.append(
      "dailyRange.start_date.day",
      String(startDay)
    );

    params.append(
      "dailyRange.end_date.year",
      String(startYear)
    );

    params.append(
      "dailyRange.end_date.month",
      String(startMonth)
    );

    params.append(
      "dailyRange.end_date.day",
      String(lastDay)
    );

    const url =
      `https://businessprofileperformance.googleapis.com/v1/locations/${cleanLocationId}:fetchMultiDailyMetricsTimeSeries?${params.toString()}`;

    const oauth2Client =
      await getConnectedOAuthClient();

    const response =
      await oauth2Client.request({
        url,
        method: "GET",
        agent:
          googleApiAgent,
      });

    const rawData =
      response.data;

    const metricData = {};

    const timeSeriesList =
      rawData
        .multiDailyMetricTimeSeries
        ?.[0]
        ?.dailyMetricTimeSeries ||
      [];

    timeSeriesList.forEach(
      (item) => {
        const metricName =
          item.dailyMetric;

        metricData[
          metricName
        ] = {};

        const datedValues =
          item.timeSeries
            ?.datedValues ||
          [];

        datedValues.forEach(
          (entry) => {
            const date =
              entry.date;

            const dateKey =
              `${date.year}-${String(
                date.month
              ).padStart(
                2,
                "0"
              )}-${String(
                date.day
              ).padStart(
                2,
                "0"
              )}`;

            metricData[
              metricName
            ][dateKey] =
              Number(
                entry.value ||
                0
              );
          }
        );
      }
    );

    const dailyData = [];

    for (
      let day = 1;
      day <= lastDay;
      day++
    ) {
      const dateKey =
        `${startYear}-${String(
          startMonth
        ).padStart(
          2,
          "0"
        )}-${String(
          day
        ).padStart(
          2,
          "0"
        )}`;

      const desktopSearch =
        metricData
          .BUSINESS_IMPRESSIONS_DESKTOP_SEARCH
          ?.[dateKey] ||
        0;

      const mobileSearch =
        metricData
          .BUSINESS_IMPRESSIONS_MOBILE_SEARCH
          ?.[dateKey] ||
        0;

      const desktopMaps =
        metricData
          .BUSINESS_IMPRESSIONS_DESKTOP_MAPS
          ?.[dateKey] ||
        0;

      const mobileMaps =
        metricData
          .BUSINESS_IMPRESSIONS_MOBILE_MAPS
          ?.[dateKey] ||
        0;

      const callClicks =
        metricData
          .CALL_CLICKS
          ?.[dateKey] ||
        0;

      const websiteClicks =
        metricData
          .WEBSITE_CLICKS
          ?.[dateKey] ||
        0;

      const directionRequests =
        metricData
          .BUSINESS_DIRECTION_REQUESTS
          ?.[dateKey] ||
        0;

      const searchViews =
        desktopSearch +
        mobileSearch;

      const mapsViews =
        desktopMaps +
        mobileMaps;

      const totalViews =
        searchViews +
        mapsViews;

      dailyData.push({
        date:
          dateKey,

        desktopSearch,
        mobileSearch,
        searchViews,

        desktopMaps,
        mobileMaps,
        mapsViews,

        totalViews,
        callClicks,
        websiteClicks,
        directionRequests,
      });
    }

    for (
      const item of dailyData
    ) {
      await DailyPerformance
        .findOneAndUpdate(
          {
            googleLocationId:
              cleanLocationId,

            date:
              item.date,
          },
          {
            googleLocationId:
              cleanLocationId,

            year:
              startYear,

            month:
              startMonth,

            ...item,
          },
          {
            upsert: true,
            new: true,
          }
        );
    }

    const summary =
      calculateSummary(
        dailyData
      );

    return {
      locationId:
        cleanLocationId,

      year:
        startYear,

      month:
        startMonth,

      savedDays:
        dailyData.length,

      summary,

      dailyData,

      rawData,
    };
  };


// =====================================================
// GET SAVED PERFORMANCE
// =====================================================

const getSavedPerformanceMonth =
  async ({
    locationId,
    year,
    month,
  }) => {
    const cleanLocationId =
      normalizeLocationId(
        locationId
      );

    const data =
      await DailyPerformance
        .find({
          googleLocationId:
            cleanLocationId,

          year:
            Number(year),

          month:
            Number(month),
        })
        .sort({
          date: 1,
        });

    const summary =
      calculateSummary(
        data
      );

    return {
      locationId:
        cleanLocationId,

      year:
        Number(year),

      month:
        Number(month),

      summary,

      dailyData:
        data,
    };
  };


module.exports = {
  fetchAndSavePerformanceMonth,
  getSavedPerformanceMonth,
};