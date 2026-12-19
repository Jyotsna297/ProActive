const User = require("../models/User");
const Task = require("../models/Task");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// Generate JWT token
const generateToken = (id) => {
    return jwt.sign(
        { id },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

// Email transporter
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_APP_PASSWORD
    }
});

// REGISTER
exports.register = async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email: normalizedEmail,
            password: hashedPassword
        });

        res.status(201).json({
            message: "Account created successfully",
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Registration failed"
        });
    }
};

// LOGIN
exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "Please enter email and password"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        if (!user) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        res.json({
            message: "Login successful",
            token: generateToken(user._id),
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Login failed"
        });
    }
};

// GET PROFILE
exports.getProfile = async (req, res) => {
    try {
        res.json({
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email
            }
        });
    } catch (error) {
        res.status(500).json({
            message: "Could not fetch profile"
        });
    }
};

// UPDATE PROFILE
exports.updateProfile = async (req, res) => {
    try {
        const { name, email } = req.body;

        if (!name || !email) {
            return res.status(400).json({
                message: "Name and email are required"
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail,
            _id: { $ne: req.user._id }
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already in use"
            });
        }

        req.user.name = name;
        req.user.email = normalizedEmail;

        await req.user.save();

        res.json({
            message: "Profile updated successfully",
            user: {
                id: req.user._id,
                name: req.user.name,
                email: req.user.email
            }
        });

    } catch (error) {
        res.status(500).json({
            message: "Profile update failed"
        });
    }
};

// CHANGE PASSWORD
exports.changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                message: "Please enter both passwords"
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                message: "New password must contain at least 8 characters"
            });
        }

        const isMatch = await bcrypt.compare(
            currentPassword,
            req.user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Current password is incorrect"
            });
        }

        req.user.password = await bcrypt.hash(newPassword, 12);
        req.user.resetPasswordToken = null;
        req.user.resetPasswordExpires = null;

        await req.user.save();

        res.json({
            message: "Password changed successfully. Please log in again."
        });

    } catch (error) {
        res.status(500).json({
            message: "Password change failed"
        });
    }
};

// FORGOT PASSWORD
exports.forgotPassword = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                message: "Please enter your email address"
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase()
        });

        // Same response whether the account exists or not
        const message = "If an account exists with this email, a password reset link will be sent.";

        if (!user) {
            return res.json({ message });
        }

        // Generate a secure random token
        const resetToken = crypto.randomBytes(32).toString("hex");

        // Store only the hashed token in the database
        user.resetPasswordToken = crypto
            .createHash("sha256")
            .update(resetToken)
            .digest("hex");

        // Link expires after 15 minutes
        user.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

        await user.save();

        const frontendURL = process.env.FRONTEND_URL || "http://localhost:5173";

        const resetLink = `${frontendURL}/reset-password/${resetToken}`;

        try {
            await transporter.sendMail({
                from: `"ProActive" <${process.env.EMAIL_USER}>`,
                to: user.email,
                subject: "Reset Your ProActive Password",
                text: `You requested a password reset. Open this link to create a new password: ${resetLink}. This link expires in 15 minutes. If you did not request this, ignore this email.`,
                html: `
                    <div style="font-family:Arial,sans-serif;padding:25px;color:#172033;">
                        <h2>Reset Your ProActive Password</h2>
                        <p>We received a request to reset your password.</p>
                        <p>Click the button below to create a new password.</p>
                        <a href="${resetLink}"
                           style="display:inline-block;padding:13px 24px;background:#536dfe;color:white;text-decoration:none;border-radius:8px;">
                           Reset Password
                        </a>
                        <p>This link expires in <b>15 minutes</b>.</p>
                        <p>If you did not request this, you can safely ignore this email.</p>
                    </div>
                `
            });
        } catch (emailError) {
            user.resetPasswordToken = null;
            user.resetPasswordExpires = null;
            await user.save();

            console.error("Reset email sending failed:", emailError.message);

            return res.status(500).json({
                message: "Unable to send reset email. Please try again later."
            });
        }

        res.json({ message });

    } catch (error) {
        res.status(500).json({
            message: "Forgot password request failed"
        });
    }
};

// RESET PASSWORD
exports.resetPassword = async (req, res) => {
    try {
        const { token } = req.params;
        const { password } = req.body;

        if (!password || password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters"
            });
        }

        const hashedToken = crypto
            .createHash("sha256")
            .update(token)
            .digest("hex");

        const user = await User.findOne({
            resetPasswordToken: hashedToken,
            resetPasswordExpires: { $gt: Date.now() }
        });

        if (!user) {
            return res.status(400).json({
                message: "Reset link is invalid or expired. Please request a new one."
            });
        }

        user.password = await bcrypt.hash(password, 12);

        // Make the reset link unusable after successful reset
        user.resetPasswordToken = null;
        user.resetPasswordExpires = null;

        await user.save();

        res.json({
            message: "Password reset successfully. You can now log in."
        });

    } catch (error) {
        res.status(500).json({
            message: "Password reset failed"
        });
    }
};

// DELETE ACCOUNT
exports.deleteAccount = async (req, res) => {
    try {
        const { password } = req.body;

        if (!password) {
            return res.status(400).json({
                message: "Please enter your password to confirm deletion"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            req.user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Incorrect password"
            });
        }

        await Task.deleteMany({
            user: req.user._id
        });

        await User.findByIdAndDelete(req.user._id);

        res.json({
            message: "Account and associated tasks deleted successfully"
        });

    } catch (error) {
        res.status(500).json({
            message: "Account deletion failed"
        });
    }
};