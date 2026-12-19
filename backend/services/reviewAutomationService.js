const CtsClient = require("../models/CtsClient");
const GoogleReview = require("../models/GoogleReview");
const openai = require("../config/openaiClient");
const { buildGoogleReviewReplyPrompt, } = require("./reviewReplyService");
const { googleApiAgent, getConnectedOAuthClient, } = require("../config/googleClient");
const { syncGoogleReviewsForClient, } = require("./googleReviewService");
const { getReviewReplyHoldStatus, } = require("../utils/reviewUtils");

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

// =====================================================
// RETRY TEMPORARY GOOGLE / OPENAI FAILURES
// =====================================================

const isRetryableError = (error) => {
  const status =
    Number(
      error?.response?.status ||
      error?.status ||
      error?.statusCode ||
      0
    );


  if (
    [
      408, 429, 500, 502, 503, 504,
    ].includes(status)
  ) {
    return true;
  }


  const code =
    String(
      error?.code ||
      error?.cause?.code ||
      ""
    ).toUpperCase();


  if (
    [
      "ECONNRESET",
      "ECONNREFUSED",
      "ETIMEDOUT",
      "EAI_AGAIN",
      "ENOTFOUND",
      "ECONNABORTED",
    ].includes(code)
  ) {
    return true;
  }


  return false;
};


const withRetry =
  async (
    operation,
    {
      label =
      "External API request",

      maxAttempts =
      3,
    } = {}
  ) => {

    const retryDelays = [
      3000,
      10000,
    ];


    let lastError;


    for (
      let attempt = 1;
      attempt <= maxAttempts;
      attempt++
    ) {

      try {

        return await operation();

      } catch (error) {

        lastError =
          error;


        const retryable =
          isRetryableError(
            error
          );


        console.log(
          `${label} failed on attempt ${attempt}/${maxAttempts}`,
          error.response?.data ||
          error.message
        );


        if (
          !retryable ||
          attempt ===
          maxAttempts
        ) {

          throw error;
        }


        const delay =
          retryDelays[
          attempt - 1
          ] ||
          10000;


        console.log(
          `${label}: retrying in ${delay / 1000} seconds...`
        );


        await wait(delay);
      }
    }


    throw lastError;
  };

// =====================================================
// MAXIMUM AUTOMATIC REPLIES PER BUSINESS PER RUN
// =====================================================

const MAX_AUTO_REPLIES_PER_BUSINESS =
  10;

// =====================================================
// REVIEW AUTOMATION JOB LOCK
// =====================================================

let reviewAutomationRunning =
  false;


// =====================================================
// GET CURRENT DAY IN INDIA
// =====================================================

const getIndiaDayName = (
  date = new Date()
) => {
  return new Intl.DateTimeFormat(
    "en-US",
    {
      weekday: "long",
      timeZone: "Asia/Kolkata",
    }
  ).format(date);
};

// =====================================================
// GET TODAY'S REVIEW AUTOMATION CLIENTS
// =====================================================

const getTodayEligibleReviewClients =
  async ({
    date = new Date(),
  } = {}) => {

    const today =
      getIndiaDayName(
        date
      );


    const expiryReferenceDate =
      new Date(
        date
      );


    const clients =
      await CtsClient.find({
        clientStatus:
          "active",

        serviceStatus:
          "active",

        // Service must not be expired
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
                expiryReferenceDate,
            },
          },
        ],

        apiConnected:
          true,

        googleAccountName: {
          $exists:
            true,

          $nin: [
            "",
            null,
          ],
        },

        googleLocationName: {
          $exists:
            true,

          $nin: [
            "",
            null,
          ],
        },

        googleLocationId: {
          $exists:
            true,

          $nin: [
            "",
            null,
          ],
        },

        "services.reviewReplyManagement":
          true,
      })

        .select(
          [
            "clientId",
            "apiConnected",
            "businessName",
            "googleBusinessTitle",
            "googleAccountName",
            "googleLocationName",
            "googleLocationId",
            "clientStatus",
            "serviceStatus",
            "services.reviewReplyManagement",
          ].join(
            " "
          )
        )

        .sort({
          clientId:
            1,
        })

        .lean();


    return {
      day:
        today,

      count:
        clients.length,

      clients,
    };
  };

// =====================================================
// SYNC REVIEWS FOR TODAY'S ELIGIBLE CLIENTS
// =====================================================

