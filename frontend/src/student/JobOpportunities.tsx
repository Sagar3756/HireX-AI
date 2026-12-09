
import { useEffect, useState } from "react";
import "./JobOpportunities.css";

const API = "http://127.0.0.1:8000";

type Job = {
  id: number;
  title: string;
  company_name: string;
  location: string;
  job_type: string;
  experience: string;
  salary?: string | null;
  skills: string;
  description: string;
  requirements?: string | null;
  match_score?: number;
  matched_skills?: string[];
  missing_skills?: string[];
};

type MatchResult = {
  job_id: number;
  job_title: string;
  match_score: number;
  matched_skills: string[];
  missing_skills: string[];
  skill_score: number;
  education_score: number;
  experience_score: number;
  preference_score: number;
};

function JobOpportunities() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [keyword, setKeyword] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("");

  const [matches, setMatches] = useState<
    Record<number, MatchResult>
  >({});

  const [loading, setLoading] = useState(true);
  const [matchingJob, setMatchingJob] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Automatically load personalized recommendations.
  async function loadJobs() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("hirex_token");

      if (!token) {
        throw new Error("Please log in again to view job recommendations.");
      }

      const response = await fetch(
        `${API}/api/jobs/recommendations`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load job recommendations."
        );
      }

      const recommendations: Job[] = data.recommendations || [];

      setJobs(recommendations);
      setMatches({});

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  // Search jobs using the selected filters.
  async function searchJobs() {
    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("hirex_token");

      if (!token) {
        throw new Error("Please log in again to search jobs.");
      }

      const params = new URLSearchParams({
        keyword,
        location,
        job_type: jobType,
      });

      const response = await fetch(
        `${API}/api/jobs/search?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to search jobs."
        );
      }

      setJobs(data.jobs || []);
      setMatches({});

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  // Calculate detailed match for an individual job.
  async function calculateMatch(jobId: number) {
    setMatchingJob(jobId);
    setError("");

    try {
      const token = localStorage.getItem("hirex_token");

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${API}/api/jobs/${jobId}/match`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to calculate job match."
        );
      }

      setMatches((previous) => ({
        ...previous,
        [jobId]: data.match,
      }));

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setMatchingJob(null);
    }
  }

  // Load recommendations when the page opens.
  useEffect(() => {
    loadJobs();
  }, []);

  return (
    <div className="jobs-page">

      {/* Heading */}
      <div className="jobs-heading">
        <div>
          <h1>Job Opportunities</h1>
          <p>
            Discover opportunities recommended for your skills
            and qualifications.
          </p>
        </div>

        <div className="jobs-count">
          {jobs.length} Jobs Found
        </div>
      </div>

      {/* Search filters */}
      <div className="job-search-panel">

        <input
          type="text"
          placeholder="Search job title, company or skill"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />

        <input
          type="text"
          placeholder="Enter location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
        />

        <select
          value={jobType}
          onChange={(e) => setJobType(e.target.value)}
        >
          <option value="">All Job Types</option>
          <option value="Full-time">Full-time</option>
          <option value="Part-time">Part-time</option>
          <option value="Internship">Internship</option>
          <option value="Remote">Remote</option>
        </select>

        <button onClick={searchJobs}>
          Search Jobs
        </button>

      </div>

      {/* Error message */}
      {error && (
        <div className="jobs-error">
          {error}
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <p className="jobs-message">
          Finding jobs matching your profile...
        </p>

      ) : jobs.length === 0 ? (

        <div className="jobs-message">
          <h3>No jobs found</h3>
          <p>
            Try different search filters or check again later.
          </p>

          <button
            className="match-button"
            onClick={loadJobs}
          >
            View Recommended Jobs
          </button>
        </div>

      ) : (

        /* Job cards */
        <div className="jobs-list">

          {jobs.map((job) => {
            const match = matches[job.id];

            return (
              <article className="job-card" key={job.id}>

                <div className="job-card-header">

                  <div>
                    <h2>{job.title}</h2>

                    <p className="job-company">
                      {job.company_name}
                    </p>
                  </div>

                  <span className="job-type">
                    {job.job_type}
                  </span>

                </div>

                <div className="job-meta">
                  <span>📍 {job.location}</span>
                  <span>💼 {job.experience}</span>

                  {job.salary && (
                    <span>💰 {job.salary}</span>
                  )}
                </div>

                {/* Automatic match score */}
                {typeof job.match_score === "number" && (
                  <div className="automatic-match">

                    <span className="automatic-match-label">
                      ✨ AI Profile Match
                    </span>

                    <strong>
                      {job.match_score}%
                    </strong>

                    <p>
                      Matched skills:{" "}
                      {job.matched_skills?.length
                        ? job.matched_skills.join(", ")
                        : "No matching skills yet"}
                    </p>

                  </div>
                )}

                <p className="job-description">
                  {job.description}
                </p>

                <div className="job-skills">
                  <strong>Required Skills</strong>
                  <p>{job.skills}</p>
                </div>

                {job.requirements && (
                  <div className="job-requirements">
                    <strong>Requirements</strong>
                    <p>{job.requirements}</p>
                  </div>
                )}

                {/* Detailed match button */}
                <button
                  className="match-button"
                  onClick={() => calculateMatch(job.id)}
                  disabled={matchingJob === job.id}
                >
                  {matchingJob === job.id
                    ? "Calculating..."
                    : "Check My Match"}
                </button>

                {/* Detailed match results */}
                {match && (
                  <div className="match-result">

                    <h3>Your Job Match Details</h3>

                    <div className="match-score">
                      {match.match_score} / 65
                    </div>

                    <p>
                      Initial rule-based score out of 65 available points.
                    </p>

                    <div className="match-breakdown">
                      <span>
                        Skills: {match.skill_score}/40
                      </span>

                      <span>
                        Education: {match.education_score}/25
                      </span>

                      <span>
                        Experience: Not yet evaluated
                      </span>

                      <span>
                        Preferences: Not yet evaluated
                      </span>
                    </div>

                    <div className="match-skills">
                      <strong>Matched Skills</strong>

                      <p>
                        {match.matched_skills.length
                          ? match.matched_skills.join(", ")
                          : "No matching skills found yet."}
                      </p>
                    </div>

                    <div className="missing-skills">
                      <strong>Skills to Improve</strong>

                      <p>
                        {match.missing_skills.length
                          ? match.missing_skills.join(", ")
                          : "No missing required skills."}
                      </p>
                    </div>

                    <small>
                      This is an initial rule-based estimate,
                      not a hiring decision or a guarantee of eligibility.
                    </small>

                  </div>
                )}

              </article>
            );
          })}

        </div>
      )}

    </div>
  );
}

export default JobOpportunities;
