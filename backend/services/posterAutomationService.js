const CtsClient = require(
  "../models/CtsClient"
);

const GeneratedPost = require(
  "../models/GeneratedPost"
);

const {
  checkAiPostEligibility,
} = require(
  "../utils/aiPostUtils"
);

const {
  generateAiContentForClient,
  generatePosterForPost,
  publishGeneratedPostToGoogle,
} = require(
  "./aiPosterService"
);

let posterAutomationRunning = false;


// =====================================================
// INDIA DATE / SCHEDULE HELPERS
// =====================================================

const getIndiaCalendarParts = (
  date = new Date()
) => {
  const parts =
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

        weekday:
          "long",
      }
    ).formatToParts(date);

  const values = {};

  for (
    const part of parts
  ) {
    if (
      part.type !==
      "literal"
    ) {
      values[
        part.type
      ] = part.value;
    }
  }

  return {
    year:
      Number(
        values.year
      ),

    month:
      Number(
        values.month
      ),

    day:
      Number(
        values.day
      ),

    weekday:
      values.weekday,
  };
};


// =====================================================
// ISO WEEK KEY
// Example: 2026-W44
// =====================================================

const getIsoWeekKey = ({
  year,
  month,
  day,
}) => {
  const date =
    new Date(
      Date.UTC(
        year,
        month - 1,
        day
      )
    );

  const dayNumber =
    date.getUTCDay() ||
    7;

  date.setUTCDate(
    date.getUTCDate() +
      4 -
      dayNumber
  );

  const weekYear =
    date.getUTCFullYear();

  const yearStart =
    new Date(
      Date.UTC(
        weekYear,
        0,
        1
      )
    );

  const weekNumber =
    Math.ceil(
      (
        (
          date -
          yearStart
        ) /
          86400000 +
        1
      ) /
        7
    );

  return `${weekYear}-W${String(
    weekNumber
  ).padStart(
    2,
    "0"
  )}`;
};


// =====================================================
// BUILD CURRENT INDIA SCHEDULE KEYS
// =====================================================

const getIndiaScheduleKeys = (
  date = new Date()
) => {
  const {
    year,
    month,
    day,
    weekday,
  } =
    getIndiaCalendarParts(
      date
    );

  const monthText =
    String(month).padStart(
      2,
      "0"
    );

  const dayText =
    String(day).padStart(
      2,
      "0"
    );

  return {
    year,
    month,
    day,

    dayName:
      weekday,

    dateKey:
      `${dayText}/${monthText}/${year}`,

    monthKey:
      `${year}-${monthText}`,

    weekKey:
      getIsoWeekKey({
        year,
        month,
        day,
      }),
  };
};


// =====================================================
// GET CLIENTS SCHEDULED FOR TODAY
// =====================================================

const getTodayScheduledPosterClients =
  async ({
    date = new Date(),
  } = {}) => {
    const schedule =
      getIndiaScheduleKeys(
        date
      );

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

        "services.gbpOptimization":
          true,

        "services.gbpMonthlyPosting":
          true,

        "services.aiWeeklyPoster":
          true,

        "postingSettings.autoPostEnabled":
          true,

        "postingSettings.postFrequency":
          "weekly",

        "postingSettings.postDay":
          schedule.dayName,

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
                new Date(),
            },
          },
        ],
      })
        .sort({
          clientId: 1,
        })
        .lean();

    return {
      schedule,
      clients,
    };
  };


// =====================================================
// CHECK ONE CLIENT FOR AUTOMATION
// =====================================================

