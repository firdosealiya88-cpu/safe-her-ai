
import { useEffect, useRef, useState } from "react";
import { MapPin, Share2, ShieldCheck, Square } from "lucide-react";

export default function LiveLocation() {
    const [location, setLocation] = useState(null);
    const [sharing, setSharing] = useState(false);
    const [error, setError] = useState("");
    const watchId = useRef(null);

    const startSharing = () => {
        if (!navigator.geolocation) {
            setError("Location is not supported by this browser.");
            return;
        }

        setError("");

        watchId.current = navigator.geolocation.watchPosition(
            (position) => {
                setLocation({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    accuracy: Math.round(position.coords.accuracy)
                });
                setSharing(true);
            },
            () => {
                setError("Location permission was denied or unavailable.");
                setSharing(false);
            },
            { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
        );
    };

    const stopSharing = () => {
        if (watchId.current !== null) {
            navigator.geolocation.clearWatch(watchId.current);
            watchId.current = null;
        }
        setSharing(false);
    };

    useEffect(() => {
        return () => {
            if (watchId.current !== null) {
                navigator.geolocation.clearWatch(watchId.current);
            }
        };
    }, []);

    const shareLocation = async () => {
        if (!location) return;

        const url = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
        const message = `My current location: ${url}`;

        try {
            if (navigator.share) {
                await navigator.share({ title: "My SafeHer Location", text: message, url });
            } else {
                await navigator.clipboard.writeText(message);
                alert("Location link copied.");
            }
        } catch {
            setError("Unable to share location.");
        }
    };

    return (
        <main style={{ maxWidth: 750, margin: "40px auto", padding: 24 }}>
            <h1><MapPin /> Live Location Sharing</h1>
            <p>Share your current location with someone you trust. Location access is always under your control.</p>

            <section style={{ background: "#f7f1f7", padding: 24, borderRadius: 14 }}>
                <h3><ShieldCheck /> Location status</h3>
                <p>{sharing ? "Location monitoring is active on this device." : "Location monitoring is stopped."}</p>

                {location && (
                    <>
                        <p>Latitude: {location.latitude}</p>
                        <p>Longitude: {location.longitude}</p>
                        <p>Accuracy: approximately {location.accuracy} metres</p>
                        <button onClick={shareLocation}>
                            <Share2 size={17} /> Share current location
                        </button>
                    </>
                )}

                {!sharing ? (
                    <button onClick={startSharing}>Start location sharing</button>
                ) : (
                    <button onClick={stopSharing}>
                        <Square size={16} /> Stop sharing
                    </button>
                )}

                {error && <p style={{ color: "crimson" }}>{error}</p>}
            </section>
        </main>
    );
}
