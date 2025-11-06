import express from "express";
import path from "path";

const app = express();
const port = 5000;

// Dynamically import node-fetch since it's an ES Module
const fetch = (await import('node-fetch')).default;

let artworkTimeLog = {};

// Middleware to parse JSON
app.use(express.json());

// API to fetch description from Gemini
app.post("/gemini", async (req, res) => {
  const { title } = req.body;
  const prompt = `Give a museum-style introduction to "${title}" including artist, year, style, and significance.`;

  try {
    const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=YOUR_GEMINI_API_KEY", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }),
    });

    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No info found.";
    res.json({ text });
  } catch (err) {
    res.status(500).json({ error: "Gemini API failed" });
  }
});

// API to fetch image label predictions from Google Vision
app.post("/vision", async (req, res) => {
  const { base64Image } = req.body;

  const body = {
    requests: [
      {
        image: { content: base64Image },
        features: [{ type: "LABEL_DETECTION", maxResults: 1 }],
      },
    ],
  };

  try {
    const response = await fetch(`https://vision.googleapis.com/v1/images:annotate?key=YOUR_GOOGLE_VISION_API_KEY`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    const label = data?.responses?.[0]?.labelAnnotations?.[0]?.description || "No label found";
    res.json({ label });
  } catch (err) {
    res.status(500).json({ error: "Google Vision API failed" });
  }
});

// API to log the time spent on an artwork
app.post("/log-time", (req, res) => {
  const { artwork, timeSpent } = req.body;

  if (!artworkTimeLog[artwork]) {
    artworkTimeLog[artwork] = 0;
  }

  artworkTimeLog[artwork] += timeSpent;
  res.json({ message: "Time logged successfully", data: artworkTimeLog });
});

// API to get the time spent on each artwork (for Admin Panel)
app.get("/admin/times", (req, res) => {
  res.json({ artworkTimeLog });
});

// Serve static files (frontend assets)
import { fileURLToPath } from 'url';
import { dirname } from 'path';

// Get the directory name of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

app.use(express.static(path.join(__dirname, '../frontend')));


app.listen(port, () => {
  console.log(`✅ Backend running on http://localhost:${port}`);
});
