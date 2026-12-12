const loginRepository = require("../repositories/logins.repository");
const crypto = require("node:crypto");

const MIN_PASSWORD_LENGTH = 8;
const KEY_LENGTH = 64;

// Hash a plain-text password for storage.
function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, KEY_LENGTH).toString("hex");
    return `${salt}:${hash}`;
}

// Check a plain-text password against a stored hash.
function verifyPassword(password, storedHash) {
    const [salt, hash] = storedHash.split(":");
    if (!salt || !hash) return false;

    const expected = Buffer.from(hash, "hex");
    const actual = crypto.scryptSync(password, salt, expected.length);

    // Constant-time comparison so response timing doesn't leak information.
    return crypto.timingSafeEqual(expected, actual);
}
// Emails are stored lowercase so "Ada@Example.com" and "ada@example.com" are the same account.
function normalizeEmail(email) {
    return String(email).trim().toLowerCase();
}

// Create a new user from first_name, last_name, email and password in the request body.
function register(req, res) {
    try {
        const { first_name, last_name, email, password } = req.body ?? {};

        if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({
                error: "first_name, last_name, email and password are required"
            });
        }

        if (password.length < MIN_PASSWORD_LENGTH) {
            return res.status(400).json({
                error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
            });
        }

        const normalizedEmail = normalizeEmail(email);

        if (loginRepository.getUserByEmail(normalizedEmail)) {
            return res.status(409).json({
                error: "An account with that email already exists"
            });
        }

        const userId = loginRepository.createUser(
            first_name.trim(),
            last_name.trim(),
            normalizedEmail,
            hashPassword(password)
        );

        res.status(201).json(loginRepository.getUserById(userId));

    } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({
            error: "Failed to create user"
        });
    }
}

// Log in with email and password sent in the request body.
function login(req, res) {
    try {
        const { email, password } = req.body ?? {};

        if (!email || !password) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        const user = loginRepository.getUserByEmail(normalizeEmail(email));

        // Same message for unknown email and wrong password, so attackers can't tell which emails exist.
        if (!user || !verifyPassword(password, user.password_hash)) {
            return res.status(401).json({
                error: "Invalid email or password"
            });
        }

        if (!user.is_active) {
            return res.status(403).json({
                error: "Account is inactive"
            });
        }

        loginRepository.recordLoginActivity(user.user_id, req.ip);

        // Never send the password hash back to the client.
        const { password_hash, ...safeUser } = user;
        res.json(safeUser);

    } catch (error) {
        console.error("Error during login:", error);
        res.status(500).json({
            error: "Failed to log in"
        });
    }
}

module.exports = {
    login,
    register
};
