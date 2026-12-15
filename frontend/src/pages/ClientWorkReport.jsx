import { useEffect, useMemo, useState, } from "react";
import { useSearchParams, } from "react-router-dom";
import api from "../api/axiosInstance";
import ClientPageHeader from "../components/client/ClientPageHeader";
import { MONTHS, } from "../hooks/useClientReportData";

import {
    LineChart,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
} from "recharts";

import "../css/clientPortalPages.css";
import "../css/clientWorkReport.css";

// =====================================================
// LOGGED USER
// =====================================================

const getLoggedUser = () => {
    try {
        return JSON.parse(
            sessionStorage.getItem(
                "user"
            ) || "{}"
        );
    } catch {
        return {};
    }
};

// =====================================================
// CURRENT INDIA MONTH / YEAR
// =====================================================

const getCurrentIndiaPeriod =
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

        parts.forEach(
            (part) => {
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
        );

        return {
            year:
                values.year,

            month:
                String(
                    Number(
                        values.month
                    )
                ),
        };
    };

// =====================================================
// DATE FORMAT
// =====================================================

const formatDateTime =
    (value) => {
        if (!value) {
            return "-";
        }

        const date =
            new Date(value);

        if (
            Number.isNaN(
                date.getTime()
            )
        ) {
            return "-";
        }

        return date.toLocaleString(
            "en-IN",
            {
                timeZone:
                    "Asia/Kolkata",

                day:
                    "2-digit",

                month:
                    "short",

                year:
                    "numeric",

                hour:
                    "2-digit",

                minute:
                    "2-digit",

                hour12:
                    true,
            }
        );
    };

// =====================================================
// ACTIVITY LABEL
// =====================================================

const getActivityLabel =
    (type) => {
        switch (type) {
            case "poster":
                return "Poster Generated";

            case "post":
                return "Google Post";

            case "review":
                return "Review Replied";

            default:
                return "Activity";
        }
    };


// =====================================================
// SOURCE LABEL
// =====================================================

const getSourceLabel =
    (source) => {
        switch (source) {
            case "automatic":
                return "Automatic";

            case "manual":
                return "Manual";

            case "manual_bulk":
                return "Manual Bulk";

            case "individual":
                return "Individual";

            default:
                return source
                    ? source
                    : "Completed";
        }
    };


// =====================================================
// STATUS LABEL
// =====================================================

const getStatusLabel =
    (status) => {
        switch (status) {
            case "posted_to_google":
                return "Posted";

            case "poster_generated":
                return "Generated";

            case "completed":
                return "Completed";

            case "generated":
                return "Generated";

            case "google_processing":
                return "Processing";

            case "google_rejected":
                return "Rejected";

            case "failed":
                return "Failed";

            default:
                return status
                    ? status
                        .replaceAll(
                            "_",
                            " "
                        )
                    : "Completed";
        }
    };

// =====================================================
// STAR DISPLAY
// =====================================================

const getStars =
    (rating) => {
        const value =
            Math.max(
                0,
                Math.min(
                    5,
                    Number(
                        rating || 0
                    )
                )
            );

        return `${"★".repeat(
            value
        )}${"☆".repeat(
            5 - value
        )}`;
    };
// =====================================================
// NUMBER FORMAT
// =====================================================

const formatNumber =
    (value) => {
        return Number(
            value || 0
        ).toLocaleString(
            "en-IN"
        );
    };

// =====================================================
// CHANGE DISPLAY
// =====================================================

const getChangeDisplay =
    (value) => {
        if (
            value === null ||
            value === undefined
        ) {
            return {
                text:
                    "No previous data",

                direction:
                    "neutral",
            };
        }

        const number = Number(value);

        if (number > 0) {
            return {
                text:
                    `↑ ${Math.abs(
                        number
                    )}%`,

                direction:
                    "up",
            };
        }

        if (number < 0) {
            return {
                text:
                    `↓ ${Math.abs(
                        number
                    )}%`,

                direction:
                    "down",
            };
        }

        return {
            text:
                "— 0%",

            direction:
                "neutral",
        };
    };
// =====================================================
// GRAPH DATE FORMAT
// =====================================================

const formatChartDate =
    (value) => {
        if (!value) {
            return "";
        }

        const date =
            new Date(
                `${value}T00:00:00`
            );

        if (
            Number.isNaN(
                date.getTime()
            )
        ) {
            return value;
        }

        return date.toLocaleDateString(
            "en-IN",
            {
                day:
                    "numeric",

                month:
                    "short",
            }
        );
    };
