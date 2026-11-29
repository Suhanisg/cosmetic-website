import { useEffect, useRef, useState } from "react";
import { Send, MessageCircle } from "lucide-react";
import { faqs } from "../data/faqs";
import "./AskChat.css";

const STORE_KEY = "yoroma_questions";

const welcome = {
  id: 0,
  from: "bot",
  text: "Hi! Have a question about a product or your order? Write it below and our team will reply on WhatsApp.",
};

function AskChat() {
  const [messages, setMessages] = useState([welcome]);
  const [text, setText] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [typing, setTyping] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const send = () => {
    const message = text.trim();
    if (!message) {
      setError("Please write your question first.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      setError("Enter a valid 10 digit mobile number so we can reply.");
      return;
    }
    setError("");

    try {
      const old = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      old.push({ id: Date.now(), text: message, phone, at: new Date().toISOString() });
      localStorage.setItem(STORE_KEY, JSON.stringify(old));
    } catch (e) {
      console.error(e);
    }

    const first = messages.length === 1;
    setMessages((m) => [...m, { id: Date.now(), from: "user", text: message }]);
    setText("");
    setTyping(true);

    setTimeout(() => {
      setTyping(false);
      setMessages((m) => [
        ...m,
        {
          id: Date.now() + 1,
          from: "bot",
          text: first
            ? `Thank you! We have received your question. Our team will reply on WhatsApp at +91 ${phone} within 24 hours.`
            : "Added! You can send more questions if you like.",
        },
      ]);
    }, 900);
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  const waLink = faqs.whatsapp
    ? `https://wa.me/${faqs.whatsapp}?text=${encodeURIComponent(
        "Hi YOROMA, I have a question."
      )}`
    : "";

  return (
    <div className="ask-card">
      <div className="ask-top">
        <span className="ask-avatar">Y</span>
        <div className="ask-top-text">
          <strong>YOROMA Support</strong>
          <span>
            <i className="ask-online" /> We reply within 24 hours
          </span>
        </div>
      </div>

      <div className="ask-list" ref={listRef}>
        {messages.map((m) => (
          <div key={m.id} className={`ask-row ask-row--${m.from}`}>
            <p className="ask-bubble">{m.text}</p>
          </div>
        ))}
        {typing && (
          <div className="ask-row ask-row--bot">
            <p className="ask-bubble ask-typing">
              <i />
              <i />
              <i />
            </p>
          </div>
        )}
      </div>

      <div className="ask-form">
        <div className="ask-phone">
          <span>+91</span>
          <input
            type="text"
            inputMode="numeric"
            maxLength={10}
            placeholder="Your mobile number"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
          />
        </div>

        <div className="ask-compose">
          <textarea
            rows={2}
            placeholder="Type your question here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={onKeyDown}
          />
          <button className="ask-send" onClick={send} aria-label="Send question">
            <Send size={18} />
          </button>
        </div>

        {error && <p className="ask-error">{error}</p>}

        {waLink && (
          <a
            className="ask-wa"
            href={waLink}
            target="_blank"
            rel="noopener noreferrer"
          >
            <MessageCircle size={16} />
            Chat on WhatsApp instead
          </a>
        )}
      </div>
    </div>
  );
}
export default AskChat;