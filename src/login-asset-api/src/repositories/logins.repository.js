const db = require("../../login_db");

// Retrieve a user by email, including the password hash.
function getUserByEmail(email) {
    return db.prepare(`
        SELECT
            user_id,
            first_name,
            last_name,
            email,
            password_hash,
            is_active,
            can_onboard
        FROM user_information
        WHERE email = ?
    `).get(email);
}

// Retrieve a user by id
function getUserById(userId) {
    return db.prepare(`
        SELECT
            user_id,
            first_name,
            last_name,
            email,
            is_active,
            can_onboard
        FROM user_information
        WHERE user_id = ?
    `).get(userId);
}

// Add a new user. is_active and can_onboard use the schema defaults (1 and 0).
// Returns the new user_id.
function createUser(firstName, lastName, email, passwordHash) {
    const result = db.prepare(`
        INSERT INTO user_information (first_name, last_name, email, password_hash)
        VALUES (?, ?, ?, ?)
    `).run(firstName, lastName, email, passwordHash);

    return result.lastInsertRowid;
}

// Log a successful login.
function recordLoginActivity(userId, ipAddress) {
    return db.prepare(`
        INSERT INTO user_activity (user_id, ip_address)
        VALUES (?, ?)
    `).run(userId, ipAddress);
}

// Retrieve the login history for a user, newest first.
function getLoginActivityByUserId(userId) {
    return db.prepare(`
        SELECT
            activity_id,
            user_id,
            ip_address,
            logged_in_at
        FROM user_activity
        WHERE user_id = ?
        ORDER BY logged_in_at DESC
    `).all(userId);
}

module.exports = {
    getUserByEmail,
    getUserById,
    createUser,
    recordLoginActivity,
    getLoginActivityByUserId
};
