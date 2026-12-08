
import db from "../config/db.js";

// SafeHer AI Safety Intelligence
// Descriptive analysis of submitted reports only.
// It does not predict crime or determine actual personal safety.

const MINIMUM_REPORTS = 30;
const MINIMUM_AREA_REPORTS = 3;

const STATE_MAP_POSITIONS = {
    "Andhra Pradesh": [15.9, 79.7],
    "Arunachal Pradesh": [28.0, 94.5],
    Assam: [26.2, 92.9],
    Bihar: [25.9, 85.6],
    Chhattisgarh: [21.3, 81.8],
    Goa: [15.4, 74.0],
    Gujarat: [22.5, 71.5],
    Haryana: [29.0, 76.1],
    "Himachal Pradesh": [31.8, 77.2],
    Jharkhand: [23.6, 85.3],
    Karnataka: [15.0, 76.0],
    Kerala: [10.5, 76.2],
    "Madhya Pradesh": [23.5, 78.5],
    Maharashtra: [19.5, 75.5],
    Manipur: [24.7, 93.9],
    Meghalaya: [25.5, 91.3],
    Mizoram: [23.2, 92.8],
    Nagaland: [26.0, 94.5],
    Odisha: [20.5, 84.5],
    Punjab: [31.0, 75.3],
    Rajasthan: [26.8, 73.8],
    Sikkim: [27.5, 88.5],
    "Tamil Nadu": [11.0, 78.5],
    Telangana: [17.9, 79.0],
    Tripura: [23.8, 91.5],
    "Uttar Pradesh": [27.0, 80.5],
    Uttarakhand: [30.0, 79.0],
    "West Bengal": [23.5, 87.5],
    "Andaman and Nicobar Islands": [11.7, 92.7],
    Chandigarh: [30.7, 76.8],
    "Dadra and Nagar Haveli and Daman and Diu": [20.2, 73.0],
    Delhi: [28.6, 77.2],
    "Jammu and Kashmir": [33.8, 76.0],
    Ladakh: [34.2, 77.6],
    Lakshadweep: [10.0, 72.6],
    Puducherry: [11.9, 79.8]
};

const STATE_NAMES = Object.keys(STATE_MAP_POSITIONS);
const STATE_LOOKUP = new Map(
    STATE_NAMES.map((state) => [state.toLowerCase(), state])
);

const number = (value) => Number(value || 0);

const percentage = (part, total) =>
    total > 0 ? Number(((part / total) * 100).toFixed(1)) : 0;

const getMonthKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
};

const getDataReadiness = ({
    totalReports,
    recentReports,
    reportsWithCategory,
    reportsWithState,
    firstReport
}) => {
    // This measures the completeness of the reporting dataset.
    // It is NOT a safety or crime-risk score.
    const volumeScore = Math.min(30, (totalReports / MINIMUM_REPORTS) * 30);
    const recencyScore = recentReports > 0 ? 25 : 0;
    const categoryScore = totalReports > 0
        ? (reportsWithCategory / totalReports) * 20
        : 0;
    const areaScore = totalReports > 0
        ? (reportsWithState / totalReports) * 15
        : 0;

    let dateSpanScore = 0;

    if (firstReport && totalReports > 1) {
        const firstDate = new Date(firstReport);
        const monthsOld =
            (Date.now() - firstDate.getTime()) / (1000 * 60 * 60 * 24 * 30.4375);

        dateSpanScore = Math.min(10, Math.max(0, (monthsOld / 6) * 10));
    }

    const score = Math.round(
        volumeScore + recencyScore + categoryScore + areaScore + dateSpanScore
    );

    let label = "Very limited data";

    if (score >= 80) label = "Good data readiness";
    else if (score >= 60) label = "Moderate data readiness";
    else if (score >= 35) label = "Developing data readiness";

    return {
        available: totalReports > 0,
        score: totalReports > 0 ? score : null,
        label: totalReports > 0 ? label : "No data available",
        maximum_score: 100,
        components: {
            report_volume: Number(volumeScore.toFixed(1)),
            recent_activity: Number(recencyScore.toFixed(1)),
            category_completeness: Number(categoryScore.toFixed(1)),
            broad_area_completeness: Number(areaScore.toFixed(1)),
            historical_span: Number(dateSpanScore.toFixed(1))
        },
        message:
            "This score measures the completeness and recency of SafeHer's submitted reporting dataset. It does not measure safety, crime prevalence, or personal risk."
    };
};

