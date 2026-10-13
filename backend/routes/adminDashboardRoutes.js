const express = require("express");

const CtsClient = require("../models/CtsClient");
const GoogleReview = require("../models/GoogleReview");
const SyncHistory = require("../models/SyncHistory");

const {
  protect,
  adminOnly,
} = require("../middleware/authMiddleware");

const router = express.Router();

/* =========================================================
   HELPERS
========================================================= */

const pad = (value) =>
  String(value).padStart(2, "0");

const getIndiaDateParts = () => {
  const formatter =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone:
          "Asia/Kolkata",

        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }
    );

  const parts =
    formatter.formatToParts(
      new Date()
    );

  const result = {};

  parts.forEach(
    (part) => {
      if (
        part.type !==
        "literal"
      ) {
        result[
          part.type
        ] = Number(
          part.value
        );
      }
    }
  );

  return {
    year:
      result.year,

    month:
      result.month,

    day:
      result.day,
  };
};

const makeIndiaDate = (
  year,
  month,
  day = 1
) => {
  return new Date(
    `${year}-${pad(
      month
    )}-${pad(
      day
    )}T00:00:00.000+05:30`
  );
};

const getMonthRange = (
  year,
  month
) => {
  const start =
    makeIndiaDate(
      year,
      month,
      1
    );

  let nextYear =
    year;

  let nextMonth =
    month + 1;

  if (
    nextMonth === 13
  ) {
    nextMonth = 1;

    nextYear += 1;
  }

  const end =
    makeIndiaDate(
      nextYear,
      nextMonth,
      1
    );

  return {
    start,
    end,
  };
};

const getLastSixMonths =
  () => {
    const {
      year,
      month,
    } =
      getIndiaDateParts();

    const months = [];

    for (
      let index = 5;
      index >= 0;
      index -= 1
    ) {
      const date =
        new Date(
          year,
          month -
            1 -
            index,
          1
        );

      const itemYear =
        date.getFullYear();

      const itemMonth =
        date.getMonth() +
        1;

      months.push({
        year:
          itemYear,

        month:
          itemMonth,

        key: `${itemYear}-${pad(
          itemMonth
        )}`,

        label:
          date.toLocaleDateString(
            "en-US",
            {
              month:
                "short",

              year:
                "numeric",
            }
          ),
      });
    }

    return months;
  };

const getEnabledServices =
  (services = {}) => {
    const serviceNames =
      [];

    if (
      services.contactUpdate
    ) {
      serviceNames.push(
        "Contact Update"
      );
    }

    if (
      services.photoshootUpdate
    ) {
      serviceNames.push(
        "Photoshoot Update"
      );
    }

    if (
      services.gbpOptimization
    ) {
      serviceNames.push(
        "GBP Optimization"
      );
    }

    if (
      services.gbpMonthlyPosting
    ) {
      serviceNames.push(
        "GBP Monthly Posting"
      );
    }

    if (
      services.aiWeeklyPoster
    ) {
      serviceNames.push(
        "AI Weekly Poster"
      );
    }

    if (
      services.reviewReplyManagement
    ) {
      serviceNames.push(
        "Review Management"
      );
    }

    if (
      services.performanceReport !==
        false &&
      Object.keys(
        services
      ).length > 0
    ) {
      serviceNames.push(
        "Performance Report"
      );
    }

    return serviceNames;
  };

const makeCompactServiceName =
  (services) => {
    const names =
      getEnabledServices(
        services
      );

    if (
      names.length === 0
    ) {
      return "-";
    }

    if (
      names.length === 1
    ) {
      return names[0];
    }

    if (
      names.length === 2
    ) {
      return names.join(
        " + "
      );
    }

    return `${names[0]} + ${
      names.length - 1
    } more`;
  };

const getDaysRemaining = (
  expiryDate
) => {
  if (
    !expiryDate
  ) {
    return null;
  }

  const now =
    new Date();

  const expiry =
    new Date(
      expiryDate
    );

  const difference =
    expiry.getTime() -
    now.getTime();

  return Math.ceil(
    difference /
      (1000 *
        60 *
        60 *
        24)
  );
};

/* =========================================================
   ADMIN DASHBOARD
========================================================= */

