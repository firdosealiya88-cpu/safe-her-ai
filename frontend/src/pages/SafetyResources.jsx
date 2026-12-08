import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
    ShieldCheck, MapPin, Navigation, Building2,
    Hospital, Phone, LocateFixed, ExternalLink,
    AlertTriangle, ArrowLeft, LoaderCircle, Search
} from "lucide-react";
import "./SafetyResources.css";

const HELPLINES = [
    { name: "Emergency Response", number: "112", detail: "National emergency number" },
    { name: "Women Helpline", number: "181", detail: "Women in distress support" },
    { name: "Police", number: "100", detail: "Police assistance" },
    { name: "Ambulance", number: "108", detail: "Medical emergency assistance" },
    { name: "Child Helpline", number: "1098", detail: "Support for children in need" }
];

const DEFAULT_MAP_URL =
    "https://www.openstreetmap.org/export/embed.html?bbox=68%2C6%2C97%2C36&layer=mapnik";

function SafetyResources() {
    const location = useLocation();
    const isAdmin = location.pathname.startsWith("/admin/");

    const [position, setPosition] = useState(null);
    const [places, setPlaces] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [filter, setFilter] = useState("all");
    const [locationQuery, setLocationQuery] = useState("");
    const [mapUrl, setMapUrl] = useState(DEFAULT_MAP_URL);

    const updateMap = (lat, lon) => {
        const bbox = [
            lon - 0.025,
            lat - 0.018,
            lon + 0.025,
            lat + 0.018
        ].join("%2C");

        setMapUrl(
            `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lon}`
        );
    };

    const loadNearbyPlaces = async (lat, lon) => {
        setLoading(true);
        setError("");
        setPlaces([]);

        setPosition({ lat, lon });
        updateMap(lat, lon);

        const query = `
            [out:json][timeout:25];
            (
                node["amenity"~"police|hospital"](around:10000,${lat},${lon});
                way["amenity"~"police|hospital"](around:10000,${lat},${lon});
                relation["amenity"~"police|hospital"](around:10000,${lat},${lon});
            );
            out center tags;
        `;

        try {
            const response = await fetch(
                "https://overpass-api.de/api/interpreter",
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/x-www-form-urlencoded"
                    },
                    body: "data=" + encodeURIComponent(query)
                }
            );

            if (!response.ok) {
                throw new Error("Nearby services are temporarily unavailable.");
            }

            const data = await response.json();

            const results = (data.elements || []).map((item) => {
                const itemLat = item.lat ?? item.center?.lat;
                const itemLon = item.lon ?? item.center?.lon;

                if (itemLat == null || itemLon == null) return null;

                const type = item.tags?.amenity;

                return {
                    id: `${item.type}-${item.id}`,
                    name: item.tags?.name ||
                        (type === "police" ? "Police Station" : "Hospital"),
                    type,
                    lat: itemLat,
                    lon: itemLon,
                    address: [
                        item.tags?.["addr:street"],
                        item.tags?.["addr:city"]
                    ].filter(Boolean).join(", "),
                    phone: item.tags?.phone ||
                        item.tags?.["contact:phone"] || ""
                };
            }).filter(Boolean);

            setPlaces(results);

            if (!results.length) {
                setError(
                    "No mapped police stations or hospitals were found within 10 km. Try Google Maps search."
                );
            }
        } catch (err) {
            setError(err.message || "Unable to retrieve nearby services.");
        } finally {
            setLoading(false);
        }
    };

    const searchLocation = async (event) => {
        event.preventDefault();

        if (!locationQuery.trim()) {
            setError("Enter a city, area or address first.");
            return;
        }

        setLoading(true);
        setError("");
        setPlaces([]);

        try {
            const url =
                `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(locationQuery.trim())}`;

            const response = await fetch(url);

            if (!response.ok) {
                throw new Error("Location search is temporarily unavailable.");
            }

            const results = await response.json();

            if (!results.length) {
                throw new Error("Location not found. Try another search.");
            }

            const lat = Number(results[0].lat);
            const lon = Number(results[0].lon);

            await loadNearbyPlaces(lat, lon);
        } catch (err) {
            setError(err.message || "Unable to search this location.");
            setLoading(false);
        }
    };

    const getNearbyPlaces = () => {
        setError("");

        if (!navigator.geolocation) {
            setError("Your browser does not support GPS location.");
            return;
        }

        setLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (locationData) => {
                await loadNearbyPlaces(
                    locationData.coords.latitude,
                    locationData.coords.longitude
                );
            },
            (err) => {
                setLoading(false);
                setError(
                    err.code === 1
                        ? "Location permission was denied. You can search for a location manually instead."
                        : "Unable to determine your location. You can search manually instead."
                );
            },
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 60000
            }
        );
    };

    const visiblePlaces = places.filter((place) =>
        filter === "all" || place.type === filter
    );

    const fullMapUrl = position
        ? `https://www.openstreetmap.org/?mlat=${position.lat}&mlon=${position.lon}#map=14/${position.lat}/${position.lon}`
        : "https://www.openstreetmap.org/";

    const searchUrl = (type) => position
        ? `https://www.google.com/maps/search/${encodeURIComponent(type)}/@${position.lat},${position.lon},14z`
        : `https://www.google.com/maps/search/${encodeURIComponent(type)}`;

    return (
        <div className="safety-resources-page">
            <header className="sr-header">
                <Link to={isAdmin ? "/admin" : "/dashboard"} className="sr-back">
                    <ArrowLeft size={18} /> Back to {isAdmin ? "Admin" : "User"} Dashboard
                </Link>

                <div className="sr-brand">
                    <ShieldCheck size={27} /> SafeHer
                </div>

                <span className="sr-mode">
                    {isAdmin ? "ADMIN MODE" : "USER MODE"}
                </span>
            </header>

            <main className="sr-main">
                <section className="sr-hero">
                    <div>
                        <span className="sr-eyebrow">SAFETY RESOURCES</span>
                        <h1>Know Your Nearby Help</h1>
                        <p>
                            Explore the interactive map, search any location
                            and find nearby police stations and hospitals.
                        </p>
                    </div>
                    <ShieldCheck size={65} />
                </section>

                <section className="sr-gps-card">
                    <div className="sr-gps-heading">
                        <LocateFixed size={27} />
                        <div>
                            <h2>Live Interactive Safety Map</h2>
                            <p>
                                Explore the map freely or search for a location.
                                GPS is optional and never requested automatically.
                            </p>
                        </div>
                    </div>

                    <form className="sr-location-search" onSubmit={searchLocation}>
                        <input
                            type="text"
                            value={locationQuery}
                            onChange={(event) => setLocationQuery(event.target.value)}
                            placeholder="Enter city, area or address"
                            aria-label="Search location"
                        />

                        <button
                            type="submit"
                            className="sr-primary-btn"
                            disabled={loading}
                        >
                            {loading
                                ? <LoaderCircle className="sr-spin" size={19} />
                                : <Search size={19} />}
                            Search Location
                        </button>
                    </form>

                    <button
                        className="sr-location-btn"
                        onClick={getNearbyPlaces}
                        disabled={loading}
                        type="button"
                    >
                        <Navigation size={18} />
                        Use My Current Location (Optional)
                    </button>

                    {error && <p className="sr-message">{error}</p>}

                    {position && (
                        <p className="sr-coordinates">
                            <MapPin size={16} />
                            Selected location: {position.lat.toFixed(5)}, {position.lon.toFixed(5)}
                        </p>
                    )}

                    <div className="sr-map">
                        <iframe
                            title="SafeHer interactive OpenStreetMap"
                            src={mapUrl}
                            loading="lazy"
                            allowFullScreen
                            referrerPolicy="no-referrer-when-downgrade"
                        />
                    </div>

                    <div className="sr-map-actions">
                        <span>
                            <MapPin size={15} />
                            {position
                                ? "Map centered on your selected location"
                                : "Map of India — search to explore an area"}
                        </span>

                        <a
                            className="sr-external-link"
                            href={fullMapUrl}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Open full map <ExternalLink size={15} />
                        </a>
                    </div>
                </section>

                <section className="sr-section">
                    <div className="sr-section-title">
                        <div>
                            <h2>Nearby Police Stations & Hospitals</h2>
                            <p>
                                Search for a location or choose Use My Current
                                Location to find mapped services within approximately 10 km.
                            </p>
                        </div>

                        <div className="sr-filters">
                            <button
                                className={filter === "all" ? "selected" : ""}
                                onClick={() => setFilter("all")}
                            >
                                All
                            </button>
                            <button
                                className={filter === "police" ? "selected" : ""}
                                onClick={() => setFilter("police")}
                            >
                                Police
                            </button>
                            <button
                                className={filter === "hospital" ? "selected" : ""}
                                onClick={() => setFilter("hospital")}
                            >
                                Hospitals
                            </button>
                        </div>
                    </div>

                    {loading && (
                        <p className="sr-message">
                            <LoaderCircle className="sr-spin" size={17} />
                            Finding nearby services...
                        </p>
                    )}

                    <div className="sr-place-grid">
                        {visiblePlaces.map((place) => (
                            <article className="sr-place-card" key={place.id}>
                                {place.type === "police"
                                    ? <Building2 size={27} />
                                    : <Hospital size={27} />}

                                <div>
                                    <h3>{place.name}</h3>
                                    <span>
                                        {place.type === "police"
                                            ? "Police Station"
                                            : "Hospital"}
                                    </span>

                                    {place.address && <p>{place.address}</p>}
                                    {place.phone && <p>Phone: {place.phone}</p>}

                                    <a
                                        href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Directions <ExternalLink size={14} />
                                    </a>
                                </div>
                            </article>
                        ))}
                    </div>

                    <div className="sr-search-links">
                        <a
                            href={searchUrl("police stations")}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Search police stations on Google Maps <ExternalLink size={14} />
                        </a>

                        <a
                            href={searchUrl("hospitals")}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Search hospitals on Google Maps <ExternalLink size={14} />
                        </a>
                    </div>
                </section>

                <section className="sr-section">
                    <div className="sr-section-title">
                        <div>
                            <h2>Emergency Helpline Directory</h2>
                            <p>Important emergency contact numbers in India.</p>
                        </div>
                        <Phone size={27} />
                    </div>

                    <div className="sr-helpline-grid">
                        {HELPLINES.map((item) => (
                            <article className="sr-helpline-card" key={item.number}>
                                <div>
                                    <h3>{item.name}</h3>
                                    <p>{item.detail}</p>
                                </div>

                                <a href={`tel:${item.number}`} className="sr-call">
                                    <Phone size={16} /> {item.number}
                                </a>
                            </article>
                        ))}
                    </div>
                </section>

                <div className="sr-warning">
                    <AlertTriangle size={21} />
                    <p>
                        <strong>Important:</strong> SafeHer is a reporting and
                        information platform, not an emergency dispatch service.
                        Nearby listings may be incomplete or outdated. In an
                        immediate emergency in India, call 112 directly.
                    </p>
                </div>

                <p className="sr-privacy">
                    Privacy: The map loads without accessing GPS. Your location
                    is only requested after you explicitly click the optional
                    GPS button. Manual searches and map data use external
                    OpenStreetMap services. Coordinates are not saved in the
                    SafeHer database.
                </p>
            </main>
        </div>
    );
}

export default SafetyResources;