const syncTodayEligibleReviewClients =
  async ({
    date = new Date(),
  } = {}) => {

    const eligible =
      await getTodayEligibleReviewClients({
        date,
      });


    if (
      eligible.clients.length === 0
    ) {
      return {
        day:
          eligible.day,

        totalClients:
          0,

        successCount:
          0,

        failedCount:
          0,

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

    let successCount = 0;
    let failedCount = 0;

    let reviewsFetched = 0;
    let reviewsSaved = 0;
    let unrepliedReviews = 0;


    for (let index = 0; index < eligible.clients.length; index++) {
      const client =
        eligible.clients[index];


      try {

        console.log(
          `REVIEW AUTOMATION SYNC: ${client.clientId} - ${client.businessName}`
        );


        const result =
          await withRetry(
            () =>
              syncGoogleReviewsForClient({
                client,
                oauth2Client,
              }),

            {
              label:
                `Google review sync ${client.clientId}`,
            }
          );


        successCount += 1;


        reviewsFetched +=
          Number(
            result.sync
              ?.reviewsFetched || 0
          );


        reviewsSaved +=
          Number(
            result.sync
              ?.reviewsSaved || 0
          );


        unrepliedReviews +=
          Number(
            result.sync
              ?.unrepliedReviews || 0
          );


        results.push({
          success: true,

          clientId:
            client.clientId,

          businessName:
            client.businessName,

          sync:
            result.sync,
        });


      } catch (error) {

        failedCount += 1;


        console.log(
          `REVIEW AUTOMATION SYNC FAILED: ${client.clientId}`,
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


      // =========================================
      // 1 SECOND GAP BEFORE NEXT BUSINESS
      // =========================================

      if (
        index <
        eligible.clients.length - 1
      ) {

        console.log(
          "Waiting 1 second before next business..."
        );

        await wait(1000);
      }
    }


    return {
      day:
        eligible.day,

      totalClients:
        eligible.clients.length,

      successCount,

      failedCount,

      totals: {
        reviewsFetched,
        reviewsSaved,
        unrepliedReviews,
      },

      results,
    };
  };


// =====================================================
// PREVIEW TODAY'S AUTOMATIC REVIEW REPLIES
// =====================================================

const previewTodayReviewReplies =
  async ({
    date = new Date(),
  } = {}) => {

    const eligible =
      await getTodayEligibleReviewClients({
        date,
      });


    // -----------------------------------------
    // 6 MONTH REVIEW LIMIT
    // -----------------------------------------

    const sixMonthsAgo =
      new Date(date);

    sixMonthsAgo.setMonth(
      sixMonthsAgo.getMonth() - 6
    );


    const results = [];


    let totalReviews = 0;
    let alreadyReplied = 0;
    let olderThanSixMonths = 0;
    let lowRatingOnHold = 0;
    let pendingManualWork = 0;
    let invalidReviews = 0;
    let readyForAi = 0;


    for (
      const client
      of eligible.clients
    ) {

      const reviews =
        await GoogleReview.find({
          clientId:
            client.clientId,
        })
          .select(
            [
              "_id",
              "reviewId",
              "reviewName",
              "reviewer",
              "ratingNumber",
              "starRating",
              "comment",
              "reviewCreateTime",
              "googleReply",
              "aiReply",
            ].join(" ")
          )
          .sort({
            reviewCreateTime: -1,
          })
          .lean();


      const summary = {
        totalReviews:
          reviews.length,

        alreadyReplied:
          0,

        olderThanSixMonths:
          0,

        lowRatingOnHold:
          0,

        pendingManualWork:
          0,

        invalidReviews:
          0,

        readyForAi:
          0,
      };


      const readyReviews = [];


      for (
        const review
        of reviews
      ) {

        totalReviews += 1;


        // -------------------------------------
        // ALREADY REPLIED ON GOOGLE
        // -------------------------------------

        if (
          String(
            review.googleReply
              ?.comment ||
            ""
          ).trim()
        ) {

          summary.alreadyReplied +=
            1;

          alreadyReplied += 1;

          continue;
        }


        // -------------------------------------
        // VALIDATE REVIEW DATE
        // -------------------------------------

        const reviewDate =
          review.reviewCreateTime
            ? new Date(
              review.reviewCreateTime
            )
            : null;


        if (
          !reviewDate ||
          Number.isNaN(
            reviewDate.getTime()
          )
        ) {

          summary.invalidReviews +=
            1;

          invalidReviews += 1;

          continue;
        }


        // -------------------------------------
        // IGNORE REVIEWS OLDER THAN 6 MONTHS
        // -------------------------------------

        if (
          reviewDate <
          sixMonthsAgo
        ) {

          summary
            .olderThanSixMonths +=
            1;

          olderThanSixMonths +=
            1;

          continue;
        }


        // -------------------------------------
        // DO NOT INTERFERE WITH EXISTING
        // MANUAL / AI WORK
        // -------------------------------------

        const aiStatus =
          review.aiReply?.status ||
          "not_generated";


        if (
          aiStatus !==
          "not_generated"
        ) {

          summary
            .pendingManualWork +=
            1;

          pendingManualWork +=
            1;

          continue;
        }


        // -------------------------------------
        // VALIDATE REVIEW
        // -------------------------------------

        const rating =
          Number(
            review.ratingNumber ||
            0
          );


        if (
          rating < 1 ||
          rating > 5 ||
          !String(
            review.reviewName ||
            ""
          ).includes(
            "/reviews/"
          )
        ) {

          summary.invalidReviews +=
            1;

          invalidReviews += 1;

          continue;
        }


        // -------------------------------------
        // 30-DAY HOLD FOR 1 & 2 STAR REVIEWS
        // -------------------------------------

        const hold =
          getReviewReplyHoldStatus(
            review
          );


        if (
          hold.isLocked
        ) {

          summary
            .lowRatingOnHold +=
            1;

          lowRatingOnHold +=
            1;

          continue;
        }


        // -------------------------------------
        // READY FOR AUTOMATIC AI REPLY
        // -------------------------------------

        summary.readyForAi +=
          1;

        readyForAi += 1;


        readyReviews.push({
          mongoReviewId:
            review._id,

          reviewId:
            review.reviewId,

          reviewer:
            review.reviewer
              ?.displayName ||
            "",

          rating,

          comment:
            review.comment ||
            "",

          reviewDate:
            review.reviewCreateTime,
        });
      }


      results.push({
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        summary,

        readyReviews,
      });
    }


    return {
      day:
        eligible.day,

      sixMonthCutoff:
        sixMonthsAgo,

      totalClients:
        eligible.count,

      totals: {
        totalReviews,
        alreadyReplied,
        olderThanSixMonths,
        lowRatingOnHold,
        pendingManualWork,
        invalidReviews,
        readyForAi,
      },

      results,
    };
  };


// =====================================================
// GENERATE AI REPLIES FOR TODAY'S ELIGIBLE REVIEWS
// =====================================================

const generateTodayEligibleReviewReplies =
  async ({
    date = new Date(),
  } = {}) => {

    if (
      !process.env.OPENAI_API_KEY
    ) {
      throw new Error(
        "OPENAI_API_KEY is missing in .env file"
      );
    }


    const preview =
      await previewTodayReviewReplies({
        date,
      });


    const sixMonthsAgo =
      new Date(date);

    sixMonthsAgo.setMonth(
      sixMonthsAgo.getMonth() - 6
    );


    const results = [];

    let generatedCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    let selectedForThisRun = 0;
    let deferredByLimit = 0;


    for (
      const clientResult
      of preview.results
    ) {

      const client =
        await CtsClient.findOne({
          clientId:
            clientResult.clientId,
        }).lean();


      if (!client) {

        failedCount++;

        results.push({
          success: false,

          clientId:
            clientResult.clientId,

          error:
            "CTS client not found",
        });

        continue;
      }

      const totalEligibleForBusiness =
        clientResult.readyReviews.length;


      const reviewsForThisRun =
        clientResult.readyReviews.slice(
          0,
          MAX_AUTO_REPLIES_PER_BUSINESS
        );


      const businessDeferredCount =
        Math.max(
          0,
          totalEligibleForBusiness -
          reviewsForThisRun.length
        );


      selectedForThisRun +=
        reviewsForThisRun.length;


      deferredByLimit +=
        businessDeferredCount;


      console.log(
        `REVIEW AUTOMATION LIMIT: ${clientResult.clientId}`,
        {
          totalEligible:
            totalEligibleForBusiness,

          processingNow:
            reviewsForThisRun.length,

          deferred:
            businessDeferredCount,
        }
      );


      for (
        const reviewItem
        of reviewsForThisRun
      ) {

        try {

          const review =
            await GoogleReview.findById(
              reviewItem.mongoReviewId
            );


          if (!review) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                reviewItem.mongoReviewId,

              reason:
                "Review not found",
            });

            continue;
          }


          // -------------------------------------
          // SAFETY CHECK:
          // ALREADY REPLIED ON GOOGLE
          // -------------------------------------

          if (
            String(
              review.googleReply
                ?.comment ||
              ""
            ).trim()
          ) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                review._id,

              reason:
                "Google reply already exists",
            });

            continue;
          }


          // -------------------------------------
          // SAFETY CHECK:
          // AI ALREADY PROCESSED
          // -------------------------------------

          const aiStatus =
            review.aiReply?.status ||
            "not_generated";


          if (
            aiStatus !==
            "not_generated"
          ) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                review._id,

              reason:
                `AI status is already ${aiStatus}`,
            });

            continue;
          }


          // -------------------------------------
          // SAFETY CHECK:
          // REVIEW DATE
          // -------------------------------------

          const reviewDate =
            review.reviewCreateTime
              ? new Date(
                review.reviewCreateTime
              )
              : null;


          if (
            !reviewDate ||
            Number.isNaN(
              reviewDate.getTime()
            )
          ) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                review._id,

              reason:
                "Invalid review date",
            });

            continue;
          }


          // -------------------------------------
          // SAFETY CHECK:
          // ONLY LAST 6 MONTHS
          // -------------------------------------

          if (
            reviewDate <
            sixMonthsAgo
          ) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                review._id,

              reason:
                "Review is older than 6 months",
            });

            continue;
          }


          // -------------------------------------
          // SAFETY CHECK:
          // 30-DAY HOLD FOR 1 & 2 STAR
          // -------------------------------------

          const hold =
            getReviewReplyHoldStatus(
              review
            );


          if (
            hold.isLocked
          ) {

            skippedCount++;

            results.push({
              success: false,

              skipped: true,

              mongoReviewId:
                review._id,

              reason:
                "Low rating review is still inside 30-day hold",
            });

            continue;
          }


          // -------------------------------------
          // BUILD EXISTING CTS AI PROMPT
          // -------------------------------------

          const prompt =
            buildGoogleReviewReplyPrompt({
              review,
              client,
            });


          // -------------------------------------
          // GENERATE AI REPLY
          // -------------------------------------

          const response =
            await withRetry(
              () =>
                openai.responses.create({
                  model:
                    process.env
                      .OPENAI_TEXT_MODEL ||
                    "gpt-5",

                  input:
                    prompt,
                }),

              {
                label:
                  `AI review reply ${review._id}`,
              }
            );


          let generatedReply =
            String(
              response.output_text ||
              ""
            ).trim();


          if (
            !generatedReply
          ) {
            throw new Error(
              "AI did not return a review reply"
            );
          }


          generatedReply =
            generatedReply
              .replace(
                /^["“]/,
                ""
              )
              .replace(
                /["”]$/,
                ""
              )
              .trim();


          // -------------------------------------
          // SAVE GENERATED REPLY
          // -------------------------------------

          review.aiReply.generatedText =
            generatedReply;

          review.aiReply.editedText =
            "";

          review.aiReply.status =
            "generated";

          review.aiReply.generatedAt =
            new Date();

          review.aiReply.approvedAt =
            null;

          review.aiReply.postedAt =
            null;

          review.aiReply.lastError =
            "";


          await review.save();


          generatedCount++;


          results.push({
            success: true,

            clientId:
              client.clientId,

            businessName:
              client.businessName,

            mongoReviewId:
              review._id,

            reviewer:
              review.reviewer
                ?.displayName ||
              "",

            rating:
              review.ratingNumber,

            reviewComment:
              review.comment ||
              "",

            generatedReply,
          });


        } catch (error) {

          failedCount++;


          results.push({
            success: false,

            clientId:
              client.clientId,

            mongoReviewId:
              reviewItem.mongoReviewId,

            error:
              error.response?.data ||
              error.message,
          });
        }
      }
    }


    return {
      day:
        preview.day,

      sixMonthCutoff:
        sixMonthsAgo,

      maxRepliesPerBusiness:
        MAX_AUTO_REPLIES_PER_BUSINESS,

      eligibleReviewCount:
        preview.totals.readyForAi,

      selectedForThisRun,

      deferredByLimit,

      generatedCount,

      skippedCount,

      failedCount,

      results,
    };
  };

