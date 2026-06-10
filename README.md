# GitHub Profile Analyzer (Relational API Dashboard)

An elegant, robust full-stack solution that queries developer profiles using the GitHub Public Rest API, generates high-context programmer assessments using Gemini AI models, and commits analytical relations to a simulated MySQL database layer.

## 🚀 Port Configuration & Live Server
* Standard API Port: Running exclusively on host ingress port **3000**.
* Startup entry point: \`server.ts\` binds seamlessly to Port 3000 to serve both dynamic REST routes and static compiled client-side SPA.

## 📂 Portability & Database Layout
To prevent environment failures and completely bypass cloud database setup issues, the system runs a unified simulated MySQL relational state manager inside modern Node.js FS modules. 

The schema maps a primary key relation:
1. **`profiles`** table: Stores raw demographic statistics (username, company, location, followers count, repo count, etc.)
2. **`insights`** table: Relates back to `profiles.id` as a foreign key (`profile_id`), storing AI personality models, humor quotes, and aggregated stars.

### DDL Schema Quick-Look
```sql
CREATE DATABASE IF NOT EXISTS github_analyzer;
USE github_analyzer;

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
  created_at TIMESTAMP,
  analyzed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS insights (
  id INT AUTO_INCREMENT PRIMARY KEY,
  profile_id INT NOT NULL,
  personality VARCHAR(150),
  strength VARCHAR(255),
  weakness VARCHAR(255),
  recommended_role VARCHAR(150),
  estimated_iq INT,
  funny_quote TEXT,
  dominant_languages VARCHAR(255),
  stars INT DEFAULT 0,
  forks INT DEFAULT 0,
  FOREIGN KEY (profile_id) REFERENCES profiles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

## 📡 Exposed REST API Routes
* **`GET /api/profiles`**: Returns the array of all analyzed users.
* **`GET /api/profiles/:username`**: Returns the diagnostic analytics of a single saved profile.
* **`POST /api/analyze/:username`**: Triggers real-time fetch on GitHub, performs model reasoning, commits relational insights to DB, and returns the result. Use parameter `?force=true` to bypass cached statistics.
* **`GET /api/schema`**: Returns the full SQL creation scripts for external benches.

## 🛠️ Step-by-Step Installation & Run Guide
1. **Clone & Extract Workspace Assets**
2. **Install Active Dependencies**:
   ```bash
   npm install
   ```
3. **Configure Environment Keys**:
   Create a local `.env` and supply:
   ```env
   GEMINI_API_KEY="your-google-api-key"
   ```
4. **Boot Server in Dev Mode**:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000` to interact with the responsive workspace.
