
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";

import {
    ShieldCheck, FileText, Search, User, LogOut,
    Clock, Navigation, Siren, MapPinned,
    Users, MapPin, Bot, Share2
} from "lucide-react";

import API from "../services/api";
import "./Dashboard.css";

function Dashboard() {
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = sessionStorage.getItem("token");

        if (!token) {
            navigate("/login");
            return;
        }

        API.get("/auth/profile")
            .then(() => {
                const savedUser = JSON.parse(
                    sessionStorage.getItem("user") || "{}"
                );
                setUser(savedUser);
            })
            .catch(() => {
                sessionStorage.removeItem("token");
                sessionStorage.removeItem("user");
                navigate("/login");
            })
            .finally(() => setLoading(false));
    }, [navigate]);

    const handleLogout = () => {
        sessionStorage.removeItem("token");
        sessionStorage.removeItem("user");
        navigate("/login");
    };

    if (loading) {
        return <div className="dashboard-loading">Loading dashboard...</div>;
    }

    if (!user) return null;

    return (
        <div className="dashboard-page">
            <aside className="dashboard-sidebar">
                <Link to="/" className="dashboard-brand">
                    <ShieldCheck size={30} /> SafeHer
                </Link>

                <p className="sidebar-label">MAIN MENU</p>

                <Link to="/dashboard" className="sidebar-link active">
                    <User size={19} /> Dashboard
                </Link>

                <Link to="/report-incident" className="sidebar-link">
                    <FileText size={19} /> Report Incident
                </Link>

                <Link to="/track-report" className="sidebar-link">
                    <Search size={19} /> Track Reports
                </Link>

                <Link to="/safe-journey" className="sidebar-link">
                    <Navigation size={19} /> Safe Journey
                </Link>

                <Link to="/emergency" className="sidebar-link">
                    <Siren size={19} /> Emergency Center
                </Link>

                <Link to="/safety-resources" className="sidebar-link">
                    <MapPinned size={19} /> Safety Resources
                </Link>

                <Link to="/trusted-circle" className="sidebar-link">
                    <Users size={19} /> Trusted Circle
                </Link>

                <Link to="/live-location" className="sidebar-link">
                    <Share2 size={19} /> Live Location
                </Link>

                <Link to="/safe-places" className="sidebar-link">
                    <MapPin size={19} /> Safe Places Finder
                </Link>

                <Link to="/safety-assistant" className="sidebar-link">
                    <Bot size={19} /> AI Safety Assistant
                </Link>

                <button className="sidebar-logout" onClick={handleLogout}>
                    <LogOut size={19} /> Logout
                </button>
            </aside>

            <main className="dashboard-main">
                <header className="dashboard-header">
                    <div>
                        <h1>Dashboard</h1>
                        <p>Welcome to your SafeHer account.</p>
                    </div>

                    <div className="profile-info">
                        <User size={20} />
                        <span>{user.full_name}</span>
                    </div>
                </header>

                <section className="welcome-card">
                    <div>
                        <span>YOUR SAFETY MATTERS</span>
                        <h2>Welcome, {user.full_name}!</h2>
                        <p>
                            Manage incident reports, plan journeys,
                            connect with trusted contacts and access
                            safety assistance from one place.
                        </p>
                    </div>

                    <ShieldCheck size={85} />
                </section>

                <h2 className="dashboard-section-title">
                    Quick Actions
                </h2>

                <section className="dashboard-cards">
                    <Link to="/report-incident" className="dashboard-card">
                        <FileText size={32} />
                        <h3>Report an Incident</h3>
                        <p>Submit a new incident report securely.</p>
                    </Link>

                    <Link to="/track-report" className="dashboard-card">
                        <Search size={32} />
                        <h3>Track Reports</h3>
                        <p>Check the progress of submitted reports.</p>
                    </Link>

                    <Link to="/safe-journey" className="dashboard-card">
                        <Navigation size={32} />
                        <h3>Safe Journey Mode</h3>
                        <p>Plan your journey and monitor your route.</p>
                    </Link>

                    <Link to="/emergency" className="dashboard-card">
                        <Siren size={32} />
                        <h3>Emergency Center</h3>
                        <p>Access existing SOS and emergency assistance.</p>
                    </Link>

                    <Link to="/safety-resources" className="dashboard-card">
                        <MapPinned size={32} />
                        <h3>GPS Safety Map</h3>
                        <p>Access safety resources and emergency information.</p>
                    </Link>

                    <Link to="/trusted-circle" className="dashboard-card">
                        <Users size={32} />
                        <h3>Trusted Circle</h3>
                        <p>Manage your trusted contacts.</p>
                    </Link>

                    <Link to="/live-location" className="dashboard-card">
                        <Share2 size={32} />
                        <h3>Live Location Sharing</h3>
                        <p>Share your current location with someone you trust.</p>
                    </Link>

                    <Link to="/safe-places" className="dashboard-card">
                        <MapPin size={32} />
                        <h3>Safe Places Finder</h3>
                        <p>Find nearby hospitals and police stations.</p>
                    </Link>

                    <Link to="/safety-assistant" className="dashboard-card">
                        <Bot size={32} />
                        <h3>AI Safety Assistant</h3>
                        <p>Get safety guidance and information.</p>
                    </Link>

                    <div className="dashboard-card">
                        <Clock size={32} />
                        <h3>Report Updates</h3>
                        <p>Stay informed about changes to your reports.</p>
                    </div>
                </section>

                <section className="dashboard-notice">
                    <ShieldCheck size={23} />
                    <p>
                        SafeHer supports incident reporting, tracking,
                        journey planning and emergency information.
                        It is not an emergency response service.
                        Contact emergency services if you need immediate help.
                    </p>
                </section>
            </main>
        </div>
    );
}

export default Dashboard;