// =====================================================
// POST AUTOMATIC REVIEW REPLIES TO GOOGLE
// =====================================================

const postAutomaticReviewReplies =
  async ({
    mongoReviewIds = [],
    date = new Date(),
  } = {}) => {

    if (
      !Array.isArray(mongoReviewIds) ||
      mongoReviewIds.length === 0
    ) {
      throw new Error(
        "At least one review ID is required"
      );
    }


    const eligibleClients =
      await getTodayEligibleReviewClients({
        date,
      });


    const eligibleClientIds =
      new Set(
        eligibleClients.clients.map(
          (client) =>
            String(client.clientId)
        )
      );


    const sixMonthsAgo =
      new Date(date);

    sixMonthsAgo.setMonth(
      sixMonthsAgo.getMonth() - 6
    );


    const oauth2Client =
      await getConnectedOAuthClient();


    const results = [];

    let postedCount = 0;
    let skippedCount = 0;
    let failedCount = 0;


    for (
      const mongoReviewId
      of mongoReviewIds
    ) {

      let review = null;


      try {

        review =
          await GoogleReview.findById(
            mongoReviewId
          );


        if (!review) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId,
            reason:
              "Review not found",
          });

          continue;
        }


        // -------------------------------------
        // BUSINESS MUST BE ELIGIBLE TODAY
        // -------------------------------------

        if (
          !eligibleClientIds.has(
            String(
              review.clientId
            )
          )
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Business is not eligible for review automation today",
          });

          continue;
        }


        // -------------------------------------
        // NEVER REPLY TWICE
        // -------------------------------------

        if (
          String(
            review.googleReply
              ?.comment ||
            ""
          ).trim()
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Google reply already exists",
          });

          continue;
        }


        // -------------------------------------
        // ONLY GENERATED AI REPLIES
        // -------------------------------------

        if (
          review.aiReply?.status !==
          "generated"
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              `AI reply status is ${review.aiReply?.status || "not_generated"}`,
          });

          continue;
        }


        // -------------------------------------
        // REVIEW DATE CHECK
        // -------------------------------------

        const reviewDate =
          review.reviewCreateTime
            ? new Date(
              review.reviewCreateTime
            )
            : null;


        if (
          !reviewDate ||
          Number.isNaN(
            reviewDate.getTime()
          )
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Invalid review date",
          });

          continue;
        }


        // -------------------------------------
        // LAST 6 MONTHS ONLY
        // -------------------------------------

        if (
          reviewDate <
          sixMonthsAgo
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Review is older than 6 months",
          });

          continue;
        }


        // -------------------------------------
        // 30-DAY HOLD FOR 1 & 2 STAR
        // -------------------------------------

        const hold =
          getReviewReplyHoldStatus(
            review
          );


        if (
          hold.isLocked
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Low-rating review is still inside the 30-day hold period",
          });

          continue;
        }


        // -------------------------------------
        // FINAL AI REPLY
        // -------------------------------------

        const finalReply =
          String(
            review.aiReply
              ?.editedText ||
            review.aiReply
              ?.generatedText ||
            ""
          ).trim();


        if (!finalReply) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Generated reply is empty",
          });

          continue;
        }


        // -------------------------------------
        // GOOGLE REVIEW RESOURCE CHECK
        // -------------------------------------

        if (
          !review.reviewName ||
          !String(
            review.reviewName
          ).includes(
            "/reviews/"
          )
        ) {

          skippedCount++;

          results.push({
            success: false,
            skipped: true,
            mongoReviewId:
              review._id,

            reason:
              "Invalid Google review resource name",
          });

          continue;
        }


        // -------------------------------------
        // AUTO APPROVE
        // -------------------------------------

        review.aiReply.status =
          "approved";

        review.aiReply.approvedAt =
          new Date();

        review.aiReply.lastError =
          "";

        await review.save();


        // -------------------------------------
        // POST TO GOOGLE
        // -------------------------------------

        const replyUrl =
          `https://mybusiness.googleapis.com/v4/${review.reviewName}/reply`;


        const googleResponse =
          await withRetry(
            () =>
              oauth2Client.request({
                url:
                  replyUrl,

                method:
                  "PUT",

                data: {
                  comment:
                    finalReply,
                },

                agent:
                  googleApiAgent,
              }),

            {
              label:
                `Google review reply post ${review._id}`,
            }
          );


        // -------------------------------------
        // SAVE GOOGLE REPLY
        // -------------------------------------

        review.googleReply = {
          comment:
            googleResponse.data
              ?.comment ||
            finalReply,

          updateTime:
            googleResponse.data
              ?.updateTime
              ? new Date(
                googleResponse
                  .data
                  .updateTime
              )
              : new Date(),

          state:
            googleResponse.data
              ?.reviewReplyState ||
            "",

          reviewReplyUrl:
            review.googleReply
              ?.reviewReplyUrl ||
            "",

          policyViolation:
            googleResponse.data
              ?.policyViolation ||
            null,
        };


        review.aiReply.status =
          "posted";

        review.aiReply.postedAt =
          new Date();

        review.aiReply.replySource =
          "automatic";

        review.aiReply.lastError =
          "";


        await review.save();


        postedCount++;


        results.push({
          success: true,

          mongoReviewId:
            review._id,

          clientId:
            review.clientId,

          reviewer:
            review.reviewer
              ?.displayName ||
            "",

          rating:
            review.ratingNumber,

          finalReply,

          googleReply:
            review.googleReply,
        });


      } catch (error) {

        failedCount++;


        if (review) {

          try {

            review.aiReply.status =
              "failed";

            review.aiReply.lastError =
              error.response?.data
                ? JSON.stringify(
                  error.response.data
                )
                : error.message;

            await review.save();

          } catch (
          saveError
          ) {

            console.log(
              "FAILED TO SAVE AUTO REVIEW ERROR:",
              saveError.message
            );
          }
        }


        results.push({
          success: false,

          mongoReviewId,

          error:
            error.response?.data ||
            error.message,
        });
      }
    }


    return {
      day:
        eligibleClients.day,

      requestedCount:
        mongoReviewIds.length,

      postedCount,

      skippedCount,

      failedCount,

      results,
    };
  };

