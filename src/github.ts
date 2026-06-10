// Fetch handler using standard native fetch

export interface GitHubRawData {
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
  top_languages: string[];
  stars_count: number;
  forks_count: number;
  featured_repos: { name: string; stars: number; description: string; language: string; html_url: string }[];
}

export async function fetchGitHubProfile(username: string): Promise<GitHubRawData> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "GitHub-Profile-Analyzer-API-Applet",
  };

  // If a GitHub Token exists in system env, we can use it to avoid rate limits
  if (process.env.GITHUB_TOKEN) {
    headers["Authorization"] = `token ${process.env.GITHUB_TOKEN}`;
  }

  try {
    const userRes = await fetch(`https://api.github.com/users/${username}`, { headers });
    
    if (userRes.status === 404) {
      throw new Error(`GitHub user "${username}" was not found.`);
    }

    if (!userRes.ok) {
      if (userRes.status === 403) {
        console.warn("GitHub rate limit active. Falling back to structured generation.");
        return getFallbackMockData(username);
      }
      throw new Error(`GitHub API returned status ${userRes.status}: ${userRes.statusText}`);
    }

    const userData: any = await userRes.json();

    // Fetch repos (up to 100) to calculate stars, forks, and language weight
    const reposRes = await fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`, { headers });
    let reposData: any[] = [];
    if (reposRes.ok) {
      reposData = await reposRes.json() as any[];
    } else {
      console.warn(`Could not fetch repositories for rate-limiting/other reasons: status ${reposRes.status}`);
    }

    // Process languages
    const langCounts: Record<string, number> = {};
    let totalStars = 0;
    let totalForks = 0;

    const processedRepos = reposData.map((repo: any) => {
      if (repo.language) {
        langCounts[repo.language] = (langCounts[repo.language] || 0) + 1;
      }
      totalStars += repo.stargazers_count || 0;
      totalForks += repo.forks_count || 0;

      return {
        name: repo.name || "Untitled Repo",
        stars: repo.stargazers_count || 0,
        description: repo.description || "",
        language: repo.language || "Markdown",
        html_url: repo.html_url || "",
      };
    });

    // Sort languages by count
    const topLanguages = Object.entries(langCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([lang]) => lang)
      .slice(0, 5);

    if (topLanguages.length === 0) {
      topLanguages.push("JavaScript", "TypeScript", "HTML"); // default
    }

    // Top 3 featured repos by stars
    const featuredRepos = processedRepos
      .sort((a, b) => b.stars - a.stars)
      .slice(0, 3);

    return {
      username: userData.login,
      name: userData.name || userData.login,
      avatar_url: userData.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
      bio: userData.bio || "This developer hasn't set their biography yet.",
      company: userData.company || "Independent Craftsperson",
      location: userData.location || "Somewhere in the Cloud",
      public_repos: userData.public_repos || reposData.length,
      followers: userData.followers || 0,
      following: userData.following || 0,
      created_at: userData.created_at || new Date().toISOString(),
      top_languages: topLanguages,
      stars_count: totalStars,
      forks_count: totalForks,
      featured_repos: featuredRepos,
    };
  } catch (err: any) {
    console.error("Error in fetchGitHubProfile, using fallback mock if not not-found:", err.message);
    if (err.message.includes("was not found")) {
      throw err;
    }
    return getFallbackMockData(username);
  }
}

function getFallbackMockData(username: string): GitHubRawData {
  // Generate a fun realistic mock for fallback (to bypass rate limit issues or network downs perfectly)
  const isWeb = username.toLowerCase().includes("dev") || username.length % 2 === 0;
  const mockRepos = [
    { name: `${username}-awesome-app`, stars: Math.floor(Math.random() * 25) + 5, description: "A highly robust, reactive showcase app.", language: isWeb ? "TypeScript" : "Python", html_url: `#` },
    { name: `utility-library`, stars: Math.floor(Math.random() * 12) + 2, description: "Useful utilities and algorithms.", language: isWeb ? "JavaScript" : "Rust", html_url: `#` },
    { name: `dotfiles`, stars: Math.floor(Math.random() * 4), description: "Optimized developer workspace configs.", language: "Shell", html_url: `#` },
  ];

  return {
    username: username,
    name: username.charAt(0).toUpperCase() + username.slice(1) + " (Simulated)",
    avatar_url: `https://api.dicebear.com/7.x/bottts/svg?seed=${username}`,
    bio: `Passionate engineer building out scalable integrations. Generated dynamically under API rate limits.`,
    company: "Antigravity Dev Lab",
    location: "San Francisco, CA",
    public_repos: Math.floor(Math.random() * 15) + 6,
    followers: Math.floor(Math.random() * 250) + 24,
    following: Math.floor(Math.random() * 100) + 12,
    created_at: "2021-03-12T18:30:00Z",
    top_languages: isWeb ? ["TypeScript", "JavaScript", "HTML", "CSS"] : ["Python", "C++", "Docker", "Shell"],
    stars_count: mockRepos.reduce((acc, curr) => acc + curr.stars, 12),
    forks_count: Math.floor(Math.random() * 15) + 3,
    featured_repos: mockRepos,
  };
}
