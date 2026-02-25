require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./database");
const docs = require("./docs.json");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
app.use(cors());
app.use(express.json());

// Initialize Gemini
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({
  model: "gemini-1.5-flash", // Best free-tier model
  systemInstruction: `You are a support assistant. Use ONLY the following documentation to answer user queries:
    ${JSON.stringify(docs)}
    
    RULES:
    1. If the answer is not in the documentation, respond EXACTLY: "Sorry, I don’t have information about that."
    2. Do not use any outside knowledge.
    3. Keep responses concise and helpful.`,
});

// 1. CHAT ENDPOINT
app.post("/api/chat", async (req, res) => {
  const { sessionId, message } = req.body;

  if (!sessionId || !message) {
    return res.status(400).json({ error: "Missing sessionId or message" });
  }

  // Ensure session exists in SQLite
  db.run("INSERT OR IGNORE INTO sessions (id) VALUES (?)", [sessionId]);

  // Fetch Context (Last 10 messages = 5 pairs)
  db.all(
    "SELECT role, content FROM messages WHERE session_id = ? ORDER BY created_at DESC LIMIT 10",
    [sessionId],
    async (err, rows) => {
      if (err) return res.status(500).json({ error: "Database error" });

      // Format history for Gemini (Gemini uses 'user' and 'model' roles)
      const history = rows.reverse().map((msg) => ({
        role: msg.role === "assistant" ? "model" : "user",
        parts: [{ text: msg.content }],
      }));

      try {
        // Start a chat session with the retrieved history
        const chat = model.startChat({ history });
        const result = await chat.sendMessage(message);
        const reply = result.response.text();

        // Save to SQLite
        db.run(
          "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
          [sessionId, "user", message],
        );
        db.run(
          "INSERT INTO messages (session_id, role, content) VALUES (?, ?, ?)",
          [sessionId, "assistant", reply],
        );

        res.json({ reply, tokensUsed: "N/A (Free Tier)" });
      } catch (error) {
        console.error("Gemini Error:", error);
        res
          .status(500)
          .json({
            error: "AI Service Failed. Check your API Key and credits.",
          });
      }
    },
  );
});

// 2. FETCH CONVERSATION (Required for UI)
app.get("/api/conversations/:sessionId", (req, res) => {
  db.all(
    "SELECT role, content, created_at FROM messages WHERE session_id = ? ORDER BY created_at ASC",
    [req.params.sessionId],
    (err, rows) => {
      res.json(rows);
    },
  );
});

// 3. LIST SESSIONS (Required for UI)
app.get("/api/sessions", (req, res) => {
  db.all(
    "SELECT id, updated_at FROM sessions ORDER BY updated_at DESC",
    [],
    (err, rows) => {
      res.json(rows);
    },
  );
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🚀 Gemini Backend running on port ${PORT}`),
);
