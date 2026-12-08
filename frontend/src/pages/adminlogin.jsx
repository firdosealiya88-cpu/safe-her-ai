
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import API from "../services/api";

export default function AdminLogin() {
    const navigate = useNavigate();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await API.post("/auth/login", {
                email,
                password
            });

            const { token, user } = response.data;

            if (!token || user?.role !== "admin") {
                setError("Admin access only. Please use an administrator account.");
                return;
            }

            sessionStorage.setItem("token", token);
            sessionStorage.setItem("user", JSON.stringify(user));

            navigate("/admin");
        } catch (err) {
            setError(err.response?.data?.message || "Login failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: "100vh",
            display: "grid",
            placeItems: "center",
            background: "#fff3f8",
            padding: "20px"
        }}>
            <form onSubmit={handleLogin} style={{
                background: "white",
                padding: "35px",
                borderRadius: "16px",
                width: "100%",
                maxWidth: "420px",
                boxShadow: "0 5px 25px #64143e20"
            }}>
                <div style={{ textAlign: "center", color: "#8b285b" }}>
                    <ShieldCheck size={45} />
                    <h2>SafeHer Admin Login</h2>
                    <p>Administrator access portal</p>
                </div>

                <label>Email Address</label>
                <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    style={inputStyle}
                />

                <label>Password</label>
                <input
                    type="password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    style={inputStyle}
                />

                {error && <p style={{ color: "red" }}>{error}</p>}

                <button disabled={loading} style={buttonStyle}>
                    {loading ? "Checking..." : "Admin Login"}
                </button>

                <p style={{ textAlign: "center", marginTop: "20px" }}>
                    <Link to="/login">Back to User Login</Link>
                </p>
            </form>
        </div>
    );
}

const inputStyle = {
    width: "100%",
    padding: "12px",
    margin: "8px 0 18px",
    border: "1px solid #ddd",
    borderRadius: "8px"
};

const buttonStyle = {
    width: "100%",
    padding: "13px",
    background: "#8b285b",
    color: "white",
    border: "none",
    borderRadius: "8px",
    cursor: "pointer"
};
