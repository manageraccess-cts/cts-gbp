const CtsClient =
  require("../models/CtsClient");

const GoogleReview =
  require("../models/GoogleReview");

const openai =
  require("../config/openaiClient");

const {
  googleApiAgent,
  getConnectedOAuthClient,
} = require(
  "../config/googleClient"
);

const {
  syncGoogleReviewsForClient,
  syncAllReviewManagementClients,
} = require(
  "../services/googleReviewService"
);

const {
  buildGoogleReviewReplyPrompt,
} = require(
  "../services/reviewReplyService"
);

const {
  getReviewReplyHoldStatus,
  blockReviewReplyDuringHold,
} = require(
  "../utils/reviewUtils"
);

const {
  getTodayEligibleReviewClients,
  syncTodayEligibleReviewClients,
  previewTodayReviewReplies,
  generateTodayEligibleReviewReplies,
  postAutomaticReviewReplies,
  runManualReviewAutomationForClient,
  runTodayReviewAutomation,
} = require(
  "../services/reviewAutomationService"
);


// =====================================================
// SYNC REVIEWS FOR ONE CLIENT
// =====================================================

const syncClientReviews = async (
  req,
  res
) => {
  try {
    const { clientId } =
      req.params;

    const client =
      await CtsClient.findOne({
        clientId,
      }).lean();

    if (!client) {
      return res.status(404).json({
        message:
          "CTS client not found",
      });
    }

    const result =
      await syncGoogleReviewsForClient({
        client,
      });

    const recentReviews =
      await GoogleReview.find({
        clientId:
          client.clientId,
      })
        .sort({
          reviewUpdateTime: -1,
          reviewCreateTime: -1,
        })
        .limit(20)
        .lean();

    res.json({
      message:
        "Google reviews fetched and saved successfully",

      client: {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        googleBusinessTitle:
          client.googleBusinessTitle ||
          "",
      },

      googleSummary:
        result.googleSummary,

      sync:
        result.sync,

      recentReviews,
    });
  } catch (error) {
    console.log(
      "GOOGLE REVIEW SYNC ERROR:",
      error.response?.data ||
        error.message
    );

    res.status(500).json({
      message:
        "Failed to fetch Google reviews",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


// =====================================================
// SYNC ALL REVIEW MANAGEMENT CLIENTS
// =====================================================

const syncAllReviews = async (
  req,
  res
) => {
  try {
    const result =
      await syncAllReviewManagementClients();

    res.json({
      message:
        "Review sync completed for eligible CTS clients",

      ...result,
    });
  } catch (error) {
    console.log(
      "REVIEW SYNC ALL ERROR:",
      error.response?.data ||
        error.message
    );

    res.status(500).json({
      message:
        "Failed to sync reviews for all clients",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


// =====================================================
// GET SAVED REVIEWS
// =====================================================

const getClientReviews = async (
  req,
  res
) => {
  try {
    const { clientId } =
      req.params;

    const page = Math.max(
      Number(req.query.page) || 1,
      1
    );

    const limit = Math.min(
      Math.max(
        Number(req.query.limit) ||
          20,
        1
      ),
      50
    );

    const skip =
      (page - 1) * limit;

    const client =
      await CtsClient.findOne({
        clientId,
      }).lean();

    if (!client) {
      return res.status(404).json({
        message:
          "CTS client not found",
      });
    }

    const totalReviews =
      await GoogleReview.countDocuments({
        clientId,
      });

    const reviews =
      await GoogleReview.find({
        clientId,
      })
        .sort({
          reviewUpdateTime: -1,
          reviewCreateTime: -1,
        })
        .skip(skip)
        .limit(limit)
        .lean();

    const reviewsWithReplyHold =
      reviews.map(
        (review) => ({
          ...review,

          replyHold:
            getReviewReplyHoldStatus(
              review
            ),
        })
      );

    res.json({
      message:
        "Saved Google reviews fetched successfully",

      client: {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        googleBusinessTitle:
          client.googleBusinessTitle ||
          "",
      },

      pagination: {
        page,
        limit,
        totalReviews,

        totalPages:
          Math.ceil(
            totalReviews /
              limit
          ),
      },

      reviews:
        reviewsWithReplyHold,
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to fetch saved Google reviews",

      error:
        error.message,
    });
  }
};


// =====================================================
// GENERATE AI REVIEW REPLY
// =====================================================

const generateReviewReply = async (
  req,
  res
) => {
  try {
    const {
      mongoReviewId,
    } = req.params;

    if (
      !process.env
        .OPENAI_API_KEY
    ) {
      return res.status(500).json({
        message:
          "OPENAI_API_KEY is missing in .env file",
      });
    }

    const review =
      await GoogleReview.findById(
        mongoReviewId
      );

    if (!review) {
      return res.status(404).json({
        message:
          "Google review not found",
      });
    }

    const client =
      await CtsClient.findOne({
        clientId:
          review.clientId,
      }).lean();

    if (!client) {
      return res.status(404).json({
        message:
          "CTS client not found for this review",
      });
    }

    if (
      !client.services
        ?.reviewReplyManagement
    ) {
      return res.status(400).json({
        message:
          "Review Reply Management service is not enabled for this client",
      });
    }

    if (
      review.googleReply?.comment &&
      review.googleReply.comment.trim()
    ) {
      return res.status(400).json({
        message:
          "This review already has a Google reply. AI reply generation has been blocked to avoid accidentally replacing an existing reply.",

        existingGoogleReply:
          review.googleReply.comment,
      });
    }

    if (
      blockReviewReplyDuringHold(
        review,
        res
      )
    ) {
      return;
    }

    const prompt =
      buildGoogleReviewReplyPrompt({
        review,
        client,
      });

    const response =
      await openai.responses.create({
        model:
          process.env
            .OPENAI_TEXT_MODEL ||
          "gpt-5",

        input:
          prompt,
      });

    let generatedReply =
      String(
        response.output_text ||
          ""
      ).trim();

    if (!generatedReply) {
      throw new Error(
        "AI did not return a review reply"
      );
    }

    generatedReply =
      generatedReply
        .replace(/^["“]/, "")
        .replace(/["”]$/, "")
        .trim();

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

    res.json({
      message:
        "AI review reply generated successfully",

      review: {
        _id:
          review._id,

        clientId:
          review.clientId,

        reviewer:
          review.reviewer,

        ratingNumber:
          review.ratingNumber,

        starRating:
          review.starRating,

        comment:
          review.comment,

        googleReply:
          review.googleReply,

        aiReply:
          review.aiReply,
      },
    });
  } catch (error) {
    console.log(
      "AI REVIEW REPLY ERROR:",
      error.message
    );

    res.status(500).json({
      message:
        "Failed to generate AI review reply",

      error:
        error.response?.data ||
        error.message,
    });
  }
};


// =====================================================
// EDIT AI REVIEW REPLY
// =====================================================

const editReviewReply = async (
  req,
  res
) => {
  try {
    const {
      mongoReviewId,
    } = req.params;

    const {
      replyText,
    } = req.body;

    if (
      !replyText ||
      !String(
        replyText
      ).trim()
    ) {
      return res.status(400).json({
        message:
          "replyText is required",
      });
    }

    const review =
      await GoogleReview.findById(
        mongoReviewId
      );

    if (!review) {
      return res.status(404).json({
        message:
          "Google review not found",
      });
    }

    if (
      review.googleReply?.comment &&
      review.googleReply.comment.trim()
    ) {
      return res.status(400).json({
        message:
          "This review already has a Google reply. Editing is blocked.",
      });
    }

    if (
      blockReviewReplyDuringHold(
        review,
        res
      )
    ) {
      return;
    }

    if (
      !review.aiReply
        ?.generatedText ||
      !review.aiReply
        .generatedText
        .trim()
    ) {
      return res.status(400).json({
        message:
          "Generate an AI reply before editing it",
      });
    }

    review.aiReply.editedText =
      String(
        replyText
      ).trim();

    review.aiReply.status =
      "edited";

    review.aiReply.approvedAt =
      null;

    review.aiReply.postedAt =
      null;

    review.aiReply.lastError =
      "";

    await review.save();

    res.json({
      message:
        "Review reply edited successfully",

      review: {
        _id:
          review._id,

        reviewer:
          review.reviewer,

        ratingNumber:
          review.ratingNumber,

        comment:
          review.comment,

        aiReply:
          review.aiReply,
      },
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to edit review reply",

      error:
        error.message,
    });
  }
};


// =====================================================
// APPROVE AI REVIEW REPLY
// =====================================================

const approveReviewReply = async (
  req,
  res
) => {
  try {
    const {
      mongoReviewId,
    } = req.params;

    const review =
      await GoogleReview.findById(
        mongoReviewId
      );

    if (!review) {
      return res.status(404).json({
        message:
          "Google review not found",
      });
    }

    if (
      review.googleReply?.comment &&
      review.googleReply.comment.trim()
    ) {
      return res.status(400).json({
        message:
          "This review already has a Google reply. Approval is blocked.",
      });
    }

    if (
      blockReviewReplyDuringHold(
        review,
        res
      )
    ) {
      return;
    }

    const editedReply =
      String(
        review.aiReply
          ?.editedText || ""
      ).trim();

    const generatedReply =
      String(
        review.aiReply
          ?.generatedText || ""
      ).trim();

    const finalReply =
      editedReply ||
      generatedReply;

    if (!finalReply) {
      return res.status(400).json({
        message:
          "No generated or edited reply is available to approve",
      });
    }

    review.aiReply.editedText =
      finalReply;

    review.aiReply.status =
      "approved";

    review.aiReply.approvedAt =
      new Date();

    review.aiReply.postedAt =
      null;

    review.aiReply.lastError =
      "";

    await review.save();

    res.json({
      message:
        "Review reply approved successfully",

      finalReply,

      review: {
        _id:
          review._id,

        reviewer:
          review.reviewer,

        ratingNumber:
          review.ratingNumber,

        comment:
          review.comment,

        aiReply:
          review.aiReply,
      },
    });
  } catch (error) {
    res.status(500).json({
      message:
        "Failed to approve review reply",

      error:
        error.message,
    });
  }
};


// =====================================================
// POST APPROVED REVIEW REPLY TO GOOGLE
// =====================================================

const postReviewReply = async (
  req,
  res
) => {
  let review = null;

  try {
    const {
      mongoReviewId,
    } = req.params;

    review =
      await GoogleReview.findById(
        mongoReviewId
      );

    if (!review) {
      return res.status(404).json({
        message:
          "Google review not found",
      });
    }

    const client =
      await CtsClient.findOne({
        clientId:
          review.clientId,
      }).lean();

    if (!client) {
      return res.status(404).json({
        message:
          "CTS client not found for this review",
      });
    }

    if (
      !client.services
        ?.reviewReplyManagement
    ) {
      return res.status(400).json({
        message:
          "Review Reply Management service is not enabled for this client",
      });
    }

    if (
      review.googleReply?.comment &&
      String(
        review.googleReply.comment
      ).trim()
    ) {
      return res.status(400).json({
        message:
          "This review already has a Google reply. Posting has been blocked to avoid replacing the existing reply.",

        existingGoogleReply:
          review.googleReply.comment,
      });
    }

    if (
      blockReviewReplyDuringHold(
        review,
        res
      )
    ) {
      return;
    }

    if (
      ![
        "approved",
        "failed",
      ].includes(
        review.aiReply?.status
      )
    ) {
      return res.status(400).json({
        message:
          "Review reply must be approved before posting to Google",

        currentStatus:
          review.aiReply?.status ||
          "not_generated",
      });
    }

    const finalReply =
      String(
        review.aiReply
          ?.editedText ||
        review.aiReply
          ?.generatedText ||
        ""
      ).trim();

    if (!finalReply) {
      return res.status(400).json({
        message:
          "Approved reply text is empty",
      });
    }

    if (!review.reviewName) {
      return res.status(400).json({
        message:
          "Google review resource name is missing",
      });
    }

    if (
      !String(
        review.reviewName
      ).includes(
        "/reviews/"
      )
    ) {
      return res.status(400).json({
        message:
          "Invalid Google review resource name",

        reviewName:
          review.reviewName,
      });
    }

    const oauth2Client =
      await getConnectedOAuthClient();

    const replyUrl =
      `https://mybusiness.googleapis.com/v4/${review.reviewName}/reply`;

    const googleReplyResponse =
      await oauth2Client.request({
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
      });

    review.googleReply = {
      comment:
        googleReplyResponse.data
          ?.comment ||
        finalReply,

      updateTime:
        googleReplyResponse.data
          ?.updateTime
          ? new Date(
              googleReplyResponse
                .data
                .updateTime
            )
          : new Date(),

      state:
        googleReplyResponse.data
          ?.reviewReplyState ||
        "",

      reviewReplyUrl:
        review.googleReply
          ?.reviewReplyUrl ||
        "",

      policyViolation:
        googleReplyResponse.data
          ?.policyViolation ||
        null,
    };

    review.aiReply.status =
  "posted";

review.aiReply.postedAt =
  new Date();

review.aiReply.replySource =
  "individual";

review.aiReply.lastError =
  "";

    await review.save();

    let refreshedGoogleReview =
      null;

    try {
      const reviewResponse =
        await oauth2Client.request({
          url:
            `https://mybusiness.googleapis.com/v4/${review.reviewName}`,

          method:
            "GET",

          agent:
            googleApiAgent,
        });

      refreshedGoogleReview =
        reviewResponse.data;

      const refreshedReply =
        reviewResponse.data
          ?.reviewReply || {};

      review.googleReply = {
        comment:
          refreshedReply.comment ||
          review.googleReply
            .comment ||
          finalReply,

        updateTime:
          refreshedReply.updateTime
            ? new Date(
                refreshedReply
                  .updateTime
              )
            : review.googleReply
                .updateTime,

        state:
          refreshedReply
            .reviewReplyState ||
          review.googleReply
            .state ||
          "",

        reviewReplyUrl:
          reviewResponse.data
            ?.reviewReplyUrl ||
          review.googleReply
            ?.reviewReplyUrl ||
          "",

        policyViolation:
          refreshedReply
            .policyViolation ||
          review.googleReply
            ?.policyViolation ||
          null,
      };

      review.lastSyncedAt =
        new Date();

      review.rawGoogleData =
        reviewResponse.data;

      await review.save();
    } catch (refreshError) {
      console.log(
        "REVIEW POSTED BUT REFRESH FAILED:",
        refreshError.response
          ?.data ||
          refreshError.message
      );
    }

    res.json({
      message:
        "Approved review reply sent to Google successfully",

      finalReply,

      googleReply:
        review.googleReply,

      aiReply:
        review.aiReply,

      googleModerationState:
        review.googleReply
          ?.state ||
        "UNKNOWN",

      googleResponse:
        refreshedGoogleReview ||
        googleReplyResponse.data,
    });
  } catch (error) {
    console.log(
      "GOOGLE REVIEW REPLY ERROR:",
      error.response?.data ||
        error.message
    );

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
      } catch (saveError) {
        console.log(
          "FAILED TO SAVE REVIEW ERROR:",
          saveError.message
        );
      }
    }

    res.status(500).json({
      message:
        "Failed to post review reply to Google",

      error:
        error.response?.data ||
        error.message,
    });
  }
};

// =====================================================
// GET REVIEW REPLY HISTORY
// =====================================================

const getReviewReplyHistory =
  async (
    req,
    res
  ) => {
    try {
      const formatter =
        new Intl.DateTimeFormat(
          "en-CA",
          {
            timeZone:
              "Asia/Kolkata",

            year:
              "numeric",

            month:
              "2-digit",

            day:
              "2-digit",
          }
        );

      const today =
        formatter.format(
          new Date()
        );

      const selectedDate =
        String(
          req.query.date ||
            today
        ).trim();

      const source =
        String(
          req.query.source ||
            "all"
        ).trim();

      const ratingRaw =
        String(
          req.query.rating ||
            ""
        ).trim();

      const clientId =
        String(
          req.query.clientId ||
            ""
        ).trim();

      // -----------------------------------------
      // DATE VALIDATION
      // -----------------------------------------

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(
          selectedDate
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid date format. Use YYYY-MM-DD.",
          });
      }

      const startDate =
        new Date(
          `${selectedDate}T00:00:00.000+05:30`
        );

      if (
        Number.isNaN(
          startDate.getTime()
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid history date",
          });
      }

      const endDate =
        new Date(
          startDate.getTime() +
            24 *
              60 *
              60 *
              1000
        );

      // -----------------------------------------
      // SOURCE VALIDATION
      // -----------------------------------------

      const allowedSources =
        new Set([
          "all",
          "automatic",
          "manual_bulk",
          "individual",
          "legacy",
        ]);

      if (
        !allowedSources.has(
          source
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid reply source",
          });
      }

      // -----------------------------------------
      // BUILD QUERY
      // -----------------------------------------

      const query = {
        "aiReply.status":
          "posted",

        "aiReply.postedAt": {
          $gte:
            startDate,

          $lt:
            endDate,
        },
      };

      if (clientId) {
        query.clientId =
          clientId;
      }

      if (
        source ===
        "legacy"
      ) {
        query[
          "aiReply.replySource"
        ] = {
          $in: [
            "",
            null,
          ],
        };
      } else if (
        source !==
        "all"
      ) {
        query[
          "aiReply.replySource"
        ] = source;
      }

      if (ratingRaw) {
        const rating =
          Number(
            ratingRaw
          );

        if (
          !Number.isInteger(
            rating
          ) ||
          rating < 1 ||
          rating > 5
        ) {
          return res
            .status(400)
            .json({
              message:
                "Rating must be between 1 and 5",
            });
        }

        query.ratingNumber =
          rating;
      }

      // -----------------------------------------
      // GET POSTED REVIEWS
      // -----------------------------------------

      const reviews =
        await GoogleReview.find(
          query
        )
          .select(
            [
              "_id",
              "clientId",
              "businessName",
              "reviewId",
              "reviewName",
              "reviewer",
              "ratingNumber",
              "starRating",
              "comment",
              "reviewCreateTime",
              "googleReply",
              "aiReply.generatedText",
              "aiReply.editedText",
              "aiReply.status",
              "aiReply.postedAt",
              "aiReply.replySource",
            ].join(" ")
          )
          .sort({
            "aiReply.postedAt":
              -1,

            _id:
              -1,
          })
          .lean();

      // -----------------------------------------
      // BUILD BUSINESS GROUPS
      // -----------------------------------------

      const businessMap =
        new Map();

      const sourceCounts = {
        automatic:
          0,

        manualBulk:
          0,

        individual:
          0,

        legacy:
          0,
      };

      const ratingCounts = {
        5: 0,
        4: 0,
        3: 0,
        2: 0,
        1: 0,
      };

      for (
        const review
        of reviews
      ) {
        const replySource =
          String(
            review.aiReply
              ?.replySource ||
              ""
          ).trim();

        if (
          replySource ===
          "automatic"
        ) {
          sourceCounts
            .automatic += 1;
        } else if (
          replySource ===
          "manual_bulk"
        ) {
          sourceCounts
            .manualBulk += 1;
        } else if (
          replySource ===
          "individual"
        ) {
          sourceCounts
            .individual += 1;
        } else {
          sourceCounts
            .legacy += 1;
        }

        const rating =
          Number(
            review.ratingNumber ||
              0
          );

        if (
          ratingCounts[
            rating
          ] !== undefined
        ) {
          ratingCounts[
            rating
          ] += 1;
        }

        const key =
          String(
            review.clientId ||
              "unknown"
          );

        if (
          !businessMap.has(
            key
          )
        ) {
          businessMap.set(
            key,
            {
              clientId:
                review.clientId ||
                "",

              businessName:
                review.businessName ||
                review.clientId ||
                "Unknown Business",

              totalReplies:
                0,

              reviews:
                [],
            }
          );
        }

        const business =
          businessMap.get(
            key
          );

        business.totalReplies +=
          1;

        business.reviews.push({
          mongoReviewId:
            review._id,

          reviewId:
            review.reviewId ||
            "",

          reviewerName:
            review.reviewer
              ?.displayName ||
            "Google Customer",

          reviewerPhoto:
            review.reviewer
              ?.profilePhotoUrl ||
            "",

          rating:
            review.ratingNumber ||
            0,

          reviewComment:
            review.comment ||
            "",

          reviewCreateTime:
            review.reviewCreateTime,

          replyText:
            review.googleReply
              ?.comment ||
            review.aiReply
              ?.editedText ||
            review.aiReply
              ?.generatedText ||
            "",

          replySource:
            replySource ||
            "legacy",

          postedAt:
            review.aiReply
              ?.postedAt ||
            null,

          googleState:
            review.googleReply
              ?.state ||
            "",
        });
      }

      const businesses =
        Array.from(
          businessMap.values()
        );

      res.json({
        message:
          "Review reply history fetched successfully",

        date:
          selectedDate,

        filters: {
          source,
          rating:
            ratingRaw ||
            "",
          clientId,
        },

        summary: {
          totalReplies:
            reviews.length,

          totalBusinesses:
            businesses.length,

          automatic:
            sourceCounts
              .automatic,

          manualBulk:
            sourceCounts
              .manualBulk,

          individual:
            sourceCounts
              .individual,

          legacy:
            sourceCounts
              .legacy,

          ratingCounts,
        },

        businesses,
      });
    } catch (error) {
      console.log(
        "REVIEW REPLY HISTORY ERROR:",
        error
      );

      res
        .status(500)
        .json({
          message:
            "Failed to load review reply history",

          error:
            error.message,
        });
    }
  };

// =====================================================
// GET TODAY'S REVIEW AUTOMATION CLIENTS
// =====================================================

const getTodayReviewAutomationClients = async (
    req,
    res
  ) => {
    try {
      const result =
        await getTodayEligibleReviewClients();


      res.json({
        message:
          "Today's review automation clients fetched successfully",

        ...result,
      });

    } catch (error) {
      console.log(
        "REVIEW AUTOMATION ELIGIBLE CLIENTS ERROR:",
        error.message
      );


      res
        .status(500)
        .json({
          message:
            "Failed to fetch today's review automation clients",

          error:
            error.message,
        });
    }
  };

// =====================================================
// SYNC TODAY'S REVIEW AUTOMATION CLIENTS
// =====================================================

const syncTodayReviewAutomationClients = async (
    req,
    res
  ) => {
    try {

      const result =
        await syncTodayEligibleReviewClients();


      res.json({
        message:
          "Today's review automation sync completed",

        ...result,
      });

    } catch (error) {

      console.log(
        "TODAY REVIEW AUTOMATION SYNC ERROR:",
        error.response?.data ||
          error.message
      );


      res
        .status(500)
        .json({
          message:
            "Failed to sync today's review automation clients",

          error:
            error.response?.data ||
            error.message,
        });
    }
  };

  // =====================================================
// PREVIEW TODAY'S AUTOMATIC REVIEW REPLIES
// =====================================================

const previewTodayReviewAutomation =
  async (
    req,
    res
  ) => {
    try {

      const result =
        await previewTodayReviewReplies();


      res.json({
        message:
          "Review automation preview generated successfully",

        ...result,
      });

    } catch (error) {

      console.log(
        "REVIEW AUTOMATION PREVIEW ERROR:",
        error.response?.data ||
          error.message
      );


      res
        .status(500)
        .json({
          message:
            "Failed to preview review automation",

          error:
            error.response?.data ||
            error.message,
        });
    }
  };

// =====================================================
// GENERATE TODAY'S AUTOMATIC REVIEW REPLIES
// =====================================================

const generateTodayReviewAutomationReplies =
  async (
    req,
    res
  ) => {
    try {

      const result =
        await generateTodayEligibleReviewReplies();


      res.json({
        message:
          "Today's automatic review replies generated successfully",

        ...result,
      });

    } catch (error) {

      console.log(
        "AUTO REVIEW REPLY GENERATION ERROR:",
        error.response?.data ||
          error.message
      );


      res.status(500).json({
        message:
          "Failed to generate automatic review replies",

        error:
          error.response?.data ||
          error.message,
      });
    }
  };

  // =====================================================
// POST AUTOMATIC REVIEW REPLIES
// =====================================================

const postTodayReviewAutomationReplies =
  async (
    req,
    res
  ) => {
    try {

      const {
        mongoReviewIds,
      } = req.body;


      const result =
        await postAutomaticReviewReplies({
          mongoReviewIds,
        });


      res.json({
        message:
          "Automatic review reply posting completed",

        ...result,
      });

    } catch (error) {

      console.log(
        "AUTO REVIEW POST ERROR:",
        error.response?.data ||
          error.message
      );


      res.status(500).json({
        message:
          "Failed to post automatic review replies",

        error:
          error.response?.data ||
          error.message,
      });
    }
  };

  // =====================================================
// MANUALLY REPLY TO ALL ELIGIBLE REVIEWS
// FOR ONE SELECTED BUSINESS
// =====================================================

const runClientReviewAutomationNow =
  async (
    req,
    res
  ) => {
    try {
      const {
        clientId,
      } = req.params;

      const result =
        await runManualReviewAutomationForClient({
          clientId,
        });

      res.json({
        message:
          "Manual review reply run completed",

        ...result,
      });
    } catch (error) {
      console.log(
        "MANUAL CLIENT REVIEW AUTOMATION ERROR:",
        error.response?.data ||
          error.message
      );

      res
        .status(
          error.statusCode ||
            500
        )
        .json({
          message:
            error.statusCode
              ? error.message
              : "Manual review reply run failed",

          error:
            error.statusCode
              ? undefined
              : error.response
                  ?.data ||
                error.message,
        });
    }
  };

  // =====================================================
// RUN COMPLETE REVIEW AUTOMATION NOW
// =====================================================

const runTodayReviewAutomationNow =
  async (
    req,
    res
  ) => {

    try {

      const result =
        await runTodayReviewAutomation();


      res.json({
        message:
          "Today's complete review automation finished",

        ...result,
      });

    } catch (error) {

      console.log(
        "COMPLETE REVIEW AUTOMATION ERROR:",
        error.response?.data ||
          error.message
      );


      res.status(500).json({
        message:
          "Complete review automation failed",

        error:
          error.response?.data ||
          error.message,
      });
    }
  };


module.exports = {
  syncClientReviews,
  syncAllReviews,
  getClientReviews,
  generateReviewReply,
  editReviewReply,
  approveReviewReply,
  postReviewReply,
  getReviewReplyHistory,
  getTodayReviewAutomationClients,
  syncTodayReviewAutomationClients,
  previewTodayReviewAutomation,
  generateTodayReviewAutomationReplies,
  postTodayReviewAutomationReplies,
  runClientReviewAutomationNow,
  runTodayReviewAutomationNow,
};