const CtsClient =
  require("../models/CtsClient");

const GoogleReview =
  require("../models/GoogleReview");

const {
  googleApiAgent,
  getConnectedOAuthClient,
} = require("../config/googleClient");

const {
  getGoogleStarRatingNumber,
} = require("../utils/reviewUtils");


// =====================================================
// SYNC GOOGLE REVIEWS FOR ONE CLIENT
// =====================================================

const syncGoogleReviewsForClient = async ({
  client,
  oauth2Client = null,
}) => {
  if (!client) {
    throw new Error(
      "CTS client is required"
    );
  }

  // -----------------------------------------
  // CHECK ACTIVE SUBSCRIPTION
  // -----------------------------------------

  if (
    client.serviceStatus !==
    "active"
  ) {
    throw new Error(
      "Client service is not active"
    );
  }


  if (
    client.serviceExpiryDate &&
    new Date(
      client.serviceExpiryDate
    ) < new Date()
  ) {
    throw new Error(
      "Client service has expired"
    );
  }

  // -----------------------------------------
  // CHECK REVIEW SERVICE
  // -----------------------------------------

  if (
    !client.services
      ?.reviewReplyManagement
  ) {
    throw new Error(
      "Review Reply Management service is not enabled for this client"
    );
  }

  // -----------------------------------------
  // CHECK GOOGLE MAPPING
  // -----------------------------------------

  if (
    !client.apiConnected ||
    !client.googleAccountName ||
    !client.googleLocationName
  ) {
    throw new Error(
      "Google Business Profile is not mapped correctly for this client"
    );
  }

  // -----------------------------------------
  // GET GOOGLE CLIENT
  // -----------------------------------------

  const googleClient =
    oauth2Client ||
    (
      await getConnectedOAuthClient()
    );

  const accountName =
    String(
      client.googleAccountName
    ).replace(
      /^\/+|\/+$/g,
      ""
    );

  const locationName =
    String(
      client.googleLocationName
    ).replace(
      /^\/+|\/+$/g,
      ""
    );

  const parent =
    `${accountName}/${locationName}`;

  // -----------------------------------------
  // FETCH REVIEWS
  // -----------------------------------------

  let pageToken = "";
  let pageCount = 0;

  let fetchedReviewCount = 0;
  let savedReviewCount = 0;

  let googleAverageRating = 0;
  let googleTotalReviewCount = 0;

  do {
    const params = {
      pageSize: 50,
      orderBy: "updateTime desc",
    };

    if (pageToken) {
      params.pageToken =
        pageToken;
    }

    const response =
      await googleClient.request({
        url:
          `https://mybusiness.googleapis.com/v4/${parent}/reviews`,

        method: "GET",

        params,

        agent:
          googleApiAgent,
      });

    const reviews =
      response.data.reviews || [];

    pageCount += 1;

    fetchedReviewCount +=
      reviews.length;

    if (
      response.data
        .averageRating !==
      undefined
    ) {
      googleAverageRating =
        Number(
          response.data
            .averageRating
        ) || 0;
    }

    if (
      response.data
        .totalReviewCount !==
      undefined
    ) {
      googleTotalReviewCount =
        Number(
          response.data
            .totalReviewCount
        ) || 0;
    }

    // -----------------------------------------
    // SAVE EACH REVIEW
    // -----------------------------------------

    for (
      const review of reviews
    ) {
      const reviewId =
        review.reviewId ||
        String(
          review.name || ""
        )
          .split("/")
          .pop();

      if (!reviewId) {
        console.log(
          "Skipping Google review because reviewId is missing:",
          review.name
        );

        continue;
      }

      const reviewReply =
        review.reviewReply || {};

      await GoogleReview.findOneAndUpdate(
        {
          clientId:
            client.clientId,

          reviewId,
        },

        {
          $set: {
            clientId:
              client.clientId,

            businessName:
              client.googleBusinessTitle ||
              client.businessName ||
              "",

            googleAccountName:
              client.googleAccountName ||
              "",

            googleLocationName:
              client.googleLocationName ||
              "",

            googleLocationId:
              client.googleLocationId ||
              "",

            reviewName:
              review.name || "",

            reviewId,

            reviewer: {
              displayName:
                review.reviewer
                  ?.displayName ||
                "",

              profilePhotoUrl:
                review.reviewer
                  ?.profilePhotoUrl ||
                "",

              isAnonymous:
                !!review.reviewer
                  ?.isAnonymous,
            },

            starRating:
              review.starRating ||
              "",

            ratingNumber:
              getGoogleStarRatingNumber(
                review.starRating
              ),

            comment:
              review.comment ||
              "",

            reviewCreateTime:
              review.createTime
                ? new Date(
                  review.createTime
                )
                : null,

            reviewUpdateTime:
              review.updateTime
                ? new Date(
                  review.updateTime
                )
                : null,

            googleReply: {
              comment:
                reviewReply.comment ||
                "",

              updateTime:
                reviewReply.updateTime
                  ? new Date(
                    reviewReply.updateTime
                  )
                  : null,

              state:
                reviewReply
                  .reviewReplyState ||
                "",

              reviewReplyUrl:
                review.reviewReplyUrl ||
                "",

              policyViolation:
                reviewReply
                  .policyViolation ||
                null,
            },

            lastSyncedAt:
              new Date(),

            rawGoogleData:
              review,
          },

          $setOnInsert: {
            aiReply: {
              generatedText: "",
              editedText: "",
              status:
                "not_generated",
              generatedAt: null,
              approvedAt: null,
              postedAt: null,
              lastError: "",
            },
          },
        },

        {
          upsert: true,
          new: true,
          setDefaultsOnInsert:
            true,
        }
      );

      savedReviewCount += 1;
    }

    pageToken =
      response.data
        .nextPageToken || "";

  } while (pageToken);

  // -----------------------------------------
  // COUNT SAVED REVIEWS
  // -----------------------------------------

  const totalSavedReviews =
    await GoogleReview.countDocuments({
      clientId:
        client.clientId,
    });

  const repliedReviews =
    await GoogleReview.countDocuments({
      clientId:
        client.clientId,

      "googleReply.comment": {
        $exists: true,
        $nin: ["", null],
      },
    });

  const unrepliedReviews =
    Math.max(
      totalSavedReviews -
      repliedReviews,
      0
    );

  return {
    clientId:
      client.clientId,

    businessName:
      client.businessName ||
      "",

    googleBusinessTitle:
      client.googleBusinessTitle ||
      "",

    googleSummary: {
      averageRating:
        googleAverageRating,

      totalReviewCount:
        googleTotalReviewCount,
    },

    sync: {
      pagesFetched:
        pageCount,

      reviewsFetched:
        fetchedReviewCount,

      reviewsSaved:
        savedReviewCount,

      totalSavedReviews,

      repliedReviews,

      unrepliedReviews,
    },
  };
};