export const getSafetyIntelligence = async (req, res) => {
    try {
        // 1. Overall report summary
        const [summaryRows] = await db.query(`
            SELECT
                COUNT(*) AS total_reports,
                COALESCE(SUM(
                    incident_datetime >= NOW() - INTERVAL 30 DAY
                ), 0) AS reports_last_30_days,
                COALESCE(SUM(
                    incident_datetime >= NOW() - INTERVAL 7 DAY
                ), 0) AS reports_last_7_days,
                COALESCE(SUM(
                    location IS NOT NULL AND TRIM(location) <> ''
                ), 0) AS reports_with_location,
                COUNT(DISTINCT NULLIF(LOWER(TRIM(location)), ''))
                    AS unique_location_entries,
                COALESCE(SUM(category_id IS NOT NULL), 0)
                    AS reports_with_category,
                COALESCE(SUM(
                    area_state IS NOT NULL AND TRIM(area_state) <> ''
                ), 0) AS reports_with_state,
                MIN(incident_datetime) AS first_report,
                MAX(incident_datetime) AS latest_report
            FROM incidents
        `);

        // 2. Category distribution
        const [categoryRows] = await db.query(`
            SELECT
                c.category_id,
                c.category_name,
                COUNT(i.incident_id) AS total_reports
            FROM categories c
            LEFT JOIN incidents i ON c.category_id = i.category_id
            GROUP BY c.category_id, c.category_name
            ORDER BY total_reports DESC, c.category_name ASC
        `);

        // 3. Monthly reporting trends
        const [monthlyRows] = await db.query(`
            SELECT
                DATE_FORMAT(incident_datetime, '%Y-%m') AS month_key,
                DATE_FORMAT(incident_datetime, '%b %Y') AS month_label,
                COUNT(*) AS total_reports
            FROM incidents
            WHERE incident_datetime >= DATE_SUB(
                DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                INTERVAL 11 MONTH
            )
            AND incident_datetime <= NOW()
            GROUP BY month_key, month_label
            ORDER BY month_key ASC
        `);

        // 4. Hourly reporting pattern
        const [hourRows] = await db.query(`
            SELECT
                HOUR(incident_datetime) AS hour_of_day,
                COUNT(*) AS total_reports
            FROM incidents
            GROUP BY HOUR(incident_datetime)
            ORDER BY hour_of_day ASC
        `);

        // 5. Weekday reporting pattern
        const [weekdayRows] = await db.query(`
            SELECT
                DAYOFWEEK(incident_datetime) AS day_number,
                DAYNAME(incident_datetime) AS day_name,
                COUNT(*) AS total_reports
            FROM incidents
            GROUP BY day_number, day_name
            ORDER BY day_number ASC
        `);

        // 6. Category/hour combinations.
        // Combinations below the privacy threshold are not returned.
        const [categoryHourRows] = await db.query(`
            SELECT
                c.category_name,
                HOUR(i.incident_datetime) AS hour_of_day,
                COUNT(*) AS total_reports
            FROM incidents i
            INNER JOIN categories c ON c.category_id = i.category_id
            GROUP BY c.category_name, HOUR(i.incident_datetime)
            HAVING COUNT(*) >= ?
            ORDER BY total_reports DESC, c.category_name ASC
        `, [MINIMUM_AREA_REPORTS]);

        // 7. Category/weekday combinations.
        const [categoryWeekdayRows] = await db.query(`
            SELECT
                c.category_name,
                DAYNAME(i.incident_datetime) AS day_name,
                DAYOFWEEK(i.incident_datetime) AS day_number,
                COUNT(*) AS total_reports
            FROM incidents i
            INNER JOIN categories c ON c.category_id = i.category_id
            GROUP BY
                c.category_name,
                DAYNAME(i.incident_datetime),
                DAYOFWEEK(i.incident_datetime)
            HAVING COUNT(*) >= ?
            ORDER BY total_reports DESC, c.category_name ASC
        `, [MINIMUM_AREA_REPORTS]);

        // 8. Free-text location grouping.
        // The actual location text is never returned.
        const [locationRows] = await db.query(`
            SELECT
                LOWER(TRIM(location)) AS location_key,
                COUNT(*) AS total_reports
            FROM incidents
            WHERE location IS NOT NULL
              AND TRIM(location) <> ''
            GROUP BY LOWER(TRIM(location))
            ORDER BY total_reports DESC
        `);

        // 9. State-level aggregation.
        // Normalize case and whitespace so that "Karnataka" and
        // " karnataka " are treated as the same state.
        const [stateRows] = await db.query(`
            SELECT
                LOWER(TRIM(area_state)) AS state_key,
                COUNT(*) AS total_reports
            FROM incidents
            WHERE area_state IS NOT NULL
              AND TRIM(area_state) <> ''
            GROUP BY LOWER(TRIM(area_state))
            HAVING COUNT(*) >= ?
            ORDER BY total_reports DESC
        `, [MINIMUM_AREA_REPORTS]);

        const [allStateRows] = await db.query(`
            SELECT COUNT(DISTINCT LOWER(TRIM(area_state)))
                AS total_states_with_reports
            FROM incidents
            WHERE area_state IS NOT NULL
              AND TRIM(area_state) <> ''
        `);

        // 10. Six-month comparison
        const [periodRows] = await db.query(`
            SELECT
                COALESCE(SUM(
                    incident_datetime >= DATE_SUB(
                        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                        INTERVAL 5 MONTH
                    )
                ), 0) AS recent_six_months,

                COALESCE(SUM(
                    incident_datetime >= DATE_SUB(
                        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                        INTERVAL 11 MONTH
                    )
                    AND incident_datetime < DATE_SUB(
                        DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                        INTERVAL 5 MONTH
                    )
                ), 0) AS previous_six_months
            FROM incidents
            WHERE incident_datetime >= DATE_SUB(
                DATE_FORMAT(CURDATE(), '%Y-%m-01'),
                INTERVAL 11 MONTH
            )
            AND incident_datetime <= NOW()
        `);

        const summary = summaryRows[0] || {};
        const totalReports = number(summary.total_reports);
        const recentReports = number(summary.reports_last_30_days);
        const recentSevenDays = number(summary.reports_last_7_days);
        const reportsWithLocation = number(summary.reports_with_location);
        const uniqueLocations = number(summary.unique_location_entries);
        const reportsWithCategory = number(summary.reports_with_category);
        const reportsWithState = number(summary.reports_with_state);

        // 11. Category distribution
        const categories = categoryRows.map((item) => {
            const count = number(item.total_reports);

            return {
                category_id: item.category_id,
                category_name: item.category_name,
                total_reports: count,
                percentage: percentage(count, totalReports)
            };
        });

        // 12. Monthly trends
        const monthlyTrends = monthlyRows.map((item) => ({
            month: item.month_key,
            label: item.month_label,
            total_reports: number(item.total_reports)
        }));

        // 13. Hourly and weekday analysis
        const hourlyAnalysis = hourRows.map((item) => ({
            hour: number(item.hour_of_day),
            label: `${String(item.hour_of_day).padStart(2, "0")}:00`,
            total_reports: number(item.total_reports)
        }));

        const weekdayAnalysis = weekdayRows.map((item) => ({
            day_number: number(item.day_number),
            day_name: item.day_name,
            total_reports: number(item.total_reports)
        }));

        const peakHour = hourlyAnalysis.length
            ? [...hourlyAnalysis].sort(
                (a, b) => b.total_reports - a.total_reports
            )[0]
            : null;

        const peakDay = weekdayAnalysis.length
            ? [...weekdayAnalysis].sort(
                (a, b) => b.total_reports - a.total_reports
            )[0]
            : null;

        const leadingCategory = categories.length ? categories[0] : null;

        // 14. Category/time combinations
        const categoryHourPatterns = categoryHourRows.map((item) => ({
            category_name: item.category_name,
            hour: number(item.hour_of_day),
            hour_label: `${String(item.hour_of_day).padStart(2, "0")}:00`,
            total_reports: number(item.total_reports)
        }));

        const categoryWeekdayPatterns = categoryWeekdayRows.map((item) => ({
            category_name: item.category_name,
            day_name: item.day_name,
            day_number: number(item.day_number),
            total_reports: number(item.total_reports)
        }));

        const strongestCombinations = [
            ...categoryHourPatterns.map((item) => ({
                category: item.category_name,
                period: `${item.hour_label} reporting time`,
                total_reports: item.total_reports,
                type: "category_hour"
            })),
            ...categoryWeekdayPatterns.map((item) => ({
                category: item.category_name,
                period: `${item.day_name} reporting day`,
                total_reports: item.total_reports,
                type: "category_weekday"
            }))
        ]
            .sort((a, b) => b.total_reports - a.total_reports)
            .slice(0, 5);

        const crimePatternAnalysis = {
            available: strongestCombinations.length > 0,
            status: totalReports >= MINIMUM_REPORTS
                ? "historical_patterns_available"
                : "limited_historical_data",
            total_reports_analyzed: totalReports,
            category_hour_patterns: categoryHourPatterns,
            category_weekday_patterns: categoryWeekdayPatterns,
            strongest_observed_combinations: strongestCombinations,
            message: totalReports >= MINIMUM_REPORTS
                ? "Historical category and time combinations are available for descriptive analysis. Small combinations are suppressed."
                : "The dataset is too small for reliable pattern conclusions. Displayed combinations are descriptive only and meet the minimum display threshold."
        };

        // 15. Text-based area analysis
        const visibleLocationRows = locationRows.filter(
            (item) => number(item.total_reports) >= MINIMUM_AREA_REPORTS
        );

        const suppressedLocationReports = locationRows
            .filter(
                (item) => number(item.total_reports) < MINIMUM_AREA_REPORTS
            )
            .reduce(
                (sum, item) => sum + number(item.total_reports),
                0
            );

        const locationClusters = visibleLocationRows.map((item, index) => ({
            label: `Location cluster ${index + 1}`,
            total_reports: number(item.total_reports),
            percentage: percentage(
                number(item.total_reports),
                totalReports
            )
        }));

        const areaAnalysis = {
            available: locationClusters.length > 0,
            status: uniqueLocations > 0
                ? "location_data_available"
                : "no_location_data",
            reports_with_location: reportsWithLocation,
            unique_location_entries: uniqueLocations,
            visible_location_clusters: locationClusters.length,
            suppressed_location_reports: suppressedLocationReports,
            location_clusters: locationClusters,
            message:
                "Matching location text entries are grouped without returning the original text. Groups with fewer than three reports are suppressed. These are not verified geographical areas or measurements of danger."
        };

        // 16. Privacy-safe state-level heatmap.
        const heatmapPoints = stateRows
            .map((item) => {
                const state = STATE_LOOKUP.get(
                    String(item.state_key || "").trim().toLowerCase()
                );

                if (!state) return null;

                const position = STATE_MAP_POSITIONS[state];
                const count = number(item.total_reports);

                if (!position || count < MINIMUM_AREA_REPORTS) {
                    return null;
                }

                return {
                    state,
                    total_reports: count,
                    map_latitude: position[0],
                    map_longitude: position[1],
                    concentration: count >= 10
                        ? "higher reporting concentration"
                        : count >= 5
                            ? "moderate reporting concentration"
                            : "lower reporting concentration"
                };
            })
            .filter(Boolean);

        const totalStatesWithReports = number(
            allStateRows[0]?.total_states_with_reports
        );

        const heatmap = {
            available: heatmapPoints.length > 0,
            status: heatmapPoints.length > 0
                ? "state_aggregates_available"
                : "insufficient_state_data",
            map_scope: "India",
            aggregation_level: "state_or_union_territory",
            minimum_reports_per_area: MINIMUM_AREA_REPORTS,
            total_states_with_reports: totalStatesWithReports,
            displayed_areas: heatmapPoints.length,
            points: heatmapPoints,
            message: heatmapPoints.length > 0
                ? "The map displays state-level aggregates for areas with at least three submitted reports. Map positions are approximate state reference points, not incident locations."
                : "The India map is ready, but no state currently meets the minimum privacy threshold of three reports. New reports with an optional state selection can contribute to future aggregates.",
            requirements: [
                "State or union territory selection is optional.",
                "Only state-level totals are displayed.",
                "Areas with fewer than three reports are suppressed.",
                "No GPS coordinates or exact incident locations are displayed.",
                "Map positions are approximate state reference points."
            ]
        };

        // 17. Historical trend analysis
        const recentSixMonths = number(
            periodRows[0]?.recent_six_months
        );

        const previousSixMonths = number(
            periodRows[0]?.previous_six_months
        );

        const trendEnoughData = totalReports >= MINIMUM_REPORTS;
        const trendHasRecentData = recentReports > 0;

        let trendDirection = "insufficient_data";
        let trendPercentageChange = null;

        if (trendEnoughData && trendHasRecentData) {
            if (previousSixMonths === 0) {
                trendDirection = recentSixMonths > 0
                    ? "new_reporting_activity"
                    : "no_change";
            } else {
                trendPercentageChange = Number(
                    (
                        (
                            (recentSixMonths - previousSixMonths) /
                            previousSixMonths
                        ) * 100
                    ).toFixed(1)
                );

                if (trendPercentageChange > 5) {
                    trendDirection = "increasing";
                } else if (trendPercentageChange < -5) {
                    trendDirection = "decreasing";
                } else {
                    trendDirection = "stable";
                }
            }
        }

        const trendAnalysis = {
            available: trendEnoughData && trendHasRecentData,
            status: trendEnoughData && trendHasRecentData
                ? "historical_comparison_available"
                : "insufficient_data",
            recent_six_months: recentSixMonths,
            previous_six_months: previousSixMonths,
            direction: trendDirection,
            percentage_change: trendPercentageChange,
            future_prediction_available: false,
            message: trendEnoughData && trendHasRecentData
                ? "This comparison describes submitted reports in two historical periods. It is not a forecast of future incidents."
                : "A meaningful trend comparison is unavailable because the dataset has insufficient historical volume or recent reporting activity."
        };

        // 18. Data sufficiency assessment
        const insufficientRecentData = recentReports === 0;
        const hasEnoughHistoricalReports =
            totalReports >= MINIMUM_REPORTS;

        const assessmentStatus = insufficientRecentData
            ? "insufficient_recent_data"
            : !hasEnoughHistoricalReports
                ? "limited_historical_data"
                : "historical_indicators_only";

        const assessmentMessage = insufficientRecentData
            ? "There are no reports from the last 30 days. Current reporting patterns cannot be estimated reliably."
            : !hasEnoughHistoricalReports
                ? "The available report count is limited. Results are descriptive historical indicators, not reliable predictions."
                : "Historical reporting patterns are available. They are not verified crime rates or individual safety predictions.";

        // 19. Actual safety score.
        // Deliberately unavailable: submitted reports cannot establish actual safety.
        const safetyScore = {
            available: false,
            score: null,
            label: "Not calculated",
            confidence: "Not established",
            message:
                "SafeHer does not calculate an actual safety score from submitted reports. Such a score could mislead users about real-world safety.",
            reasons: [
                ...(totalReports < MINIMUM_REPORTS
                    ? ["Fewer than 30 historical reports are available."]
                    : []),
                ...(insufficientRecentData
                    ? ["No reports were submitted in the last 30 days."]
                    : []),
                "Submitted reports are not independently verified crime statistics.",
                "Report counts alone cannot establish actual area safety or individual risk."
            ],
            minimum_historical_reports: MINIMUM_REPORTS,
            recent_reporting_window_days: 30
        };

        // 20. Data readiness score.
        const dataReadiness = getDataReadiness({
            totalReports,
            recentReports,
            reportsWithCategory,
            reportsWithState,
            firstReport: summary.first_report
        });

        // 21. Recommendations
        const recommendations = [];

        if (insufficientRecentData) {
            recommendations.push({
                type: "data_quality",
                title: "Collect Recent Reports",
                message:
                    "There are no reports from the last 30 days. Continue collecting genuine reports over time before assessing recent reporting patterns."
            });
        }

        if (totalReports < MINIMUM_REPORTS) {
            recommendations.push({
                type: "data_quality",
                title: "Increase Historical Data",
                message:
                    `The system currently has ${totalReports} reports. At least ${MINIMUM_REPORTS} are required for broader descriptive historical analysis.`
            });
        }

        if (leadingCategory && totalReports > 0) {
            recommendations.push({
                type: "historical_pattern",
                title: "Most Reported Category",
                message:
                    `${leadingCategory.category_name} is the most frequently submitted category (${leadingCategory.total_reports} of ${totalReports} reports). This describes submissions, not actual risk prevalence.`
            });
        }

        const locationPercentage = percentage(
            reportsWithLocation,
            totalReports
        );

        if (totalReports > 0 && locationPercentage < 70) {
            recommendations.push({
                type: "data_quality",
                title: "Improve Optional Area Data",
                message:
                    "Optional broad State/UT selection can improve aggregated reporting coverage without collecting GPS coordinates."
            });
        }

        if (!heatmap.available) {
            recommendations.push({
                type: "privacy_and_location",
                title: "Build State-Level Reporting Coverage",
                message:
                    "A state or union territory appears on the map only after at least three reports voluntarily include that state."
            });
        }

        if (reportsWithCategory < totalReports) {
            recommendations.push({
                type: "data_quality",
                title: "Review Category Completeness",
                message:
                    "Some reports do not have a category recorded. Review submission validation so reports contain the required category."
            });
        }

        recommendations.push({
            type: "privacy",
            title: "Protect Reporter Privacy",
            message:
                "Continue using aggregated information for charts and maps. Do not display exact incident addresses or individual locations."
        });

        // 22. Informational alerts
        const alerts = [];

        if (totalReports === 0) {
            alerts.push({
                level: "info",
                title: "No Incident Data",
                message:
                    "The system does not have incident reports to analyze yet."
            });
        }

        if (insufficientRecentData) {
            alerts.push({
                level: "info",
                title: "Insufficient Recent Data",
                message:
                    "No reports were submitted in the last 30 days. A recent reporting assessment is unavailable."
            });
        }

        if (recentSevenDays === 0 && totalReports > 0) {
            alerts.push({
                level: "info",
                title: "No Reports in Last 7 Days",
                message:
                    "No submitted reports were recorded during the last seven days."
            });
        }

        if (!trendAnalysis.available && totalReports > 0) {
            alerts.push({
                level: "info",
                title: "Trend Analysis Limited",
                message:
                    "There is not enough historical and recent data for a meaningful period comparison."
            });
        }

        if (!heatmap.available) {
            alerts.push({
                level: "info",
                title: "State-Level Map Has Insufficient Data",
                message:
                    "No state currently meets the minimum threshold of three reports."
            });
        }

        if (totalReports > 0 && reportsWithState === 0) {
            alerts.push({
                level: "info",
                title: "No State Selections Yet",
                message:
                    "No reports currently contain optional State/UT information. The map will remain at the India base-map level until enough reports are available."
            });
        }

        // 23. API response.
        return res.json({
            status: "Success",
            title: "SafeHer AI Safety Intelligence",

            summary: {
                total_reports: totalReports,
                reports_last_30_days: recentReports,
                reports_last_7_days: recentSevenDays,
                reports_with_location: reportsWithLocation,
                unique_location_entries: uniqueLocations,
                reports_with_category: reportsWithCategory,
                reports_with_state: reportsWithState,
                first_report: summary.first_report,
                latest_report: summary.latest_report
            },

            safety_score: safetyScore,
            data_readiness: dataReadiness,
            categories,
            monthly_trends: monthlyTrends,

            time_analysis: {
                hourly: hourlyAnalysis,
                weekdays: weekdayAnalysis,
                busiest_hour: peakHour,
                busiest_day: peakDay
            },

            crime_pattern_analysis: crimePatternAnalysis,
            area_analysis: areaAnalysis,
            heatmap,
            trend_analysis: trendAnalysis,

            recommendations,
            alerts,

            assessment: {
                status: assessmentStatus,
                message: assessmentMessage,
                total_reports_available: totalReports,
                sufficient_historical_volume: hasEnoughHistoricalReports,
                predictions_available: false
            }
        });
    } catch (error) {
        console.error("Safety intelligence error:", error);

        return res.status(500).json({
            status: "Error",
            message: "Unable to load safety intelligence"
        });
    }
};
