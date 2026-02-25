const sqlite3 = require("sqlite3").verbose();
const db = new sqlite3.Database("./support.db");

db.serialize(() => {
  //Session table
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
        id Text PRIMARY KEY,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`);

  //message table

  db.run(`CREATE TABLE IF NOT EXISTS messages (
        id Text PRIMARY KEY,
        session_id Text,
        role Text,
        content TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(session_id) REFERENCES sessions(id)
        )`);
});
module.exports = db;