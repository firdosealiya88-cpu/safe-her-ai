
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import {
    ArrowLeft,
    MapPin,
    Navigation,
    Clock,
    ShieldCheck,
    Phone,
    Users,
    CheckCircle,
    Bell,
    LocateFixed
} from "lucide-react";

import API from "../services/api";
import "./safejourney.css";

const distanceBetween = (a, b) => {
    const R = 6371000;
    const toRad = (v) => v * Math.PI / 180;

    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lng - a.lng);

    const x =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(a.lat)) *
        Math.cos(toRad(b.lat)) *
        Math.sin(dLon / 2) ** 2;

    return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};

function SafeJourney() {
    const mapRef = useRef(null);
    const mapInstance = useRef(null);
    const locationWatcher = useRef(null);
    const locationMarker = useRef(null);
    const lastAlert = useRef(0);
    const routeCoordinates = useRef([]);

    const [origin, setOrigin] = useState("");
    const [destination, setDestination] = useState("");
    const [arrival, setArrival] = useState("");
    const [contactName, setContactName] = useState("");
    const [contactPhone, setContactPhone] = useState("");

    const [journey, setJourney] = useState(null);
    const [route, setRoute] = useState(null);
    const [routeInfo, setRouteInfo] = useState(null);

    const [loading, setLoading] = useState(false);
    const [monitoring, setMonitoring] = useState(false);
    const [monitoringPending, setMonitoringPending] = useState(false);

    const [alertMessage, setAlertMessage] = useState("");
    const [error, setError] = useState("");
    const [elapsed, setElapsed] = useState(0);
    const [sharing, setSharing] = useState(false);
    const [lastLocation, setLastLocation] = useState(null);

    const formatTime = (seconds) => {
        const hours = Math.floor(seconds / 3600);
        const minutes = Math.floor((seconds % 3600) / 60);
        const secs = seconds % 60;

        return [hours, minutes, secs]
            .map((v) => String(v).padStart(2, "0"))
            .join(":");
    };

    const geocode = async (place) => {
        const response = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`
        );

        if (!response.ok) {
            throw new Error("Location search is temporarily unavailable.");
        }

        const results = await response.json();

        if (!results.length) {
            throw new Error(`Could not find: ${place}`);
        }

        return {
            lat: Number(results[0].lat),
            lng: Number(results[0].lon)
        };
    };

    const getRoute = async (start, end) => {
        const url =
            `https://router.project-osrm.org/route/v1/driving/` +
            `${start.lng},${start.lat};${end.lng},${end.lat}` +
            "?overview=full&geometries=geojson";

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Route service is temporarily unavailable.");
        }

        const data = await response.json();

        if (!data.routes?.length) {
            throw new Error("No route could be found for these locations.");
        }

        return data.routes[0];
    };

    const stopMonitoring = () => {
        if (locationWatcher.current !== null) {
            navigator.geolocation?.clearWatch(locationWatcher.current);
            locationWatcher.current = null;
        }

        setMonitoring(false);
        setMonitoringPending(false);
        setLastLocation(null);

        if (locationMarker.current && mapInstance.current) {
            mapInstance.current.removeLayer(locationMarker.current);
        }

        locationMarker.current = null;
    };

    // Restore an existing journey and reconstruct its route.
    const loadJourney = async () => {
        try {
            const response = await API.get("/journeys/active");
            const active = response.data.journey;

            if (!active) return;

            setJourney(active);
            setOrigin(active.origin);
            setDestination(active.destination);

            setArrival(
                active.expected_arrival
                    ? new Date(active.expected_arrival)
                        .toISOString()
                        .slice(0, 16)
                    : ""
            );

            try {
                const start = await geocode(active.origin);
                const end = await geocode(active.destination);
                const routeResult = await getRoute(start, end);

                routeCoordinates.current =
                    routeResult.geometry.coordinates.map(([lng, lat]) => ({
                        lat,
                        lng
                    }));

                setRoute({
                    start,
                    end,
                    geometry: routeResult.geometry
                });

                setRouteInfo({
                    distance: (routeResult.distance / 1000).toFixed(1),
                    duration: Math.round(routeResult.duration / 60)
                });
            } catch {
                setError(
                    "Your active journey was restored, but its route could not be reconstructed. Check your internet connection and reload the page."
                );
            }
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Could not load your active journey."
            );
        }
    };

    useEffect(() => {
        loadJourney();

        return () => {
            if (locationWatcher.current !== null) {
                navigator.geolocation?.clearWatch(locationWatcher.current);
                locationWatcher.current = null;
            }

            if (mapInstance.current) {
                mapInstance.current.remove();
                mapInstance.current = null;
            }
        };
    }, []);

    // Journey timer.
    useEffect(() => {
        if (!journey) return;

        const updateTimer = () => {
            const started = new Date(journey.started_at).getTime();

            setElapsed(
                Math.max(0, Math.floor((Date.now() - started) / 1000))
            );
        };

        updateTimer();

        const timer = setInterval(updateTimer, 1000);

        return () => clearInterval(timer);
    }, [journey]);

    // Draw the planned route.
    useEffect(() => {
        if (!route || !mapRef.current) return;

        if (mapInstance.current) {
            mapInstance.current.remove();
            mapInstance.current = null;
            locationMarker.current = null;
        }

        const map = L.map(mapRef.current).setView(
            [route.start.lat, route.start.lng],
            12
        );

        mapInstance.current = map;

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
            attribution: "&copy; OpenStreetMap contributors",
            maxZoom: 19
        }).addTo(map);

        const line = L.geoJSON(route.geometry, {
            style: {
                color: "#1677d2",
                weight: 5,
                opacity: 0.85
            }
        }).addTo(map);

        L.marker([route.start.lat, route.start.lng])
            .addTo(map)
            .bindTooltip("Starting point");

        L.marker([route.end.lat, route.end.lng])
            .addTo(map)
            .bindTooltip("Destination");

        map.fitBounds(line.getBounds(), {
            padding: [30, 30]
        });

        return () => {
            map.remove();

            if (mapInstance.current === map) {
                mapInstance.current = null;
                locationMarker.current = null;
            }
        };
    }, [route]);

    const prepareRoute = async () => {
        setError("");
        setLoading(true);
        setAlertMessage("");

        try {
            if (!origin.trim() || !destination.trim()) {
                throw new Error(
                    "Enter both your starting point and destination."
                );
            }

            const start = await geocode(origin.trim());
            const end = await geocode(destination.trim());
            const routeResult = await getRoute(start, end);

            routeCoordinates.current =
                routeResult.geometry.coordinates.map(([lng, lat]) => ({
                    lat,
                    lng
                }));

            setRoute({
                start,
                end,
                geometry: routeResult.geometry
            });

            setRouteInfo({
                distance: (routeResult.distance / 1000).toFixed(1),
                duration: Math.round(routeResult.duration / 60)
            });
        } catch (err) {
            setError(err.message || "Unable to prepare the route.");
        } finally {
            setLoading(false);
        }
    };

    const startJourney = async () => {
        setError("");
        setLoading(true);

        try {
            if (!route) {
                throw new Error("Please prepare your route first.");
            }

            const response = await API.post("/journeys/start", {
                origin,
                destination,
                expected_arrival: arrival || null
            });

            setJourney(response.data.journey);
            setAlertMessage("Your journey has started.");
        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to start journey."
            );
        } finally {
            setLoading(false);
        }
    };

    // Enable GPS monitoring only after the first successful GPS reading.
    const enableMonitoring = () => {
        setError("");
        setAlertMessage("");

        if (monitoring || monitoringPending) return;

        if (!journey || !routeCoordinates.current.length) {
            setError(
                "Your planned route is not available. Reload the journey or prepare the route again."
            );
            return;
        }

        if (!navigator.geolocation) {
            setError("Location monitoring is not supported by this browser.");
            return;
        }

        if (!window.isSecureContext) {
            setError("Location monitoring requires HTTPS or localhost.");
            return;
        }

        const accepted = window.confirm(
            "Allow SafeHer to use your location while this page remains open? " +
            "Your location is checked on this device and is not saved to our server."
        );

        if (!accepted) return;

        setMonitoringPending(true);

        try {
            locationWatcher.current = navigator.geolocation.watchPosition(
                (position) => {
                    const current = {
                        lat: position.coords.latitude,
                        lng: position.coords.longitude
                    };

                    const accuracy = position.coords.accuracy || 0;

                    setLastLocation({
                        accuracy: Math.round(accuracy),
                        time: new Date().toLocaleTimeString()
                    });

                    // Show current position on the map.
                    if (mapInstance.current) {
                        if (!locationMarker.current) {
                            locationMarker.current = L.circleMarker(
                                [current.lat, current.lng],
                                {
                                    radius: 9,
                                    color: "#ffffff",
                                    weight: 3,
                                    fillColor: "#16a34a",
                                    fillOpacity: 1
                                }
                            )
                                .addTo(mapInstance.current)
                                .bindTooltip("Your current location");
                        } else {
                            locationMarker.current.setLatLng([
                                current.lat,
                                current.lng
                            ]);
                        }
                    }

                    let nearest = Infinity;

                    for (const point of routeCoordinates.current) {
                        nearest = Math.min(
                            nearest,
                            distanceBetween(current, point)
                        );
                    }

                    // Allow for the reported GPS accuracy.
                    const estimatedDistance = Math.max(
                        0,
                        nearest - accuracy
                    );

                    if (estimatedDistance > 250) {
                        const now = Date.now();

                        if (now - lastAlert.current > 60000) {
                            setAlertMessage(
                                "Your current location appears more than 250 metres from the planned route. Please check your route."
                            );

                            lastAlert.current = now;
                        }
                    } else {
                        setAlertMessage("");
                    }

                    setMonitoringPending(false);
                    setMonitoring(true);
                    setError("");
                },
                (geoError) => {
                    let message = "Unable to read your current location.";

                    if (geoError.code === 1) {
                        message =
                            "Location permission was denied. Allow location access in your browser settings and try again.";
                    } else if (geoError.code === 2) {
                        message =
                            "Your current location is unavailable. Check your device location settings.";
                    } else if (geoError.code === 3) {
                        message =
                            "Getting your location timed out. Check your connection and try again.";
                    }

                    if (locationWatcher.current !== null) {
                        navigator.geolocation.clearWatch(
                            locationWatcher.current
                        );
                        locationWatcher.current = null;
                    }

                    setMonitoring(false);
                    setMonitoringPending(false);
                    setError(message);
                },
                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 20000
                }
            );
        } catch {
            setMonitoring(false);
            setMonitoringPending(false);
            setError("Could not start location monitoring.");
        }
    };

    const shareJourney = () => {
        if (!journey) {
            setError("Start a journey before sharing its details.");
            return;
        }

        if (!contactName.trim() || !contactPhone.trim()) {
            setError("Enter your trusted contact's name and phone number.");
            return;
        }

        const phone = contactPhone.replace(/[^\d+]/g, "");

        if (!/^\+?\d{7,15}$/.test(phone)) {
            setError("Enter a valid contact phone number.");
            return;
        }

        const message =
            `SafeHer journey update for ${contactName}:\n` +
            `Starting point: ${journey.origin}\n` +
            `Destination: ${journey.destination}\n` +
            `Expected arrival: ${journey.expected_arrival || "Not specified"}\n` +
            `Journey status: Active\n\n` +
            `This is a journey details message, not live location sharing.`;

        window.location.href =
            `sms:${phone}?body=${encodeURIComponent(message)}`;

        setSharing(true);
    };

    const completeJourney = async () => {
        if (!journey) return;

        const confirmed = window.confirm(
            "Have you reached your destination and want to complete this journey?"
        );

        if (!confirmed) return;

        setLoading(true);
        setError("");

        try {
            await API.patch(
                `/journeys/${journey.journey_id}/complete`
            );

            stopMonitoring();

            setJourney(null);
            setRoute(null);
            setRouteInfo(null);
            routeCoordinates.current = [];

            setOrigin("");
            setDestination("");
            setArrival("");
            setElapsed(0);
            setAlertMessage("Journey completed successfully.");
            setSharing(false);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Unable to complete journey."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="journey-page">
            <header className="journey-header">
                <Link to="/dashboard" className="journey-back">
                    <ArrowLeft size={19} />
                    Dashboard
                </Link>

                <div className="journey-brand">
                    <ShieldCheck size={27} />
                    SafeHer
                </div>
            </header>

            <main className="journey-content">
                <div className="journey-title">
                    <div>
                        <span className="journey-eyebrow">
                            USER SAFETY FEATURE
                        </span>

                        <h1>Safe Journey Mode</h1>

                        <p>
                            Plan a journey, view your route and optionally
                            monitor your location while the page is open.
                        </p>
                    </div>

                    <Navigation size={45} />
                </div>

                {error && (
                    <div className="journey-message journey-error">
                        {error}
                    </div>
                )}

                {alertMessage && (
                    <div className="journey-message journey-alert">
                        <Bell size={19} />
                        {alertMessage}
                    </div>
                )}

                <section className="journey-panel">
                    <h2>
                        <MapPin size={21} />
                        Journey Details
                    </h2>

                    <div className="journey-form-grid">
                        <label>
                            Starting point
                            <input
                                value={origin}
                                onChange={(e) => setOrigin(e.target.value)}
                                placeholder="Enter starting location"
                                disabled={Boolean(journey)}
                            />
                        </label>

                        <label>
                            Destination
                            <input
                                value={destination}
                                onChange={(e) => setDestination(e.target.value)}
                                placeholder="Enter destination"
                                disabled={Boolean(journey)}
                            />
                        </label>

                        <label>
                            Expected arrival
                            <input
                                type="datetime-local"
                                value={arrival}
                                onChange={(e) => setArrival(e.target.value)}
                                disabled={Boolean(journey)}
                            />
                        </label>
                    </div>

                    {!journey && (
                        <div className="journey-actions">
                            <button
                                className="journey-primary"
                                onClick={prepareRoute}
                                disabled={loading}
                            >
                                <Navigation size={18} />
                                {loading ? "Preparing..." : "Find Route"}
                            </button>

                            <button
                                className="journey-secondary"
                                onClick={startJourney}
                                disabled={loading || !route}
                            >
                                <ShieldCheck size={18} />
                                Start Journey
                            </button>
                        </div>
                    )}

                    {journey && (
                        <div className="journey-active-banner">
                            <CheckCircle size={21} />
                            Your journey is active.
                        </div>
                    )}

                    {routeInfo && (
                        <div className="journey-route-info">
                            <div>
                                <strong>{routeInfo.distance} km</strong>
                                <span>Estimated route distance</span>
                            </div>

                            <div>
                                <strong>{routeInfo.duration} min</strong>
                                <span>Estimated driving time</span>
                            </div>
                        </div>
                    )}
                </section>

                <section className="journey-panel">
                    <h2>
                        <MapPin size={21} />
                        Planned Route Map
                    </h2>

                    <div className="journey-map" ref={mapRef}>
                        {!route && (
                            <div className="journey-map-placeholder">
                                <MapPin size={32} />
                                Prepare a route to display the map.
                            </div>
                        )}
                    </div>

                    <p className="journey-disclaimer">
                        Routes are provided by OpenStreetMap and OSRM.
                        Route availability and accuracy may vary.
                    </p>
                </section>

                {journey && (
                    <>
                        <section className="journey-panel journey-monitor-panel">
                            <h2>
                                <LocateFixed size={21} />
                                Route Monitoring
                            </h2>

                            <div className="journey-timer">
                                <Clock size={25} />

                                <div>
                                    <strong>{formatTime(elapsed)}</strong>
                                    <span>Elapsed journey time</span>
                                </div>
                            </div>

                            <p>
                                Location monitoring is optional. It works
                                only while this page remains open and only
                                after you grant browser permission.
                                Your GPS coordinates are processed on this
                                device and are not saved to the server.
                            </p>

                            {!monitoring && !monitoringPending && (
                                <button
                                    className="journey-primary"
                                    onClick={enableMonitoring}
                                >
                                    <LocateFixed size={18} />
                                    Enable Route Monitoring
                                </button>
                            )}

                            {monitoringPending && (
                                <button
                                    className="journey-secondary"
                                    disabled
                                >
                                    Getting your location...
                                </button>
                            )}

                            {monitoring && (
                                <>
                                    <div className="journey-active-banner">
                                        <CheckCircle size={20} />
                                        GPS location monitoring is active.
                                    </div>

                                    {lastLocation && (
                                        <p className="journey-disclaimer">
                                            Last location update: {lastLocation.time}
                                            {" Â· "}
                                            GPS accuracy: approximately {lastLocation.accuracy} m
                                        </p>
                                    )}

                                    <button
                                        className="journey-secondary"
                                        onClick={stopMonitoring}
                                    >
                                        Stop Location Monitoring
                                    </button>
                                </>
                            )}

                            <button
                                className="journey-complete"
                                onClick={completeJourney}
                                disabled={loading}
                            >
                                <CheckCircle size={18} />
                                Complete Journey
                            </button>
                        </section>

                        <section className="journey-panel">
                            <h2>
                                <Users size={21} />
                                Trusted Contact Sharing
                            </h2>

                            <p>
                                You can send your journey details to someone
                                you trust using your device's messaging app.
                                This does not share live location.
                            </p>

                            <div className="journey-form-grid">
                                <label>
                                    Contact name
                                    <input
                                        value={contactName}
                                        onChange={(e) => setContactName(e.target.value)}
                                        placeholder="Trusted contact name"
                                    />
                                </label>

                                <label>
                                    Contact phone
                                    <input
                                        value={contactPhone}
                                        onChange={(e) => setContactPhone(e.target.value)}
                                        placeholder="Phone number with country code"
                                        inputMode="tel"
                                    />
                                </label>
                            </div>

                            <button
                                className="journey-primary"
                                onClick={shareJourney}
                            >
                                <Users size={18} />
                                Share Journey Details
                            </button>

                            {sharing && (
                                <p className="journey-disclaimer">
                                    Your messaging app was requested. Check
                                    the message and send it yourself.
                                </p>
                            )}
                        </section>
                    </>
                )}

                <section className="journey-emergency">
                    <div>
                        <h2>
                            <Phone size={22} />
                            Emergency Assistance
                        </h2>

                        <p>
                            If you need emergency help in India, call
                            the national emergency number 112.
                        </p>
                    </div>

                    <a
                        href="tel:112"
                        className="journey-emergency-button"
                    >
                        Call 112
                    </a>
                </section>

                <p className="journey-footer-note">
                    SafeHer is not an emergency response service. Route
                    deviation alerts can be inaccurate and do not establish
                    that a person is in danger. GPS accuracy and availability
                    may vary. Always use your own judgement and contact
                    emergency services when necessary.
                </p>
            </main>
        </div>
    );
}

export default SafeJourney;
