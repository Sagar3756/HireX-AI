
import { useEffect, useState } from "react";
import AuthPage from "./AuthPage";
import Dashboard from "./Dashboard";

type Role = "Student" | "Company" | "Admin";

function App() {
  const [loggedInRole, setLoggedInRole] = useState<Role | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function verifySession() {
      const token = localStorage.getItem("hirex_token");

      if (!token) {
        setCheckingSession(false);
        return;
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/api/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          localStorage.removeItem("hirex_token");
          setLoggedInRole(null);
          return;
        }

        const data = await response.json();
        const role = data.user?.role || data.role;

        if (["Student", "Company", "Admin"].includes(role)) {
          setLoggedInRole(role as Role);
        } else {
          localStorage.removeItem("hirex_token");
        }
      } catch {
        setLoggedInRole(null);
      } finally {
        setCheckingSession(false);
      }
    }

    verifySession();
  }, []);

  function handleLogin(role: Role) {
    setLoggedInRole(role);
  }

  async function handleLogout() {
    const token = localStorage.getItem("hirex_token");

    try {
      if (token) {
        await fetch("http://127.0.0.1:8000/api/logout", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      // Clear the local session even if the server is unavailable.
    }

    localStorage.removeItem("hirex_token");
    setLoggedInRole(null);
  }

  if (checkingSession) {
    return <div>Checking your HireX-AI session...</div>;
  }

  if (!loggedInRole) {
    return <AuthPage onLogin={handleLogin} />;
  }

  return (
    <Dashboard
      initialRole={loggedInRole}
      onLogout={handleLogout}
    />
  );
}

export default App;
