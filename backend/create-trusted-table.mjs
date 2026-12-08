import db from "./config/db.js";

try {
    await db.query(`
        CREATE TABLE IF NOT EXISTS trusted_contacts (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            contact_name VARCHAR(100) NOT NULL,
            phone VARCHAR(20) NOT NULL,
            relationship VARCHAR(50),
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
    `);

    const [rows] = await db.query(
        "SHOW TABLES LIKE 'trusted_contacts'"
    );

    console.log(rows.length ? "SUCCESS: Trusted Circle table EXISTS" : "FAILED: Table missing");
} catch (error) {
    console.error("ERROR:", error.message);
} finally {
    await db.end();
}
