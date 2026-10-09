// =====================================================
// PERFORMANCE SUMMARY
// =====================================================

const calculateSummary = (data = []) => {
  return data.reduce(
    (total, day) => {
      total.desktopSearch +=
        day.desktopSearch || 0;

      total.mobileSearch +=
        day.mobileSearch || 0;

      total.searchViews +=
        day.searchViews || 0;

      total.desktopMaps +=
        day.desktopMaps || 0;

      total.mobileMaps +=
        day.mobileMaps || 0;

      total.mapsViews +=
        day.mapsViews || 0;

      total.totalViews +=
        day.totalViews || 0;

      total.callClicks +=
        day.callClicks || 0;

      total.websiteClicks +=
        day.websiteClicks || 0;

      total.directionRequests +=
        day.directionRequests || 0;

      return total;
    },
    {
      desktopSearch: 0,
      mobileSearch: 0,
      searchViews: 0,
      desktopMaps: 0,
      mobileMaps: 0,
      mapsViews: 0,
      totalViews: 0,
      callClicks: 0,
      websiteClicks: 0,
      directionRequests: 0,
    }
  );
};


// =====================================================
// MONTH HELPERS
// =====================================================

const makeMonthKey = (
  year,
  month
) => {
  return `${year}-${String(
    month
  ).padStart(2, "0")}`;
};


const getMonthLabel = (
  year,
  month
) => {
  const date =
    new Date(
      Number(year),
      Number(month) - 1,
      1
    );

  return date.toLocaleString(
    "en-IN",
    {
      month: "short",
      year: "numeric",
    }
  );
};


const getLastMonths = (
  year,
  month,
  count = 6
) => {
  const result = [];

  for (
    let i = count - 1;
    i >= 0;
    i--
  ) {
    const date =
      new Date(
        Number(year),
        Number(month) - 1 - i,
        1
      );

    const y =
      date.getFullYear();

    const m =
      date.getMonth() + 1;

    result.push({
      year: y,
      month: m,

      monthKey:
        makeMonthKey(
          y,
          m
        ),

      label:
        getMonthLabel(
          y,
          m
        ),
    });
  }

  return result;
};


// =====================================================
// GOOGLE LOCATION ID
// =====================================================

const normalizeLocationId = (
  locationId
) => {
  return String(
    locationId || ""
  ).replace(
    "locations/",
    ""
  );
};


// =====================================================
// CURRENT INDIA MONTH
// =====================================================

const getCurrentIndiaMonth =
  () => {
    const indiaDate =
      new Date(
        new Date().toLocaleString(
          "en-US",
          {
            timeZone:
              "Asia/Kolkata",
          }
        )
      );

    return {
      year:
        indiaDate.getFullYear(),

      month:
        indiaDate.getMonth() +
        1,
    };
  };


module.exports = {
  calculateSummary,
  makeMonthKey,
  getMonthLabel,
  getLastMonths,
  normalizeLocationId,
  getCurrentIndiaMonth,
};