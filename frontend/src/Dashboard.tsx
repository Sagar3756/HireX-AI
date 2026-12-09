import { useState } from "react";
import type { FormEvent } from "react";
import "./Dashboard.css";
import StudentProfile from "./student/StudentProfile";
import ResumeManagement from "./student/ResumeManagement";
import JobOpportunities from "./student/JobOpportunities";

type DashboardProps = {
  initialRole: "Student" | "Company" | "Admin";
  onLogout: () => void;
};

function Dashboard({ initialRole, onLogout }: DashboardProps) {
  const role = initialRole;

const [activePage, setActivePage] = useState<
  "dashboard" | "profile" | "resume" | "jobs"
>("dashboard");

  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [companyName, setCompanyName] = useState("");
  const [companyUsername, setCompanyUsername] = useState("");
  const [companyEmail, setCompanyEmail] = useState("");
  const [companyPassword, setCompanyPassword] = useState("");
  const [companyMessage, setCompanyMessage] = useState("");
  const [creatingCompany, setCreatingCompany] = useState(false);

  async function createCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setCreatingCompany(true);
    setCompanyMessage("");

    try {
      const token = localStorage.getItem("hirex_token");

      const response = await fetch(
        "http://127.0.0.1:8000/api/admin/users",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            full_name: companyName,
            username: companyUsername,
            email: companyEmail,
            role: "Company",
            password: companyPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const errorMessage = Array.isArray(data.detail)
          ? data.detail.map((item: { msg: string }) => item.msg).join(", ")
          : typeof data.detail === "string"
            ? data.detail
            : "Company account creation failed.";

        throw new Error(errorMessage);
      }

      setCompanyMessage("Company account created successfully!");
      setCompanyName("");
      setCompanyUsername("");
      setCompanyEmail("");
      setCompanyPassword("");
    } catch (error) {
      setCompanyMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong."
      );
    } finally {
      setCreatingCompany(false);
    }
  }

  const studentStats = [
    { title: "Profile Completion", value: "85%" },
    { title: "Jobs Applied", value: "12" },
    { title: "Recommended Jobs", value: "08" },
    { title: "Assessments", value: "05" },
  ];

  const companyStats = [
    { title: "Active Jobs", value: "12" },
    { title: "Applications", value: "156" },
    { title: "Shortlisted", value: "28" },
    { title: "Interviews", value: "14" },
  ];

  const adminStats = [
    { title: "Total Students", value: "1,250" },
    { title: "Companies", value: "85" },
    { title: "Active Jobs", value: "240" },
    { title: "Applications", value: "3,450" },
  ];

  const stats =
    role === "Student"
      ? studentStats
      : role === "Company"
        ? companyStats
        : adminStats;

  const studentJobs = [
    {
      title: "Python Developer",
      company: "Tech Solutions",
      skills: "Python, SQL, FastAPI",
      match: "92%",
    },
    {
      title: "Frontend Developer",
      company: "Creative Labs",
      skills: "React, JavaScript, CSS",
      match: "87%",
    },
    {
      title: "Data Analyst",
      company: "DataWorks",
      skills: "Python, Excel, SQL",
      match: "81%",
    },
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <h2 className="logo">
          HireX<span>-AI</span>
        </h2>

        <p className="menu-title">MAIN MENU</p>

        <button
          className={`menu-item ${
            activePage === "dashboard" ? "active" : ""
          }`}
          onClick={() => setActivePage("dashboard")}
        >
          ▦ Dashboard
        </button>

        {role === "Student" && (
          <button
            className={`menu-item ${
              activePage === "profile" ? "active" : ""
            }`}
            onClick={() => setActivePage("profile")}
          >
            👤 My Profile
          </button>
        )}

        {role === "Student" && (
          <button
            className={`menu-item ${
              activePage === "resume" ? "active" : ""
            }`}
            onClick={() => setActivePage("resume")}
          >
            📄 Resume Management
          </button>
        )}

        {role === "Student" && (
            <button
              className={`menu-item ${
                activePage === "jobs" ? "active" : ""
              }`}
              onClick={() => setActivePage("jobs")}
            >
              💼 Job Opportunities
            </button>
          )}

        <button className="menu-item">
          🎯 Skill Assessment
        </button>

        <button className="menu-item">
          📊 AI Analysis
        </button>

        <button className="menu-item">
          ⚙ Settings
        </button>

        <div className="sidebar-bottom">
          <p>HireX-AI Platform</p>
          <small>AI-powered recruitment</small>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h2>
              {role === "Student" && activePage === "profile"
  ? "My Profile"
  : role === "Student" && activePage === "resume"
    ? "Resume Management"
    : role === "Student" && activePage === "jobs"
      ? "Job Opportunities"
      : "Dashboard"}
            </h2>
            <p>Welcome to HireX-AI recruitment platform</p>
          </div>

          <div className="top-actions">
            <div className="avatar">H</div>

            <button
              className="logout-button"
              onClick={onLogout}
            >
              Logout
            </button>
          </div>
        </header>

        {role === "Student" && activePage === "profile" ? (
  <StudentProfile />
) : role === "Student" && activePage === "resume" ? (
  <ResumeManagement />
) : role === "Student" && activePage === "jobs" ? (
  <JobOpportunities />
) : (
  <>
            <section className="welcome">
              <div>
                <p className="tagline">
                  AI-POWERED RECRUITMENT
                </p>

                <h1>
                  Welcome to <span>HireX-AI</span>
                </h1>

                <p>
                  Discover opportunities, verify your skills and
                  build your professional future with AI.
                </p>
              </div>

              <div className="welcome-icon">✦</div>
            </section>

            <section className="stats-grid">
              {stats.map((item) => (
                <div className="stat-card" key={item.title}>
                  <p>{item.title}</p>
                  <h2>{item.value}</h2>
                  <span>Platform overview</span>
                </div>
              ))}
            </section>

            {role === "Student" && (
              <>
                <section className="section">
                  <div className="section-heading">
                    <div>
                      <h2>Recommended Jobs</h2>
                      <p>Opportunities based on your skills</p>
                    </div>

                    <button className="outline-button">
                      View All
                    </button>
                  </div>

                  <div className="jobs-grid">
                    {studentJobs.map((job) => (
                      <div className="job-card" key={job.title}>
                        <div className="job-top">
                          <div className="job-icon">💼</div>
                          <span className="match">
                            {job.match} Match
                          </span>
                        </div>

                        <h3>{job.title}</h3>
                        <p>{job.company}</p>

                        <div className="job-skills">
                          {job.skills}
                        </div>

                        <button
                          className="primary-button"
                          onClick={() =>
                            alert(
                              "Connect the application feature to the backend next."
                            )
                          }
                        >
                          Apply Now
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="section">
                  <h2>AI Skill Analysis</h2>

                  <p className="muted">
                    Example skill progress display
                  </p>

                  <div className="skill-card">
                    <SkillBar
                      name="Python Programming"
                      progress={85}
                    />
                    <SkillBar
                      name="Communication"
                      progress={75}
                    />
                    <SkillBar
                      name="React Development"
                      progress={65}
                    />
                    <SkillBar
                      name="SQL Database"
                      progress={80}
                    />
                  </div>
                </section>
              </>
            )}

            {role === "Company" && (
              <section className="section">
                <div className="section-heading">
                  <div>
                    <h2>Company Recruitment</h2>
                    <p>Manage your recruitment activities</p>
                  </div>

                  <button
                    className="primary-button"
                    onClick={() =>
                      alert("Job creation form will be added next.")
                    }
                  >
                    + Post a Job
                  </button>
                </div>

                <div className="info-card">
                  <h3>Candidate Management</h3>
                  <p>
                    Review candidate applications and their skill
                    profiles.
                  </p>
                  <button className="outline-button">
                    View Candidates
                  </button>
                </div>

                <div className="info-card">
                  <h3>Recruitment Analytics</h3>
                  <p>
                    Monitor applications, shortlisting and interview
                    progress.
                  </p>
                  <button className="outline-button">
                    View Analytics
                  </button>
                </div>
              </section>
            )}

            {role === "Admin" && (
              <section className="section">
                <h2>Administration Panel</h2>

                <p className="muted">
                  Manage the HireX-AI platform.
                </p>

                <div className="admin-grid">
                  <div className="info-card">
                    <h3>Student Management</h3>
                    <p>Manage student accounts and profiles.</p>
                  </div>

                  <div className="info-card">
                    <h3>Company Management</h3>
                    <p>Create and manage company accounts.</p>

                    <button
                      className="primary-button"
                      onClick={() =>
                        setShowCompanyForm(!showCompanyForm)
                      }
                    >
                      {showCompanyForm
                        ? "Close Form"
                        : "+ Create Company"}
                    </button>

                    {showCompanyForm && (
                      <form onSubmit={createCompany}>
                        <p>Enter company account details:</p>

                        <input
                          type="text"
                          placeholder="Company Name"
                          value={companyName}
                          onChange={(e) =>
                            setCompanyName(e.target.value)
                          }
                          required
                        />

                        <input
                          type="text"
                          placeholder="Company Username"
                          value={companyUsername}
                          onChange={(e) =>
                            setCompanyUsername(e.target.value)
                          }
                          required
                        />

                        <input
                          type="email"
                          placeholder="Company Email"
                          value={companyEmail}
                          onChange={(e) =>
                            setCompanyEmail(e.target.value)
                          }
                          required
                        />

                        <input
                          type="password"
                          placeholder="Permanent Password (minimum 12 characters)"
                          value={companyPassword}
                          onChange={(e) =>
                            setCompanyPassword(e.target.value)
                          }
                          minLength={12}
                          required
                        />

                        <button
                          type="submit"
                          className="primary-button"
                          disabled={creatingCompany}
                        >
                          {creatingCompany
                            ? "Creating..."
                            : "Create Account"}
                        </button>

                        {companyMessage && (
                          <p>{companyMessage}</p>
                        )}
                      </form>
                    )}
                  </div>

                  <div className="info-card">
                    <h3>Job Management</h3>
                    <p>Review and manage job postings.</p>
                  </div>

                  <div className="info-card">
                    <h3>System Monitoring</h3>
                    <p>View platform activity and reports.</p>
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        <footer>
          © 2026 HireX-AI | AI-Powered Recruitment and Skill Verification
        </footer>
      </main>
    </div>
  );
}

function SkillBar({
  name,
  progress,
}: {
  name: string;
  progress: number;
}) {
  return (
    <div className="skill-row">
      <div className="skill-label">
        <span>{name}</span>
        <strong>{progress}%</strong>
      </div>

      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default Dashboard;
