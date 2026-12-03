import { useState } from "react";
import { CheckCircle2, MessageCircleQuestion, Send } from "lucide-react";
import { submitQuestion } from "../api/faqApi";
import "./AskQuestion.css";

const MAX = 200;
const MIN = 8;

const contactOk = (v) => {
  const value = v.trim();
  if (!value) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) return true;
  return /^(\+?91)?[6-9]\d{9}$/.test(value.replace(/[\s-]/g, ""));
};

function AskQuestion() {
  const [question, setQuestion] = useState("");
  const [userName, setUserName] = useState("");
  const [contact, setContact] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  const left = MAX - question.length;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (state === "loading") return;

    if (question.trim().length < MIN) {
      setError(`Please write at least ${MIN} characters.`);
      return;
    }
    if (!contactOk(contact)) {
      setError("Enter a valid email or 10 digit WhatsApp number, or leave it empty.");
      return;
    }

    setError("");
    setState("loading");
    try {
      await submitQuestion({ question, userName, contact, website });
      setQuestion("");
      setUserName("");
      setContact("");
      setState("done");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  };

  return (
    <section id="ask" className="aq-section">
      <div className="aq-card">
        {state === "done" ? (
          <div className="aq-done" role="status">
            <span className="aq-done-icon">
              <CheckCircle2 size={30} strokeWidth={1.6} />
            </span>
            <h2 className="aq-title">Thank you!</h2>
            <p>
              Your question has been submitted and will appear here once
              answered by our team.
            </p>
            <button className="aq-again" onClick={() => setState("idle")}>
              Ask another question
            </button>
          </div>
        ) : (
          <form onSubmit={onSubmit} noValidate>
            <div className="aq-head">
              <span className="aq-icon">
                <MessageCircleQuestion size={22} strokeWidth={1.6} />
              </span>
              <div>
                <p className="aq-eyebrow">DIDN'T FIND YOUR ANSWER?</p>
                <h2 className="aq-title">Ask a Question</h2>
              </div>
            </div>
            <p className="aq-sub">
              Our team reads every question. Genuine ones are answered and
              published here for everyone.
            </p>

            <label className="aq-field">
              <span className="aq-label">Your question</span>
              <textarea
                rows={3}
                maxLength={MAX}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Type your question here..."
              />
              <span className={`aq-count ${left <= 20 ? "aq-count--low" : ""}`}>
                {question.length}/{MAX}
              </span>
            </label>

            <div className="aq-row">
              <label className="aq-field">
                <span className="aq-label">Name (optional)</span>
                <input
                  type="text"
                  maxLength={60}
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="Your name"
                  autoComplete="name"
                />
              </label>
              <label className="aq-field">
                <span className="aq-label">Email or WhatsApp (optional)</span>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="To notify you when answered"
                  autoComplete="email"
                />
              </label>
            </div>

            <div className="aq-hp" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {error && (
              <p className="aq-error" role="alert">
                {error}
              </p>
            )}

            <button className="aq-submit" type="submit" disabled={state === "loading"}>
              <Send size={16} />
              {state === "loading" ? "Sending..." : "Submit question"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
export default AskQuestion;