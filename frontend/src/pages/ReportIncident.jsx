import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  ArrowLeft, ShieldCheck, Send, Copy, Check
} from "lucide-react";
import API from "../services/api";
import "./ReportIncident.css";

const INDIAN_STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar",
  "Chhattisgarh", "Goa", "Gujarat", "Haryana",
  "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana",
  "Tripura", "Uttar Pradesh", "Uttarakhand", "West Bengal",
  "Andaman and Nicobar Islands", "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi", "Jammu and Kashmir", "Ladakh",
  "Lakshadweep", "Puducherry"
];

function ReportIncident() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);

  const [formData, setFormData] = useState({
    category_id: "",
    incident_date: "",
    incident_time: "",
    location: "",
    area_state: "",
    area_district: "",
    description: "",
    is_anonymous: false
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [trackingCode, setTrackingCode] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    API.get("/incidents/categories")
      .then((response) => {
        setCategories(response.data.categories || []);
      })
      .catch(() => {
        setError("Unable to load incident categories.");
      });
  }, [navigate]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
      ...(name === "area_state" ? { area_district: "" } : {})
    }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trackingCode);
      setCopied(true);
    } catch {
      setError("Unable to copy automatically. Please select and copy the code.");
    }
  };

  const resetForm = () => {
    setFormData({
      category_id: "",
      incident_date: "",
      incident_time: "",
      location: "",
      area_state: "",
      area_district: "",
      description: "",
      is_anonymous: false
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");
    setTrackingCode("");
    setCopied(false);

    const token = sessionStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!formData.category_id || !formData.incident_date ||
        !formData.incident_time || !formData.description.trim()) {
      setError("Please complete all required fields.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        category_id: Number(formData.category_id),
        incident_datetime: `${formData.incident_date} ${formData.incident_time}:00`,
        location: formData.location,
        area_state: formData.area_state,
        area_district: formData.area_district,
        description: formData.description,
        is_anonymous: formData.is_anonymous
      };

      const response = await API.post("/incidents", payload, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      setMessage(
        `Report submitted successfully! Your Report ID is ${response.data.incident_id}.`
      );

      if (formData.is_anonymous && response.data.tracking_code) {
        setTrackingCode(response.data.tracking_code);
      }

      resetForm();

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to submit report. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="report-page">
      <nav className="report-navbar">
        <Link to="/dashboard" className="report-brand">
          <ShieldCheck size={30} />
          <span>SafeHer</span>
        </Link>

        <Link to="/dashboard" className="back-link">
          <ArrowLeft size={18} /> Dashboard
        </Link>
      </nav>

      <main className="report-container">
        <div className="report-heading">
          <span>SAFEHER INCIDENT REPORTING</span>
          <h1>Report an Incident</h1>
          <p>
            Provide the information below to submit a safety-related report.
          </p>
        </div>

        <form className="report-form" onSubmit={handleSubmit}>
          {message && (
            <div className="report-success">{message}</div>
          )}

          {trackingCode && (
            <div className="tracking-code-box">
              <h3>Your Anonymous Tracking Code</h3>
              <p>
                Save this code securely. You will need it to check your
                report status. It cannot be recovered if lost.
              </p>

              <div className="tracking-code-value">
                <strong>{trackingCode}</strong>
                <button type="button" onClick={handleCopy}>
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                  {copied ? "Copied" : "Copy"}
                </button>
              </div>

              <small>
                Keep this code private. Anyone with the code may be able
                to view the report's tracking information.
              </small>
            </div>
          )}

          {error && (
            <div className="report-error">{error}</div>
          )}

          <div className="form-group">
            <label>Incident Category *</label>
            <select
              name="category_id"
              value={formData.category_id}
              onChange={handleChange}
              required
            >
              <option value="">Select a category</option>
              {categories.map((category) => (
                <option
                  key={category.category_id}
                  value={category.category_id}
                >
                  {category.category_name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Incident Date *</label>
              <input
                type="date"
                name="incident_date"
                value={formData.incident_date}
                onChange={handleChange}
                max={new Date().toLocaleDateString("en-CA")}
                required
              />
            </div>

            <div className="form-group">
              <label>Incident Time *</label>
              <input
                type="time"
                name="incident_time"
                value={formData.incident_time}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label>Incident Location (Optional)</label>
            <input
              type="text"
              name="location"
              placeholder="Enter a general location, if safe to share"
              value={formData.location}
              onChange={handleChange}
            />
            <small>
              Do not enter your home address, school address, or other
              sensitive personal location details.
            </small>
          </div>

          <div className="form-group">
            <label>State or Union Territory (Optional)</label>
            <select
              name="area_state"
              value={formData.area_state}
              onChange={handleChange}
            >
              <option value="">Choose a state or union territory</option>
              {INDIAN_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            <small>
              This broad area is used only for aggregated state-level
              reporting on the admin map. It is not GPS tracking.
            </small>
          </div>

          <div className="form-group">
            <label>District (Optional)</label>
            <input
              type="text"
              name="area_district"
              placeholder="Enter district name only"
              value={formData.area_district}
              onChange={handleChange}
              maxLength={100}
              disabled={!formData.area_state}
            />
            <small>
              District names are stored for broad reporting context.
              The admin heatmap displays state-level aggregates only.
            </small>
          </div>

          <div className="form-group">
            <label>Incident Description *</label>
            <textarea
              name="description"
              rows="6"
              placeholder="Describe what happened..."
              value={formData.description}
              onChange={handleChange}
              required
            />
          </div>

          <label className="anonymous-option">
            <input
              type="checkbox"
              name="is_anonymous"
              checked={formData.is_anonymous}
              onChange={handleChange}
            />
            <span>Submit this report anonymously</span>
          </label>

          <p className="privacy-note">
            Anonymous reports are stored without linking them to your account.
            Do not include identifying information in the description if you
            want to remain anonymous. Providing a state or district is optional.
          </p>

          <button
            type="submit"
            className="submit-report-btn"
            disabled={loading}
          >
            <Send size={18} />
            {loading ? "Submitting..." : "Submit Incident Report"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default ReportIncident;
