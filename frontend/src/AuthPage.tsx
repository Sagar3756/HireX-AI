
import { useState } from "react";
import "./AuthPage.css";

type Role = "Student" | "Company" | "Admin";

type AuthPageProps = {
  onLogin: (role: Role) => void;
};

export default function AuthPage({ onLogin }: AuthPageProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState<Role>("Student");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (!identifier.trim() || !password) {
      setError("Please enter your username/email and password.");
      return;
    }

    if (!isLogin && !name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isLogin
        ? "http://127.0.0.1:8000/api/login"
        : "http://127.0.0.1:8000/api/register";

      const requestBody = isLogin
        ? {
            role,
            identifier: identifier.trim(),
            password,
          }
        : {
            full_name: name.trim(),
            email: identifier.trim().toLowerCase(),
            password,
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Authentication failed.");
      }

      if (!isLogin) {
        alert("Student registration successful! Please log in.");
        setIsLogin(true);
        setRole("Student");
        setPassword("");
        return;
      }

      const token =
        data.access_token || data.session_token || data.token;

      const authenticatedRole =
        data.user?.role || data.role;

      if (!token || !["Student", "Company", "Admin"].includes(authenticatedRole)) {
        throw new Error("The server returned an unexpected login response.");
      }

      localStorage.setItem("hirex_token", token);

      onLogin(authenticatedRole as Role);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect to the server."
      );
    } finally {
      setLoading(false);
    }
  }

  function switchRole(newRole: Role) {
    setRole(newRole);
    setError("");
    if (newRole !== "Student") {
      setIsLogin(true);
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-brand">
        <div className="auth-logo">
          HireX<span>-AI</span>
        </div>

        <div className="brand-content">
          <p className="auth-tag">
            SMARTER RECRUITMENT. BETTER FUTURES.
          </p>

          <h1>
            Your skills.
            <br />
            Your future.
            <br />
            <span>Powered by AI.</span>
          </h1>

          <p>
            Connect talent with opportunities through intelligent
            recruitment and skill verification.
          </p>

          <div className="brand-features">
            <div>✓ AI-powered job matching</div>
            <div>✓ Resume analysis</div>
            <div>✓ Skill assessment</div>
          </div>
        </div>

        <small>© 2026 HireX-AI Platform</small>
      </section>

      <section className="auth-form-section">
        <div className="auth-form-container">
          <div className="mobile-logo">
            HireX<span>-AI</span>
          </div>

          <p className="auth-welcome">
            {isLogin ? "WELCOME BACK" : "GET STARTED"}
          </p>

          <h2>
            {isLogin
              ? "Sign in to your account"
              : "Create your student account"}
          </h2>

          <p className="auth-subtitle">
            {isLogin
              ? "Select your account type and enter your credentials."
              : "Register as a student and discover new opportunities."}
          </p>

          <div className="auth-tabs">
            <button
              className={isLogin ? "selected" : ""}
              onClick={() => {
                setIsLogin(true);
                setError("");
              }}
              type="button"
            >
              Login
            </button>

            <button
              className={!isLogin ? "selected" : ""}
              onClick={() => {
                setRole("Student");
                setIsLogin(false);
                setError("");
              }}
              type="button"
            >
              Student Register
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            {isLogin && (
              <div className="form-group">
                <label>Account Type</label>
                <select
                  value={role}
                  onChange={(e) =>
                    switchRole(e.target.value as Role)
                  }
                >
                  <option value="Student">Student / Candidate</option>
                  <option value="Company">Company / HR</option>
                  <option value="Admin">Administrator</option>
                </select>
              </div>
            )}

            {!isLogin && (
              <div className="form-group">
                <label>Full Name</label>
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            )}

            <div className="form-group">
              <label>
                {isLogin && role !== "Student"
                  ? "Username"
                  : "Email Address"}
              </label>

              <input
                type={isLogin && role !== "Student" ? "text" : "email"}
                placeholder={
                  isLogin && role !== "Student"
                    ? "Enter your username"
                    : "Enter your email address"
                }
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Password</label>

              <div className="password-input">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={8}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            {isLogin && (
              <div className="forgot-password">
                <button
                  type="button"
                  onClick={() =>
                    alert("Password recovery will be added later.")
                  }
                >
                  Forgot password?
                </button>
              </div>
            )}

            {!isLogin && (
              <p className="auth-subtitle">
                Registration is available only for students.
              </p>
            )}

            {error && (
              <p className="auth-security" role="alert">
                {error}
              </p>
            )}

            <button
              className="auth-submit"
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign In →"
                  : "Register as Student →"}
            </button>
          </form>

          <p className="auth-switch">
            {isLogin ? "New student?" : "Already have an account?"}

            <button
              type="button"
              onClick={() => {
                setIsLogin(!isLogin);
                setRole("Student");
                setError("");
              }}
            >
              {isLogin ? " Student Register" : " Login"}
            </button>
          </p>

          {role === "Company" && isLogin && (
            <p className="auth-security">
              Company accounts are created and managed by the Admin.
            </p>
          )}

          {role === "Admin" && isLogin && (
            <p className="auth-security">
              Authorized administrator access only.
            </p>
          )}

          <p className="auth-security">
            🔒 Your information is protected by HireX-AI
          </p>
        </div>
      </section>
    </div>
  );
}
