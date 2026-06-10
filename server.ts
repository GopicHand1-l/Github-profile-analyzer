import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { fetchGitHubProfile } from "./src/github";
import { analyzeProfileWithAI } from "./src/gemini";
import { db } from "./src/db";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Health Check
  app.get("/api/health", (req, res) => {
    res.json({ status: "healthy", timestamp: new Date().toISOString() });
  });

  // API Route: Schema Export
  app.get("/api/schema", (req, res) => {
    try {
      const sql = db.getRawSQLSchema();
      res.setHeader("Content-Type", "text/plain");
      res.send(sql);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get Spits/List of all Analyzed Profiles
  app.get("/api/profiles", (req, res) => {
    try {
      const profiles = db.getProfiles();
      res.json(profiles);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Get single saved profile details
  app.get("/api/profiles/:username", (req, res) => {
    const { username } = req.params;
    try {
      const profile = db.getProfileByUsername(username);
      if (!profile) {
        return res.status(404).json({ error: `Profile '${username}' has not been analyzed yet. Use /api/analyze/${username} first.` });
      }
      res.json(profile);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // API Route: Trigger Profile Retrieval, Analysis and SQL-Persistence
  app.post("/api/analyze/:username", async (req, res) => {
    const { username } = req.params;
    const force = req.query.force === "true";

    try {
      // 1. Check if profile exists and we don't have a force override
      if (!force) {
        const cached = db.getProfileByUsername(username);
        if (cached) {
          console.log(`Serving cached and analyzed profile for '${username}'`);
          return res.json({ profile: cached, cached: true });
        }
      }

      console.log(`Starting real-time GitHub Profile retrieval and AI analysis for '${username}'...`);
      
      // 2. Query public GitHub API
      const githubRaw = await fetchGitHubProfile(username);

      // 3. Request Gemini AI Model Analysis
      const aiResult = await analyzeProfileWithAI(githubRaw);

      // 4. Save/Commit to local mock MySQL relational layout
      const saved = db.saveProfile(
        {
          username: githubRaw.username,
          name: githubRaw.name,
          avatar_url: githubRaw.avatar_url,
          bio: githubRaw.bio,
          company: githubRaw.company,
          location: githubRaw.location,
          public_repos: githubRaw.public_repos,
          followers: githubRaw.followers,
          following: githubRaw.following,
          created_at: githubRaw.created_at,
          analyzed_at: new Date().toISOString(),
        },
        {
          personality: aiResult.personality,
          strength: aiResult.strength,
          weakness: aiResult.weakness,
          recommended_role: aiResult.recommended_role,
          estimated_iq: aiResult.estimated_iq,
          funny_quote: aiResult.funny_quote,
          dominant_languages: aiResult.dominant_languages,
          salary_range: aiResult.salary_range,
          stars: githubRaw.stars_count,
          forks: githubRaw.forks_count,
        }
      );

      res.json({
        profile: saved,
        cached: false,
        featured_repos: githubRaw.featured_repos
      });
    } catch (err: any) {
      console.error(`Analysis failed for user '${username}':`, err);
      res.status(500).json({ error: err.message || "An unexpected error occurred during analysis." });
    }
  });

  // Vite Integration for Assets Rendering & Hot Reloads
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT MODE with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION MODE serving compiled assets...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express application successfully booted under localhost port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Critical server boot failure:", err);
});
