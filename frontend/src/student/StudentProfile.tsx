
import { useEffect, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import "./StudentProfile.css";

const API_URL = "http://127.0.0.1:8000";

interface Profile {
  phone: string;
  date_of_birth: string;
  gender: string;
  education: string;
  college: string;
  course: string;
  graduation_year: string;
  skills: string;
  address: string;
  profile_summary: string;
}

const emptyProfile: Profile = {
  phone: "",
  date_of_birth: "",
  gender: "",
  education: "",
  college: "",
  course: "",
  graduation_year: "",
  skills: "",
  address: "",
  profile_summary: "",
};

function StudentProfile() {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    loadProfile();
  }, []);

  async function loadProfile() {
    const token = localStorage.getItem("hirex_token");

    if (!token) {
      setError("Please log in to access your profile.");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/student/profile`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load your profile."
        );
      }

      if (data.profile) {
        const saved = data.profile;

        setProfile({
          phone: String(saved.phone ?? ""),
          date_of_birth: saved.date_of_birth
            ? String(saved.date_of_birth).slice(0, 10)
            : "",
          gender: String(saved.gender ?? ""),
          education: String(saved.education ?? ""),
          college: String(saved.college ?? ""),
          course: String(saved.course ?? ""),
          graduation_year:
            saved.graduation_year != null
              ? String(saved.graduation_year)
              : "",
          skills: String(saved.skills ?? ""),
          address: String(saved.address ?? ""),
          profile_summary: String(saved.profile_summary ?? ""),
        });
      }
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

  function handleChange(
    event: ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) {
    const { name, value } = event.target;

    setProfile((previous) => ({
      ...previous,
      [name]: value,
    }));

    setMessage("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setSaving(true);
    setMessage("");
    setError("");

    const token = localStorage.getItem("hirex_token");

    if (!token) {
      setError("Please log in again.");
      setSaving(false);
      return;
    }

    const payload = {
      ...profile,
      graduation_year: profile.graduation_year.trim()
        ? Number(profile.graduation_year)
        : null,
      date_of_birth: profile.date_of_birth || null,
    };

    try {
      const response = await fetch(
        `${API_URL}/api/student/profile`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        const detail = data.detail;

        throw new Error(
          Array.isArray(detail)
            ? detail
                .map((item: { msg: string }) => item.msg)
                .join(", ")
            : detail || "Unable to save profile."
        );
      }

      setMessage("Your profile has been saved successfully!");

      await loadProfile();

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  // Safely count completed fields.
  const completedFields = Object.values(profile).filter(
    (value) => String(value ?? "").trim() !== ""
  ).length;

  const completion = Math.round(
    (completedFields / 10) * 100
  );

  if (loading) {
    return (
      <div className="profile-loading">
        Loading your profile...
      </div>
    );
  }

  return (
    <div className="student-profile-page">

      <div className="profile-heading">
        <div>
          <span className="profile-eyebrow">
            STUDENT PORTAL
          </span>

          <h1>My Profile</h1>

          <p>
            Build your professional identity and showcase your potential.
          </p>
        </div>

        <div className="profile-avatar">
          <span>H</span>
        </div>
      </div>

      <div className="completion-card">
        <div className="completion-top">
          <div>
            <h3>Profile completion</h3>
            <p>
              Complete your information to improve your career opportunities.
            </p>
          </div>

          <strong>{completion}%</strong>
        </div>

        <div className="progress-track">
          <div
            className="progress-fill"
            style={{ width: `${completion}%` }}
          />
        </div>

        <span className="completion-caption">
          {completedFields} of 10 profile fields completed
        </span>
      </div>

      {message && (
        <div className="profile-success">
          {message}
        </div>
      )}

      {error && (
        <div className="profile-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>

        {/* Personal information */}
        <section className="profile-card">

          <div className="section-heading">
            <span className="section-icon">01</span>

            <div>
              <h2>Personal Information</h2>
              <p>Tell us a little about yourself.</p>
            </div>
          </div>

          <div className="profile-grid">

            <label className="profile-field">
              Phone Number

              <input
                name="phone"
                value={profile.phone}
                onChange={handleChange}
                placeholder="Enter phone number"
              />
            </label>

            <label className="profile-field">
              Date of Birth

              <input
                type="date"
                name="date_of_birth"
                value={profile.date_of_birth}
                onChange={handleChange}
              />
            </label>

            <label className="profile-field">
              Gender

              <select
                name="gender"
                value={profile.gender}
                onChange={handleChange}
              >
                <option value="">Select gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
                <option value="Prefer not to say">
                  Prefer not to say
                </option>
              </select>
            </label>

            <label className="profile-field full-width">
              Address

              <textarea
                name="address"
                value={profile.address}
                onChange={handleChange}
                placeholder="Enter your address"
                rows={2}
              />
            </label>

          </div>
        </section>

        {/* Education */}
        <section className="profile-card">

          <div className="section-heading">
            <span className="section-icon">02</span>

            <div>
              <h2>Education</h2>
              <p>Showcase your academic background.</p>
            </div>
          </div>

          <div className="profile-grid">

            <label className="profile-field">
              Highest Education

              <input
                name="education"
                value={profile.education}
                onChange={handleChange}
                placeholder="e.g. Undergraduate"
              />
            </label>

            <label className="profile-field">
              College / University

              <input
                name="college"
                value={profile.college}
                onChange={handleChange}
                placeholder="Enter college name"
              />
            </label>

            <label className="profile-field">
              Course

              <input
                name="course"
                value={profile.course}
                onChange={handleChange}
                placeholder="e.g. B.Tech Computer Science"
              />
            </label>

            <label className="profile-field">
              Graduation Year

              <input
                type="number"
                min="1950"
                max="2100"
                name="graduation_year"
                value={profile.graduation_year}
                onChange={handleChange}
                placeholder="e.g. 2027"
              />
            </label>

          </div>
        </section>

        {/* Skills and summary */}
        <section className="profile-card">

          <div className="section-heading">
            <span className="section-icon">03</span>

            <div>
              <h2>Skills & About Me</h2>
              <p>Help employers understand your strengths.</p>
            </div>
          </div>

          <div className="profile-grid">

            <label className="profile-field full-width">
              Skills

              <textarea
                name="skills"
                value={profile.skills}
                onChange={handleChange}
                placeholder="e.g. Python, Java, React, SQL..."
                rows={3}
              />

              <small>
                Separate your skills with commas.
              </small>
            </label>

            <label className="profile-field full-width">
              Professional Summary

              <textarea
                name="profile_summary"
                value={profile.profile_summary}
                onChange={handleChange}
                placeholder="Write a short introduction about your education, strengths and career goals..."
                rows={5}
              />
            </label>

          </div>
        </section>

        {/* Actions */}
        <div className="profile-actions">

          <button
            type="button"
            className="profile-reset"
            onClick={() => {
              setProfile(emptyProfile);
              setMessage("");
              setError("");
            }}
          >
            Clear Form
          </button>

          <button
            type="submit"
            className="profile-save"
            disabled={saving}
          >
            {saving ? "Saving..." : "Save My Profile"}
          </button>

        </div>

      </form>
    </div>
  );
}

export default StudentProfile;
