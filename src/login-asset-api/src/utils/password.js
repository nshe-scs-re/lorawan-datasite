// Stored format in password_hash: "<salt hex>:<hash hex>"

const crypto = require("node:crypto");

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

module.exports = {
    hashPassword,
    verifyPassword
};