const inspectClientForPosterAutomation =
  async ({
    client,
    schedule,
  }) => {
    const eligibilityError =
      checkAiPostEligibility(
        client
      );

    if (
      eligibilityError
    ) {
      return {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        action:
          "skip",

        reason:
          eligibilityError,
      };
    }


    // =================================================
    // WEEKLY DUPLICATE PROTECTION
    // =================================================

    const existingWeeklyPost =
      await GeneratedPost
        .findOne({
          clientId:
            client.clientId,

          postType:
            "weekly-auto",

          "automation.weekKey":
            schedule.weekKey,
        })
        .select(
          "_id status automation.weekKey createdAt googlePost.postName"
        )
        .lean();

    if (
      existingWeeklyPost
    ) {
      return {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        action:
          "skip",

        reason:
          "Automatic poster already exists for this week",

        existingPostId:
          String(
            existingWeeklyPost._id
          ),

        existingStatus:
          existingWeeklyPost.status,
      };
    }


    // =================================================
    // MONTHLY LIMIT
    // =================================================

    const monthlyPostLimit =
      Number(
        client
          .postingSettings
          ?.monthlyPostLimit ??
          4
      );

    if (
      !Number.isFinite(
        monthlyPostLimit
      ) ||
      monthlyPostLimit <= 0
    ) {
      return {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        action:
          "skip",

        reason:
          "Monthly post limit is zero or invalid",
      };
    }


    const monthlyPostCount =
  await GeneratedPost
    .countDocuments({
      clientId:
        client.clientId,

      postType:
        "weekly-auto",

      "automation.monthKey":
        schedule.monthKey,

      status: {
        $in: [
          "google_processing",
          "posted_to_google",
        ],
      },
    });


    if (
      monthlyPostCount >=
      monthlyPostLimit
    ) {
      return {
        clientId:
          client.clientId,

        businessName:
          client.businessName,

        action:
          "skip",

        reason:
          `Monthly post limit reached (${monthlyPostCount}/${monthlyPostLimit})`,

        monthlyPostCount,
        monthlyPostLimit,
      };
    }


    // =================================================
    // CLIENT MAY BE PROCESSED
    // =================================================

    return {
      clientId:
        client.clientId,

      businessName:
        client.businessName,

      action:
        "process",

      reason:
        "Eligible for automatic weekly poster",

      monthlyPostCount,

      monthlyPostLimit,

      weekKey:
        schedule.weekKey,

      monthKey:
        schedule.monthKey,

      scheduledDay:
        schedule.dayName,

      scheduledDateKey:
        schedule.dateKey,
    };
  };


// =====================================================
// DRY RUN
//
// IMPORTANT:
// DOES NOT GENERATE CONTENT
// DOES NOT GENERATE IMAGE
// DOES NOT POST TO GOOGLE
// =====================================================

const runPosterAutomationDryRun =
  async ({
    date = new Date(),
  } = {}) => {
    console.log(
      "=============================================="
    );

    console.log(
      "AI POSTER AUTOMATION DRY RUN STARTED"
    );


    const {
      schedule,
      clients,
    } =
      await getTodayScheduledPosterClients({
        date,
      });


    console.log(
      "Automation schedule:",
      {
        day:
          schedule.dayName,

        date:
          schedule.dateKey,

        week:
          schedule.weekKey,

        month:
          schedule.monthKey,
      }
    );


    console.log(
      "Scheduled clients:",
      clients.length
    );


    const results = [];


    for (
      const client
      of clients
    ) {
      try {
        const result =
          await inspectClientForPosterAutomation({
            client,
            schedule,
          });

        results.push(
          result
        );

        console.log(
          `${client.clientId} | ${client.businessName} | ${result.action.toUpperCase()} | ${result.reason}`
        );
      } catch (error) {
        const result = {
          clientId:
            client.clientId,

          businessName:
            client.businessName,

          action:
            "error",

          reason:
            error.message,
        };

        results.push(
          result
        );

        console.log(
          `${client.clientId} | ${client.businessName} | ERROR | ${error.message}`
        );
      }
    }


    const processCount =
      results.filter(
        (item) =>
          item.action ===
          "process"
      ).length;


    const skippedCount =
      results.filter(
        (item) =>
          item.action ===
          "skip"
      ).length;


    const errorCount =
      results.filter(
        (item) =>
          item.action ===
          "error"
      ).length;


    console.log(
      "AI POSTER AUTOMATION DRY RUN COMPLETED",
      {
        scheduledClients:
          clients.length,

        processCount,

        skippedCount,

        errorCount,
      }
    );


    console.log(
      "=============================================="
    );


    return {
      dryRun:
        true,

      schedule,

      scheduledClients:
        clients.length,

      processCount,

      skippedCount,

      errorCount,

      results,
    };
  };


  // =====================================================
// PROCESS ONE CLIENT
//
// REAL AUTOMATION PIPELINE:
// CONTENT -> POSTER -> GOOGLE
//
// publish = false
// generates content + poster only
//
// publish = true
// generates and publishes to Google
// =====================================================

