
import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
    ShieldCheck,
    LayoutDashboard,
    FileText,
    Paperclip,
    Users,
    LogOut,
    RefreshCw,
    Search,
    CheckCircle,
    Clock,
    AlertCircle,
    XCircle,
    BrainCircuit,
    MapPin,
    Activity,
    CalendarDays,
    BarChart3,
    Lightbulb,
    Bell,
    Clock3,
    ShieldAlert,
    TrendingUp,
    Map,
    Fingerprint
} from "lucide-react";

import API from "../services/api";
import "./AdminDashboard.css";

export default function AdminDashboard() {
    const navigate = useNavigate();

    const [overview, setOverview] = useState({});
    const [incidents, setIncidents] = useState([]);
    const [users, setUsers] = useState([]);
    const [statuses, setStatuses] = useState([]);

    const [intelligence, setIntelligence] = useState(null);
    const [intelligenceError, setIntelligenceError] = useState("");

    const [search, setSearch] = useState("");
    const [activeTab, setActiveTab] = useState("dashboard");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState("");

    const [selected, setSelected] = useState(null);
    const [newStatus, setNewStatus] = useState("");
    const [remarks, setRemarks] = useState("");

    const token = sessionStorage.getItem("token");

    const config = {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };

    const loadDashboard = async (showLoader = true) => {
        try {
            if (showLoader) setLoading(true);
            else setRefreshing(true);

            setError("");

            const [
                overviewRes,
                incidentsRes,
                usersRes,
                statusesRes
            ] = await Promise.all([
                API.get("/admin/overview", config),
                API.get("/admin/incidents", config),
                API.get("/admin/users", config),
                API.get("/admin/statuses", config)
            ]);

            setOverview(overviewRes.data.overview || {});
            setIncidents(incidentsRes.data.incidents || []);
            setUsers(usersRes.data.users || []);
            setStatuses(statusesRes.data.statuses || []);

            try {
                const intelligenceRes = await API.get(
                    "/admin/intelligence",
                    config
                );

                setIntelligence(intelligenceRes.data);
                setIntelligenceError("");
            } catch (intelligenceErr) {
                console.error(
                    "Intelligence loading error:",
                    intelligenceErr
                );

                setIntelligence(null);
                setIntelligenceError(
                    intelligenceErr.response?.data?.message ||
                    "Unable to load AI Safety Intelligence."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load admin dashboard."
            );

            if (err.response?.status === 401) {
                sessionStorage.clear();
                navigate("/login");
            }
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        if (!token) {
            navigate("/login");
            return;
        }

        loadDashboard();
    }, []);

    const logout = () => {
        sessionStorage.clear();
        navigate("/login");
    };

    const openIncident = async (id) => {
        try {
            const response = await API.get(
                `/admin/incidents/${id}`,
                config
            );

            setSelected(response.data);
            setNewStatus(
                String(response.data.incident.status_id)
            );
            setRemarks("");
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Unable to open report."
            );
        }
    };

    const updateStatus = async () => {
        if (!selected || !newStatus) return;

        try {
            await API.patch(
                `/admin/incidents/${selected.incident.incident_id}/status`,
                {
                    status_id: Number(newStatus),
                    remarks
                },
                config
            );

            alert("Report status updated successfully.");
            setSelected(null);
            await loadDashboard(false);
        } catch (err) {
            alert(
                err.response?.data?.message ||
                "Status update failed."
            );
        }
    };

    const filteredIncidents = incidents.filter((item) =>
        [
            item.category_name,
            item.status_name,
            item.reporter_name,
            item.location,
            String(item.incident_id)
        ].some((value) =>
            String(value || "")
                .toLowerCase()
                .includes(search.toLowerCase())
        )
    );

    if (loading) {
        return (
            <div className="admin-loading">
                Loading SafeHer Admin...
            </div>
        );
    }

    const summary = intelligence?.summary || {};
    const categories = intelligence?.categories || [];
    const monthlyTrends = intelligence?.monthly_trends || [];

    const timeAnalysis = intelligence?.time_analysis || {};
    const hourlyData = timeAnalysis.hourly || [];
    const weekdayData = timeAnalysis.weekdays || [];

    const areaAnalysis = intelligence?.area_analysis || {};
    const safetyScore = intelligence?.safety_score || null;
    const dataReadiness = intelligence?.data_readiness || null;

    const crimePatterns =
        intelligence?.crime_pattern_analysis || {};

    const heatmap = intelligence?.heatmap || {};
    const trendAnalysis = intelligence?.trend_analysis || {};

    const recommendations = intelligence?.recommendations || [];
    const alerts = intelligence?.alerts || [];

    return (
        <div className="admin-layout">

            {/* SIDEBAR */}
            <aside className="admin-sidebar">
                <h2>
                    <ShieldCheck /> SafeHer
                </h2>

                <p className="admin-label">ADMIN PANEL</p>

                <button onClick={() => setActiveTab("dashboard")}>
                    <LayoutDashboard /> Dashboard
                </button>

                <button onClick={() => setActiveTab("incidents")}>
                    <FileText /> Incident Reports
                </button>

                

                <button onClick={() => setActiveTab("users")}>
                    <Users /> Users
                </button>

                <button onClick={() => setActiveTab("intelligence")}>
                    <BrainCircuit /> AI Safety Intelligence
                </button>

                <div className="admin-sidebar-bottom">
                    <button onClick={logout}>
                        <LogOut /> Logout
                    </button>
                </div>
            </aside>

            {/* MAIN CONTENT */}
            <main className="admin-main">
                <header className="admin-header">
                    <div>
                        <h1>
                            {activeTab === "dashboard"
                                ? "Admin Dashboard"
                                : activeTab === "incidents"
                                    ? "Incident Reports"
                                    : activeTab === "users"
                                        ? "Registered Users"
                                        : "AI Safety Intelligence"}
                        </h1>

                        <p>
                            Women Safety Incident Reporting System
                        </p>
                    </div>

                    <button
                        className="refresh-btn"
                        onClick={() => loadDashboard(false)}
                        disabled={refreshing}
                    >
                        <RefreshCw
                            size={17}
                            className={refreshing ? "refresh-spinning" : ""}
                        />
                        {refreshing ? "Refreshing..." : "Refresh"}
                    </button>
                </header>

                {error && (
                    <div className="admin-error">{error}</div>
                )}

                {/* DASHBOARD */}
                {activeTab === "dashboard" && (
                    <>
                        <div className="admin-welcome">
                            <h2>
                                Welcome to SafeHer Administration
                            </h2>

                            <p>
                                Monitor reports, manage incidents and support users.
                            </p>
                        </div>

                        <div className="admin-stats">
                            <Stat
                                title="Total Reports"
                                value={overview.total_reports}
                                icon={<FileText />}
                            />
                            <Stat
                                title="Registered Users"
                                value={overview.total_users}
                                icon={<Users />}
                            />
                            <Stat
                                title="Submitted"
                                value={overview.submitted}
                                icon={<Clock />}
                            />
                            <Stat
                                title="Under Review"
                                value={overview.under_review}
                                icon={<AlertCircle />}
                            />
                            <Stat
                                title="In Progress"
                                value={overview.in_progress}
                                icon={<RefreshCw />}
                            />
                            <Stat
                                title="Resolved"
                                value={overview.resolved}
                                icon={<CheckCircle />}
                            />
                            <Stat
                                title="Closed"
                                value={overview.closed}
                                icon={<XCircle />}
                            />
                            <Stat
                                title="Anonymous Reports"
                                value={overview.anonymous_reports}
                                icon={<ShieldCheck />}
                            />
                        </div>

                        <section className="admin-section">
                            <div className="section-heading">
                                <h2>Recent Incident Reports</h2>

                                <button
                                    onClick={() => setActiveTab("incidents")}
                                >
                                    View All
                                </button>
                            </div>

                            <IncidentTable
                                incidents={incidents.slice(0, 5)}
                                onOpen={openIncident}
                            />
                        </section>
                    </>
                )}

                {/* INCIDENT REPORTS */}
                {activeTab === "incidents" && (
                    <section className="admin-section">
                        <h2>Manage Incident Reports</h2>

                        <div className="admin-search">
                            <Search size={18} />

                            <input
                                placeholder="Search reports, category, status or location..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>

                        <IncidentTable
                            incidents={filteredIncidents}
                            onOpen={openIncident}
                        />
                    </section>
                )}

                {/* USERS */}
                {activeTab === "users" && (
                    <section className="admin-section">
                        <h2>
                            Registered Users ({users.length})
                        </h2>

                        <div className="admin-table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>ID</th>
                                        <th>Name</th>
                                        <th>Email</th>
                                        <th>Phone</th>
                                        <th>Role</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {users.map((user) => (
                                        <tr key={user.user_id}>
                                            <td>{user.user_id}</td>
                                            <td>{user.full_name}</td>
                                            <td>{user.email}</td>
                                            <td>{user.phone || "â€”"}</td>
                                            <td>{user.role}</td>
                                        </tr>
                                    ))}

                                    {users.length === 0 && (
                                        <tr>
                                            <td colSpan="5">
                                                No registered users found.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </section>
                )}

                {/* AI SAFETY INTELLIGENCE */}
                {activeTab === "intelligence" && (
                    <section className="admin-section">

                        <div style={{ marginBottom: "24px" }}>
                            <h2>
                                <BrainCircuit
                                    size={24}
                                    style={{
                                        verticalAlign: "middle",
                                        marginRight: "8px"
                                    }}
                                />
                                AI Safety Intelligence
                            </h2>

                            <p>
                                Historical analysis of submitted incident
                                reports and reporting patterns.
                            </p>
                        </div>

                        {intelligenceError && (
                            <div className="admin-error">
                                {intelligenceError}
                                <p>
                                    Check that the backend intelligence API is running.
                                </p>
                            </div>
                        )}

                        {!intelligence && !intelligenceError && (
                            <p>Loading intelligence data...</p>
                        )}

                        {intelligence && (
                            <>
                                {/* REPORTING OVERVIEW */}
                                <h3 className="intelligence-heading">
                                    <Activity size={20} />
                                    Reporting Overview
                                </h3>

                                <div className="admin-stats">
                                    <Stat
                                        title="Total Reports"
                                        value={summary.total_reports}
                                        icon={<FileText />}
                                    />
                                    <Stat
                                        title="Last 30 Days"
                                        value={summary.reports_last_30_days}
                                        icon={<CalendarDays />}
                                    />
                                    <Stat
                                        title="Last 7 Days"
                                        value={summary.reports_last_7_days}
                                        icon={<Activity />}
                                    />
                                    <Stat
                                        title="Reports With Location"
                                        value={summary.reports_with_location}
                                        icon={<MapPin />}
                                    />
                                    <Stat
                                        title="Unique Location Entries"
                                        value={summary.unique_location_entries}
                                        icon={<MapPin />}
                                    />
                                </div>

                                {/* DATA READINESS */}
                                <AnalyticsSection
                                    title="Reporting Data Readiness"
                                    icon={<Activity />}
                                >
                                    {dataReadiness ? (
                                        <>
                                            <div className="analytics-highlight-grid">
                                                <Highlight
                                                    label="Data Readiness"
                                                    value={dataReadiness.available
                                                        ? `${dataReadiness.score}/100`
                                                        : "N/A"}
                                                    detail={dataReadiness.label}
                                                />

                                                <Highlight
                                                    label="Reports With Categories"
                                                    value={summary.reports_with_category ?? 0}
                                                    detail={`${summary.total_reports ?? 0} total reports`}
                                                />

                                                <Highlight
                                                    label="Reports With State"
                                                    value={summary.reports_with_state ?? 0}
                                                    detail="Optional broad-area information"
                                                />
                                            </div>

                                            <p>
                                                {dataReadiness.message}
                                            </p>

                                            <h3 className="analytics-subheading">
                                                Readiness Components
                                            </h3>

                                            <div className="analytics-bars">
                                                {Object.entries(
                                                    dataReadiness.components || {}
                                                ).map(([key, value]) => (
                                                    <BarItem
                                                        key={key}
                                                        label={formatLabel(key)}
                                                        value={Number(value || 0)}
                                                        max={key === "report_volume"
                                                            ? 30
                                                            : key === "recent_activity"
                                                                ? 25
                                                                : key === "category_completeness"
                                                                    ? 20
                                                                    : key === "broad_area_completeness"
                                                                        ? 15
                                                                        : 10}
                                                        suffix=" points"
                                                    />
                                                ))}
                                            </div>
                                        </>
                                    ) : (
                                        <EmptyMessage
                                            message="Data readiness information is not available. Refresh the dashboard after updating the backend."
                                        />
                                    )}

                                    <Note>
                                        Data readiness measures the completeness
                                        and recency of the reporting dataset.
                                        It is not a safety score, crime-risk
                                        rating, or prediction.
                                    </Note>
                                </AnalyticsSection>

                                {/* SAFETY SCORE */}
                                <AnalyticsSection
                                    title="Actual Safety Score Assessment"
                                    icon={<ShieldAlert />}
                                >
                                    {safetyScore ? (
                                        <div className="analytics-information">
                                            <div className="analytics-highlight-grid">
                                                <Highlight
                                                    label="Actual Safety Score"
                                                    value={safetyScore.available
                                                        ? `${safetyScore.score}/100`
                                                        : "Not calculated"}
                                                    detail={safetyScore.label || "Not established"}
                                                />

                                                <Highlight
                                                    label="Data Confidence"
                                                    value={safetyScore.confidence || "Not established"}
                                                    detail="No verified safety measurement"
                                                />
                                            </div>

                                            <h3 className="analytics-subheading">
                                                Assessment
                                            </h3>

                                            <p>{safetyScore.message}</p>

                                            <h3 className="analytics-subheading">
                                                Assessment Reasons
                                            </h3>

                                            {safetyScore.reasons?.length > 0 ? (
                                                <ul>
                                                    {safetyScore.reasons.map(
                                                        (reason, index) => (
                                                            <li key={index}>
                                                                {reason}
                                                            </li>
                                                        )
                                                    )}
                                                </ul>
                                            ) : (
                                                <p>
                                                    No additional assessment reasons provided.
                                                </p>
                                            )}

                                            <p>
                                                <strong>
                                                    Minimum historical reports:
                                                </strong>{" "}
                                                {safetyScore.minimum_historical_reports ?? "Not specified"}
                                            </p>

                                            <p>
                                                <strong>
                                                    Recent reporting window:
                                                </strong>{" "}
                                                {safetyScore.recent_reporting_window_days ?? "Not specified"} days
                                            </p>
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="Safety score assessment is unavailable."
                                        />
                                    )}

                                    <Note>
                                        SafeHer does not infer actual safety
                                        from report counts. This prevents
                                        an unverified score from misleading
                                        users about real-world conditions.
                                    </Note>
                                </AnalyticsSection>

                                {/* CATEGORY ANALYSIS */}
                                <AnalyticsSection
                                    title="Category-wise Report Analysis"
                                    icon={<BarChart3 />}
                                >
                                    <div className="admin-table-wrap">
                                        <table>
                                            <thead>
                                                <tr>
                                                    <th>Category</th>
                                                    <th>Total Reports</th>
                                                    <th>Share of Reports</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {categories.map((item) => (
                                                    <tr key={item.category_id}>
                                                        <td>{item.category_name}</td>
                                                        <td>{item.total_reports}</td>
                                                        <td>
                                                            {Number(item.percentage || 0).toFixed(1)}%
                                                        </td>
                                                    </tr>
                                                ))}

                                                {categories.length === 0 && (
                                                    <tr>
                                                        <td colSpan="3">
                                                            No category data available.
                                                        </td>
                                                    </tr>
                                                )}
                                            </tbody>
                                        </table>
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Category Distribution
                                    </h3>

                                    {categories.length > 0 ? (
                                        <div className="analytics-bars">
                                            {categories.map((item) => (
                                                <BarItem
                                                    key={item.category_id}
                                                    label={item.category_name}
                                                    value={Number(item.total_reports || 0)}
                                                    max={Math.max(
                                                        ...categories.map(
                                                            (category) =>
                                                                Number(category.total_reports || 0)
                                                        ),
                                                        1
                                                    )}
                                                    suffix={` (${Number(item.percentage || 0).toFixed(1)}%)`}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage />
                                    )}
                                </AnalyticsSection>

                                {/* MONTHLY TRENDS */}
                                <AnalyticsSection
                                    title="Monthly Reporting Trends"
                                    icon={<CalendarDays />}
                                >
                                    <p className="analytics-description">
                                        Submitted reports recorded in each month
                                        within the available 12-month reporting window.
                                    </p>

                                    {monthlyTrends.length > 0 ? (
                                        <div className="analytics-bars">
                                            {monthlyTrends.map((item) => (
                                                <BarItem
                                                    key={item.month}
                                                    label={item.label}
                                                    value={Number(item.total_reports || 0)}
                                                    max={Math.max(
                                                        ...monthlyTrends.map(
                                                            (month) =>
                                                                Number(month.total_reports || 0)
                                                        ),
                                                        1
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No reports were found in the monthly reporting period."
                                        />
                                    )}
                                </AnalyticsSection>

                                {/* TIME ANALYSIS */}
                                <AnalyticsSection
                                    title="Time-Based Reporting Analysis"
                                    icon={<Clock3 />}
                                >
                                    <div className="analytics-highlight-grid">
                                        <Highlight
                                            label="Busiest Reported Hour"
                                            value={timeAnalysis.busiest_hour?.label || "Not available"}
                                            detail={timeAnalysis.busiest_hour
                                                ? `${timeAnalysis.busiest_hour.total_reports} reports`
                                                : "No hourly data"}
                                        />

                                        <Highlight
                                            label="Most Reported Day"
                                            value={timeAnalysis.busiest_day?.day_name || "Not available"}
                                            detail={timeAnalysis.busiest_day
                                                ? `${timeAnalysis.busiest_day.total_reports} reports`
                                                : "No weekday data"}
                                        />
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Hourly Reporting Pattern
                                    </h3>

                                    {hourlyData.length > 0 ? (
                                        <div className="analytics-bars">
                                            {hourlyData.map((item) => (
                                                <BarItem
                                                    key={item.hour}
                                                    label={item.label}
                                                    value={Number(item.total_reports || 0)}
                                                    max={Math.max(
                                                        ...hourlyData.map(
                                                            (hour) =>
                                                                Number(hour.total_reports || 0)
                                                        ),
                                                        1
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No hourly reporting data available."
                                        />
                                    )}

                                    <h3 className="analytics-subheading">
                                        Day-of-Week Reporting Pattern
                                    </h3>

                                    {weekdayData.length > 0 ? (
                                        <div className="analytics-bars">
                                            {weekdayData.map((item) => (
                                                <BarItem
                                                    key={item.day_number}
                                                    label={item.day_name}
                                                    value={Number(item.total_reports || 0)}
                                                    max={Math.max(
                                                        ...weekdayData.map(
                                                            (day) =>
                                                                Number(day.total_reports || 0)
                                                        ),
                                                        1
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No weekday reporting data available."
                                        />
                                    )}

                                    <Note>
                                        These charts show when reports were
                                        submitted. They do not establish that
                                        a particular time or day is unsafe.
                                    </Note>
                                </AnalyticsSection>

                                {/* CRIME PATTERN ANALYSIS */}
                                <AnalyticsSection
                                    title="Crime Pattern Analysis"
                                    icon={<Fingerprint />}
                                >
                                    <div className="analytics-highlight-grid">
                                        <Highlight
                                            label="Reports Analyzed"
                                            value={crimePatterns.total_reports_analyzed ?? 0}
                                            detail="Historical submissions"
                                        />

                                        <Highlight
                                            label="Analysis Status"
                                            value={crimePatterns.status === "historical_patterns_available"
                                                ? "Available"
                                                : "Limited Data"}
                                            detail="Descriptive analysis only"
                                        />
                                    </div>

                                    <div className="analytics-information">
                                        <p>
                                            {crimePatterns.message ||
                                                "Crime pattern analysis is not available."}
                                        </p>
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Category and Hour Combinations
                                    </h3>

                                    {crimePatterns.category_hour_patterns?.length > 0 ? (
                                        <div className="admin-table-wrap">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Category</th>
                                                        <th>Reported Hour</th>
                                                        <th>Reports</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {crimePatterns.category_hour_patterns.map(
                                                        (item, index) => (
                                                            <tr key={`${item.category_name}-${item.hour}-${index}`}>
                                                                <td>{item.category_name}</td>
                                                                <td>{item.hour_label}</td>
                                                                <td>{item.total_reports}</td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No category and hour combinations meet the display threshold."
                                        />
                                    )}

                                    <h3 className="analytics-subheading">
                                        Category and Weekday Combinations
                                    </h3>

                                    {crimePatterns.category_weekday_patterns?.length > 0 ? (
                                        <div className="admin-table-wrap">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>Category</th>
                                                        <th>Reported Day</th>
                                                        <th>Reports</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {crimePatterns.category_weekday_patterns.map(
                                                        (item, index) => (
                                                            <tr key={`${item.category_name}-${item.day_number}-${index}`}>
                                                                <td>{item.category_name}</td>
                                                                <td>{item.day_name}</td>
                                                                <td>{item.total_reports}</td>
                                                            </tr>
                                                        )
                                                    )}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No category and weekday combinations meet the display threshold."
                                        />
                                    )}

                                    <Note>
                                        Small combinations below three reports
                                        are suppressed. These combinations
                                        describe submitted reports only.
                                    </Note>
                                </AnalyticsSection>

                                {/* AREA ANALYSIS */}
                                <AnalyticsSection
                                    title="Area Reporting Analysis and Location Coverage"
                                    icon={<MapPin />}
                                >
                                    <div className="analytics-highlight-grid">
                                        <Highlight
                                            label="Reports With Location"
                                            value={areaAnalysis.reports_with_location ?? 0}
                                            detail="Location field supplied"
                                        />

                                        <Highlight
                                            label="Unique Location Entries"
                                            value={areaAnalysis.unique_location_entries ?? 0}
                                            detail="Distinct text entries"
                                        />

                                        <Highlight
                                            label="Visible Location Clusters"
                                            value={areaAnalysis.visible_location_clusters ?? 0}
                                            detail="Privacy threshold applied"
                                        />
                                    </div>

                                    <div className="analytics-information">
                                        <h3>
                                            {areaAnalysis.available
                                                ? "Aggregated Location Entries"
                                                : "Insufficient Area Data"}
                                        </h3>

                                        <p>
                                            {areaAnalysis.message ||
                                                "Area analysis is unavailable."}
                                        </p>
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Aggregated Location Clusters
                                    </h3>

                                    {areaAnalysis.location_clusters?.length > 0 ? (
                                        <div className="analytics-bars">
                                            {areaAnalysis.location_clusters.map((item) => (
                                                <BarItem
                                                    key={item.label}
                                                    label={item.label}
                                                    value={item.total_reports}
                                                    max={Math.max(
                                                        ...areaAnalysis.location_clusters.map(
                                                            (cluster) =>
                                                                Number(cluster.total_reports || 0)
                                                        ),
                                                        1
                                                    )}
                                                    suffix={` (${item.percentage}%)`}
                                                />
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No location cluster meets the minimum privacy threshold of three reports."
                                        />
                                    )}

                                    <p>
                                        <strong>
                                            Reports suppressed for privacy:
                                        </strong>{" "}
                                        {areaAnalysis.suppressed_location_reports ?? 0}
                                    </p>

                                    <Note>
                                        Location clusters are based on matching
                                        text entries. They are not verified
                                        geographical areas and do not measure
                                        actual danger.
                                    </Note>
                                </AnalyticsSection>

                                {/* INDIA STATE-LEVEL MAP */}
                                <AnalyticsSection
                                    title="India Safety Reporting Heatmap"
                                    icon={<Map />}
                                >
                                    <div className="analytics-highlight-grid">
                                        <Highlight
                                            label="Map Coverage"
                                            value="India"
                                            detail="States and union territories"
                                        />

                                        <Highlight
                                            label="Areas Displayed"
                                            value={heatmap.displayed_areas ?? 0}
                                            detail="Areas meeting privacy threshold"
                                        />

                                        <Highlight
                                            label="Minimum Reports"
                                            value={heatmap.minimum_reports_per_area ?? 3}
                                            detail="Required per state or UT"
                                        />
                                    </div>

                                    <div className="analytics-information">
                                        <h3>
                                            {heatmap.available
                                                ? "Aggregated Reporting Areas"
                                                : "Waiting for Sufficient Area Reports"}
                                        </h3>

                                        <p>
                                            {heatmap.message ||
                                                "State-level reporting map information is unavailable."}
                                        </p>
                                    </div>

                                    <SafetyHeatmapMap
                                        points={heatmap.points || []}
                                    />

                                    <div className="heatmap-legend">
                                        <strong>
                                            Reporting concentration legend
                                        </strong>

                                        <div className="heatmap-legend-items">
                                            <span>
                                                <i className="heatmap-dot heatmap-low" />
                                                Lower (3â€“4 reports)
                                            </span>

                                            <span>
                                                <i className="heatmap-dot heatmap-medium" />
                                                Moderate (5â€“9 reports)
                                            </span>

                                            <span>
                                                <i className="heatmap-dot heatmap-high" />
                                                Higher (10+ reports)
                                            </span>
                                        </div>
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Areas Meeting the Privacy Threshold
                                    </h3>

                                    {heatmap.points?.length > 0 ? (
                                        <div className="admin-table-wrap">
                                            <table>
                                                <thead>
                                                    <tr>
                                                        <th>State / Union Territory</th>
                                                        <th>Submitted Reports</th>
                                                        <th>Reporting Concentration</th>
                                                    </tr>
                                                </thead>

                                                <tbody>
                                                    {heatmap.points.map((point) => (
                                                        <tr key={point.state}>
                                                            <td>{point.state}</td>
                                                            <td>{point.total_reports}</td>
                                                            <td>{point.concentration}</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No state or union territory currently has three or more reports with an area selection. The base map remains available."
                                        />
                                    )}

                                    <Note>
                                        This map displays historical report
                                        concentrations, not verified crime
                                        rates or actual danger levels. Map
                                        positions are approximate state
                                        reference points, not incident
                                        locations. Areas with fewer than
                                        three reports are not displayed.
                                    </Note>
                                </AnalyticsSection>

                                {/* TREND ANALYSIS */}
                                <AnalyticsSection
                                    title="Incident Trend Analysis"
                                    icon={<TrendingUp />}
                                >
                                    <div className="analytics-highlight-grid">
                                        <Highlight
                                            label="Recent Six Months"
                                            value={trendAnalysis.recent_six_months ?? 0}
                                            detail="Submitted reports"
                                        />

                                        <Highlight
                                            label="Previous Six Months"
                                            value={trendAnalysis.previous_six_months ?? 0}
                                            detail="Submitted reports"
                                        />

                                        <Highlight
                                            label="Historical Direction"
                                            value={formatLabel(trendAnalysis.direction || "Insufficient Data")}
                                            detail="Period comparison"
                                        />

                                        <Highlight
                                            label="Percentage Change"
                                            value={trendAnalysis.percentage_change === null ||
                                                trendAnalysis.percentage_change === undefined
                                                ? "N/A"
                                                : `${trendAnalysis.percentage_change}%`}
                                            detail="Historical comparison"
                                        />
                                    </div>

                                    <div className="analytics-information">
                                        <h3>
                                            {trendAnalysis.available
                                                ? "Historical Comparison Available"
                                                : "More Data Required"}
                                        </h3>

                                        <p>
                                            {trendAnalysis.message ||
                                                "Trend analysis information is unavailable."}
                                        </p>

                                        <p>
                                            <strong>
                                                Future incident prediction:
                                            </strong>{" "}
                                            {trendAnalysis.future_prediction_available
                                                ? "Available"
                                                : "Not available"}
                                        </p>
                                    </div>

                                    <Note>
                                        This compares two historical reporting
                                        periods. It is not an AI forecast of
                                        future crime or a prediction of
                                        personal safety.
                                    </Note>
                                </AnalyticsSection>

                                {/* DATA ASSESSMENT */}
                                <AnalyticsSection
                                    title="Data Assessment"
                                    icon={<ShieldAlert />}
                                >
                                    <div className="analytics-information">
                                        <h3>
                                            {intelligence.assessment?.status === "insufficient_recent_data"
                                                ? "Insufficient Recent Data"
                                                : intelligence.assessment?.status === "limited_historical_data"
                                                    ? "Limited Historical Data"
                                                    : "Historical Indicators Only"}
                                        </h3>

                                        <p>
                                            {intelligence.assessment?.message}
                                        </p>

                                        <p>
                                            <strong>Total reports available:</strong>{" "}
                                            {intelligence.assessment?.total_reports_available ?? 0}
                                        </p>

                                        <p>
                                            <strong>Enough historical reports:</strong>{" "}
                                            {intelligence.assessment?.sufficient_historical_volume
                                                ? "Yes"
                                                : "No"}
                                        </p>

                                        <p>
                                            <strong>Predictions available:</strong>{" "}
                                            {intelligence.assessment?.predictions_available
                                                ? "Yes"
                                                : "No"}
                                        </p>
                                    </div>

                                    <h3 className="analytics-subheading">
                                        Reporting Period
                                    </h3>

                                    <p>
                                        <strong>First report:</strong>{" "}
                                        {summary.first_report
                                            ? new Date(summary.first_report).toLocaleString()
                                            : "Not available"}
                                    </p>

                                    <p>
                                        <strong>Latest report:</strong>{" "}
                                        {summary.latest_report
                                            ? new Date(summary.latest_report).toLocaleString()
                                            : "Not available"}
                                    </p>
                                </AnalyticsSection>

                                {/* ALERTS */}
                                <AnalyticsSection
                                    title="AI Risk Alerts and Data Alerts"
                                    icon={<Bell />}
                                >
                                    {alerts.length > 0 ? (
                                        <div className="analytics-list">
                                            {alerts.map((alert, index) => (
                                                <div
                                                    className="analytics-list-item"
                                                    key={`${alert.title}-${index}`}
                                                >
                                                    <div className="analytics-list-icon">
                                                        <AlertCircle size={20} />
                                                    </div>

                                                    <div>
                                                        <strong>{alert.title}</strong>
                                                        <p>{alert.message}</p>
                                                        <small>
                                                            Alert level: {alert.level}
                                                        </small>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No informational alerts are currently available."
                                        />
                                    )}

                                    <Note>
                                        These are informational data alerts,
                                        not real-time emergency warnings.
                                    </Note>
                                </AnalyticsSection>

                                {/* RECOMMENDATIONS */}
                                <AnalyticsSection
                                    title="Safety and Data Recommendations"
                                    icon={<Lightbulb />}
                                >
                                    {recommendations.length > 0 ? (
                                        <div className="analytics-list">
                                            {recommendations.map((item, index) => (
                                                <div
                                                    className="analytics-list-item"
                                                    key={`${item.title}-${index}`}
                                                >
                                                    <div className="analytics-list-icon">
                                                        <Lightbulb size={20} />
                                                    </div>

                                                    <div>
                                                        <strong>{item.title}</strong>
                                                        <p>{item.message}</p>
                                                        <small>
                                                            Type: {item.type}
                                                        </small>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <EmptyMessage
                                            message="No recommendations available."
                                        />
                                    )}
                                </AnalyticsSection>

                                {/* FINAL LIMITATION */}
                                <div className="analytics-note analytics-final-note">
                                    <strong>
                                        Important Safety and Accuracy Limitation
                                    </strong>

                                    <p>
                                        SafeHer analytics describe submitted
                                        incident reports only. They are not
                                        verified crime statistics, real-time
                                        danger measurements, or guarantees
                                        of individual safety. Historical
                                        reporting patterns must not be treated
                                        as reliable predictions of future
                                        incidents.
                                    </p>
                                </div>
                            </>
                        )}
                    </section>
                )}
            </main>

            {/* INCIDENT DETAILS MODAL */}
            {selected && (
                <div className="admin-modal-overlay">
                    <div className="admin-modal">
                        <button
                            className="modal-close"
                            onClick={() => setSelected(null)}
                        >
                            Ã—
                        </button>

                        <h2>
                            Incident #{selected.incident.incident_id}
                        </h2>

                        <p>
                            <strong>Category:</strong>{" "}
                            {selected.incident.category_name}
                        </p>

                        <p>
                            <strong>Reporter:</strong>{" "}
                            {selected.incident.reporter_name}
                        </p>

                        <p>
                            <strong>Date:</strong>{" "}
                            {new Date(
                                selected.incident.incident_datetime
                            ).toLocaleString()}
                        </p>

                        <p>
                            <strong>Location:</strong>{" "}
                            {selected.incident.location || "Not provided"}
                        </p>

                        <p>
                            <strong>Broad Area:</strong>{" "}
                            {[
                                selected.incident.area_district,
                                selected.incident.area_state
                            ]
                                .filter(Boolean)
                                .join(", ") || "Not provided"}
                        </p>

                        <p>
                            <strong>Description:</strong>{" "}
                            {selected.incident.description}
                        </p>

                        <p>
                            <strong>Current status:</strong>{" "}
                            {selected.incident.status_name}
                        </p>

                        <h3>Update Report Status</h3>

                        <select
                            value={newStatus}
                            onChange={(e) => setNewStatus(e.target.value)}
                        >
                            {statuses.map((status) => (
                                <option
                                    key={status.status_id}
                                    value={status.status_id}
                                >
                                    {status.status_name}
                                </option>
                            ))}
                        </select>

                        <textarea
                            placeholder="Admin remarks (optional)"
                            value={remarks}
                            onChange={(e) => setRemarks(e.target.value)}
                        />

                        <button
                            className="update-btn"
                            onClick={updateStatus}
                        >
                            Update Status
                        </button>

                        <h3>Status History</h3>

                        {selected.history?.length ? (
                            selected.history.map((history) => (
                                <div
                                    className="history-item"
                                    key={history.history_id}
                                >
                                    <strong>{history.status_name}</strong>
                                    <p>{history.remarks || "No remarks"}</p>
                                    <small>{history.changed_by_name}</small>
                                </div>
                            ))
                        ) : (
                            <p>No status history available.</p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

/* INTERACTIVE INDIA MAP */

function SafetyHeatmapMap({ points = [] }) {
    const mapElement = useRef(null);
    const mapInstance = useRef(null);
    const markersLayer = useRef(null);

    useEffect(() => {
        if (!mapElement.current || mapInstance.current) return;

        const map = L.map(mapElement.current, {
            scrollWheelZoom: false
        }).setView([22.5, 79.0], 4.5);

        L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                maxZoom: 18,
                attribution: "&copy; OpenStreetMap contributors"
            }
        ).addTo(map);

        markersLayer.current = L.layerGroup().addTo(map);
        mapInstance.current = map;

        map.whenReady(() => {
            map.invalidateSize();
        });

        return () => {
            map.remove();
            mapInstance.current = null;
            markersLayer.current = null;
        };
    }, []);

    useEffect(() => {
        const layer = markersLayer.current;

        if (!layer) return;

        layer.clearLayers();

        points.forEach((point) => {
            const latitude = Number(point.map_latitude);
            const longitude = Number(point.map_longitude);
            const count = Number(point.total_reports || 0);

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                latitude < -90 ||
                latitude > 90 ||
                longitude < -180 ||
                longitude > 180 ||
                count < 3
            ) {
                return;
            }

            let color = "#16a34a";

            if (count >= 10) {
                color = "#dc2626";
            } else if (count >= 5) {
                color = "#d97706";
            }

            const radius = Math.min(
                22,
                8 + Math.sqrt(count) * 2
            );

            // Build popup content using DOM text nodes rather than
            // inserting state names into an HTML string.
            const popupContent = document.createElement("div");

            const stateHeading = document.createElement("strong");
            stateHeading.textContent = String(point.state || "State");

            const reportLine = document.createElement("div");
            reportLine.textContent = `${count} submitted reports`;

            const note = document.createElement("small");
            note.textContent =
                "Approximate state-level reporting aggregate";

            popupContent.appendChild(stateHeading);
            popupContent.appendChild(reportLine);
            popupContent.appendChild(note);

            const tooltipContent = document.createElement("span");
            tooltipContent.textContent =
                `${String(point.state || "State")}: ${count} submitted reports`;

            L.circleMarker([latitude, longitude], {
                radius,
                color,
                weight: 2,
                opacity: 0.9,
                fillColor: color,
                fillOpacity: 0.45
            })
                .bindTooltip(tooltipContent)
                .bindPopup(popupContent)
                .addTo(layer);
        });
    }, [points]);

    return (
        <div
            style={{
                width: "100%",
                height: "440px",
                marginTop: "18px",
                borderRadius: "14px",
                overflow: "hidden",
                border: "1px solid #dce5df",
                background: "#eef3f0"
            }}
        >
            <div
                ref={mapElement}
                style={{
                    width: "100%",
                    height: "100%"
                }}
            />
        </div>
    );
}

/* REUSABLE COMPONENTS */

function formatLabel(value) {
    return String(value || "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (character) => character.toUpperCase());
}

function Stat({ title, value, icon }) {
    return (
        <div className="admin-stat-card">
            <div className="stat-icon">{icon}</div>
            <p>{title}</p>
            <h2>{value ?? 0}</h2>
        </div>
    );
}

function AnalyticsSection({ title, icon, children }) {
    return (
        <section
            className="admin-section analytics-section"
            style={{ marginTop: "24px" }}
        >
            <h2 className="intelligence-heading">
                {icon}
                {title}
            </h2>

            {children}
        </section>
    );
}

function Highlight({ label, value, detail }) {
    return (
        <div className="analytics-highlight">
            <span>{label}</span>
            <strong>{value}</strong>
            {detail && <small>{detail}</small>}
        </div>
    );
}

function BarItem({ label, value, max, suffix = "" }) {
    const safeValue = Number(value || 0);
    const safeMax = Number(max || 0);

    const percentage = safeMax > 0
        ? Math.max(
            0,
            Math.min(100, (safeValue / safeMax) * 100)
        )
        : 0;

    return (
        <div className="analytics-bar-item">
            <div className="analytics-bar-label">
                <span>{label}</span>
                <strong>{safeValue}{suffix}</strong>
            </div>

            <div className="analytics-bar-track">
                <div
                    className="analytics-bar-fill"
                    style={{ width: `${percentage}%` }}
                />
            </div>
        </div>
    );
}

function EmptyMessage({
    message = "No data available for this analysis yet."
}) {
    return (
        <p className="analytics-empty">{message}</p>
    );
}

function Note({ children }) {
    return (
        <div className="analytics-note">
            {children}
        </div>
    );
}

function IncidentTable({ incidents, onOpen }) {
    return (
        <div className="admin-table-wrap">
            <table>
                <thead>
                    <tr>
                        <th>Report ID</th>
                        <th>Category</th>
                        <th>Reporter</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th>Action</th>
                    </tr>
                </thead>

                <tbody>
                    {incidents.length === 0 ? (
                        <tr>
                            <td colSpan="6">No reports found.</td>
                        </tr>
                    ) : (
                        incidents.map((item) => (
                            <tr key={item.incident_id}>
                                <td>#{item.incident_id}</td>
                                <td>{item.category_name}</td>
                                <td>{item.reporter_name}</td>
                                <td>
                                    <span className="status-pill">
                                        {item.status_name}
                                    </span>
                                </td>
                                <td>
                                    {new Date(
                                        item.created_at
                                    ).toLocaleDateString()}
                                </td>
                                <td>
                                    <button
                                        className="view-btn"
                                        onClick={() =>
                                            onOpen(item.incident_id)
                                        }
                                    >
                                        View
                                    </button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