router.get(
  "/api/admin/dashboard",
  protect,
  adminOnly,
  async (
    req,
    res
  ) => {
    try {
      const {
        year,
        month,
      } =
        getIndiaDateParts();

      const {
        start:
          monthStart,

        end:
          nextMonthStart,
      } =
        getMonthRange(
          year,
          month
        );

      const now =
        new Date();

      const nextThirtyDays =
        new Date(
          now
        );

      nextThirtyDays.setDate(
        nextThirtyDays.getDate() +
          30
      );

      /* =====================================================
         CLIENT DATA
      ====================================================== */

      const [
        totalClients,
        activeClients,
        mappedBusinesses,
        renewalsThisMonth,
      ] =
        await Promise.all([
          CtsClient.countDocuments(),

          CtsClient.find({
            clientStatus:
              "active",

            serviceStatus:
              "active",
          })
            .select(
              "clientId businessName services"
            )
            .lean(),

          CtsClient.countDocuments(
            {
              apiConnected:
                true,

              googleLocationId:
                {
                  $exists:
                    true,

                  $nin: [
                    "",
                    null,
                  ],
                },
            }
          ),

          CtsClient.countDocuments(
            {
              serviceStatus:
                "active",

              serviceExpiryDate:
                {
                  $gte:
                    monthStart,

                  $lt:
                    nextMonthStart,
                },
            }
          ),
        ]);

      /* =====================================================
         ACTIVE SERVICE COUNTS
      ====================================================== */

      const serviceCounts =
        {
          contactUpdate:
            0,

          photoshootUpdate:
            0,

          gbpOptimization:
            0,

          gbpMonthlyPosting:
            0,

          aiWeeklyPoster:
            0,

          reviewReplyManagement:
            0,

          performanceReport:
            0,
        };

      activeClients.forEach(
        (client) => {
          const services =
            client.services ||
            {};

          if (
            services.contactUpdate
          ) {
            serviceCounts.contactUpdate +=
              1;
          }

          if (
            services.photoshootUpdate
          ) {
            serviceCounts.photoshootUpdate +=
              1;
          }

          if (
            services.gbpOptimization
          ) {
            serviceCounts.gbpOptimization +=
              1;
          }

          if (
            services.gbpMonthlyPosting
          ) {
            serviceCounts.gbpMonthlyPosting +=
              1;
          }

          if (
            services.aiWeeklyPoster
          ) {
            serviceCounts.aiWeeklyPoster +=
              1;
          }

          if (
            services.reviewReplyManagement
          ) {
            serviceCounts.reviewReplyManagement +=
              1;
          }

          if (
            services.performanceReport !==
              false &&
            Object.keys(
              services
            ).length >
              0
          ) {
            serviceCounts.performanceReport +=
              1;
          }
        }
      );

      const activeServices =
        Object.values(
          serviceCounts
        ).reduce(
          (
            total,
            value
          ) =>
            total +
            value,
          0
        );

      const serviceDistribution =
        [
          {
            name:
              "GBP Optimization",

            value:
              serviceCounts.gbpOptimization,
          },

          {
            name:
              "GBP Monthly Posting",

            value:
              serviceCounts.gbpMonthlyPosting,
          },

          {
            name:
              "AI Weekly Poster",

            value:
              serviceCounts.aiWeeklyPoster,
          },

          {
            name:
              "Review Management",

            value:
              serviceCounts.reviewReplyManagement,
          },

          {
            name:
              "Other Services",

            value:
              serviceCounts.contactUpdate +
              serviceCounts.photoshootUpdate +
              serviceCounts.performanceReport,
          },
        ];

      /* =====================================================
         REVIEW DATA
      ====================================================== */

      const [
        totalSavedReviews,
        repliedReviews,
        aiGeneratedReplies,
        pendingApproval,
      ] =
        await Promise.all([
          GoogleReview.countDocuments(),

          GoogleReview.countDocuments(
            {
              "googleReply.comment":
                {
                  $exists:
                    true,

                  $nin: [
                    "",
                    null,
                  ],
                },
            }
          ),

          GoogleReview.countDocuments(
            {
              "aiReply.generatedText":
                {
                  $exists:
                    true,

                  $nin: [
                    "",
                    null,
                  ],
                },
            }
          ),

          GoogleReview.countDocuments(
            {
              "aiReply.status":
                "generated",
            }
          ),
        ]);

      const pendingReviewReplies =
        Math.max(
          totalSavedReviews -
            repliedReviews,
          0
        );

      /* =====================================================
         PENDING RENEWALS - NEXT 30 DAYS
      ====================================================== */

      const renewalClients =
        await CtsClient.find(
          {
            serviceStatus:
              "active",

            serviceExpiryDate:
              {
                $gte: now,

                $lte:
                  nextThirtyDays,
              },
          }
        )
          .sort({
            serviceExpiryDate:
              1,
          })
          .limit(5)
          .select(
            "clientId businessName services serviceExpiryDate"
          )
          .lean();

      const pendingRenewals =
        renewalClients.map(
          (client) => {
            const daysLeft =
              getDaysRemaining(
                client.serviceExpiryDate
              );

            let status =
              "";

            let type =
              "info";

            if (
              daysLeft <=
              7
            ) {
              status =
                "Due Soon";

              type =
                "warning";
            } else {
              status = `In ${daysLeft} Days`;
            }

            return {
              clientId:
                client.clientId,

              client:
                client.businessName ||
                "-",

              service:
                makeCompactServiceName(
                  client.services
                ),

              expiry:
                client.serviceExpiryDate,

              daysLeft,

              status,

              type,
            };
          }
        );

      /* =====================================================
         CLIENT ACTIVITY - LAST 6 MONTHS
      ====================================================== */

      const lastSixMonths =
        getLastSixMonths();

      const firstMonth =
        lastSixMonths[0];

      const activityStart =
        makeIndiaDate(
          firstMonth.year,
          firstMonth.month,
          1
        );

      const activityAggregation =
        await CtsClient.aggregate(
          [
            {
              $match: {
                createdAt: {
                  $gte:
                    activityStart,
                },
              },
            },

            {
              $group: {
                _id: {
                  $dateToString:
                    {
                      format:
                        "%Y-%m",

                      date:
                        "$createdAt",

                      timezone:
                        "Asia/Kolkata",
                    },
                },

                value: {
                  $sum: 1,
                },
              },
            },
          ]
        );

      const activityMap =
        {};

      activityAggregation.forEach(
        (item) => {
          activityMap[
            item._id
          ] =
            item.value;
        }
      );

      const clientActivity =
        lastSixMonths.map(
          (item) => ({
            month:
              item.label,

            value:
              activityMap[
                item.key
              ] || 0,
          })
        );

      /* =====================================================
         SYNC HISTORY
      ====================================================== */

      const syncLogs =
        await SyncHistory.find(
          {
            status: {
              $in: [
                "completed",
                "failed",
              ],
            },
          }
        )
          .sort({
            createdAt:
              -1,
          })
          .limit(30)
          .lean();

      let syncSuccessCount =
        0;

      let syncFailureCount =
        0;

      syncLogs.forEach(
        (log) => {
          syncSuccessCount +=
            Number(
              log.successCount ||
                0
            );

          syncFailureCount +=
            Number(
              log.failedCount ||
                0
            );
        }
      );

      const totalSyncAttempts =
        syncSuccessCount +
        syncFailureCount;

      const syncSuccessRate =
        totalSyncAttempts >
        0
          ? Number(
              (
                (syncSuccessCount /
                  totalSyncAttempts) *
                100
              ).toFixed(
                1
              )
            )
          : 0;

      /* =====================================================
         RECENT CLIENT SYNC ACTIVITY
      ====================================================== */

      const recentSyncActivity =
        [];

      for (
        const log of syncLogs
      ) {
        const results =
          Array.isArray(
            log.results
          )
            ? log.results
            : [];

        const syncTime =
          log.endedAt ||
          log.startedAt ||
          log.createdAt;

        for (
          const result of results
        ) {
          recentSyncActivity.push(
            {
              clientId:
                result.clientId ||
                "",

              client:
                result.businessName ||
                result.clientId ||
                "Unknown Client",

              syncType:
                log.syncType ||
                "Sync",

              time:
                syncTime,

              status:
                result.success
                  ? "Success"
                  : "Failed",
            }
          );

          if (
            recentSyncActivity.length >=
            5
          ) {
            break;
          }
        }

        if (
          recentSyncActivity.length >=
          5
        ) {
          break;
        }
      }

      /* =====================================================
         RESPONSE
      ====================================================== */

      res.json({
        message:
          "Admin dashboard data fetched successfully",

        generatedAt:
          new Date(),

        metrics: {
          totalClients,

          activeClients:
            activeClients.length,

          activeServices,

          renewalsThisMonth,

          mappedBusinesses,

          pendingReviewReplies,

          syncSuccessRate,
        },

        clientActivity,

        serviceDistribution,

        pendingRenewals,

        recentSyncActivity,

        reviewSnapshot: {
          totalSavedReviews,

          repliedReviews,

          unrepliedReviews:
            pendingReviewReplies,

          aiGeneratedReplies,

          pendingApproval,
        },

        serviceCounts,
      });
    } catch (
      error
    ) {
      console.error(
        "ADMIN DASHBOARD ERROR:",
        error
      );

      res.status(
        500
      ).json({
        message:
          "Failed to load admin dashboard",

        error:
          error.message,
      });
    }
  }
);

module.exports =
  router;