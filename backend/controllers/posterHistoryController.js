const GeneratedPost = require(
  "../models/GeneratedPost"
);

// =====================================================
// INDIA DATE HELPERS
// =====================================================

const getIndiaToday = () => {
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
      }
    ).formatToParts(
      new Date()
    );

  const values = {};

  for (const part of parts) {
    if (
      part.type !==
      "literal"
    ) {
      values[
        part.type
      ] = part.value;
    }
  }

  return `${values.year}-${values.month}-${values.day}`;
};


const toScheduledDateKey = (
  value
) => {
  const [
    year,
    month,
    day,
  ] =
    value.split("-");

  return `${day}/${month}/${year}`;
};


// =====================================================
// GET POSTER HISTORY
// =====================================================

const getPosterHistory =
  async (
    req,
    res
  ) => {
    try {
      const selectedDate =
        String(
          req.query.date ||
            getIndiaToday()
        ).trim();

      const source =
        String(
          req.query.source ||
            "all"
        ).trim();

      const status =
        String(
          req.query.status ||
            "all"
        ).trim();

      const clientId =
        String(
          req.query.clientId ||
            ""
        ).trim();


      // ==========================================
      // VALIDATE DATE
      // ==========================================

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

      const endDate =
        new Date(
          startDate.getTime() +
            24 *
              60 *
              60 *
              1000
        );

      const scheduledDateKey =
        toScheduledDateKey(
          selectedDate
        );


      // ==========================================
      // SOURCE VALIDATION
      // ==========================================

      const allowedSources =
        new Set([
          "all",
          "automatic",
          "manual",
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
              "Invalid poster source",
          });
      }


      // ==========================================
      // STATUS VALIDATION
      // ==========================================

      const allowedStatuses =
        new Set([
          "all",
          "posted",
          "processing",
          "generated",
          "rejected",
          "failed",
        ]);

      if (
        !allowedStatuses.has(
          status
        )
      ) {
        return res
          .status(400)
          .json({
            message:
              "Invalid poster status",
          });
      }


      // ==========================================
      // DATE QUERY
      // ==========================================

      const dateConditions = [
        {
          "automation.scheduledDateKey":
            scheduledDateKey,
        },

        {
          "googlePost.postedAt": {
            $gte:
              startDate,

            $lt:
              endDate,
          },
        },

        {
          postType:
            "manual",

          createdAt: {
            $gte:
              startDate,

            $lt:
              endDate,
          },
        },
      ];


      const query = {
        $or:
          dateConditions,
      };


      // ==========================================
      // CLIENT FILTER
      // ==========================================

      if (clientId) {
        query.clientId =
          clientId;
      }


      // ==========================================
      // SOURCE FILTER
      // ==========================================

      if (
        source ===
        "automatic"
      ) {
        query.postType =
          "weekly-auto";
      }

      if (
        source ===
        "manual"
      ) {
        query.postType =
          "manual";
      }


      // ==========================================
      // FETCH POSTS
      // ==========================================

      const rawPosts =
        await GeneratedPost
          .find(query)
          .sort({
            "googlePost.postedAt":
              -1,

            createdAt:
              -1,
          })
          .lean();


      // ==========================================
      // NORMALIZE STATUS
      // ==========================================

      const normalizeStatus =
        (post) => {
          const rawStatus =
            String(
              post.status ||
                ""
            );

          const hasError =
            Boolean(
              String(
                post.error ||
                  ""
              ).trim()
            );


          if (
            rawStatus ===
            "posted_to_google"
          ) {
            return "posted";
          }


          if (
            rawStatus ===
            "google_processing"
          ) {
            return "processing";
          }


          if (
            rawStatus ===
            "google_rejected"
          ) {
            return "rejected";
          }


          if (
            rawStatus ===
              "failed" ||
            (
              hasError &&
              ![
                "posted_to_google",
                "google_processing",
              ].includes(
                rawStatus
              )
            )
          ) {
            return "failed";
          }


          if (
            [
              "poster_generated",
              "content_generated",
            ].includes(
              rawStatus
            )
          ) {
            return "generated";
          }


          return (
            rawStatus ||
            "generated"
          );
        };


      // ==========================================
      // BUILD POSTS
      // ==========================================

      let posts =
        rawPosts.map(
          (post) => {
            const normalizedStatus =
              normalizeStatus(
                post
              );

            const posterSource =
              post.postType ===
              "weekly-auto"
                ? "automatic"
                : "manual";

            return {
              postId:
                String(
                  post._id
                ),

              clientId:
                post.clientId ||
                "",

              businessName:
                post.businessName ||
                "",

              businessCategory:
                post.businessCategory ||
                "",

              businessLocation:
                post.businessLocation ||
                "",

              source:
                posterSource,

              postType:
                post.postType ||
                "manual",

              status:
                normalizedStatus,

              rawStatus:
                post.status ||
                "",

              posterUrl:
                post.poster
                  ?.publicUrl ||
                "",

              headline:
                post.content
                  ?.headline ||
                "",

              caption:
                post.content
                  ?.caption ||
                "",

              googleState:
                post.googlePost
                  ?.state ||
                "",

              googleSearchUrl:
                post.googlePost
                  ?.searchUrl ||
                "",

              googlePostName:
                post.googlePost
                  ?.postName ||
                "",

              postedAt:
                post.googlePost
                  ?.postedAt ||
                null,

              createdAt:
                post.createdAt ||
                null,

              startedAt:
                post.automation
                  ?.startedAt ||
                null,

              completedAt:
                post.automation
                  ?.completedAt ||
                null,

              scheduledDateKey:
                post.automation
                  ?.scheduledDateKey ||
                "",

              scheduledDay:
                post.automation
                  ?.scheduledDay ||
                "",

              weekKey:
                post.automation
                  ?.weekKey ||
                "",

              monthKey:
                post.automation
                  ?.monthKey ||
                "",

              error:
                post.error ||
                "",
            };
          }
        );


      // ==========================================
      // STATUS FILTER
      // ==========================================

      if (
        status !==
        "all"
      ) {
        posts =
          posts.filter(
            (post) =>
              post.status ===
              status
          );
      }


      // ==========================================
      // SUMMARY
      // ==========================================

      const businessIds =
        new Set(
          posts.map(
            (post) =>
              post.clientId
          )
        );


      const summary = {
        totalPosts:
          posts.length,

        totalBusinesses:
          businessIds.size,

        automatic:
          posts.filter(
            (post) =>
              post.source ===
              "automatic"
          ).length,

        manual:
          posts.filter(
            (post) =>
              post.source ===
              "manual"
          ).length,

        posted:
          posts.filter(
            (post) =>
              post.status ===
              "posted"
          ).length,

        processing:
          posts.filter(
            (post) =>
              post.status ===
              "processing"
          ).length,

        generated:
          posts.filter(
            (post) =>
              post.status ===
              "generated"
          ).length,

        rejected:
          posts.filter(
            (post) =>
              post.status ===
              "rejected"
          ).length,

        failed:
          posts.filter(
            (post) =>
              post.status ===
              "failed"
          ).length,
      };


      res.json({
        message:
          "Poster history fetched successfully",

        date:
          selectedDate,

        filters: {
          source,
          status,
          clientId,
        },

        summary,

        posts,
      });

    } catch (error) {
      console.log(
        "POSTER HISTORY ERROR:",
        error
      );

      res
        .status(500)
        .json({
          message:
            "Failed to load poster history",

          error:
            error.message,
        });
    }
  };


module.exports = {
  getPosterHistory,
};