// =====================================================
// RUN MANUAL REVIEW AUTOMATION FOR ONE CLIENT
// =====================================================

const runManualReviewAutomationForClient =
  async ({
    clientId,
    date = new Date(),
  } = {}) => {
    if (!clientId) {
      const error =
        new Error(
          "clientId is required"
        );

      error.statusCode = 400;

      throw error;
    }

    if (
      reviewAutomationRunning
    ) {
      const error =
        new Error(
          "Another review automation run is already in progress"
        );

      error.statusCode = 409;

      throw error;
    }

    if (
      !process.env
        .OPENAI_API_KEY
    ) {
      const error =
        new Error(
          "OPENAI_API_KEY is missing in .env file"
        );

      error.statusCode = 500;

      throw error;
    }

    reviewAutomationRunning =
      true;

    try {
      // -----------------------------------------
      // 1. FIND SELECTED BUSINESS
      // -----------------------------------------

      const expiryReferenceDate =
        new Date(date);


      const client =
        await CtsClient.findOne({
          clientId,

          clientStatus:
            "active",

          serviceStatus:
            "active",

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
                  expiryReferenceDate,
              },
            },
          ],

          apiConnected:
            true,

          googleAccountName: {
            $exists: true,
            $nin: [
              "",
              null,
            ],
          },

          googleLocationName: {
            $exists: true,
            $nin: [
              "",
              null,
            ],
          },

          googleLocationId: {
            $exists: true,
            $nin: [
              "",
              null,
            ],
          },

          "services.reviewReplyManagement":
            true,
        }).lean();

      if (!client) {
        const error =
          new Error(
            "Selected business is not eligible for Review Reply Management"
          );

        error.statusCode =
          400;

        throw error;
      }

      console.log(
        `MANUAL REVIEW AUTOMATION STARTED: ${client.clientId} - ${client.businessName}`
      );

      // -----------------------------------------
      // 2. CONNECT TO GOOGLE
      // -----------------------------------------

      const oauth2Client =
        await getConnectedOAuthClient();

      // -----------------------------------------
      // 3. SYNC LATEST GOOGLE REVIEWS FIRST
      // -----------------------------------------

      const syncResult =
        await withRetry(
          () =>
            syncGoogleReviewsForClient({
              client,
              oauth2Client,
            }),

          {
            label:
              `Manual review sync ${client.clientId}`,
          }
        );

      // -----------------------------------------
      // 4. SIX MONTH CUTOFF
      // -----------------------------------------

      const sixMonthsAgo =
        new Date(date);

      sixMonthsAgo.setMonth(
        sixMonthsAgo.getMonth() -
        6
      );

      // -----------------------------------------
      // 5. GET ALL SAVED REVIEWS
      // -----------------------------------------

      const reviews =
        await GoogleReview.find({
          clientId:
            client.clientId,
        }).sort({
          reviewCreateTime:
            -1,
        });

      const results = [];

      let eligibleCount = 0;
      let generatedCount = 0;
      let retriedCount = 0;
      let postedCount = 0;
      let skippedCount = 0;
      let failedCount = 0;

      // -----------------------------------------
      // 6. PROCESS EVERY REVIEW
      // -----------------------------------------

      for (
        const review
        of reviews
      ) {
        let eligibleStarted =
          false;

        try {
          // -------------------------------------
          // ALREADY REPLIED ON GOOGLE
          // -------------------------------------

          if (
            String(
              review.googleReply
                ?.comment ||
              ""
            ).trim()
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Google reply already exists",
            });

            continue;
          }

          // -------------------------------------
          // VALID REVIEW DATE
          // -------------------------------------

          const reviewDate =
            review
              .reviewCreateTime
              ? new Date(
                review
                  .reviewCreateTime
              )
              : null;

          if (
            !reviewDate ||
            Number.isNaN(
              reviewDate.getTime()
            )
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Invalid review date",
            });

            continue;
          }

          // -------------------------------------
          // LAST 6 MONTHS ONLY
          // -------------------------------------

          if (
            reviewDate <
            sixMonthsAgo
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Review is older than 6 months",
            });

            continue;
          }

          // -------------------------------------
          // VALID RATING
          // -------------------------------------

          const rating =
            Number(
              review.ratingNumber ||
              0
            );

          if (
            rating < 1 ||
            rating > 5
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Invalid Google review rating",
            });

            continue;
          }

          // -------------------------------------
          // VALID GOOGLE REVIEW RESOURCE
          // -------------------------------------

          if (
            !review.reviewName ||
            !String(
              review.reviewName
            ).includes(
              "/reviews/"
            )
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Invalid Google review resource name",
            });

            continue;
          }

          // -------------------------------------
          // 30-DAY HOLD FOR 1 & 2 STAR REVIEWS
          // -------------------------------------

          const hold =
            getReviewReplyHoldStatus(
              review
            );

          if (
            hold.isLocked
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                "Low-rating review is still inside the 30-day hold period",
            });

            continue;
          }

          // -------------------------------------
          // PROTECT EXISTING MANUAL WORK
          // -------------------------------------

          const aiStatus =
            review.aiReply
              ?.status ||
            "not_generated";

          const existingReplyText =
            String(
              review.aiReply
                ?.editedText ||
              review.aiReply
                ?.generatedText ||
              ""
            ).trim();

          const retryFailedPost =
            aiStatus ===
            "failed" &&
            !!existingReplyText;

          if (
            ![
              "not_generated",
              "failed",
            ].includes(
              aiStatus
            )
          ) {
            skippedCount++;

            results.push({
              success:
                false,

              skipped:
                true,

              mongoReviewId:
                review._id,

              reason:
                `Review already has manual AI work with status ${aiStatus}`,
            });

            continue;
          }

          eligibleStarted =
            true;

          eligibleCount++;

          let finalReply =
            existingReplyText;

          // -------------------------------------
          // GENERATE NEW AI REPLY
          // -------------------------------------

          if (
            !retryFailedPost
          ) {
            const prompt =
              buildGoogleReviewReplyPrompt({
                review,
                client,
              });

            const response =
              await withRetry(
                () =>
                  openai
                    .responses
                    .create({
                      model:
                        process.env
                          .OPENAI_TEXT_MODEL ||
                        "gpt-5",

                      input:
                        prompt,
                    }),

                {
                  label:
                    `Manual AI review reply ${review._id}`,
                }
              );

            let generatedReply =
              String(
                response
                  .output_text ||
                ""
              ).trim();

            if (
              !generatedReply
            ) {
              throw new Error(
                "AI did not return a review reply"
              );
            }

            generatedReply =
              generatedReply
                .replace(
                  /^["“]/,
                  ""
                )
                .replace(
                  /["”]$/,
                  ""
                )
                .trim();

            review.aiReply
              .generatedText =
              generatedReply;

            review.aiReply
              .editedText =
              "";

            review.aiReply
              .status =
              "generated";

            review.aiReply
              .generatedAt =
              new Date();

            review.aiReply
              .approvedAt =
              null;

            review.aiReply
              .postedAt =
              null;

            review.aiReply
              .lastError =
              "";

            await review.save();

            finalReply =
              generatedReply;

            generatedCount++;
          } else {
            retriedCount++;
          }

          // -------------------------------------
          // AUTO APPROVE
          // -------------------------------------

          review.aiReply.status =
            "approved";

          review.aiReply.approvedAt =
            new Date();

          review.aiReply.lastError =
            "";

          await review.save();

          // -------------------------------------
          // POST REPLY TO GOOGLE
          // -------------------------------------

          const replyUrl =
            `https://mybusiness.googleapis.com/v4/${review.reviewName}/reply`;

          const googleResponse =
            await withRetry(
              () =>
                oauth2Client.request({
                  url:
                    replyUrl,

                  method:
                    "PUT",

                  data: {
                    comment:
                      finalReply,
                  },

                  agent:
                    googleApiAgent,
                }),

              {
                label:
                  `Manual Google review reply ${review._id}`,
              }
            );

          // -------------------------------------
          // SAVE GOOGLE REPLY
          // -------------------------------------

          review.googleReply = {
            comment:
              googleResponse
                .data
                ?.comment ||
              finalReply,

            updateTime:
              googleResponse
                .data
                ?.updateTime
                ? new Date(
                  googleResponse
                    .data
                    .updateTime
                )
                : new Date(),

            state:
              googleResponse
                .data
                ?.reviewReplyState ||
              "",

            reviewReplyUrl:
              review
                .googleReply
                ?.reviewReplyUrl ||
              "",

            policyViolation:
              googleResponse
                .data
                ?.policyViolation ||
              null,
          };

          review.aiReply.status =
            "posted";

          review.aiReply.postedAt =
            new Date();

          review.aiReply.replySource =
            "manual_bulk";

          review.aiReply.lastError =
            "";

          review.lastSyncedAt =
            new Date();

          await review.save();

          postedCount++;

          results.push({
            success:
              true,

            clientId:
              client.clientId,

            mongoReviewId:
              review._id,

            reviewer:
              review.reviewer
                ?.displayName ||
              "",

            rating:
              review.ratingNumber,

            finalReply,
          });
        } catch (error) {
          failedCount++;

          try {
            /*
             * If AI generation failed before
             * any text was created, leave the
             * review eligible for another run.
             */

            const savedReply =
              String(
                review.aiReply
                  ?.generatedText ||
                review.aiReply
                  ?.editedText ||
                ""
              ).trim();

            if (
              savedReply
            ) {
              review.aiReply
                .status =
                "failed";
            } else {
              review.aiReply
                .status =
                "not_generated";
            }

            review.aiReply
              .lastError =
              error.response?.data
                ? JSON.stringify(
                  error.response
                    .data
                )
                : error.message;

            await review.save();
          } catch (
          saveError
          ) {
            console.log(
              "FAILED TO SAVE MANUAL REVIEW ERROR:",
              saveError.message
            );
          }

          results.push({
            success:
              false,

            skipped:
              false,

            eligible:
              eligibleStarted,

            mongoReviewId:
              review._id,

            error:
              error.response?.data ||
              error.message,
          });
        }
      }

      console.log(
        `MANUAL REVIEW AUTOMATION FINISHED: ${client.clientId}`,
        {
          eligibleCount,
          generatedCount,
          retriedCount,
          postedCount,
          skippedCount,
          failedCount,
        }
      );

      return {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        sixMonthCutoff:
          sixMonthsAgo,

        sync: {
          reviewsFetched:
            syncResult.sync
              ?.reviewsFetched ||
            0,

          reviewsSaved:
            syncResult.sync
              ?.reviewsSaved ||
            0,

          unrepliedReviews:
            syncResult.sync
              ?.unrepliedReviews ||
            0,
        },

        totalReviews:
          reviews.length,

        eligibleCount,

        generatedCount,

        retriedCount,

        postedCount,

        skippedCount,

        failedCount,

        results,
      };
    } finally {
      reviewAutomationRunning =
        false;

      console.log(
        "MANUAL REVIEW AUTOMATION JOB LOCK RELEASED"
      );
    }
  };

