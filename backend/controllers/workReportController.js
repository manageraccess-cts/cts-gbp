const CtsClient = require("../models/CtsClient");

const GeneratedPost = require("../models/GeneratedPost");

const DailyPerformance =
    require("../models/DailyPerformance");

const { calculateSummary, getLastMonths, normalizeLocationId, } = require("../utils/reportUtils");

const GoogleReview = require("../models/GoogleReview");

const hasClientAccess = (
    user,
    clientId
) => {
    // Admin / non-client users can access any business.
    if (
        user.role !== "client"
    ) {
        return true;
    }

    const allowedClientIds = [
        user.clientId,

        ...(
            Array.isArray(
                user.clientIds
            )
                ? user.clientIds
                : []
        ),
    ]
        .filter(Boolean)
        .map(String);

    return allowedClientIds.includes(
        String(clientId)
    );
};


// =====================================================
// GET CURRENT INDIA YEAR / MONTH
// =====================================================

const getCurrentIndiaYearMonth =
    () => {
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
                }
            ).formatToParts(
                new Date()
            );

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
                ] =
                    part.value;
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
        };
    };


// =====================================================
// MONTH DATE RANGE
// =====================================================

const getMonthRange = (
    year,
    month
) => {
    const monthText =
        String(month)
            .padStart(
                2,
                "0"
            );

    const startDate =
        new Date(
            `${year}-${monthText}-01T00:00:00.000+05:30`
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

    const nextMonthText =
        String(
            nextMonth
        ).padStart(
            2,
            "0"
        );

    const endDate =
        new Date(
            `${nextYear}-${nextMonthText}-01T00:00:00.000+05:30`
        );

    return {
        startDate,
        endDate,
    };
};


// =====================================================
// DATE RANGE CHECK
// =====================================================

const isDateInRange = (
    value,
    startDate,
    endDate
) => {
    if (!value) {
        return false;
    }

    const date =
        new Date(value);

    return (
        date >= startDate &&
        date < endDate
    );
};

// =====================================================
// PREVIOUS MONTH
// =====================================================

const getPreviousMonth = (
    year,
    month
) => {
    let previousYear =
        Number(year);

    let previousMonth =
        Number(month) - 1;


    if (
        previousMonth === 0
    ) {
        previousMonth = 12;
        previousYear -= 1;
    }


    return {
        year:
            previousYear,

        month:
            previousMonth,
    };
};


// =====================================================
// DAY NUMBER FROM YYYY-MM-DD
// =====================================================

const getDayNumber = (
    value
) => {
    if (!value) {
        return 0;
    }

    const parts =
        String(value)
            .split("-");

    return Number(
        parts[2] || 0
    );
};


// =====================================================
// PERCENTAGE CHANGE
// =====================================================

const calculateChange =
    (
        currentValue,
        previousValue
    ) => {
        const current =
            Number(
                currentValue || 0
            );

        const previous =
            Number(
                previousValue || 0
            );


        if (
            previous === 0
        ) {
            if (
                current === 0
            ) {
                return 0;
            }

            // null means there was no
            // previous value to compare.
            return null;
        }


        return Number(
            (
                (
                    (
                        current -
                        previous
                    ) /
                    previous
                ) *
                100
            ).toFixed(1)
        );
    };


// =====================================================
// ADD TOTAL CUSTOMER ACTIONS
// =====================================================

const withCustomerActions =
    (
        summary = {}
    ) => {
        return {
            ...summary,

            totalCustomerActions:
                Number(
                    summary.callClicks ||
                    0
                ) +
                Number(
                    summary.websiteClicks ||
                    0
                ) +
                Number(
                    summary.directionRequests ||
                    0
                ),
        };
    };

// =====================================================
// GET CLIENT WORK REPORT
// =====================================================

const getClientWorkReport =
    async (
        req,
        res
    ) => {
        try {
            const {
                clientId,
            } = req.params;


            // ===============================================
            // SECURITY CHECK
            // ===============================================

            if (
                !hasClientAccess(
                    req.user,
                    clientId
                )
            ) {
                return res
                    .status(403)
                    .json({
                        message:
                            "You are not allowed to view this client's work report",
                    });
            }


            // ===============================================
            // YEAR / MONTH
            // ===============================================

            const current =
                getCurrentIndiaYearMonth();

            const year =
                Number(
                    req.query.year ||
                    current.year
                );

            const month =
                Number(
                    req.query.month ||
                    current.month
                );


            if (
                !Number.isInteger(
                    year
                ) ||
                year < 2020 ||
                year > 2100
            ) {
                return res
                    .status(400)
                    .json({
                        message:
                            "Invalid year",
                    });
            }


            if (
                !Number.isInteger(
                    month
                ) ||
                month < 1 ||
                month > 12
            ) {
                return res
                    .status(400)
                    .json({
                        message:
                            "Invalid month",
                    });
            }


            // ===============================================
            // ACTIVITY TYPE FILTER
            // ===============================================

            const type =
                String(
                    req.query.type ||
                    "all"
                )
                    .trim()
                    .toLowerCase();

            const allowedTypes =
    new Set([
        "all",
        "posts",
        "reviews",
    ]);


            if (
                !allowedTypes.has(
                    type
                )
            ) {
                return res
                    .status(400)
                    .json({
                        message:
                            "Invalid activity type",
                    });
            }


            // ===============================================
            // CLIENT
            // ===============================================

            const client =
                await CtsClient
                    .findOne({
                        clientId,
                    })
                    .lean();


            if (!client) {
                return res
                    .status(404)
                    .json({
                        message:
                            "CTS client not found",
                    });
            }

            const {
                startDate,
                endDate,
            } =
                getMonthRange(
                    year,
                    month
                );

            // ===============================================
            // PERFORMANCE IMPACT
            // ===============================================

            let performance = {
                available:
                    false,

                current:
                    null,

                previous:
                    null,

                change:
                    null,

                dailyTrend:
                    [],

                sixMonthTrend:
                    [],

                comparison: {
                    year:
                        null,

                    month:
                        null,

                    matchedThroughDay:
                        null,
                },
            };


            // Performance data is available only when
            // the client's Google Business Profile
            // location has been connected.

            if (
                client.apiConnected &&
                client.googleLocationId
            ) {
                const cleanLocationId =
                    normalizeLocationId(
                        client.googleLocationId
                    );


                // =============================================
                // CURRENT SELECTED MONTH
                // =============================================

                const currentDailyData =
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
                            date:
                                1,
                        })
                        .lean();


                // =============================================
                // PREVIOUS MONTH
                // =============================================

                const previousPeriod =
                    getPreviousMonth(
                        year,
                        month
                    );


                const fullPreviousDailyData =
                    await DailyPerformance
                        .find({
                            googleLocationId:
                                cleanLocationId,

                            year:
                                previousPeriod
                                    .year,

                            month:
                                previousPeriod
                                    .month,
                        })
                        .sort({
                            date:
                                1,
                        })
                        .lean();


                // =============================================
                // FAIR COMPARISON FOR CURRENT MONTH
                // =============================================

                const indiaNow =
                    getCurrentIndiaYearMonth();


                const isCurrentMonth =
                    Number(year) ===
                    Number(
                        indiaNow.year
                    ) &&
                    Number(month) ===
                    Number(
                        indiaNow.month
                    );


                let previousDailyData =
                    fullPreviousDailyData;


                let matchedThroughDay =
                    null;


                if (
                    isCurrentMonth &&
                    currentDailyData.length >
                    0
                ) {
                    matchedThroughDay =
                        Math.max(
                            ...currentDailyData.map(
                                (item) =>
                                    getDayNumber(
                                        item.date
                                    )
                            )
                        );


                    previousDailyData =
                        fullPreviousDailyData.filter(
                            (item) =>
                                getDayNumber(
                                    item.date
                                ) <=
                                matchedThroughDay
                        );
                }


                // =============================================
                // SUMMARIES
                // =============================================

                const currentSummary =
                    withCustomerActions(
                        calculateSummary(
                            currentDailyData
                        )
                    );


                const previousSummary =
                    withCustomerActions(
                        calculateSummary(
                            previousDailyData
                        )
                    );


                // =============================================
                // PERCENTAGE CHANGES
                // =============================================

                const change = {
                    totalViews:
                        calculateChange(
                            currentSummary
                                .totalViews,

                            previousSummary
                                .totalViews
                        ),

                    searchViews:
                        calculateChange(
                            currentSummary
                                .searchViews,

                            previousSummary
                                .searchViews
                        ),

                    mapsViews:
                        calculateChange(
                            currentSummary
                                .mapsViews,

                            previousSummary
                                .mapsViews
                        ),

                    callClicks:
                        calculateChange(
                            currentSummary
                                .callClicks,

                            previousSummary
                                .callClicks
                        ),

                    websiteClicks:
                        calculateChange(
                            currentSummary
                                .websiteClicks,

                            previousSummary
                                .websiteClicks
                        ),

                    directionRequests:
                        calculateChange(
                            currentSummary
                                .directionRequests,

                            previousSummary
                                .directionRequests
                        ),

                    totalCustomerActions:
                        calculateChange(
                            currentSummary
                                .totalCustomerActions,

                            previousSummary
                                .totalCustomerActions
                        ),
                };


                // =============================================
                // DAILY GRAPH DATA
                // =============================================

                const dailyTrend =
                    currentDailyData.map(
                        (item) => ({
                            date:
                                item.date,

                            totalViews:
                                item.totalViews ||
                                0,

                            searchViews:
                                item.searchViews ||
                                0,

                            mapsViews:
                                item.mapsViews ||
                                0,

                            callClicks:
                                item.callClicks ||
                                0,

                            websiteClicks:
                                item.websiteClicks ||
                                0,

                            directionRequests:
                                item.directionRequests ||
                                0,

                            totalCustomerActions:
                                Number(
                                    item.callClicks ||
                                    0
                                ) +
                                Number(
                                    item.websiteClicks ||
                                    0
                                ) +
                                Number(
                                    item.directionRequests ||
                                    0
                                ),
                        })
                    );


                // =============================================
                // LAST 6 MONTHS
                // =============================================

                const lastSixMonths =
                    getLastMonths(
                        year,
                        month,
                        6
                    );


                const sixMonthRows =
                    await DailyPerformance
                        .find({
                            googleLocationId:
                                cleanLocationId,

                            $or:
                                lastSixMonths.map(
                                    (period) => ({
                                        year:
                                            period.year,

                                        month:
                                            period.month,
                                    })
                                ),
                        })
                        .sort({
                            date:
                                1,
                        })
                        .lean();


                const sixMonthTrend =
                    lastSixMonths.map(
                        (period) => {
                            const monthRows =
                                sixMonthRows.filter(
                                    (item) =>
                                        Number(
                                            item.year
                                        ) ===
                                        Number(
                                            period.year
                                        ) &&
                                        Number(
                                            item.month
                                        ) ===
                                        Number(
                                            period.month
                                        )
                                );


                            const monthSummary =
                                withCustomerActions(
                                    calculateSummary(
                                        monthRows
                                    )
                                );


                            return {
                                year:
                                    period.year,

                                month:
                                    period.month,

                                label:
                                    period.label,

                                totalViews:
                                    monthSummary
                                        .totalViews,

                                searchViews:
                                    monthSummary
                                        .searchViews,

                                mapsViews:
                                    monthSummary
                                        .mapsViews,

                                callClicks:
                                    monthSummary
                                        .callClicks,

                                websiteClicks:
                                    monthSummary
                                        .websiteClicks,

                                directionRequests:
                                    monthSummary
                                        .directionRequests,

                                totalCustomerActions:
                                    monthSummary
                                        .totalCustomerActions,
                            };
                        }
                    );


                performance = {
                    available:
                        currentDailyData.length >
                        0,

                    current:
                        currentSummary,

                    previous:
                        previousSummary,

                    change,

                    dailyTrend,

                    sixMonthTrend,

                    comparison: {
                        year:
                            previousPeriod
                                .year,

                        month:
                            previousPeriod
                                .month,

                        matchedThroughDay,
                    },
                };
            }

            // ===============================================
            // GET GENERATED POSTS
            // ===============================================

            const generatedPosts =
                await GeneratedPost
                    .find({
                        clientId,

                        $or: [
                            {
                                "poster.generatedAt":
                                {
                                    $gte:
                                        startDate,

                                    $lt:
                                        endDate,
                                },
                            },

                            {
                                "googlePost.postedAt":
                                {
                                    $gte:
                                        startDate,

                                    $lt:
                                        endDate,
                                },
                            },

                            // Backward compatibility for old poster
                            // records created before generatedAt
                            // was introduced.
                            {
                                createdAt:
                                {
                                    $gte:
                                        startDate,

                                    $lt:
                                        endDate,
                                },
                            },
                        ],
                    })
                    .sort({
                        createdAt:
                            -1,
                    })
                    .lean();

            // ===============================================
            // GET POSTED REVIEW REPLIES
            // ===============================================

            const reviewReplies =
                await GoogleReview
                    .find({
                        clientId,

                        "aiReply.status":
                            "posted",

                        "aiReply.postedAt":
                        {
                            $gte:
                                startDate,

                            $lt:
                                endDate,
                        },
                    })
                    .sort({
                        "aiReply.postedAt":
                            -1,
                    })
                    .lean();

            // ===============================================
            // BUILD ACTIVITY LIST
            // ===============================================

            const activities = [];

            // ===============================================
            // POSTER COUNT
            // ===============================================

            // Posters are counted for the summary cards,
            // but they are NOT added separately to the
            // Work Completed timeline.
            //
            // Once the poster is posted to Google,
            // the Google Post activity below will display
            // the poster along with the posted status.

            let postersGeneratedCount = 0;

            for (
                const post of
                generatedPosts
            ) {
                if (
                    !post.poster
                        ?.publicUrl
                ) {
                    continue;
                }

                const posterDate =
                    post.poster
                        ?.generatedAt ||
                    post.createdAt;

                if (
                    !isDateInRange(
                        posterDate,
                        startDate,
                        endDate
                    )
                ) {
                    continue;
                }

                postersGeneratedCount += 1;
            }

            // ===============================================
            // GOOGLE POST ACTIVITIES
            // ===============================================

            for (
                const post of
                generatedPosts
            ) {
                const postedAt =
                    post.googlePost
                        ?.postedAt;


                if (
                    !isDateInRange(
                        postedAt,
                        startDate,
                        endDate
                    )
                ) {
                    continue;
                }


                activities.push({
                    id:
                        `${post._id}-google-post`,

                    mongoId:
                        String(
                            post._id
                        ),

                    type:
                        "post",

                    title:
                        "Posted to Google Business Profile",

                    businessName:
                        post.businessName ||
                        client.businessName,

                    date:
                        postedAt,

                    status:
                        post.status ||
                        "posted_to_google",

                    source:
                        post.postType ===
                            "weekly-auto"
                            ? "automatic"
                            : "manual",

                    poster: {
                        publicUrl:
                            post.poster
                                ?.publicUrl ||
                            "",

                        fileName:
                            post.poster
                                ?.fileName ||
                            "",
                    },

                    content: {
                        headline:
                            post.content
                                ?.headline ||
                            "",

                        caption:
                            post.content
                                ?.caption ||
                            "",
                    },

                    googlePost: {
                        postName:
                            post.googlePost
                                ?.postName ||
                            "",

                        state:
                            post.googlePost
                                ?.state ||
                            "",

                        searchUrl:
                            post.googlePost
                                ?.searchUrl ||
                            "",
                    },
                });
            }

            // ===============================================
            // REVIEW REPLY ACTIVITIES
            // ===============================================

            for (
                const review of
                reviewReplies
            ) {
                const postedAt =
                    review.aiReply
                        ?.postedAt;

                if (
                    !postedAt
                ) {
                    continue;
                }

                const replyText =
                    review.googleReply
                        ?.comment ||
                    review.aiReply
                        ?.editedText ||
                    review.aiReply
                        ?.generatedText ||
                    "";


                activities.push({
                    id:
                        `${review._id}-review-reply`,

                    mongoId:
                        String(
                            review._id
                        ),

                    type:
                        "review",

                    title:
                        "Google Review Replied",

                    businessName:
                        review.businessName ||
                        client.businessName,

                    date:
                        postedAt,

                    status:
                        "completed",

                    source:
                        review.aiReply
                            ?.replySource ||
                        "manual",

                    review: {
                        reviewerName:
                            review.reviewer
                                ?.displayName ||
                            "Google Customer",

                        rating:
                            review.ratingNumber ||
                            0,

                        starRating:
                            review.starRating ||
                            "",

                        comment:
                            review.comment ||
                            "",

                        reply:
                            replyText,

                        reviewReplyUrl:
                            review.googleReply
                                ?.reviewReplyUrl ||
                            "",
                    },
                });
            }

            // ===============================================
            // SUMMARY BEFORE FILTER
            // ===============================================

            const postsPublishedCount =
                activities.filter(
                    (item) =>
                        item.type ===
                        "post"
                ).length;

            const reviewsRepliedCount =
                activities.filter(
                    (item) =>
                        item.type ===
                        "review"
                ).length;


            const summary = {
                totalActivities:
                    postersGeneratedCount +
                    postsPublishedCount +
                    reviewsRepliedCount,

                postersGenerated:
                    postersGeneratedCount,

                postsPublished:
                    postsPublishedCount,

                reviewsReplied:
                    reviewsRepliedCount,
            };

            // ===============================================
            // TYPE FILTER
            // ===============================================

            let filteredActivities =
                activities;

            if (
                type ===
                "posters"
            ) {
                filteredActivities =
                    activities.filter(
                        (item) =>
                            item.type ===
                            "poster"
                    );
            }

            if (
                type ===
                "posts"
            ) {
                filteredActivities =
                    activities.filter(
                        (item) =>
                            item.type ===
                            "post"
                    );
            }

            if (
                type ===
                "reviews"
            ) {
                filteredActivities =
                    activities.filter(
                        (item) =>
                            item.type ===
                            "review"
                    );
            }

            // ===============================================
            // NEWEST FIRST
            // ===============================================

            filteredActivities.sort(
                (
                    a,
                    b
                ) =>
                    new Date(
                        b.date
                    ) -
                    new Date(
                        a.date
                    )
            );

            // ===============================================
            // RESPONSE
            // ===============================================

            return res.json({
                client: {
                    clientId: client.clientId,
                    businessName: client.businessName,
                    clientName: client.clientName,
                    businessCategory: client.businessCategory,
                    businessLocation: client.businessLocation,
                },
                period: {year, month,},
                filter: {type,},
                summary,
                performance,
                activities: filteredActivities,
            });
        } catch (error) {
            console.log(
                "CLIENT WORK REPORT ERROR:",
                error
            );

            return res
                .status(500)
                .json({
                    message: "Failed to load client work report",
                    error: error.message,
                });
        }
    };

module.exports = { getClientWorkReport,};