const runPosterAutomationForClient =
  async ({
    clientId,
    date = new Date(),
    publish = false,
  } = {}) => {

    if (!clientId) {
      throw new Error(
        "clientId is required"
      );
    }


    const schedule =
      getIndiaScheduleKeys(
        date
      );


    console.log(
      "=============================================="
    );

    console.log(
      "AI POSTER AUTOMATION CLIENT STARTED",
      {
        clientId,
        day:
          schedule.dayName,
        date:
          schedule.dateKey,
        week:
          schedule.weekKey,
        month:
          schedule.monthKey,
        publish,
      }
    );


    // =================================================
    // FETCH CLIENT
    // =================================================

    const client =
      await CtsClient
        .findOne({
          clientId,
        })
        .lean();


    if (!client) {
      throw new Error(
        `Client not found: ${clientId}`
      );
    }


    // =================================================
    // GENERAL ELIGIBILITY
    // =================================================

    const eligibilityError =
      checkAiPostEligibility(
        client
      );


    if (eligibilityError) {
      return {
        success:
          false,

        action:
          "skip",

        clientId,

        businessName:
          client.businessName,

        reason:
          eligibilityError,
      };
    }


    // =================================================
    // FREQUENCY CHECK
    // =================================================

    if (
      client
        .postingSettings
        ?.postFrequency !==
      "weekly"
    ) {
      return {
        success:
          false,

        action:
          "skip",

        clientId,

        businessName:
          client.businessName,

        reason:
          "Client is not configured for weekly posting",
      };
    }


    // =================================================
    // POST DAY CHECK
    // =================================================

    if (
      client
        .postingSettings
        ?.postDay !==
      schedule.dayName
    ) {
      return {
        success:
          false,

        action:
          "skip",

        clientId,

        businessName:
          client.businessName,

        reason:
          `Client is scheduled for ${client.postingSettings?.postDay || "another day"}, not ${schedule.dayName}`,
      };
    }


    // =================================================
    // LOOK FOR EXISTING AUTO POST THIS WEEK
    //
    // If automation stopped halfway,
    // resume the same post.
    // =================================================

    let generatedPost =
      await GeneratedPost
        .findOne({
          clientId:
            client.clientId,

          postType:
            "weekly-auto",

          "automation.weekKey":
            schedule.weekKey,
        })
        .sort({
          createdAt: -1,
        });


    if (generatedPost) {

      console.log(
        `${clientId} | EXISTING WEEKLY AUTO POST FOUND | ${generatedPost.status}`
      );


      // Already successfully submitted.
      if (
        generatedPost.status ===
          "posted_to_google" ||
        generatedPost.status ===
          "google_processing"
      ) {
        return {
          success:
            true,

          action:
            "already_completed",

          clientId,

          businessName:
            client.businessName,

          postId:
            String(
              generatedPost._id
            ),

          status:
            generatedPost.status,

          reason:
            "Automatic poster already submitted for this week",
        };
      }


      // Google explicitly rejected it.
      // Do not automatically submit another duplicate.
      if (
        generatedPost.status ===
        "google_rejected"
      ) {
        return {
          success:
            false,

          action:
            "review_required",

          clientId,

          businessName:
            client.businessName,

          postId:
            String(
              generatedPost._id
            ),

          status:
            generatedPost.status,

          reason:
            "This week's automatic post was rejected by Google and requires review",
        };
      }
    }


    // =================================================
    // MONTHLY LIMIT
    // =================================================

    const monthlyPostLimit =
      Number(
        client
          .postingSettings
          ?.monthlyPostLimit ??
        4
      );


    if (
      !Number.isFinite(
        monthlyPostLimit
      ) ||
      monthlyPostLimit <= 0
    ) {
      return {
        success:
          false,

        action:
          "skip",

        clientId,

        businessName:
          client.businessName,

        reason:
          "Monthly post limit is zero or invalid",
      };
    }


    // Count only posts actually submitted to Google.
    const monthlyPostedCount =
      await GeneratedPost
        .countDocuments({
          clientId:
            client.clientId,

          postType:
            "weekly-auto",

          "automation.monthKey":
            schedule.monthKey,

          status: {
            $in: [
              "google_processing",
              "posted_to_google",
            ],
          },
        });


    if (
      monthlyPostedCount >=
      monthlyPostLimit
    ) {
      return {
        success:
          false,

        action:
          "skip",

        clientId,

        businessName:
          client.businessName,

        reason:
          `Monthly post limit reached (${monthlyPostedCount}/${monthlyPostLimit})`,
      };
    }


    try {

      // =================================================
      // STEP 1
      // GENERATE CONTENT
      // =================================================

      if (!generatedPost) {

        console.log(
          `${clientId} | STEP 1 | GENERATING CONTENT`
        );


        const contentResult =
          await generateAiContentForClient({
            clientId:
              client.clientId,

            postType:
              "weekly-auto",

            generatedBy:
              "poster-automation",

            automation: {
              weekKey:
                schedule.weekKey,

              monthKey:
                schedule.monthKey,

              scheduledDateKey:
                schedule.dateKey,

              scheduledDay:
                schedule.dayName,

              startedAt:
                new Date(),
            },
          });


        generatedPost =
          contentResult
            .generatedPost;


        console.log(
          `${clientId} | STEP 1 | CONTENT GENERATED | ${generatedPost._id}`
        );
      } else {

        console.log(
          `${clientId} | STEP 1 | EXISTING CONTENT REUSED`
        );
      }


      // =================================================
      // STEP 2
      // GENERATE POSTER
      // =================================================

      if (
        !generatedPost
          .poster
          ?.publicUrl
      ) {

        console.log(
          `${clientId} | STEP 2 | GENERATING POSTER`
        );


        const posterResult =
          await generatePosterForPost({
            postId:
              generatedPost._id,
          });


        generatedPost =
          posterResult
            .generatedPost;


        console.log(
          `${clientId} | STEP 2 | POSTER GENERATED`
        );

      } else {

        console.log(
          `${clientId} | STEP 2 | EXISTING POSTER REUSED`
        );
      }


      // =================================================
      // SAFE MODE
      //
      // Content + poster generated,
      // but NOTHING is posted to Google.
      // =================================================

      if (!publish) {

        console.log(
          `${clientId} | SAFE MODE | GOOGLE PUBLISH SKIPPED`
        );


        console.log(
          "=============================================="
        );


        return {
          success:
            true,

          action:
            "poster_ready",

          publish:
            false,

          clientId,

          businessName:
            client.businessName,

          postId:
            String(
              generatedPost._id
            ),

          status:
            generatedPost.status,

          posterUrl:
            generatedPost
              .poster
              ?.publicUrl ||
            "",

          weekKey:
            schedule.weekKey,

          monthKey:
            schedule.monthKey,
        };
      }


      // =================================================
      // STEP 3
      // PUBLISH TO GOOGLE
      // =================================================

      console.log(
        `${clientId} | STEP 3 | PUBLISHING TO GOOGLE`
      );


      const publishResult =
        await publishGeneratedPostToGoogle({
          postId:
            generatedPost._id,
        });


      generatedPost =
        publishResult
          .generatedPost;


      // =================================================
      // MARK AUTOMATION COMPLETE
      // =================================================

      generatedPost.automation =
        generatedPost.automation ||
        {};


      generatedPost
        .automation
        .completedAt =
        new Date();


      generatedPost.markModified(
        "automation"
      );


      await generatedPost.save();


      console.log(
        `${clientId} | STEP 3 | GOOGLE SUBMISSION COMPLETE | ${generatedPost.status}`
      );


      console.log(
        "=============================================="
      );


      return {
        success:
          true,

        action:
          "published",

        publish:
          true,

        clientId,

        businessName:
          client.businessName,

        postId:
          String(
            generatedPost._id
          ),

        status:
          generatedPost.status,

        googleState:
          publishResult
            .googleState,

        posterUrl:
          generatedPost
            .poster
            ?.publicUrl ||
          "",

        googlePostName:
          generatedPost
            .googlePost
            ?.postName ||
          "",

        searchUrl:
          generatedPost
            .googlePost
            ?.searchUrl ||
          "",

        weekKey:
          schedule.weekKey,

        monthKey:
          schedule.monthKey,
      };

    } catch (error) {

      console.log(
        `${clientId} | AUTOMATION FAILED |`,
        error.response?.data ||
          error.message
      );


      // Save error on existing post
      // so a later run can resume it.
      if (
        generatedPost
          ?._id
      ) {
        await GeneratedPost
          .findByIdAndUpdate(
            generatedPost._id,
            {
              error:
                error.response?.data
                  ? JSON.stringify(
                      error.response.data
                    )
                  : error.message,
            }
          );
      }


      console.log(
        "=============================================="
      );


      return {
        success:
          false,

        action:
          "failed",

        clientId,

        businessName:
          client.businessName,

        postId:
          generatedPost
            ?._id
            ? String(
                generatedPost._id
              )
            : "",

        reason:
          error.response?.data ||
          error.message,
      };
    }
  };

  // =====================================================
