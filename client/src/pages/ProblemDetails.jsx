import { useEffect, useMemo, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useNavigate, useParams } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import API from "../api";
import EditorComponent from "../components/EditorComponent";
import Navbar from "../components/Navbar";

const pendingStatuses = new Set(["Queued", "Processing"]);

function ProblemDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const [problem, setProblem] = useState(null);
  const [code, setCode] = useState("");
  const [language, setLanguage] = useState("python");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [aiExplanation, setAiExplanation] = useState("");
  const [loadingAI, setLoadingAI] = useState(false);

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
    API.get(`/problems/${id}`).then((res) => setProblem(res.data));
    fetchHistory();
  }, [id]);

  useEffect(() => {
    if (!result?.id || !pendingStatuses.has(result.status)) {
      return undefined;
    }

    const interval = setInterval(async () => {
      const res = await API.get(`/submissions/status/${result.id}`);
      setResult(res.data);

      if (!pendingStatuses.has(res.data.status)) {
        fetchHistory();
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [result?.id, result?.status]);

  const fetchHistory = () => {
    API.get(`/submissions/${id}`).then((res) => setHistory(res.data));
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const submitCode = async () => {
    const res = await API.post("/submissions/submit", {
      problemId: id,
      code,
      language,
    });

    setResult(res.data);
    setAiExplanation("");
    fetchHistory();
  };

  const explainWithAI = async () => {
    setLoadingAI(true);

    const res = await API.post("/ai/explain", {
      code,
      language,
      status: result.status,
      error: result.compilationError || result.processingError || "",
      expectedOutput: result.results?.[0]?.expectedOutput || "",
      userOutput: result.results?.[0]?.userOutput || "",
    });

    setAiExplanation(res.data.explanation);
    setLoadingAI(false);
  };

  if (!problem) {
    return (
      <div className="page-shell">
        <main className="page-content">
          <div className="panel loading-panel">Loading problem...</div>
        </main>
      </div>
    );
  }

  return (
    <div className="page-shell workspace-page">
      <Navbar token={token} role={role} onLogout={logout} showCreate subtitle="Read the prompt, code, submit, and inspect verdicts." />

      <main className="page-content workspace-layout">
        <section className="panel statement-panel">
          <div className="section-header">
            <div>
              <span className="eyebrow">Problem statement</span>
              <h1>{problem.title}</h1>
            </div>
            <div className="pill-row">
              <span className="pill">Time {problem.timeLimit || "--"} ms</span>
              <span className="pill">Memory {problem.memoryLimit || "--"} MB</span>
            </div>
          </div>

          <p className="statement-copy">{problem.description}</p>

          <div>
            <h2>Sample testcases</h2>
            <div className="samples-grid">
              {problem.sampleTestcases?.map((sample, index) => (
                <article key={index} className="sample-card">
                  <div className="sample-card__title">Sample {index + 1}</div>
                  <div>
                    <span className="sample-label">Input</span>
                    <pre>{sample.input}</pre>
                  </div>
                  <div>
                    <span className="sample-label">Output</span>
                    <pre>{sample.output}</pre>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="panel editor-panel">
          <div className="editor-toolbar">
            <div>
              <span className="eyebrow">Coding workspace</span>
              <h2>Write and test your solution</h2>
            </div>
            <div className="toolbar-actions">
              <select value={language} onChange={(e) => setLanguage(e.target.value)} className="select-input">
                <option value="python">python</option>
                <option value="cpp">cpp</option>
                <option value="java">java</option>
              </select>
              <button type="button" className="button button--primary" onClick={submitCode}>Submit</button>
            </div>
          </div>

          <EditorComponent code={code} setCode={setCode} language={language} />

          {result && (
            <div className="result-stack">
              <section className="result-card">
                <div className="result-card__header">
                  <h3>Verdict</h3>
                  <span className={`status-badge ${result.status === "Accepted" ? "status-badge--success" : result.status === "Compilation Error" || result.status === "System Error" ? "status-badge--danger" : "status-badge--warning"}`}>
                    {result.status}
                  </span>
                </div>

                {pendingStatuses.has(result.status) ? (
                  <p className="meta-line">Your submission is in the judging queue. The result will update automatically.</p>
                ) : result.status === "Compilation Error" ? (
                  <pre className="code-block code-block--danger">{result.compilationError}</pre>
                ) : result.status === "System Error" ? (
                  <pre className="code-block code-block--danger">{result.processingError || "Submission processing failed."}</pre>
                ) : (
                  <p className="meta-line">Execution time: {result.executionTime} ms</p>
                )}

                <div className="result-list">
                  {result.results?.map((item) => (
                    <article key={item.testcaseNumber} className="test-result-card">
                      <div className="test-result-card__header">
                        <strong>Testcase {item.testcaseNumber}</strong>
                        <span className={item.status === "Passed" ? "pass-label" : "fail-label"}>{item.status}</span>
                      </div>

                      {item.expectedOutput && (
                        <div className="split-output">
                          <div>
                            <span className="sample-label">Expected output</span>
                            <pre>{item.expectedOutput}</pre>
                          </div>
                          <div>
                            <span className="sample-label">Your output</span>
                            <pre>{item.userOutput}</pre>
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>

                {result.status !== "Accepted" && !pendingStatuses.has(result.status) && (
                  <button type="button" onClick={explainWithAI} className="button button--ghost">
                    {loadingAI ? "Generating explanation..." : "Explain with AI"}
                  </button>
                )}
              </section>

              {aiExplanation && (
                <section className="result-card">
                  <h3>AI Explanation</h3>
                  <div className="markdown-body">
                    <ReactMarkdown>{aiExplanation}</ReactMarkdown>
                  </div>
                </section>
              )}
            </div>
          )}

          <section className="history-panel">
            <div className="section-header section-header--compact">
              <div>
                <span className="eyebrow">Timeline</span>
                <h2>Submission history</h2>
              </div>
            </div>

            <div className="history-list">
              {history.map((sub) => (
                <div key={sub.id || sub._id} className="history-item">
                  <strong>{sub.status}</strong>
                  <span>{new Date(sub.createdAt).toLocaleString()}</span>
                </div>
              ))}

              {history.length === 0 && <div className="empty-inline">No submissions yet.</div>}
            </div>
          </section>
        </section>
      </main>
    </div>
  );
}

export default ProblemDetails;