// =====================================================
// RUN COMPLETE REVIEW AUTOMATION FOR TODAY
// =====================================================

const runTodayReviewAutomation =
  async ({
    date = new Date(),
  } = {}) => {

    // =========================================
    // JOB LOCK
    // =========================================

    if (
      reviewAutomationRunning
    ) {

      console.log(
        "REVIEW AUTOMATION SKIPPED: another run is already in progress"
      );


      return {
        skipped: true,

        reason:
          "Review automation is already running",

        message:
          "Another review automation run is already in progress",
      };
    }


    reviewAutomationRunning =
      true;


    try {

      console.log(
        "=============================================="
      );

      console.log(
        "REVIEW AUTOMATION STARTED"
      );


      // =========================================
      // STEP 1 - SYNC TODAY'S BUSINESSES
      // =========================================

      const syncResult =
        await syncTodayEligibleReviewClients({
          date,
        });


      console.log(
        "REVIEW AUTOMATION SYNC FINISHED",
        {
          totalClients:
            syncResult.totalClients,

          reviewsFetched:
            syncResult.totals
              ?.reviewsFetched ||
            0,

          unrepliedReviews:
            syncResult.totals
              ?.unrepliedReviews ||
            0,
        }
      );


      // =========================================
      // STEP 2 - GENERATE ELIGIBLE AI REPLIES
      // =========================================

      const generationResult =
        await generateTodayEligibleReviewReplies({
          date,
        });


      console.log(
        "REVIEW AUTOMATION AI GENERATION FINISHED",
        {
          eligibleReviews:
            generationResult
              .eligibleReviewCount,

          generated:
            generationResult
              .generatedCount,

          failed:
            generationResult
              .failedCount,
        }
      );


      // =========================================
      // STEP 3 - COLLECT GENERATED REVIEW IDS
      // =========================================

      const generatedReviewIds =
        generationResult.results
          .filter(
            (item) =>
              item.success === true &&
              item.mongoReviewId
          )
          .map(
            (item) =>
              String(
                item.mongoReviewId
              )
          );


      // =========================================
      // STEP 4 - POST TO GOOGLE
      // =========================================

      let postingResult = {
        requestedCount: 0,
        postedCount: 0,
        skippedCount: 0,
        failedCount: 0,
        results: [],
      };


      if (
        generatedReviewIds.length >
        0
      ) {

        postingResult =
          await postAutomaticReviewReplies({
            mongoReviewIds:
              generatedReviewIds,

            date,
          });
      }


      console.log(
        "REVIEW AUTOMATION GOOGLE POSTING FINISHED",
        {
          requested:
            postingResult
              .requestedCount,

          posted:
            postingResult
              .postedCount,

          skipped:
            postingResult
              .skippedCount,

          failed:
            postingResult
              .failedCount,
        }
      );


      console.log(
        "REVIEW AUTOMATION COMPLETED"
      );

      console.log(
        "=============================================="
      );


      return {
        skipped: false,

        day:
          syncResult.day,

        sync: {
          totalClients:
            syncResult.totalClients,

          successCount:
            syncResult.successCount,

          failedCount:
            syncResult.failedCount,

          totals:
            syncResult.totals,
        },

        generation: {
          maxRepliesPerBusiness:
            generationResult
              .maxRepliesPerBusiness,

          eligibleReviewCount:
            generationResult
              .eligibleReviewCount,

          selectedForThisRun:
            generationResult
              .selectedForThisRun,

          deferredByLimit:
            generationResult
              .deferredByLimit,

          generatedCount:
            generationResult
              .generatedCount,

          skippedCount:
            generationResult
              .skippedCount,

          failedCount:
            generationResult
              .failedCount,
        },

        posting: {
          requestedCount:
            postingResult
              .requestedCount,

          postedCount:
            postingResult
              .postedCount,

          skippedCount:
            postingResult
              .skippedCount,

          failedCount:
            postingResult
              .failedCount,
        },
      };

    } finally {

      // =========================================
      // ALWAYS RELEASE JOB LOCK
      // =========================================

      reviewAutomationRunning =
        false;


      console.log(
        "REVIEW AUTOMATION JOB LOCK RELEASED"
      );
    }
  };


module.exports = {
  getIndiaDayName,
  getTodayEligibleReviewClients,
  syncTodayEligibleReviewClients,
  previewTodayReviewReplies,
  generateTodayEligibleReviewReplies,
  postAutomaticReviewReplies,
  runManualReviewAutomationForClient,
  runTodayReviewAutomation,
};