// RUN TODAY'S POSTER AUTOMATION
//
// Processes today's scheduled clients SEQUENTIALLY.
//
// publish = false:
// safe batch test, no Google publishing
//
// publish = true:
// real automatic publishing
//
// maxClients:
// optional safety limit for testing
// =====================================================

const runTodayPosterAutomation =
  async ({
    date = new Date(),
    publish = true,
    maxClients = null,
  } = {}) => {

    if (posterAutomationRunning) {
      console.log(
        "AI POSTER AUTOMATION ALREADY RUNNING"
      );

      return {
        success: false,
        action: "already_running",
        reason:
          "Poster automation is already running",
      };
    }

    posterAutomationRunning = true;

    try {
      const {
        schedule,
        clients,
      } =
        await getTodayScheduledPosterClients({
          date,
        });

      let clientsToProcess =
        clients;

      if (
        Number.isFinite(
          Number(maxClients)
        ) &&
        Number(maxClients) > 0
      ) {
        clientsToProcess =
          clients.slice(
            0,
            Number(maxClients)
          );
      }

      console.log(
        "=============================================="
      );

      console.log(
        "AI POSTER AUTOMATION STARTED"
      );

      console.log(
        "Schedule:",
        {
          day:
            schedule.dayName,

          date:
            schedule.dateKey,

          week:
            schedule.weekKey,

          month:
            schedule.monthKey,

          publish,

          totalScheduledClients:
            clients.length,

          clientsToProcess:
            clientsToProcess.length,
        }
      );

      const results = [];

      for (
        const client
        of clientsToProcess
      ) {
        console.log(
          "----------------------------------------------"
        );

        console.log(
          `STARTING CLIENT: ${client.clientId} | ${client.businessName}`
        );

        try {
          const result =
            await runPosterAutomationForClient({
              clientId:
                client.clientId,

              date,

              publish,
            });

          results.push(
            result
          );

          console.log(
            `COMPLETED CLIENT: ${client.clientId} | ${result.action}`
          );
        } catch (error) {
          console.log(
            `CLIENT FAILED: ${client.clientId}`,
            error.response?.data ||
              error.message
          );

          results.push({
            success: false,

            action:
              "failed",

            clientId:
              client.clientId,

            businessName:
              client.businessName,

            reason:
              error.response?.data ||
              error.message,
          });
        }
      }

      const publishedCount =
        results.filter(
          (item) =>
            item.action ===
            "published"
        ).length;

      const posterReadyCount =
        results.filter(
          (item) =>
            item.action ===
            "poster_ready"
        ).length;

      const alreadyCompletedCount =
        results.filter(
          (item) =>
            item.action ===
            "already_completed"
        ).length;

      const skippedCount =
        results.filter(
          (item) =>
            item.action ===
            "skip"
        ).length;

      const reviewRequiredCount =
        results.filter(
          (item) =>
            item.action ===
            "review_required"
        ).length;

      const failedCount =
        results.filter(
          (item) =>
            item.action ===
            "failed"
        ).length;

      console.log(
        "=============================================="
      );

      console.log(
        "AI POSTER AUTOMATION COMPLETED",
        {
          scheduledClients:
            clients.length,

          processedClients:
            clientsToProcess.length,

          publishedCount,

          posterReadyCount,

          alreadyCompletedCount,

          skippedCount,

          reviewRequiredCount,

          failedCount,
        }
      );

      console.log(
        "=============================================="
      );

      return {
        success: true,

        publish,

        schedule,

        scheduledClients:
          clients.length,

        processedClients:
          clientsToProcess.length,

        publishedCount,

        posterReadyCount,

        alreadyCompletedCount,

        skippedCount,

        reviewRequiredCount,

        failedCount,

        results,
      };

    } finally {
      posterAutomationRunning =
        false;
    }
  };


// =====================================================
// EXPORTS
// =====================================================

module.exports = {
  getIndiaCalendarParts,
  getIsoWeekKey,
  getIndiaScheduleKeys,
  getTodayScheduledPosterClients,
  inspectClientForPosterAutomation,
  runPosterAutomationDryRun,
  runPosterAutomationForClient,
  runTodayPosterAutomation,
};