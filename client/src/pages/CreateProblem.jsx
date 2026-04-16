import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import API from "../api";
import Navbar from "../components/Navbar";

function CreateProblem() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [problems, setProblems] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimit, setTimeLimit] = useState(2000);
  const [memoryLimit, setMemoryLimit] = useState(256);
  const [sampleTestcases, setSampleTestcases] = useState([{ input: "", output: "" }]);
  const [hiddenTestcases, setHiddenTestcases] = useState([{ input: "", output: "" }]);

  const role = useMemo(() => {
    if (!token) {
      return null;
    }

    try {
      return jwtDecode(token).role;
    } catch {
      return null;
    }
  }, [token]);

  useEffect(() => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    if (role !== "ADMIN") {
      alert("Access denied");
      navigate("/");
    }
  }, [navigate, role, token]);

  useEffect(() => {
    if (token && role === "ADMIN") {
      fetchProblems();
    }
  }, [token, role]);

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/admin/login");
  };

  const fetchProblems = async () => {
    try {
      const res = await API.get("/problems");
      setProblems(res.data);
    } catch (err) {
      console.log(err.response?.data || err.message);
    }
  };

  const addSample = () => setSampleTestcases([...sampleTestcases, { input: "", output: "" }]);
  const addHidden = () => setHiddenTestcases([...hiddenTestcases, { input: "", output: "" }]);
  const removeSample = (index) => setSampleTestcases(sampleTestcases.filter((_, currentIndex) => currentIndex !== index));
  const removeHidden = (index) => setHiddenTestcases(hiddenTestcases.filter((_, currentIndex) => currentIndex !== index));

  const updateSample = (index, field, value) => {
    const updated = [...sampleTestcases];
    updated[index][field] = value;
    setSampleTestcases(updated);
  };

  const updateHidden = (index, field, value) => {
    const updated = [...hiddenTestcases];
    updated[index][field] = value;
    setHiddenTestcases(updated);
  };

  const create = async () => {
    try {
      await API.post("/problems/create", {
        title,
        description,
        timeLimit,
        memoryLimit,
        sampleTestcases,
        hiddenTestcases,
      });

      alert("Problem created!");
      fetchProblems();
      navigate("/");
    } catch (err) {
      console.log(err.response?.data);
      alert("Error creating problem");
    }
  };

  const deleteProblem = async (problemId) => {
    if (!window.confirm("Delete this problem?")) {
      return;
    }

    try {
      await API.delete(`/problems/${problemId}`);
      setProblems((currentProblems) => currentProblems.filter((problem) => problem.id !== problemId));
    } catch (err) {
      console.log(err.response?.data || err.message);
      alert("Error deleting problem");
    }
  };

  const deleteTestcase = async (problemId, testcaseType, testcaseIndex) => {
    if (!window.confirm("Delete this testcase?")) {
      return;
    }

    try {
      const res = await API.delete(`/problems/${problemId}/testcases/${testcaseType}/${testcaseIndex}`);
      setProblems((currentProblems) =>
        currentProblems.map((problem) => (problem.id === problemId ? res.data : problem))
      );
    } catch (err) {
      console.log(err.response?.data || err.message);
      alert("Error deleting testcase");
    }
  };

  return (
    <div className="page-shell">
      <Navbar token={token} role={role} onLogout={logout} showCreate title="Code Checker Admin" subtitle="Build structured coding problems without touching backend flow." />

      <main className="page-content form-page">
        <section className="panel form-panel">
          <div className="section-header">
            <div>
              <span className="eyebrow">Problem builder</span>
              <h1>Create a new coding problem</h1>
            </div>
            <p className="section-copy">All fields still submit to the same existing endpoint. This is a frontend usability pass only.</p>
          </div>

          <div className="form-grid">
            <div className="field-stack">
              <label className="field-label" htmlFor="problem-title">Title</label>
              <input id="problem-title" className="text-input" placeholder="Two Sum" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>

            <div className="field-stack">
              <label className="field-label" htmlFor="time-limit">Time limit (ms)</label>
              <input id="time-limit" className="text-input" type="number" value={timeLimit} onChange={(e) => setTimeLimit(e.target.value)} />
            </div>

            <div className="field-stack">
              <label className="field-label" htmlFor="memory-limit">Memory limit (MB)</label>
              <input id="memory-limit" className="text-input" type="number" value={memoryLimit} onChange={(e) => setMemoryLimit(e.target.value)} />
            </div>
          </div>

          <div className="field-stack">
            <label className="field-label" htmlFor="problem-description">Description</label>
            <textarea id="problem-description" className="text-area" placeholder="Describe the problem, input format, constraints, and expected output..." value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div className="testcase-layout">
            <section className="testcase-panel">
              <div className="testcase-header">
                <div>
                  <span className="eyebrow">Visible</span>
                  <h2>Sample testcases</h2>
                </div>
                <button type="button" className="button button--ghost" onClick={addSample}>Add sample</button>
              </div>

              {sampleTestcases.map((tc, index) => (
                <div key={`sample-${index}`} className="testcase-card">
                  <div className="testcase-card__header">
                    <strong>Sample {index + 1}</strong>
                    {sampleTestcases.length > 1 && (
                      <button type="button" className="button button--danger button--small" onClick={() => removeSample(index)}>Remove</button>
                    )}
                  </div>
                  <textarea className="text-area text-area--compact" placeholder="Input" value={tc.input} onChange={(e) => updateSample(index, "input", e.target.value)} />
                  <textarea className="text-area text-area--compact" placeholder="Output" value={tc.output} onChange={(e) => updateSample(index, "output", e.target.value)} />
                </div>
              ))}
            </section>

            <section className="testcase-panel">
              <div className="testcase-header">
                <div>
                  <span className="eyebrow">Hidden</span>
                  <h2>Judge testcases</h2>
                </div>
                <button type="button" className="button button--ghost" onClick={addHidden}>Add hidden</button>
              </div>

              {hiddenTestcases.map((tc, index) => (
                <div key={`hidden-${index}`} className="testcase-card">
                  <div className="testcase-card__header">
                    <strong>Hidden {index + 1}</strong>
                    {hiddenTestcases.length > 1 && (
                      <button type="button" className="button button--danger button--small" onClick={() => removeHidden(index)}>Remove</button>
                    )}
                  </div>
                  <textarea className="text-area text-area--compact" placeholder="Input" value={tc.input} onChange={(e) => updateHidden(index, "input", e.target.value)} />
                  <textarea className="text-area text-area--compact" placeholder="Output" value={tc.output} onChange={(e) => updateHidden(index, "output", e.target.value)} />
                </div>
              ))}
            </section>
          </div>

          <div className="button-row">
            <button type="button" className="button button--primary" onClick={create}>Create Problem</button>
          </div>
        </section>

        <section className="panel form-panel">
          <div className="section-header">
            <div>
              <span className="eyebrow">Admin controls</span>
              <h2>Manage existing problems</h2>
            </div>
            <p className="section-copy">Delete full problems or remove individual sample and hidden testcases.</p>
          </div>

          <div className="history-list">
            {problems.map((problem) => (
              <article key={problem.id} className="testcase-card">
                <div className="testcase-card__header">
                  <div>
                    <strong>{problem.title}</strong>
                    <div className="empty-inline">Created by {problem.createdBy || "admin"}</div>
                  </div>
                  <button
                    type="button"
                    className="button button--danger button--small"
                    onClick={() => deleteProblem(problem.id)}
                  >
                    Delete problem
                  </button>
                </div>

                <div className="testcase-layout">
                  <section className="testcase-panel">
                    <div className="testcase-header">
                      <h3>Sample testcases</h3>
                    </div>
                    {(problem.sampleTestcases || []).map((tc, index) => (
                      <div key={`existing-sample-${problem.id}-${index}`} className="testcase-card">
                        <div className="testcase-card__header">
                          <strong>Sample {index + 1}</strong>
                          <button
                            type="button"
                            className="button button--danger button--small"
                            onClick={() => deleteTestcase(problem.id, "sample", index)}
                          >
                            Delete
                          </button>
                        </div>
                        <textarea className="text-area text-area--compact" value={tc.input} readOnly />
                        <textarea className="text-area text-area--compact" value={tc.output} readOnly />
                      </div>
                    ))}
                    {(problem.sampleTestcases || []).length === 0 && <div className="empty-inline">No sample testcases.</div>}
                  </section>

                  <section className="testcase-panel">
                    <div className="testcase-header">
                      <h3>Hidden testcases</h3>
                    </div>
                    {(problem.hiddenTestcases || []).map((tc, index) => (
                      <div key={`existing-hidden-${problem.id}-${index}`} className="testcase-card">
                        <div className="testcase-card__header">
                          <strong>Hidden {index + 1}</strong>
                          <button
                            type="button"
                            className="button button--danger button--small"
                            onClick={() => deleteTestcase(problem.id, "hidden", index)}
                          >
                            Delete
                          </button>
                        </div>
                        <textarea className="text-area text-area--compact" value={tc.input} readOnly />
                        <textarea className="text-area text-area--compact" value={tc.output} readOnly />
                      </div>
                    ))}
                    {(problem.hiddenTestcases || []).length === 0 && <div className="empty-inline">No hidden testcases.</div>}
                  </section>
                </div>
              </article>
            ))}

            {problems.length === 0 && <div className="empty-inline">No problems available.</div>}
          </div>
        </section>
      </main>
    </div>
  );
}

export default CreateProblem;
