import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
    ShieldAlert,
    Phone,
    Users,
    Bell,
    Mic,
    Smartphone,
    CheckCircle,
    AlertTriangle,
    Trash2,
    Siren,
    ArrowLeft,
    VolumeX
} from "lucide-react";

import API from "../services/api";
import "./emergencycenter.css";

function EmergencyCenter() {
    const [contacts, setContacts] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [loading, setLoading] = useState(true);

    const [contactName, setContactName] = useState("");
    const [phone, setPhone] = useState("");
    const [relationship, setRelationship] = useState("");

    const [message, setMessage] = useState("");
    const [error, setError] = useState("");
    const [emergencyMode, setEmergencyMode] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(false);
    const [shakeEnabled, setShakeEnabled] = useState(false);
    const [monitoringStatus, setMonitoringStatus] = useState("");

    const [confirmation, setConfirmation] = useState(null);

    const recognitionRef = useRef(null);
    const lastShakeRef = useRef(0);

    const loadData = useCallback(async () => {
        try {
            const [contactResponse, alertResponse] = await Promise.all([
                API.get("/emergency/contacts"),
                API.get("/emergency/alerts")
            ]);

            setContacts(contactResponse.data);
            setAlerts(alertResponse.data);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to load emergency information."
            );
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const addContact = async (event) => {
        event.preventDefault();
        setError("");
        setMessage("");

        try {
            await API.post("/emergency/contacts", {
                contact_name: contactName,
                phone,
                relationship_label: relationship
            });

            setContactName("");
            setPhone("");
            setRelationship("");

            setMessage("Trusted contact added successfully.");
            loadData();
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to add contact."
            );
        }
    };

    const deleteContact = async (id) => {
        if (!window.confirm("Delete this trusted contact?")) return;

        try {
            await API.delete(`/emergency/contacts/${id}`);
            setMessage("Contact deleted.");
            loadData();
        } catch (err) {
            setError("Unable to delete contact.");
        }
    };

    const activateEmergency = async (type) => {
        setError("");
        setMessage("");

        let latitude = null;
        let longitude = null;

        if (navigator.geolocation) {
            try {
                const position = await new Promise((resolve, reject) => {
                    navigator.geolocation.getCurrentPosition(
                        resolve,
                        reject,
                        {
                            enableHighAccuracy: true,
                            timeout: 5000,
                            maximumAge: 10000
                        }
                    );
                });

                latitude = position.coords.latitude;
                longitude = position.coords.longitude;
            } catch {
                // SOS can still be recorded without location.
            }
        }

        try {
            const response = await API.post("/emergency/alerts", {
                alert_type: type,
                alert_message:
                    type === "silent"
                        ? "Silent emergency alert activated by the user."
                        : "Emergency SOS activated by the user.",
                latitude,
                longitude
            });

            setMessage(
                `Emergency alert #${response.data.alert_id} recorded.`
            );

            setEmergencyMode(true);
            loadData();

            // Open a user-controlled SMS compose screen.
            if (contacts.length > 0) {
                const smsBody = encodeURIComponent(
                    `I need assistance. I activated my SafeHer emergency alert.` +
                    (latitude !== null
                        ? ` My approximate coordinates are ${latitude}, ${longitude}.`
                        : "")
                );

                const numbers = contacts
                    .map((contact) => contact.phone.replace(/[^\d+]/g, ""))
                    .join(",");

                window.location.href = `sms:${numbers}?body=${smsBody}`;
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not record the emergency alert."
            );
        }
    };

    const requestSOS = (type) => {
        setConfirmation(type);
    };

    const confirmSOS = () => {
        const type = confirmation;
        setConfirmation(null);
        if (type) activateEmergency(type);
    };

    const resolveAlert = async (id) => {
        try {
            await API.patch(`/emergency/alerts/${id}/resolve`);

            setMessage("Emergency alert marked as resolved.");
            loadData();
        } catch {
            setError("Unable to update alert.");
        }
    };

    // Voice trigger: foreground browser support only.
    const toggleVoice = () => {
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setError(
                "Voice recognition is not supported by this browser."
            );
            return;
        }

        if (voiceEnabled) {
            recognitionRef.current?.stop();
            recognitionRef.current = null;
            setVoiceEnabled(false);
            setMonitoringStatus("Voice monitoring stopped.");
            return;
        }

        const recognition = new SpeechRecognition();

        recognition.continuous = true;
        recognition.interimResults = false;
        recognition.lang = "en-IN";

        recognition.onresult = (event) => {
            const result = event.results[event.results.length - 1];
            const spokenText = result[0].transcript.toLowerCase();

            if (
                spokenText.includes("help me") ||
                spokenText.includes("emergency")
            ) {
                recognition.stop();
                setVoiceEnabled(false);
                setConfirmation("sos");
            }
        };

        recognition.onerror = () => {
            setVoiceEnabled(false);
            setMonitoringStatus("Voice recognition stopped or unavailable.");
        };

        recognition.onend = () => {
            setVoiceEnabled(false);
        };

        recognitionRef.current = recognition;

        try {
            recognition.start();
            setVoiceEnabled(true);
            setMonitoringStatus(
                'Voice monitoring active. Say "Help me" or "Emergency" to request confirmation.'
            );
        } catch {
            setError("Unable to start voice recognition.");
        }
    };

    // Shake detection: supported devices only.
    const toggleShake = async () => {
        if (shakeEnabled) {
            setShakeEnabled(false);
            setMonitoringStatus("Shake detection stopped.");
            return;
        }

        if (!("DeviceMotionEvent" in window)) {
            setError("Shake detection is not supported on this device.");
            return;
        }

        if (
            typeof DeviceMotionEvent.requestPermission === "function"
        ) {
            try {
                const permission =
                    await DeviceMotionEvent.requestPermission();

                if (permission !== "granted") {
                    setError("Motion permission was not granted.");
                    return;
                }
            } catch {
                setError("Unable to request motion permission.");
                return;
            }
        }

        setShakeEnabled(true);
        setMonitoringStatus(
            "Shake detection is active. A strong shake will ask you to confirm SOS."
        );
    };

    useEffect(() => {
        if (!shakeEnabled) return;

        const handleMotion = (event) => {
            const acceleration = event.accelerationIncludingGravity;

            if (!acceleration) return;

            const magnitude = Math.sqrt(
                (acceleration.x || 0) ** 2 +
                (acceleration.y || 0) ** 2 +
                (acceleration.z || 0) ** 2
            );

            const now = Date.now();

            if (magnitude > 25 && now - lastShakeRef.current > 10000) {
                lastShakeRef.current = now;
                setConfirmation("sos");
            }
        };

        window.addEventListener("devicemotion", handleMotion);

        return () => {
            window.removeEventListener("devicemotion", handleMotion);
        };
    }, [shakeEnabled]);

    useEffect(() => {
        return () => {
            recognitionRef.current?.stop();
        };
    }, []);

    if (loading) {
        return <div className="emergency-loading">Loading emergency center...</div>;
    }

    return (
        <div className={`emergency-page ${emergencyMode ? "emergency-active" : ""}`}>
            <header className="emergency-header">
                <Link to="/dashboard" className="emergency-back">
                    <ArrowLeft size={19} />
                    Dashboard
                </Link>

                <div className="emergency-brand">
                    <ShieldAlert size={27} />
                    SafeHer Emergency Center
                </div>
            </header>

            <main className="emergency-content">
                <section className="emergency-intro">
                    <h1>Emergency Assistance</h1>
                    <p>
                        Access emergency options and manage your trusted
                        contacts from one place.
                    </p>
                </section>

                {message && (
                    <div className="emergency-success">
                        <CheckCircle size={18} />
                        {message}
                    </div>
                )}

                {error && (
                    <div className="emergency-error">
                        <AlertTriangle size={18} />
                        {error}
                    </div>
                )}

                {emergencyMode && (
                    <section className="emergency-mode-banner">
                        <Siren size={25} />
                        <div>
                            <h2>Emergency Mode</h2>
                            <p>
                                Your alert has been recorded. Contact
                                emergency services if you need immediate help.
                            </p>
                        </div>
                        <button onClick={() => setEmergencyMode(false)}>
                            Close
                        </button>
                    </section>
                )}

                <section className="emergency-actions">
                    <div className="emergency-action-card sos-card">
                        <ShieldAlert size={36} />
                        <h2>One-Touch SOS</h2>
                        <p>
                            Record an emergency alert and optionally
                            prepare a message for trusted contacts.
                        </p>
                        <button
                            className="sos-button"
                            onClick={() => requestSOS("sos")}
                        >
                            ACTIVATE SOS
                        </button>
                    </div>

                    <div className="emergency-action-card silent-card">
                        <VolumeX size={36} />
                        <h2>Silent SOS</h2>
                        <p>
                            Record a silent emergency alert without
                            playing an alarm sound.
                        </p>
                        <button
                            className="silent-button"
                            onClick={() => requestSOS("silent")}
                        >
                            ACTIVATE SILENT SOS
                        </button>
                    </div>

                    <div className="emergency-action-card">
                        <Phone size={36} />
                        <h2>Emergency Services</h2>
                        <p>
                            For immediate assistance in India, call the
                            official emergency number.
                        </p>
                        <a href="tel:112" className="call-button">
                            <Phone size={18} />
                            CALL 112
                        </a>
                    </div>
                </section>

                <section className="emergency-section">
                    <h2>
                        <Users size={23} />
                        Trusted Contacts
                    </h2>

                    <p>
                        Add people you trust. After activating an alert,
                        you can choose to send them an SMS from your device.
                    </p>

                    <form className="contact-form" onSubmit={addContact}>
                        <input
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="Contact name"
                            required
                        />

                        <input
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="Phone number"
                            required
                        />

                        <input
                            value={relationship}
                            onChange={(e) => setRelationship(e.target.value)}
                            placeholder="Relationship (optional)"
                        />

                        <button type="submit">Add Contact</button>
                    </form>

                    <div className="contact-list">
                        {contacts.length === 0 ? (
                            <p>No trusted contacts added yet.</p>
                        ) : (
                            contacts.map((contact) => (
                                <div className="contact-item" key={contact.contact_id}>
                                    <div>
                                        <strong>{contact.contact_name}</strong>
                                        <span>{contact.phone}</span>
                                        <small>{contact.relationship_label}</small>
                                    </div>

                                    <button
                                        onClick={() => deleteContact(contact.contact_id)}
                                        aria-label="Delete contact"
                                    >
                                        <Trash2 size={18} />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section className="emergency-section">
                    <h2>
                        <Mic size={23} />
                        Voice Assistance
                    </h2>

                    <p>
                        Optional foreground voice recognition. The browser
                        may request microphone permission. It is not
                        active when this page is closed.
                    </p>

                    <button
                        className="feature-button"
                        onClick={toggleVoice}
                    >
                        <Mic size={18} />
                        {voiceEnabled ? "Stop Voice Monitoring" : "Enable Voice Monitoring"}
                    </button>

                    {voiceEnabled && (
                        <span className="monitoring-indicator">
                            Voice monitoring is active
                        </span>
                    )}
                </section>

                <section className="emergency-section">
                    <h2>
                        <Smartphone size={23} />
                        Shake Detection
                    </h2>

                    <p>
                        On supported devices, a strong shake requests
                        confirmation before creating an SOS alert.
                    </p>

                    <button
                        className="feature-button"
                        onClick={toggleShake}
                    >
                        <Smartphone size={18} />
                        {shakeEnabled ? "Stop Shake Detection" : "Enable Shake Detection"}
                    </button>
                </section>

                {monitoringStatus && (
                    <p className="monitoring-status">{monitoringStatus}</p>
                )}

                <section className="emergency-section">
                    <h2>
                        <Bell size={23} />
                        Emergency Notifications
                    </h2>

                    <p>
                        View alerts recorded from your account and
                        mark resolved alerts.
                    </p>

                    {alerts.length === 0 ? (
                        <p>No emergency alerts recorded.</p>
                    ) : (
                        <div className="alert-list">
                            {alerts.map((alert) => (
                                <article className="alert-item" key={alert.alert_id}>
                                    <div>
                                        <strong>
                                            {alert.alert_type === "silent"
                                                ? "Silent SOS"
                                                : "Emergency SOS"}
                                        </strong>

                                        <span>
                                            {new Date(alert.created_at).toLocaleString()}
                                        </span>

                                        <small>
                                            Status: {alert.alert_status}
                                        </small>

                                        {alert.latitude !== null && (
                                            <small>
                                                Location recorded with this alert
                                            </small>
                                        )}
                                    </div>

                                    {alert.alert_status === "active" && (
                                        <button
                                            onClick={() => resolveAlert(alert.alert_id)}
                                        >
                                            Mark Resolved
                                        </button>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </section>

                <section className="emergency-section integration-section">
                    <h2>
                        <Smartphone size={23} />
                        Android and Wearable Integration
                    </h2>

                    <p>
                        This website can be opened from an Android home-screen
                        shortcut. Direct wearable SOS buttons, native background
                        monitoring, and power-button shortcuts require a
                        compatible native mobile application and device APIs.
                    </p>

                    <p>
                        For immediate help, use the emergency call option
                        above. This website does not automatically call
                        emergency services.
                    </p>
                </section>
            </main>

            {confirmation && (
                <div className="emergency-modal-backdrop">
                    <div className="emergency-modal">
                        <AlertTriangle size={36} />
                        <h2>
                            {confirmation === "silent"
                                ? "Confirm Silent SOS"
                                : "Confirm Emergency SOS"}
                        </h2>
                        <p>
                            Do you want to record this emergency alert?
                            If you proceed, your device may open its SMS
                            application for you to contact trusted people.
                        </p>

                        <div className="emergency-modal-actions">
                            <button onClick={() => setConfirmation(null)}>
                                Cancel
                            </button>

                            <button onClick={confirmSOS}>
                                Confirm Alert
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <footer className="emergency-footer">
                <p>
                    SafeHer is an incident reporting and assistance tool,
                    not an emergency response service. For immediate danger,
                    contact emergency services directly.
                </p>
            </footer>
        </div>
    );
}

export default EmergencyCenter;
