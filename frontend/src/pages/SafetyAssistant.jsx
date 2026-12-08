
import { useState } from "react";
import { Bot, Send, ShieldCheck } from "lucide-react";

const responses = [
    {
        keywords: ["danger", "emergency", "unsafe", "help"],
        answer: "If you are in immediate danger, move towards a safe public place if possible. Contact India's emergency number 112 or someone you trust. SafeHer does not automatically dispatch emergency services."
    },
    {
        keywords: ["police", "complaint", "report"],
        answer: "You can use SafeHer's Report Incident page to submit a report and Track Reports to check its progress. For urgent assistance, contact the appropriate authorities."
    },
    {
        keywords: ["journey", "travel", "route"],
        answer: "Use Safe Journey to plan your trip. Consider sharing your journey details with someone you trust and using well-populated routes."
    },
    {
        keywords: ["contact", "trusted", "circle"],
        answer: "Add people you trust to your Trusted Circle. Contact them directly if you need support."
    },
    {
        keywords: ["location", "gps", "share"],
        answer: "You can use Live Location Sharing to obtain your current GPS coordinates and share a location link. You control location permission and can stop monitoring at any time."
    },
    {
        keywords: ["hospital", "safe place", "nearby"],
        answer: "Open Safe Places Finder to search for nearby hospitals, police stations, pharmacies and support centres."
    }
];

function getAnswer(message) {
    const text = message.toLowerCase();

    const match = responses.find(item =>
        item.keywords.some(word => text.includes(word))
    );

    return match
        ? match.answer
        : "I can help with incident reporting, emergency support, trusted contacts, safe journeys and location sharing. Tell me which topic you need help with.";
}

export default function SafetyAssistant() {
    const [message, setMessage] = useState("");
    const [chat, setChat] = useState([
        {
            from: "assistant",
            text: "Hello! I am the SafeHer Safety Assistant. How can I help you?"
        }
    ]);

    const sendMessage = (e) => {
        e.preventDefault();

        if (!message.trim()) return;

        const question = message.trim();

        setChat(previous => [
            ...previous,
            { from: "user", text: question },
            { from: "assistant", text: getAnswer(question) }
        ]);

        setMessage("");
    };

    return (
        <main style={{ maxWidth: 800, margin: "35px auto", padding: 20 }}>
            <h1><Bot /> AI Safety Assistant</h1>
            <p><ShieldCheck /> Safety guidance and support through SafeHer.</p>

            <section style={{
                background: "#faf5fa",
                padding: 20,
                borderRadius: 15,
                minHeight: 400
            }}>
                <div style={{ display: "grid", gap: 15, marginBottom: 20 }}>
                    {chat.map((item, index) => (
                        <div
                            key={index}
                            style={{
                                justifySelf: item.from === "user" ? "end" : "start",
                                maxWidth: "85%",
                                padding: 15,
                                borderRadius: 12,
                                background: item.from === "user" ? "#a52c64" : "white",
                                color: item.from === "user" ? "white" : "#30263b",
                                lineHeight: 1.6
                            }}
                        >
                            {item.text}
                        </div>
                    ))}
                </div>

                <form onSubmit={sendMessage} style={{ display: "flex", gap: 10 }}>
                    <input
                        value={message}
                        onChange={e => setMessage(e.target.value)}
                        placeholder="Ask your safety question..."
                        style={{
                            flex: 1,
                            minWidth: 0,
                            padding: 13,
                            border: "1px solid #ddd",
                            borderRadius: 9
                        }}
                    />
                    <button type="submit" aria-label="Send message">
                        <Send size={18} />
                    </button>
                </form>
            </section>

            <p style={{ color: "#777", fontSize: 13, marginTop: 15 }}>
                This is a rule-based guidance assistant, not a human emergency service or a substitute for professional assistance.
            </p>
        </main>
    );
}
