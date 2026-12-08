
import { useState } from "react";
import { MapPin, Hospital, Shield, Search, ExternalLink } from "lucide-react";

export default function SafePlaces() {
    const [location, setLocation] = useState("");
    const [category, setCategory] = useState("police station");

    const searchPlaces = () => {
        if (!location.trim()) {
            alert("Enter your city or area.");
            return;
        }

        const query = encodeURIComponent(`${category} near ${location}`);
        window.open(`https://www.google.com/maps/search/${query}`, "_blank", "noopener,noreferrer");
    };

    const useCurrentLocation = () => {
        if (!navigator.geolocation) {
            alert("Location is not supported by this browser.");
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation(`${position.coords.latitude},${position.coords.longitude}`);
            },
            () => alert("Unable to access your location. Enter an area manually.")
        );
    };

    return (
        <main style={{ maxWidth: 850, margin: "40px auto", padding: 24 }}>
            <h1><MapPin /> Safe Places Finder</h1>
            <p>Find nearby support services and public safety locations.</p>

            <section style={{
                background: "#f8f2f8",
                padding: 25,
                borderRadius: 16,
                display: "grid",
                gap: 18
            }}>
                <label>Choose a place</label>

                <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ padding: 13, borderRadius: 8 }}
                >
                    <option value="police station">Police Stations</option>
                    <option value="hospital">Hospitals</option>
                    <option value="pharmacy">Pharmacies</option>
                    <option value="public safe places">Public Places</option>
                    <option value="women help centre">Women Help Centres</option>
                </select>

                <label>City, area or location</label>

                <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Enter city or area"
                    style={{ padding: 13, borderRadius: 8 }}
                />

                <button onClick={useCurrentLocation}>
                    <MapPin size={17} /> Use my current location
                </button>

                <button onClick={searchPlaces}>
                    <Search size={17} /> Find Safe Places
                </button>
            </section>

            <div style={{ display: "flex", gap: 20, marginTop: 25, flexWrap: "wrap" }}>
                <p><Shield /> Police and public safety services</p>
                <p><Hospital /> Nearby hospitals</p>
                <p><ExternalLink /> Map results open separately</p>
            </div>
        </main>
    );
}
