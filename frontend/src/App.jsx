
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";

import TrackReports from "./pages/TrackReports";
import ReportIncident from "./pages/ReportIncident";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import SafeJourney from "./pages/safejourney";
import EmergencyCenter from "./pages/emergencycenter";
import SafetyResources from "./pages/SafetyResources";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminLogin from "./pages/adminlogin";

import LiveLocation from "./pages/LiveLocation";
import SafePlaces from "./pages/SafePlaces";
import SafetyAssistant from "./pages/SafetyAssistant";
import TrustedCircle from "./pages/TrustedCircle";

import {
    ShieldCheck, FileText, Search, Users,
    LockKeyhole, ArrowRight
} from "lucide-react";

import "./App.css";

function Home() {
    return (
        <div className="app">
            <nav className="navbar">
                <Link to="/" className="brand">
                    <ShieldCheck size={32} />
                    <span>SafeHer</span>
                </Link>

                <div className="nav-links">
                    <a href="#home">Home</a>
                    <a href="#features">Features</a>
                    <a href="#about">About</a>
                </div>

                <div className="nav-buttons">
                    <Link to="/login" className="login-btn">User Login</Link>
                    <Link to="/admin-login" className="login-btn">Admin Login</Link>
                    <Link to="/register" className="register-btn">Register</Link>
                </div>
            </nav>

            <section className="hero" id="home">
                <div className="hero-content">
                    <span className="tagline">YOUR SAFETY MATTERS</span>
                    <h1>Speak Up.<br />Stay Safe.<br /><span>Be Empowered.</span></h1>
                    <p>A secure platform to report incidents, track complaints, and access important safety information.</p>
                    <div className="hero-buttons">
                        <Link to="/register" className="primary-btn">
                            Get Started <ArrowRight size={18} />
                        </Link>
                        <a href="#features" className="secondary-btn">Explore Features</a>
                    </div>
                </div>

                <div className="hero-visual">
                    <div className="shield-circle">
                        <ShieldCheck size={110} strokeWidth={1.5} />
                    </div>
                    <h3>Your Voice. Your Safety.</h3>
                    <p>Report - Track - Get Support</p>
                </div>
            </section>

            <section className="features" id="features">
                <div className="section-heading">
                    <span>WHAT WE PROVIDE</span>
                    <h2>Our Key Features</h2>
                    <p>Tools designed to make incident reporting easier and more accessible.</p>
                </div>

                <div className="feature-grid">
                    <div className="feature-card">
                        <FileText size={34} />
                        <h3>Incident Reporting</h3>
                        <p>Submit incident reports through a structured reporting form.</p>
                    </div>
                    <div className="feature-card">
                        <Search size={34} />
                        <h3>Report Tracking</h3>
                        <p>Follow the status and progress of submitted reports.</p>
                    </div>
                    <div className="feature-card">
                        <Users size={34} />
                        <h3>Admin Management</h3>
                        <p>Authorized administrators can review and manage reports.</p>
                    </div>
                    <div className="feature-card">
                        <LockKeyhole size={34} />
                        <h3>Secure Access</h3>
                        <p>Authentication and access controls help protect user information.</p>
                    </div>
                </div>
            </section>

            <section className="about" id="about">
                <ShieldCheck size={38} />
                <h2>Your Voice Deserves to Be Heard</h2>
                <p>This platform supports incident reporting and complaint tracking. It is not an emergency response service. If you are in immediate danger, contact local emergency services.</p>
            </section>

            <footer>
                <p>© 2026 SafeHer | Women Safety Incident Reporting System</p>
            </footer>
        </div>
    );
}

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/admin-login" element={<AdminLogin />} />
                <Route path="/register" element={<Register />} />

                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/report-incident" element={<ReportIncident />} />
                <Route path="/track-report" element={<TrackReports />} />
                <Route path="/safe-journey" element={<SafeJourney />} />
                <Route path="/emergency" element={<EmergencyCenter />} />
                <Route path="/safety-resources" element={<SafetyResources />} />

                <Route path="/trusted-circle" element={<TrustedCircle />} />
                <Route path="/live-location" element={<LiveLocation />} />
                <Route path="/safe-places" element={<SafePlaces />} />
                <Route path="/safety-assistant" element={<SafetyAssistant />} />

                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/safety-resources" element={<SafetyResources />} />

                <Route path="*" element={<div>Page not found. <Link to="/">Go Home</Link></div>} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;


