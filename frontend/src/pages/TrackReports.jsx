
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ShieldCheck,
  ArrowLeft,
  FileText,
  Clock,
  Search
} from "lucide-react";
import API from "../services/api";
import "./TrackReports.css";

function TrackReports() {
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [trackingCode, setTrackingCode] = useState("");
  const [anonymousReport, setAnonymousReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [error, setError] = useState("");
  const [trackingError, setTrackingError] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    API.get("/incidents/my-reports", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
      .then((response) => {
        setReports(response.data.incidents || []);
      })
      .catch((err) => {
        setError(
          err.response?.data?.message ||
          "Unable to load your reports."
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [navigate]);

  const handleAnonymousTracking = async (e) => {
    e.preventDefault();
    setTrackingError("");
    setAnonymousReport(null);

    if (!trackingCode.trim()) {
      setTrackingError("Please enter your tracking code.");
      return;
    }

    setTrackingLoading(true);

    try {
      const response = await API.post(
        "/incidents/track-anonymous",
        {
          tracking_code: trackingCode.trim()
        }
      );

      setAnonymousReport(response.data.incident);
    } catch (err) {
      setTrackingError(
        err.response?.data?.message ||
        "Unable to find this report. Check your tracking code."
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="tracking-page">
      <nav className="tracking-navbar">
        <Link to="/dashboard" className="tracking-brand">
          <ShieldCheck size={30} /> SafeHer
        </Link>

        <Link to="/dashboard" className="tracking-back">
          <ArrowLeft size={18} /> Dashboard
        </Link>
      </nav>

      <main className="tracking-container">
        <div className="tracking-heading">
          <span>YOUR REPORTS</span>
          <h1>Incident Tracking</h1>
          <p>Track reports submitted through SafeHer.</p>
        </div>

        <section className="anonymous-tracking-section">
          <h2><Search size={21} /> Track Anonymous Report</h2>
          <p>
            Enter the tracking code you received after submitting
            an anonymous report.
          </p>

          <form onSubmit={handleAnonymousTracking}>
            <input
              type="text"
              value={trackingCode}
              onChange={(e) => setTrackingCode(e.target.value)}
              placeholder="Enter your 32-character tracking code"
              maxLength={32}
              autoComplete="off"
            />

            <button type="submit" disabled={trackingLoading}>
              {trackingLoading ? "Checking..." : "Track Report"}
            </button>
          </form>

          {trackingError && (
            <div className="tracking-error">{trackingError}</div>
          )}

          {anonymousReport && (
            <div className="tracking-card anonymous-result">
              <div className="tracking-card-header">
                <div>
                  <span className="report-id">
                    REPORT #{anonymousReport.incident_id}
                  </span>
                  <h3>{anonymousReport.category_name}</h3>
                </div>
                <span className="status-badge">
                  {anonymousReport.status_name}
                </span>
              </div>

              <div className="tracking-details">
                <p>
                  <Clock size={16} />
                  Incident Date:{" "}
                  {new Date(
                    anonymousReport.incident_datetime
                  ).toLocaleString()}
                </p>
                <p>
                  Submitted:{" "}
                  {new Date(
                    anonymousReport.created_at
                  ).toLocaleString()}
                </p>
              </div>
            </div>
          )}
        </section>

        <div className="tracking-list">
          <h2>
            <FileText size={21} /> Your Registered Reports
          </h2>

          {loading && (
            <div className="tracking-message">
              Loading reports...
            </div>
          )}

          {error && (
            <div className="tracking-error">{error}</div>
          )}

          {!loading && !error && reports.length === 0 && (
            <div className="tracking-empty">
              <FileText size={45} />
              <h3>No Registered Reports Yet</h3>
              <p>
                Reports submitted anonymously can be tracked
                using the tracking code above.
              </p>
              <Link to="/report-incident">
                Submit a Report
              </Link>
            </div>
          )}

          {!loading && !error && reports.length > 0 && (
            <>
              {reports.map((report) => (
                <div
                  className="tracking-card"
                  key={report.incident_id}
                >
                  <div className="tracking-card-header">
                    <div>
                      <span className="report-id">
                        REPORT #{report.incident_id}
                      </span>
                      <h3>{report.category_name}</h3>
                    </div>

                    <span className="status-badge">
                      {report.status_name}
                    </span>
                  </div>

                  <div className="tracking-details">
                    <p>
                      <Clock size={16} />
                      Incident Date:{" "}
                      {new Date(
                        report.incident_datetime
                      ).toLocaleString()}
                    </p>
                    <p>
                      Location: {report.location || "Not provided"}
                    </p>
                  </div>

                  <div className="tracking-description">
                    <strong>Description</strong>
                    <p>{report.description}</p>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default TrackReports;
