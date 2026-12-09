
import { useEffect, useRef, useState } from "react";
import "./ResumeManagement.css";

const API_URL = "http://127.0.0.1:8000";

interface Resume {
  id: number;
  original_filename: string;
  file_type: string;
  file_size: number;
  uploaded_at: string;
}

function ResumeManagement() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const token = localStorage.getItem("hirex_token");

  async function loadResumes() {
    try {
      const response = await fetch(`${API_URL}/api/student/resumes/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to load resumes.");
      }

      setResumes(data.resumes || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadResumes();
  }, []);

  function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] || null;
    setMessage("");
    setError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const extension = file.name.split(".").pop()?.toLowerCase();

    if (!["pdf", "docx"].includes(extension || "")) {
      setError("Please select a PDF or DOCX file.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be 5 MB or smaller.");
      event.target.value = "";
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  }

  async function uploadResume() {
    if (!selectedFile) {
      setError("Please select a resume first.");
      return;
    }

    if (!token) {
      setError("Please log in again.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    const formData = new FormData();
    formData.append("file", selectedFile);

    try {
      const response = await fetch(`${API_URL}/api/student/resumes/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Resume upload failed.");
      }

      setMessage("Resume uploaded successfully!");
      setSelectedFile(null);

      if (fileInput.current) {
        fileInput.current.value = "";
      }

      await loadResumes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function downloadResume(resume: Resume) {
    if (!token) {
      setError("Please log in again.");
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/student/resumes/${resume.id}/download`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!response.ok) {
        throw new Error("Unable to download resume.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = resume.original_filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    }
  }

  async function deleteResume(resume: Resume) {
    if (!window.confirm(`Delete ${resume.original_filename}?`)) {
      return;
    }

    try {
      const response = await fetch(
        `${API_URL}/api/student/resumes/${resume.id}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to delete resume.");
      }

      setMessage("Resume deleted successfully.");
      await loadResumes();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    }
  }

  function formatSize(bytes: number) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  if (loading) {
    return <div className="resume-loading">Loading resumes...</div>;
  }

  return (
    <div className="resume-page">
      <div className="resume-heading">
        <div>
          <span className="resume-eyebrow">STUDENT PORTAL</span>
          <h1>My Resumes</h1>
          <p>Manage your resumes and keep your career documents updated.</p>
        </div>
        <div className="resume-heading-icon">📄</div>
      </div>

      <div className="resume-upload-card">
        <div className="upload-icon">☁</div>
        <h2>Upload your resume</h2>
        <p>Choose your latest resume to share your qualifications with employers.</p>

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.docx"
          onChange={handleFileChange}
          className="resume-file-input"
        />

        <button
          type="button"
          className="resume-select-button"
          onClick={() => fileInput.current?.click()}
        >
          Choose Resume
        </button>

        {selectedFile && (
          <div className="selected-resume">
            <span>📎 {selectedFile.name}</span>
            <span>{formatSize(selectedFile.size)}</span>
          </div>
        )}

        <button
          type="button"
          className="resume-upload-button"
          onClick={uploadResume}
          disabled={!selectedFile || uploading}
        >
          {uploading ? "Uploading..." : "Upload Resume"}
        </button>

        <small>Supported formats: PDF and DOCX · Maximum size: 5 MB</small>
      </div>

      {message && <div className="resume-success">{message}</div>}
      {error && <div className="resume-error">{error}</div>}

      <div className="resume-list-card">
        <div className="resume-list-heading">
          <div>
            <h2>Uploaded Resumes</h2>
            <p>Your saved career documents.</p>
          </div>
          <span className="resume-count">{resumes.length} files</span>
        </div>

        {resumes.length === 0 ? (
          <div className="resume-empty">
            <div>📂</div>
            <h3>No resumes uploaded yet</h3>
            <p>Upload your first resume to get started.</p>
          </div>
        ) : (
          <div className="resume-list">
            {resumes.map((resume) => (
              <div className="resume-item" key={resume.id}>
                <div className="resume-file-icon">
                  {resume.file_type === "PDF" ? "PDF" : "DOC"}
                </div>

                <div className="resume-file-details">
                  <h3>{resume.original_filename}</h3>
                  <p>
                    {formatSize(resume.file_size)} ·{" "}
                    {new Date(resume.uploaded_at).toLocaleDateString()}
                  </p>
                </div>

                <div className="resume-actions">
                  <button
                    type="button"
                    onClick={() => downloadResume(resume)}
                    title="Download resume"
                  >
                    ↓ Download
                  </button>

                  <button
                    type="button"
                    className="resume-delete"
                    onClick={() => deleteResume(resume)}
                    title="Delete resume"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ResumeManagement;
