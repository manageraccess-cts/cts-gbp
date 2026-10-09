const KeywordImpression =
  require(
    "../models/KeywordImpression"
  );

const {
  googleApiAgent,
  getConnectedOAuthClient,
} = require(
  "../config/googleClient"
);

const {
  makeMonthKey,
  getLastMonths,
  normalizeLocationId,
} = require(
  "../utils/reportUtils"
);


// =====================================================
// FETCH + SAVE ONE MONTH KEYWORDS
// =====================================================

const fetchAndSaveKeywordMonth =
  async ({
    locationId,
    year,
    month,
  }) => {
    const cleanLocationId =
      normalizeLocationId(
        locationId
      );

    const oauth2Client =
      await getConnectedOAuthClient();

    let pageToken = "";

    let allKeywords = [];

    do {
      const params =
        new URLSearchParams();

      params.append(
        "monthlyRange.start_month.year",
        Number(year)
      );

      params.append(
        "monthlyRange.start_month.month",
        Number(month)
      );

      params.append(
        "monthlyRange.end_month.year",
        Number(year)
      );

      params.append(
        "monthlyRange.end_month.month",
        Number(month)
      );

      params.append(
        "pageSize",
        "100"
      );

      if (pageToken) {
        params.append(
          "pageToken",
          pageToken
        );
      }

      const url =
        `https://businessprofileperformance.googleapis.com/v1/locations/${cleanLocationId}/searchkeywords/impressions/monthly?${params.toString()}`;

      const response =
        await oauth2Client.request({
          url,
          method: "GET",
          agent:
            googleApiAgent,
        });

      const keywordRows =
        response.data
          .searchKeywordsCounts ||
        [];

      allKeywords = [
        ...allKeywords,
        ...keywordRows,
      ];

      pageToken =
        response.data
          .nextPageToken ||
        "";
    } while (pageToken);

    const savedKeywords = [];

    for (
      const item of allKeywords
    ) {
      const keyword =
        item.searchKeyword ||
        "";

      const insightsValue =
        item.insightsValue ||
        {};

      const hasActualValue =
        insightsValue.value !==
        undefined;

      const hasThreshold =
        insightsValue.threshold !==
        undefined;

      const impressions =
        hasActualValue
          ? Number(
              insightsValue.value ||
              0
            )
          : Number(
              insightsValue
                .threshold ||
              0
            );

      const displayValue =
        hasActualValue
          ? String(
              insightsValue.value ||
              0
            )
          : hasThreshold
            ? `< ${insightsValue.threshold}`
            : "0";

      const valueType =
        hasActualValue
          ? "value"
          : "threshold";

      const monthKey =
        makeMonthKey(
          year,
          month
        );

      const saved =
        await KeywordImpression
          .findOneAndUpdate(
            {
              googleLocationId:
                cleanLocationId,

              keyword,

              monthKey,
            },
            {
              googleLocationId:
                cleanLocationId,

              keyword,

              year:
                Number(year),

              month:
                Number(month),

              monthKey,

              impressions,

              displayValue,

              valueType,
            },
            {
              upsert: true,
              new: true,
            }
          );

      savedKeywords.push(
        saved
      );
    }

    savedKeywords.sort(
      (a, b) =>
        b.impressions -
        a.impressions
    );

    return savedKeywords;
  };


// =====================================================
// BUILD KEYWORD REPORT
// =====================================================

const buildKeywordReport =
  async (
    googleLocationId,
    year,
    month
  ) => {
    const cleanLocationId =
      normalizeLocationId(
        googleLocationId
      );

    const currentMonthKey =
      makeMonthKey(
        year,
        month
      );

    const topKeywords =
      await KeywordImpression
        .find({
          googleLocationId:
            cleanLocationId,

          monthKey:
            currentMonthKey,
        })
        .sort({
          impressions: -1,
        })
        .limit(10)
        .lean();

    const trendMonths =
      getLastMonths(
        year,
        month,
        6
      );

    const monthKeys =
      trendMonths.map(
        (item) =>
          item.monthKey
      );

    const selectedKeywords =
      topKeywords
        .slice(0, 5)
        .map(
          (item) =>
            item.keyword
        );

    const trendRecords =
      selectedKeywords.length >
      0
        ? await KeywordImpression
            .find({
              googleLocationId:
                cleanLocationId,

              monthKey: {
                $in:
                  monthKeys,
              },

              keyword: {
                $in:
                  selectedKeywords,
              },
            })
            .lean()
        : [];

    const keywordTrendSeries =
      selectedKeywords.map(
        (
          keyword,
          index
        ) => ({
          dataKey:
            `keyword${index + 1}`,

          keyword,
        })
      );

    const keywordTrendData =
      trendMonths.map(
        (monthItem) => {
          const row = {
            month:
              monthItem.label,

            monthKey:
              monthItem.monthKey,
          };

          keywordTrendSeries
            .forEach(
              (
                seriesItem
              ) => {
                const found =
                  trendRecords
                    .find(
                      (
                        record
                      ) =>
                        record.keyword ===
                          seriesItem.keyword &&
                        record.monthKey ===
                          monthItem.monthKey
                    );

                row[
                  seriesItem
                    .dataKey
                ] = found
                  ? found.impressions
                  : 0;
              }
            );

          return row;
        }
      );

    return {
      topKeywords,

      keywordTrend: {
        series:
          keywordTrendSeries,

        data:
          keywordTrendData,
      },
    };
  };


module.exports = {
  fetchAndSaveKeywordMonth,
  buildKeywordReport,
};