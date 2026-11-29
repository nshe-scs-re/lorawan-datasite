const loginRepository = require("../repositories/logins.repository");
const { verifyPassword } = require("../utils/password");

// Log in with email and password sent in the request body.
function login(req, res) {
    try {
        const { email, password } = req.body ?? {};

        if (!email || !password) {
            return res.status(400).json({
                error: "Email and password are required"
            });
        }

        const user = loginRepository.getUserByEmail(email);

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
    login
};
