import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { v4 as uuidv4 } from "uuid";
import { Send, RefreshCw, User, Bot } from "lucide-react";
import "./App.css";

const API_BASE = "http://localhost:5000/api";

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(
    localStorage.getItem("sessionId") || "",
  );

  const scrollRef = useRef(null);

  // Initialize Session and Fetch History
  useEffect(() => {
    if (!sessionId) {
      const newId = uuidv4();
      localStorage.setItem("sessionId", newId);
      setSessionId(newId);
    } else {
      loadHistory(sessionId);
    }
  }, [sessionId]);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const loadHistory = async (id) => {
    try {
      const res = await axios.get(`${API_BASE}/conversations/${id}`);
      setMessages(res.data);
    } catch (err) {
      console.error("Failed to load history");
    }
  };

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMsg = {
      role: "user",
      content: input,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await axios.post(`${API_BASE}/chat`, {
        sessionId,
        message: input,
      });

      const assistantMsg = {
        role: "assistant",
        content: res.data.reply,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Error: Could not connect to the server.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startNewChat = () => {
    const newId = uuidv4();
    localStorage.setItem("sessionId", newId);
    setSessionId(newId);
    setMessages([]);
  };

  return (
    <div className="chat-container">
      <header className="chat-header">
        <h2>AI Support Assistant</h2>
        <button onClick={startNewChat} className="new-chat-btn">
          <RefreshCw size={16} /> New Chat
        </button>
      </header>

      <div className="message-list">
        {messages.map((msg, i) => (
          <div key={i} className={`message-wrapper ${msg.role}`}>
            <div className="avatar">
              {msg.role === "user" ? <User size={20} /> : <Bot size={20} />}
            </div>
            <div className="message-bubble">
              <p>{msg.content}</p>
              <span className="timestamp">
                {new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) || "Just now"}
              </span>
            </div>
          </div>
        ))}
        {loading && <div className="loading">Assistant is typing...</div>}
        <div ref={scrollRef} />
      </div>

      <form onSubmit={sendMessage} className="input-area">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about refunds, passwords..."
          disabled={loading}
        />
        <button type="submit" disabled={loading || !input.trim()}>
          <Send size={20} />
        </button>
      </form>
      <p className="session-info">Session: {sessionId}</p>
    </div>
  );
}

export default App;
