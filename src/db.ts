import fs from "fs";
import path from "path";

export interface ProfileRecord {
  id: number;
  username: string;
  name: string;
  avatar_url: string;
  bio: string;
  company: string;
  location: string;
  public_repos: number;
  followers: number;
  following: number;
  created_at: string;
  analyzed_at: string;
}

export interface InsightRecord {
  id: number;
  profile_id: number;
  personality: string;
  strength: string;
  weakness: string;
  recommended_role: string;
  estimated_iq: number;
  funny_quote: string;
  dominant_languages: string[]; // stringified or real array
  salary_range: string;
  stars: number;
  forks: number;
}

export interface DBExport {
  profiles: ProfileRecord[];
  insights: InsightRecord[];
}

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "database.json");

// Ensure data directory exists
function initDB() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ profiles: [], insights: [] }, null, 2), "utf8");
  }
}

// Load data
function readDB(): DBExport {
  try {
    initDB();
    const raw = fs.readFileSync(DB_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    console.error("Error reading database.json, resetting...", err);
    return { profiles: [], insights: [] };
  }
}

// Save data
function writeDB(data: DBExport) {
  initDB();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf8");
}

export const db = {
  getProfiles(): (ProfileRecord & { insight?: InsightRecord })[] {
    const data = readDB();
    return data.profiles.map((p) => {
      const insight = data.insights.find((ins) => ins.profile_id === p.id);
      return { ...p, insight };
    });
  },

  getProfileByUsername(username: string): (ProfileRecord & { insight?: InsightRecord }) | null {
    const data = readDB();
    const p = data.profiles.find((x) => x.username.toLowerCase() === username.toLowerCase());
    if (!p) return null;
    const insight = data.insights.find((ins) => ins.profile_id === p.id);
    return { ...p, insight };
  },

  saveProfile(profile: Omit<ProfileRecord, "id">, insight: Omit<InsightRecord, "id" | "profile_id">): ProfileRecord & { insight: InsightRecord } {
    const data = readDB();

    // Check if profile already exists - if so, delete existing profile & insights to perform an "upsert" / relational replacement
    const existingIndex = data.profiles.findIndex((x) => x.username.toLowerCase() === profile.username.toLowerCase());
    
    let profileId: number;
    if (existingIndex !== -1) {
      profileId = data.profiles[existingIndex].id;
      // We overwrite profile
      data.profiles[existingIndex] = { ...profile, id: profileId };
      // Delete existing insights for this profileId
      data.insights = data.insights.filter((ins) => ins.profile_id !== profileId);
    } else {
      // Create new ID
      profileId = data.profiles.length > 0 ? Math.max(...data.profiles.map((p) => p.id)) + 1 : 1;
      data.profiles.push({ ...profile, id: profileId });
    }

    const insightId = data.insights.length > 0 ? Math.max(...data.insights.map((ins) => ins.id)) + 1 : 1;
    const insightRecord: InsightRecord = {
      ...insight,
      id: insightId,
      profile_id: profileId,
    };

    data.insights.push(insightRecord);
    writeDB(data);

    return {
      ...profile,
      id: profileId,
      insight: insightRecord,
    };
  },

  getRawSQLSchema(): string {
    return `-- MySQL Database Export Setup Script
-- Generated dynamically by GitHub Profile Analyzer API

CREATE DATABASE IF NOT EXISTS github_analyzer;
USE github_analyzer;

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(100) NOT NULL UNIQUE,
  name VARCHAR(150),
  avatar_url VARCHAR(255),
  bio TEXT,
  company VARCHAR(150),
  location VARCHAR(150),
  public_repos INT DEFAULT 0,
  followers INT DEFAULT 0,
  following INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Insights Table (Relates to Profiles)
CREATE TABLE IF NOT EXISTS insights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  profile_id INT NOT NULL,
  personality VARCHAR(150),
  strength VARCHAR(255),
  weakness VARCHAR(255),
  recommended_role VARCHAR(150),
  estimated_iq INT,
  funny_quote TEXT,
  dominant_languages VARCHAR(255), -- Stored as comma-separated list or JSON array
  stars INT DEFAULT 0,
  forks INT DEFAULT 0,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Seed Sample Data (Optional)
-- INSERT INTO profiles (username, name, avatar_url, bio, public_repos, followers) 
-- VALUES ('octocat', 'The Octocat', 'https://avatars.githubusercontent.com/u/5832347?v=4', 'Monaspace designer', 8, 3200);
`;
  }
};
