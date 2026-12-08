
import { useEffect, useState } from "react";
import { Users, UserPlus, Trash2, Phone, ShieldCheck } from "lucide-react";
import API from "../services/api";

export default function TrustedCircle() {
    const [contacts, setContacts] = useState([]);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [relationship, setRelationship] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const loadContacts = async () => {
        try {
            const response = await API.get("/trusted-circle");
            setContacts(Array.isArray(response.data) ? response.data : []);
        } catch {
            setError("Unable to load trusted contacts.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadContacts();
    }, []);

    const addContact = async (e) => {
        e.preventDefault();
        setError("");
        setSuccess("");

        try {
            await API.post("/trusted-circle", {
                contact_name: name,
                phone,
                relationship
            });

            setName("");
            setPhone("");
            setRelationship("");
            setSuccess("Trusted contact added successfully.");
            await loadContacts();
        } catch (err) {
            setError(err.response?.data?.message || "Unable to add contact.");
        }
    };

    const deleteContact = async (id) => {
        if (!window.confirm("Delete this trusted contact?")) return;

        try {
            await API.delete(`/trusted-circle/${id}`);
            setContacts(previous => previous.filter(contact => contact.id !== id));
            setSuccess("Contact deleted successfully.");
        } catch {
            setError("Unable to delete contact.");
        }
    };

    return (
        <main style={{ maxWidth: 850, margin: "35px auto", padding: 24 }}>
            <h1><Users /> Trusted Circle</h1>
            <p>Manage people you trust and may contact when you need support.</p>

            <form onSubmit={addContact} style={{
                display: "grid",
                gap: 14,
                padding: 24,
                background: "#f8f2f8",
                borderRadius: 15
            }}>
                <h3><UserPlus /> Add Trusted Contact</h3>

                <input
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Contact name"
                    required
                />

                <input
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="Phone number"
                    type="tel"
                    required
                />

                <input
                    value={relationship}
                    onChange={e => setRelationship(e.target.value)}
                    placeholder="Relationship (optional)"
                />

                <button type="submit">Add Contact</button>
            </form>

            {error && <p style={{ color: "crimson" }}>{error}</p>}
            {success && <p style={{ color: "green" }}>{success}</p>}

            <h2>My Trusted Contacts</h2>

            {loading ? (
                <p>Loading contacts...</p>
            ) : contacts.length === 0 ? (
                <p>No trusted contacts added yet.</p>
            ) : contacts.map(contact => (
                <article key={contact.id} style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 15,
                    padding: 18,
                    marginBottom: 12,
                    background: "#fff",
                    border: "1px solid #eee",
                    borderRadius: 12
                }}>
                    <div>
                        <h3><ShieldCheck size={18} /> {contact.contact_name}</h3>
                        <p><Phone size={15} /> {contact.phone}</p>
                        <small>{contact.relationship || "Trusted contact"}</small>
                    </div>

                    <button
                        type="button"
                        onClick={() => deleteContact(contact.id)}
                        aria-label="Delete contact"
                    >
                        <Trash2 size={18} />
                    </button>
                </article>
            ))}
        </main>
    );
}
