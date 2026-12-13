require("dotenv").config();

const express = require("express");
const cors = require("cors");
const os = require("os");
const { Pool } = require("pg");

const app = express();
const port = Number(process.env.PORT || 3000);

const allowedOrigins = (process.env.ALLOWED_ORIGINS || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(cors({
  origin(origin, callback) {
    // Allow server-to-server and local health checks without an Origin header.
    if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
    return callback(null, false);
  },
  methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME || "taskhub",
  user: process.env.DB_USER || "taskhubuser",
  password: process.env.DB_PASSWORD
});

async function initializeDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      done BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ status: "ok", hostname: os.hostname() });
  } catch (error) {
    res.status(503).json({ status: "error", hostname: os.hostname(), message: "Database unavailable" });
  }
});

app.get("/api/tasks", async (req, res) => {
  try {
    const result = await pool.query("SELECT id, title, done, created_at FROM tasks ORDER BY id DESC");
    res.json({ tasks: result.rows, hostname: os.hostname() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not fetch tasks" });
  }
});

app.post("/api/tasks", async (req, res) => {
  const title = typeof req.body.title === "string" ? req.body.title.trim() : "";
  if (!title) return res.status(400).json({ error: "Task title is required" });

  try {
    const result = await pool.query(
      "INSERT INTO tasks (title) VALUES ($1) RETURNING id, title, done, created_at",
      [title]
    );
    res.status(201).json({ task: result.rows[0], hostname: os.hostname() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not create task" });
  }
});

app.patch("/api/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid task id" });
  if (typeof req.body.done !== "boolean") return res.status(400).json({ error: "done must be true or false" });

  try {
    const result = await pool.query(
      "UPDATE tasks SET done = $1 WHERE id = $2 RETURNING id, title, done, created_at",
      [req.body.done, id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Task not found" });
    res.json({ task: result.rows[0], hostname: os.hostname() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not update task" });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ error: "Invalid task id" });

  try {
    const result = await pool.query(
      "DELETE FROM tasks WHERE id = $1 RETURNING id",
      [id]
    );
    if (!result.rowCount) return res.status(404).json({ error: "Task not found" });
    res.json({ message: "Task deleted", hostname: os.hostname() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete task" });
  }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

initializeDatabase()
  .then(() => {
    app.listen(port, "0.0.0.0", () => {
      console.log(`TaskHub API listening on port ${port}`);
    });
  })
  .catch((error) => {
    console.error("Database initialization failed:", error);
    process.exit(1);
  });