// =====================================================
// SYNC ALL REVIEW MANAGEMENT CLIENTS
// =====================================================

const syncAllReviewManagementClients =
  async () => {

    const now =
      new Date();


    const clients =
      await CtsClient.find({
        clientStatus:
          "active",

        serviceStatus:
          "active",

        apiConnected:
          true,

        googleAccountName: {
          $exists:
            true,

          $ne:
            "",
        },

        googleLocationName: {
          $exists:
            true,

          $ne:
            "",
        },

        "services.reviewReplyManagement":
          true,


        // -----------------------------------------
        // ONLY ACTIVE / NON-EXPIRED SUBSCRIPTIONS
        // -----------------------------------------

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
      })
        .sort({
          businessName:
            1,
        })
        .lean();

    if (!clients.length) {
      return {
        totalClients: 0,

        successCount: 0,

        failedCount: 0,

        totals: {
          reviewsFetched: 0,
          reviewsSaved: 0,
          unrepliedReviews: 0,
        },

        results: [],
      };
    }

    const oauth2Client =
      await getConnectedOAuthClient();

    const results = [];

    let totalReviewsFetched = 0;
    let totalReviewsSaved = 0;
    let totalUnrepliedReviews = 0;

    console.log(
      `REVIEW SYNC ALL STARTED: ${clients.length} clients`
    );

    for (
      const client of clients
    ) {
      try {
        console.log(
          `Syncing reviews: ${client.clientId} - ${client.businessName}`
        );

        const result =
          await syncGoogleReviewsForClient({
            client,
            oauth2Client,
          });

        totalReviewsFetched +=
          result.sync
            .reviewsFetched;

        totalReviewsSaved +=
          result.sync
            .reviewsSaved;

        totalUnrepliedReviews +=
          result.sync
            .unrepliedReviews;

        results.push({
          success: true,
          ...result,
        });

        console.log(
          `Review sync successful: ${client.clientId}`
        );
      } catch (error) {
        console.log(
          `Review sync failed: ${client.clientId}`,
          error.response?.data ||
          error.message
        );

        results.push({
          success: false,

          clientId:
            client.clientId,

          businessName:
            client.businessName,

          error:
            error.response?.data ||
            error.message,
        });
      }
    }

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

    console.log(
      `REVIEW SYNC ALL FINISHED: ${successCount} success, ${failedCount} failed`
    );

    return {
      totalClients:
        clients.length,

      successCount,

      failedCount,

      totals: {
        reviewsFetched:
          totalReviewsFetched,

        reviewsSaved:
          totalReviewsSaved,

        unrepliedReviews:
          totalUnrepliedReviews,
      },

      results,
    };
  };


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  syncGoogleReviewsForClient,
  syncAllReviewManagementClients,
};