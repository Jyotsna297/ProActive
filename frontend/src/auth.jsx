import { useState } from "react";
import {
    Zap, Mail, Lock, User, ArrowRight,
    Eye, EyeOff, ArrowLeft, CheckCircle
} from "lucide-react";
import API from "./api/api";

function Auth({ onAuthSuccess }) {
    const resetMatch = window.location.pathname.match(/^\/reset-password\/([^/]+)\/?$/);

    const [mode, setMode] = useState(resetMatch ? "reset" : "login");
    const [isLogin, setIsLogin] = useState(true);

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: ""
    });

    const resetToken = resetMatch ? resetMatch[1] : null;

    const updateForm = (field, value) => {
        setForm((prev) => ({
            ...prev,
            [field]: value
        }));
    };

    const clearMessages = () => {
        setError("");
        setSuccess("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        clearMessages();
        setLoading(true);

        try {
            // LOGIN / SIGNUP
            if (mode === "login" || mode === "signup") {
                if (mode === "signup" && form.password.length < 8) {
                    setError("Password must contain at least 8 characters.");
                    return;
                }

                const endpoint = mode === "login"
                    ? "/auth/login"
                    : "/auth/register";

                const response = await API.post(endpoint, {
                    name: form.name,
                    email: form.email,
                    password: form.password
                });

                localStorage.setItem(
                    "proactive_token",
                    response.data.token
                );

                onAuthSuccess(response.data.user);
            }

            // FORGOT PASSWORD
            else if (mode === "forgot") {
                const response = await API.post(
                    "/auth/forgot-password",
                    { email: form.email }
                );

                setSuccess(response.data.message);
            }

            // RESET PASSWORD
            else if (mode === "reset") {
                if (form.password.length < 8) {
                    setError("Password must contain at least 8 characters.");
                    return;
                }

                if (form.password !== form.confirmPassword) {
                    setError("Passwords do not match.");
                    return;
                }

                const response = await API.post(
                    `/auth/reset-password/${resetToken}`,
                    { password: form.password }
                );

                setSuccess(response.data.message);

                setForm({
                    name: "",
                    email: "",
                    password: "",
                    confirmPassword: ""
                });

                setTimeout(() => {
                    window.history.replaceState({}, "", "/");
                    setMode("login");
                    setIsLogin(true);
                    clearMessages();
                }, 2500);
            }

        } catch (err) {
            setError(
                err.response?.data?.message ||
                "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    const switchMode = (newMode) => {
        setMode(newMode);
        setIsLogin(newMode === "login");
        setShowPassword(false);
        setShowConfirmPassword(false);
        setForm({
            name: "",
            email: "",
            password: "",
            confirmPassword: ""
        });
        clearMessages();

        if (newMode !== "reset") {
            window.history.replaceState({}, "", "/");
        }
    };

    const heading = {
        login: "Welcome Back!",
        signup: "Create Your Account",
        forgot: "Forgot Password?",
        reset: "Create New Password"
    };

    const description = {
        login: "Sign in and continue your productivity journey.",
        signup: "Start organizing your goals and achieving more.",
        forgot: "Enter your registered email to receive a password reset link.",
        reset: "Choose a strong new password for your account."
    };

    return (
        <div className="auth-page">

            <div className="auth-glow auth-glow-one"></div>
            <div className="auth-glow auth-glow-two"></div>

            <div className="auth-container">

                <div className="auth-brand">
                    <div className="brand-icon">
                        <Zap size={24} fill="currentColor" />
                    </div>

                    <span>
                        Pro<span className="brand-light">Active</span>
                    </span>
                </div>

                <div className="auth-card">

                    <div className="auth-heading">
                        <div className="auth-icon">
                            {mode === "forgot" || mode === "reset"
                                ? <Lock size={25} />
                                : <Zap size={25} />}
                        </div>

                        <h1>{heading[mode]}</h1>

                        <p>{description[mode]}</p>
                    </div>

                    {error && (
                        <div className="auth-error">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div className="auth-success">
                            <CheckCircle size={17} />
                            <span>{success}</span>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="auth-form">

                        {/* SIGNUP NAME */}
                        {mode === "signup" && (
                            <label>
                                Full Name

                                <div className="auth-input">
                                    <User size={18} />

                                    <input
                                        type="text"
                                        placeholder="Enter your name"
                                        value={form.name}
                                        onChange={(e) =>
                                            updateForm("name", e.target.value)
                                        }
                                        required
                                    />
                                </div>
                            </label>
                        )}

                        {/* EMAIL */}
                        {(mode === "login" ||
                            mode === "signup" ||
                            mode === "forgot") && (
                            <label>
                                Email Address

                                <div className="auth-input">
                                    <Mail size={18} />

                                    <input
                                        type="email"
                                        placeholder="Enter your email"
                                        value={form.email}
                                        onChange={(e) =>
                                            updateForm("email", e.target.value)
                                        }
                                        required
                                    />
                                </div>
                            </label>
                        )}

                        {/* PASSWORD */}
                        {(mode === "login" ||
                            mode === "signup" ||
                            mode === "reset") && (
                            <label>
                                {mode === "reset" ? "New Password" : "Password"}

                                <div className="auth-input">
                                    <Lock size={18} />

                                    <input
                                        type={showPassword ? "text" : "password"}
                                        placeholder={
                                            mode === "reset"
                                                ? "Enter new password"
                                                : "Enter your password"
                                        }
                                        value={form.password}
                                        onChange={(e) =>
                                            updateForm("password", e.target.value)
                                        }
                                        minLength={8}
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPassword(!showPassword)
                                        }
                                        className="password-toggle"
                                    >
                                        {showPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}
                                    </button>
                                </div>
                            </label>
                        )}

                        {/* CONFIRM NEW PASSWORD */}
                        {mode === "reset" && (
                            <label>
                                Confirm New Password

                                <div className="auth-input">
                                    <Lock size={18} />

                                    <input
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        placeholder="Confirm new password"
                                        value={form.confirmPassword}
                                        onChange={(e) =>
                                            updateForm(
                                                "confirmPassword",
                                                e.target.value
                                            )
                                        }
                                        minLength={8}
                                        required
                                    />

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                !showConfirmPassword
                                            )
                                        }
                                        className="password-toggle"
                                    >
                                        {showConfirmPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />}
                                    </button>
                                </div>
                            </label>
                        )}

                        {/* FORGOT PASSWORD LINK */}
                        {mode === "login" && (
                            <div className="auth-forgot">
                             <button
                             type="button"
                               onClick={() => switchMode("forgot")}
                            >
                                  Forgot Password?
                             </button>
                               </div>
                        )}

                        {/* SUBMIT */}
                        <button
                            type="submit"
                            className="auth-submit"
                            disabled={loading || (mode === "reset" && !!success)}
                        >
                            {loading
                                ? "Please wait..."
                                : mode === "login"
                                    ? "Sign In"
                                    : mode === "signup"
                                        ? "Create Account"
                                        : mode === "forgot"
                                            ? "Send Reset Link"
                                            : "Reset Password"}

                            {!loading && <ArrowRight size={18} />}
                        </button>

                    </form>

                    {/* BACK / SIGNUP / LOGIN NAVIGATION */}
                    <div className="auth-switch">

                        {mode === "login" && (
                            <>
                                Don't have an account?

                                <button onClick={() => switchMode("signup")}>
                                    Sign Up
                                </button>
                            </>
                        )}

                        {mode === "signup" && (
                            <>
                                Already have an account?

                                <button onClick={() => switchMode("login")}>
                                    Sign In
                                </button>
                            </>
                        )}

                        {(mode === "forgot" || mode === "reset") && (
                            <button
                                onClick={() => switchMode("login")}
                                className="auth-back"
                            >
                                <ArrowLeft size={16} />
                                Back to Login
                            </button>
                        )}

                    </div>

                </div>

                <p className="auth-footer">
                    PLAN SMARTER. ACHIEVE MORE.
                </p>

            </div>
        </div>
    );
}

export default Auth;