// =====================================================
// CLIENT WORK REPORT
// =====================================================

const ClientWorkReport =
    () => {
        const loggedUser =
            getLoggedUser();

        const currentPeriod =
            getCurrentIndiaPeriod();

        const [
            searchParams,
            setSearchParams,
        ] =
            useSearchParams();


        // ===============================================
        // BUSINESS LIST
        // ===============================================

        const businesses =
            useMemo(
                () => {
                    if (
                        Array.isArray(
                            loggedUser.businesses
                        ) &&
                        loggedUser.businesses
                            .length > 0
                    ) {
                        return loggedUser.businesses;
                    }

                    if (
                        loggedUser.clientId
                    ) {
                        return [
                            {
                                clientId:
                                    loggedUser.clientId,

                                businessName:
                                    "My Business",

                                businessLocation:
                                    "",

                                businessCategory:
                                    "",
                            },
                        ];
                    }

                    return [];
                },
                [
                    loggedUser.clientId,
                    loggedUser.businesses,
                ]
            );


        // ===============================================
        // FILTER STATES
        // ===============================================

        const [
            selectedClientId,
            setSelectedClientId,
        ] =
            useState(
                searchParams.get(
                    "clientId"
                ) ||
                loggedUser.clientId ||
                businesses[0]
                    ?.clientId ||
                ""
            );


        const [
            year,
            setYear,
        ] =
            useState(
                searchParams.get(
                    "year"
                ) ||
                currentPeriod.year
            );


        const [
            month,
            setMonth,
        ] =
            useState(
                searchParams.get(
                    "month"
                ) ||
                currentPeriod.month
            );


        const [
            type,
            setType,
        ] =
            useState(
                searchParams.get(
                    "type"
                ) ||
                "all"
            );


        // ===============================================
        // REPORT STATE
        // ===============================================

        const [
            report,
            setReport,
        ] =
            useState(null);

        const [
            openActivityIds,
            setOpenActivityIds,
        ] =
            useState([]);
        const [
            visibilityMetric,
            setVisibilityMetric,
        ] =
            useState(
                "totalViews"
            );

        const [
            isLoading,
            setIsLoading,
        ] =
            useState(false);


        const [
            message,
            setMessage,
        ] =
            useState("");


        // ===============================================
        // LOAD REPORT
        // ===============================================

        const loadReport =
            async () => {
                if (
                    !selectedClientId
                ) {
                    setMessage(
                        "No business is linked to this login."
                    );

                    return;
                }

                try {
                    setIsLoading(
                        true
                    );

                    setMessage(
                        ""
                    );

                    const response =
                        await api.get(
                            `/cts/clients/${selectedClientId}/work-report`,
                            {
                                params: {
                                    year,
                                    month,
                                    type,
                                },
                            }
                        );

                    setReport(
                        response.data
                    );

                    const firstActivityId =
                        response.data
                            ?.activities
                            ?.[0]
                            ?.id;


                    setOpenActivityIds(
                        firstActivityId
                            ? [
                                firstActivityId,
                            ]
                            : []
                    );

                    setSearchParams({
                        clientId:
                            selectedClientId,

                        year:
                            String(year),

                        month:
                            String(month),

                        type,
                    });

                } catch (
                error
                ) {
                    console.error(
                        "Failed to load client work report:",
                        error
                    );


                    setReport(
                        null
                    );


                    setMessage(
                        error
                            .response
                            ?.data
                            ?.message ||
                        "Failed to load work report."
                    );

                } finally {
                    setIsLoading(
                        false
                    );
                }
            };


        // ===============================================
        // INITIAL LOAD
        // ===============================================

        useEffect(
            () => {
                if (
                    selectedClientId
                ) {
                    loadReport();
                }

                // Initial load only.
                // eslint-disable-next-line react-hooks/exhaustive-deps
            },
            []
        );


        const summary =
            report?.summary ||
            {
                totalActivities:
                    0,

                postersGenerated:
                    0,

                postsPublished:
                    0,

                reviewsReplied:
                    0,
            };

        const performance =
            report?.performance ||
            null;


        const currentPerformance =
            performance?.current ||
            {};


        const performanceChange =
            performance?.change ||
            {};

        const dailyTrend =
            performance?.dailyTrend ||
            [];


        const visibilityMetrics = [
            {
                key:
                    "totalViews",

                label:
                    "Total Views",
            },

            {
                key:
                    "searchViews",

                label:
                    "Search Views",
            },

            {
                key:
                    "mapsViews",

                label:
                    "Maps Views",
            },
        ];


        const activeVisibilityMetric =
            visibilityMetrics.find(
                (item) =>
                    item.key ===
                    visibilityMetric
            ) ||
            visibilityMetrics[0];

        const customerActionData = [
            {
                name:
                    "Calls",

                value:
                    Number(
                        currentPerformance
                            .callClicks || 0
                    ),
            },

            {
                name:
                    "Website",

                value:
                    Number(
                        currentPerformance
                            .websiteClicks || 0
                    ),
            },

            {
                name:
                    "Directions",

                value:
                    Number(
                        currentPerformance
                            .directionRequests || 0
                    ),
            },
        ];

        const activities =
            report?.activities ||
            [];

        const selectedMonth =
            MONTHS.find(
                (item) =>
                    item.value ===
                    String(month)
            )?.label ||
            month;


        return (
            <div className="client-page client-work-report-page">

                {/* ==========================================
            PAGE HEADER
        ========================================== */}

                <ClientPageHeader
                    label="Work & Reports"
                    title="Work Report"
                    description="See the Google Business Profile work completed by our team, including posters, Google posts and review replies."
                />


                {/* ==========================================
            FILTER SECTION
        ========================================== */}

                <div className="work-report-filter-card">

                    <div className="work-report-filter-heading">
                        <div>
                            <h2>
                                View Work Activity
                            </h2>

                            <p>
                                Select the business and month to see the work completed.
                            </p>
                        </div>
                    </div>


                    <div className="work-report-filter-grid">

                        {/* BUSINESS */}

                        <div className="work-report-field">
                            <label>
                                Business
                            </label>

                            <select
                                value={
                                    selectedClientId
                                }
                                onChange={(
                                    event
                                ) =>
                                    setSelectedClientId(
                                        event
                                            .target
                                            .value
                                    )
                                }
                            >
                                {businesses.map(
                                    (
                                        business
                                    ) => (
                                        <option
                                            key={
                                                business.clientId
                                            }
                                            value={
                                                business.clientId
                                            }
                                        >
                                            {
                                                business.businessName
                                            }
                                        </option>
                                    )
                                )}
                            </select>
                        </div>


                        {/* MONTH */}

                        <div className="work-report-field">
                            <label>
                                Month
                            </label>

                            <select
                                value={
                                    month
                                }
                                onChange={(
                                    event
                                ) =>
                                    setMonth(
                                        event
                                            .target
                                            .value
                                    )
                                }
                            >
                                {MONTHS.map(
                                    (item) => (
                                        <option
                                            key={
                                                item.value
                                            }
                                            value={
                                                item.value
                                            }
                                        >
                                            {
                                                item.label
                                            }
                                        </option>
                                    )
                                )}
                            </select>
                        </div>


                        {/* YEAR */}

                        <div className="work-report-field">
                            <label>
                                Year
                            </label>

                            <input
                                type="number"
                                min="2020"
                                max="2100"
                                value={
                                    year
                                }
                                onChange={(
                                    event
                                ) =>
                                    setYear(
                                        event
                                            .target
                                            .value
                                    )
                                }
                            />
                        </div>


                        {/* ACTIVITY TYPE */}

                        <div className="work-report-field">
                            <label>
                                Activity
                            </label>

                            <select
                                value={
                                    type
                                }
                                onChange={(
                                    event
                                ) =>
                                    setType(
                                        event
                                            .target
                                            .value
                                    )
                                }
                            >
                                <option value="all">
                                    All Activities
                                </option>

                                <option value="posts">
                                    Google Posts
                                </option>

                                <option value="reviews">
                                    Review Replies
                                </option>
                            </select>
                        </div>


                        {/* LOAD */}

                        <button
                            type="button"
                            className="work-report-load-btn"
                            onClick={
                                loadReport
                            }
                            disabled={
                                isLoading
                            }
                        >
                            {isLoading
                                ? "Loading..."
                                : "Load Report"}
                        </button>

                    </div>
                </div>


                {/* ==========================================
            MESSAGE
        ========================================== */}

                {message && (
                    <div className="client-message">
                        {message}
                    </div>
                )}

                {/* ==========================================
            SUMMARY
        ========================================== */}

                <div className="work-report-summary-grid">

                    <div className="work-report-summary-card total">
                        <div className="work-report-summary-icon">
                            ✓
                        </div>

                        <div>
                            <span>
                                Total Work
                            </span>

                            <strong>
                                {
                                    summary.totalActivities
                                }
                            </strong>

                            <p>
                                Completed activities
                            </p>
                        </div>
                    </div>


                    <div className="work-report-summary-card poster">
                        <div className="work-report-summary-icon">
                            ▣
                        </div>

                        <div>
                            <span>
                                Posters
                            </span>

                            <strong>
                                {
                                    summary.postersGenerated
                                }
                            </strong>

                            <p>
                                Posters generated
                            </p>
                        </div>
                    </div>


                    <div className="work-report-summary-card post">
                        <div className="work-report-summary-icon">
                            ↗
                        </div>

                        <div>
                            <span>
                                Google Posts
                            </span>

                            <strong>
                                {
                                    summary.postsPublished
                                }
                            </strong>

                            <p>
                                Published to GBP
                            </p>
                        </div>
                    </div>


                    <div className="work-report-summary-card review">
                        <div className="work-report-summary-icon">
                            ★
                        </div>

                        <div>
                            <span>
                                Reviews
                            </span>

                            <strong>
                                {
                                    summary.reviewsReplied
                                }
                            </strong>

                            <p>
                                Reviews replied
                            </p>
                        </div>
                    </div>

                </div>

                {/* ==========================================
                    PERFORMANCE IMPACT
                ========================================== */}

                {performance?.available && (
                    <section className="work-report-performance-section">

                        <div className="work-report-performance-heading">

                            <div>
                                <span>
                                    Google Business Performance
                                </span>

                                <h2>
                                    Performance Impact
                                </h2>

                                <p>
                                    Google Business Profile performance during the selected period.
                                </p>
                            </div>


                            <div className="work-report-performance-period">
                                Compared with previous month
                            </div>

                        </div>


                        <div className="work-report-performance-grid">

                            {/* PROFILE VIEWS */}

                            {(() => {
                                const change =
                                    getChangeDisplay(
                                        performanceChange
                                            .totalViews
                                    );

                                return (
                                    <div className="work-report-performance-card">

                                        <div className="work-report-performance-card-top">

                                            <div className="work-report-performance-icon views">
                                                ◉
                                            </div>

                                            <span
                                                className={`work-report-change ${change.direction}`}
                                            >
                                                {
                                                    change.text
                                                }
                                            </span>

                                        </div>


                                        <span className="work-report-performance-label">
                                            Profile Views
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .totalViews
                                                )
                                            }
                                        </strong>

                                        <p>
                                            Google Search & Maps views
                                        </p>

                                    </div>
                                );
                            })()}


                            {/* PHONE CALLS */}

                            {(() => {
                                const change =
                                    getChangeDisplay(
                                        performanceChange
                                            .callClicks
                                    );

                                return (
                                    <div className="work-report-performance-card">

                                        <div className="work-report-performance-card-top">

                                            <div className="work-report-performance-icon calls">
                                                ☎
                                            </div>

                                            <span
                                                className={`work-report-change ${change.direction}`}
                                            >
                                                {
                                                    change.text
                                                }
                                            </span>

                                        </div>


                                        <span className="work-report-performance-label">
                                            Phone Calls
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .callClicks
                                                )
                                            }
                                        </strong>

                                        <p>
                                            Call actions from Google
                                        </p>

                                    </div>
                                );
                            })()}


                            {/* WEBSITE CLICKS */}

                            {(() => {
                                const change =
                                    getChangeDisplay(
                                        performanceChange
                                            .websiteClicks
                                    );

                                return (
                                    <div className="work-report-performance-card">

                                        <div className="work-report-performance-card-top">

                                            <div className="work-report-performance-icon website">
                                                ↗
                                            </div>

                                            <span
                                                className={`work-report-change ${change.direction}`}
                                            >
                                                {
                                                    change.text
                                                }
                                            </span>

                                        </div>


                                        <span className="work-report-performance-label">
                                            Website Clicks
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .websiteClicks
                                                )
                                            }
                                        </strong>

                                        <p>
                                            Website visits from Google
                                        </p>

                                    </div>
                                );
                            })()}


                            {/* DIRECTIONS */}

                            {(() => {
                                const change =
                                    getChangeDisplay(
                                        performanceChange
                                            .directionRequests
                                    );

                                return (
                                    <div className="work-report-performance-card">

                                        <div className="work-report-performance-card-top">

                                            <div className="work-report-performance-icon directions">
                                                ◆
                                            </div>

                                            <span
                                                className={`work-report-change ${change.direction}`}
                                            >
                                                {
                                                    change.text
                                                }
                                            </span>

                                        </div>


                                        <span className="work-report-performance-label">
                                            Directions
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .directionRequests
                                                )
                                            }
                                        </strong>

                                        <p>
                                            Direction requests from Google
                                        </p>

                                    </div>
                                );
                            })()}

                        </div>
                        {/* ==========================================
    ANALYTICS GRAPHS
========================================== */}

                        <div className="work-report-analytics-grid">

                            {/* ==========================================
      VISIBILITY TREND
  ========================================== */}

                            {dailyTrend.length > 0 && (
                                <div className="work-report-chart-card">

                                    <div className="work-report-chart-header">

                                        <div>
                                            <span>
                                                Visibility Trend
                                            </span>

                                            <h3>
                                                Google Visibility Growth
                                            </h3>

                                            <p>
                                                Daily profile visibility during the selected month.
                                            </p>
                                        </div>


                                        <div className="work-report-chart-tabs">

                                            {visibilityMetrics.map(
                                                (metric) => (
                                                    <button
                                                        key={
                                                            metric.key
                                                        }
                                                        type="button"
                                                        className={
                                                            visibilityMetric ===
                                                                metric.key
                                                                ? "active"
                                                                : ""
                                                        }
                                                        onClick={() =>
                                                            setVisibilityMetric(
                                                                metric.key
                                                            )
                                                        }
                                                    >
                                                        {
                                                            metric.label
                                                        }
                                                    </button>
                                                )
                                            )}

                                        </div>

                                    </div>


                                    <div className="work-report-chart-box">

                                        <ResponsiveContainer
                                            width="100%"
                                            height={250}
                                        >

                                            <LineChart
                                                data={
                                                    dailyTrend
                                                }
                                                margin={{
                                                    top:
                                                        10,

                                                    right:
                                                        10,

                                                    left:
                                                        -10,

                                                    bottom:
                                                        0,
                                                }}
                                            >

                                                <CartesianGrid
                                                    strokeDasharray="4 5"
                                                    vertical={
                                                        false
                                                    }
                                                    stroke="#e9eef5"
                                                />


                                                <XAxis
                                                    dataKey="date"
                                                    tickFormatter={
                                                        formatChartDate
                                                    }
                                                    tick={{
                                                        fontSize:
                                                            11,

                                                        fill:
                                                            "#7c8da5",
                                                    }}
                                                    axisLine={
                                                        false
                                                    }
                                                    tickLine={
                                                        false
                                                    }
                                                />


                                                <YAxis
                                                    tick={{
                                                        fontSize:
                                                            11,

                                                        fill:
                                                            "#7c8da5",
                                                    }}
                                                    axisLine={
                                                        false
                                                    }
                                                    tickLine={
                                                        false
                                                    }
                                                    width={
                                                        45
                                                    }
                                                />


                                                <Tooltip
                                                    labelFormatter={
                                                        (
                                                            value
                                                        ) =>
                                                            formatChartDate(
                                                                value
                                                            )
                                                    }
                                                    formatter={(
                                                        value
                                                    ) => [
                                                            formatNumber(
                                                                value
                                                            ),

                                                            activeVisibilityMetric
                                                                .label,
                                                        ]}
                                                />


                                                <Line
                                                    type="monotone"
                                                    dataKey={
                                                        activeVisibilityMetric
                                                            .key
                                                    }
                                                    name={
                                                        activeVisibilityMetric
                                                            .label
                                                    }
                                                    stroke="#0ea5e9"
                                                    strokeWidth={
                                                        3
                                                    }
                                                    dot={
                                                        false
                                                    }
                                                    activeDot={{
                                                        r:
                                                            5,
                                                    }}
                                                />

                                            </LineChart>

                                        </ResponsiveContainer>

                                    </div>


                                    <div className="work-report-chart-footer">

                                        <div>
                                            <span>
                                                Selected Metric
                                            </span>

                                            <strong>
                                                {
                                                    activeVisibilityMetric
                                                        .label
                                                }
                                            </strong>
                                        </div>


                                        <div>
                                            <span>
                                                Monthly Total
                                            </span>

                                            <strong>
                                                {
                                                    formatNumber(
                                                        currentPerformance[
                                                        activeVisibilityMetric
                                                            .key
                                                        ]
                                                    )
                                                }
                                            </strong>
                                        </div>

                                    </div>

                                </div>
                            )}


                            {/* ==========================================
      CUSTOMER ACTIONS
  ========================================== */}

                            <div className="work-report-chart-card">

                                <div className="work-report-chart-header">

                                    <div>
                                        <span>
                                            Customer Engagement
                                        </span>

                                        <h3>
                                            Customer Actions
                                        </h3>

                                        <p>
                                            Actions customers took after finding the business on Google.
                                        </p>
                                    </div>

                                </div>


                                <div className="work-report-chart-box compact">

                                    <ResponsiveContainer
                                        width="100%"
                                        height={250}
                                    >

                                        <BarChart
                                            data={
                                                customerActionData
                                            }
                                            margin={{
                                                top:
                                                    10,

                                                right:
                                                    10,

                                                left:
                                                    -15,

                                                bottom:
                                                    0,
                                            }}
                                        >

                                            <CartesianGrid
                                                strokeDasharray="4 5"
                                                vertical={
                                                    false
                                                }
                                                stroke="#e9eef5"
                                            />


                                            <XAxis
                                                dataKey="name"
                                                tick={{
                                                    fontSize:
                                                        10,

                                                    fill:
                                                        "#7c8da5",
                                                }}
                                                axisLine={
                                                    false
                                                }
                                                tickLine={
                                                    false
                                                }
                                            />


                                            <YAxis
                                                allowDecimals={
                                                    false
                                                }
                                                tick={{
                                                    fontSize:
                                                        10,

                                                    fill:
                                                        "#7c8da5",
                                                }}
                                                axisLine={
                                                    false
                                                }
                                                tickLine={
                                                    false
                                                }
                                                width={
                                                    40
                                                }
                                            />


                                            <Tooltip
                                                formatter={(
                                                    value
                                                ) => [
                                                        formatNumber(
                                                            value
                                                        ),
                                                        "Actions",
                                                    ]}
                                            />


                                            <Bar
                                                dataKey="value"
                                                name="Actions"
                                                fill="#10b981"
                                                radius={[
                                                    8,
                                                    8,
                                                    2,
                                                    2,
                                                ]}
                                                maxBarSize={
                                                    55
                                                }
                                            />

                                        </BarChart>

                                    </ResponsiveContainer>

                                </div>


                                <div className="work-report-action-breakdown">

                                    <div>
                                        <span>
                                            Calls
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .callClicks
                                                )
                                            }
                                        </strong>
                                    </div>


                                    <div>
                                        <span>
                                            Website
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .websiteClicks
                                                )
                                            }
                                        </strong>
                                    </div>


                                    <div>
                                        <span>
                                            Directions
                                        </span>

                                        <strong>
                                            {
                                                formatNumber(
                                                    currentPerformance
                                                        .directionRequests
                                                )
                                            }
                                        </strong>
                                    </div>

                                </div>

                            </div>

                        </div>
                        {/* CUSTOMER ACTION TOTAL */}

                        <div className="work-report-customer-actions-strip">

                            <div>

                                <span>
                                    Total Customer Actions
                                </span>

                                <strong>
                                    {
                                        formatNumber(
                                            currentPerformance
                                                .totalCustomerActions
                                        )
                                    }
                                </strong>

                            </div>


                            {(() => {
                                const change =
                                    getChangeDisplay(
                                        performanceChange
                                            .totalCustomerActions
                                    );

                                return (
                                    <span
                                        className={`work-report-change large ${change.direction}`}
                                    >
                                        {
                                            change.text
                                        }
                                        {" "}
                                        vs previous month
                                    </span>
                                );
                            })()}

                        </div>

                    </section>
                )}
                {/* ==========================================
            ACTIVITY SECTION
        ========================================== */}

                <section className="work-report-activity-section">

                    <div className="work-report-section-heading">

                        <div>
                            <span>
                                Activity Timeline
                            </span>

                            <h2>
                                Work Completed
                            </h2>

                            <p>
                                Latest completed work appears first.
                            </p>
                        </div>


                        <div className="work-report-result-count">
                            {activities.length}{" "}
                            {activities.length ===
                                1
                                ? "activity"
                                : "activities"}
                        </div>

                    </div>


                    {/* LOADING */}

                    {isLoading && (
                        <div className="work-report-empty">
                            <strong>
                                Loading work report...
                            </strong>

                            <p>
                                Please wait while the latest activity is loaded.
                            </p>
                        </div>
                    )}


                    {/* EMPTY */}

                    {!isLoading &&
                        activities.length ===
                        0 && (
                            <div className="work-report-empty">
                                <strong>
                                    No work activity found
                                </strong>

                                <p>
                                    No matching poster, Google post or review reply activity was found for this period.
                                </p>
                            </div>
                        )}


                    {/* ACTIVITIES */}

                    {!isLoading &&
                        activities.map(
                            (
                                activity
                            ) => {
                                const isOpen =
                                    openActivityIds.includes(
                                        activity.id
                                    );

                                return (
                                    <article
                                        key={
                                            activity.id
                                        }
                                        className={`work-report-activity-card ${activity.type}`}
                                    >

                                        {/* TYPE / DATE */}

                                        <div className="work-report-activity-top">

                                            <div className="work-report-activity-type">

                                                <span
                                                    className={`work-report-type-icon ${activity.type}`}
                                                >
                                                    {activity.type ===
                                                        "poster"
                                                        ? "▣"
                                                        : activity.type ===
                                                            "post"
                                                            ? "↗"
                                                            : "★"}
                                                </span>


                                                <div>
                                                    <span>
                                                        {
                                                            getActivityLabel(
                                                                activity.type
                                                            )
                                                        }
                                                    </span>

                                                    <h3>
                                                        {
                                                            activity.title
                                                        }
                                                    </h3>
                                                </div>

                                            </div>


                                            <div className="work-report-activity-actions">

                                                <div className="work-report-activity-date">
                                                    {
                                                        formatDateTime(
                                                            activity.date
                                                        )
                                                    }
                                                </div>


                                                <button
                                                    type="button"
                                                    className={`work-report-toggle-btn ${isOpen
                                                        ? "open"
                                                        : ""
                                                        }`}
                                                    onClick={() =>
                                                        setOpenActivityIds(
                                                            (
                                                                currentIds
                                                            ) => {
                                                                if (
                                                                    currentIds.includes(
                                                                        activity.id
                                                                    )
                                                                ) {
                                                                    return currentIds.filter(
                                                                        (id) =>
                                                                            id !==
                                                                            activity.id
                                                                    );
                                                                }

                                                                return [
                                                                    ...currentIds,
                                                                    activity.id,
                                                                ];
                                                            }
                                                        )
                                                    }
                                                    aria-label={
                                                        isOpen
                                                            ? "Close activity details"
                                                            : "Open activity details"
                                                    }
                                                    aria-expanded={
                                                        isOpen
                                                    }
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        fill="none"
                                                        stroke="currentColor"
                                                        strokeWidth="2.2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    >
                                                        <path d="m6 9 6 6 6-6" />
                                                    </svg>
                                                </button>

                                            </div>

                                        </div>

                                        {isOpen && (
                                            <div className="work-report-expanded-content">


                                                {/* STATUS */}

                                                <div className="work-report-meta-row">

                                                    <span className="work-report-status">
                                                        {
                                                            getStatusLabel(
                                                                activity.status
                                                            )
                                                        }
                                                    </span>


                                                    <span className="work-report-source">
                                                        {
                                                            getSourceLabel(
                                                                activity.source
                                                            )
                                                        }
                                                    </span>

                                                </div>


                                                {/* ==================================
                      POSTER / GOOGLE POST
                  ================================== */}

                                                {(activity.type ===
                                                    "poster" ||
                                                    activity.type ===
                                                    "post") && (
                                                        <div className="work-report-poster-layout">

                                                            {/* POSTER */}

                                                            {activity.poster
                                                                ?.publicUrl && (
                                                                    <div className="work-report-poster-preview">

                                                                        <img
                                                                            src={
                                                                                activity
                                                                                    .poster
                                                                                    .publicUrl
                                                                            }
                                                                            alt={
                                                                                activity
                                                                                    .content
                                                                                    ?.headline ||
                                                                                "Google Business Profile poster"
                                                                            }
                                                                        />

                                                                    </div>
                                                                )}


                                                            {/* DETAILS */}

                                                            <div className="work-report-poster-details">

                                                                {activity.content
                                                                    ?.headline && (
                                                                        <div className="work-report-detail-block">

                                                                            <span>
                                                                                Headline
                                                                            </span>

                                                                            <strong>
                                                                                {
                                                                                    activity
                                                                                        .content
                                                                                        .headline
                                                                                }
                                                                            </strong>

                                                                        </div>
                                                                    )}


                                                                {activity.content
                                                                    ?.subheading && (
                                                                        <div className="work-report-detail-block">

                                                                            <span>
                                                                                Subheading
                                                                            </span>

                                                                            <p>
                                                                                {
                                                                                    activity
                                                                                        .content
                                                                                        .subheading
                                                                                }
                                                                            </p>

                                                                        </div>
                                                                    )}


                                                                {activity.content
                                                                    ?.caption && (
                                                                        <div className="work-report-detail-block">

                                                                            <span>
                                                                                Post Content
                                                                            </span>

                                                                            <p>
                                                                                {
                                                                                    activity
                                                                                        .content
                                                                                        .caption
                                                                                }
                                                                            </p>

                                                                        </div>
                                                                    )}


                                                                {activity.type ===
                                                                    "post" &&
                                                                    activity
                                                                        .googlePost
                                                                        ?.state && (
                                                                        <div className="work-report-detail-block">

                                                                            <span>
                                                                                Google Status
                                                                            </span>

                                                                            <strong>
                                                                                {
                                                                                    activity
                                                                                        .googlePost
                                                                                        .state
                                                                                }
                                                                            </strong>

                                                                        </div>
                                                                    )}


                                                                {activity.type ===
                                                                    "post" &&
                                                                    activity
                                                                        .googlePost
                                                                        ?.searchUrl && (
                                                                        <a
                                                                            className="work-report-google-link"
                                                                            href={
                                                                                activity
                                                                                    .googlePost
                                                                                    .searchUrl
                                                                            }
                                                                            target="_blank"
                                                                            rel="noreferrer"
                                                                        >
                                                                            View on Google
                                                                            <span>
                                                                                ↗
                                                                            </span>
                                                                        </a>
                                                                    )}

                                                            </div>

                                                        </div>
                                                    )}


                                                {/* ==================================
                      REVIEW REPLY
                  ================================== */}

                                                {activity.type ===
                                                    "review" && (
                                                        <div className="work-report-review-layout">

                                                            <div className="work-report-reviewer-row">

                                                                <div className="work-report-reviewer-avatar">
                                                                    {
                                                                        activity
                                                                            .review
                                                                            ?.reviewerName
                                                                            ?.charAt(
                                                                                0
                                                                            )
                                                                            ?.toUpperCase() ||
                                                                        "G"
                                                                    }
                                                                </div>


                                                                <div>
                                                                    <strong>
                                                                        {
                                                                            activity
                                                                                .review
                                                                                ?.reviewerName ||
                                                                            "Google Customer"
                                                                        }
                                                                    </strong>

                                                                    <div className="work-report-stars">
                                                                        {
                                                                            getStars(
                                                                                activity
                                                                                    .review
                                                                                    ?.rating
                                                                            )
                                                                        }
                                                                    </div>
                                                                </div>

                                                            </div>


                                                            {activity.review
                                                                ?.comment && (
                                                                    <div className="work-report-review-box original">

                                                                        <span>
                                                                            Customer Review
                                                                        </span>

                                                                        <p>
                                                                            {
                                                                                activity
                                                                                    .review
                                                                                    .comment
                                                                            }
                                                                        </p>

                                                                    </div>
                                                                )}


                                                            <div className="work-report-review-box reply">

                                                                <span>
                                                                    Our Reply
                                                                </span>

                                                                <p>
                                                                    {
                                                                        activity
                                                                            .review
                                                                            ?.reply ||
                                                                        "Reply completed."
                                                                    }
                                                                </p>

                                                            </div>


                                                            {activity.review
                                                                ?.reviewReplyUrl && (
                                                                    <a
                                                                        className="work-report-google-link"
                                                                        href={
                                                                            activity
                                                                                .review
                                                                                .reviewReplyUrl
                                                                        }
                                                                        target="_blank"
                                                                        rel="noreferrer"
                                                                    >
                                                                        View Review on Google
                                                                        <span>
                                                                            ↗
                                                                        </span>
                                                                    </a>
                                                                )}

                                                        </div>
                                                    )}

                                            </div>
                                        )}
                                    </article>
                                );
                            }
                        )}

                </section>

            </div>
        );
    };


export default ClientWorkReport;