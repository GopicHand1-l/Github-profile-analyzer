import { GoogleGenAI, Type } from "@google/genai";
import { GitHubRawData } from "./github";

export interface AIAnalysisResult {
  personality: string;
  strength: string;
  weakness: string;
  recommended_role: string;
  estimated_iq: number;
  funny_quote: string;
  dominant_languages: string[];
  salary_range: string;
}

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY" || apiKey.trim() === "") {
    console.warn("GEMINI_API_KEY not set. Using local rule-based analysis engine fallback.");
    return null;
  }
  
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

export async function analyzeProfileWithAI(profile: GitHubRawData): Promise<AIAnalysisResult> {
  const client = getGeminiClient();

  if (client) {
    try {
      const prompt = `You are a legendary developer roasting and analyzing engine. Analyze this GitHub profile user data:
Username: ${profile.username}
Display Name: ${profile.name}
Bio: ${profile.bio}
Company: ${profile.company}
Location: ${profile.location}
Public Repositories: ${profile.public_repos}
Followers: ${profile.followers}
Following: ${profile.following}
Primary Languages Used: ${profile.top_languages.join(", ")}
Aggregate Stars Received: ${profile.stars_count}
Aggregate Forks Received: ${profile.forks_count}
Featured Repositories: ${JSON.stringify(profile.featured_repos)}

Generate a humorous but highly insightful and accurate profile analysis in JSON format. Provide the following exact attributes:
1. "personality": A funny title/label matching their developer archetype (e.g. "The Over-Engineered Caffeine Fountain", "Legacy Code Excavator", "Brutalist Tailwind Enthusiast").
2. "strength": One amazing tech strength.
3. "weakness": One hilarious development weakness/roast.
4. "recommended_role": A creative/funny job title recommendation.
5. "estimated_iq": A realistic developer IQ score from 80 to 195 (keep it entertaining but based on their statistics).
6. "funny_quote": A customized roast quote directed at their bio or repo list.
7. "dominant_languages": An array of up to 4 major language names they use.
8. "salary_range": A funny salary range (e.g., "$180,000 + 10x Unlimited Free Soy Lattes", "240,000 Git Commits per Annum").`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an expert GitHub Profiler and Silicon Valley comedian who delivers razor-sharp programmer analyses. Respond ONLY with valid, raw, unquoted JSON conforming to the schema.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              personality: { type: Type.STRING },
              strength: { type: Type.STRING },
              weakness: { type: Type.STRING },
              recommended_role: { type: Type.STRING },
              estimated_iq: { type: Type.INTEGER },
              funny_quote: { type: Type.STRING },
              dominant_languages: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              salary_range: { type: Type.STRING }
            },
            required: ["personality", "strength", "weakness", "recommended_role", "estimated_iq", "funny_quote", "dominant_languages", "salary_range"]
          }
        }
      });

      if (response && response.text) {
        const parsed = JSON.parse(response.text.trim());
        return {
          personality: parsed.personality || "The Pragmatic Nomad",
          strength: parsed.strength || "Fast feedback loop execution.",
          weakness: parsed.weakness || "Refusing to write documentations.",
          recommended_role: parsed.recommended_role || "Senior StackOverflow Refactorer",
          estimated_iq: Number(parsed.estimated_iq) || 120,
          funny_quote: parsed.funny_quote || "Code compiles on the first try but only because there are no tests.",
          dominant_languages: Array.isArray(parsed.dominant_languages) ? parsed.dominant_languages : profile.top_languages,
          salary_range: parsed.salary_range || "$140,000 + Stock Options in Coffee Beans",
        };
      }
    } catch (err) {
      console.error("Gemini call failed, defaulting to local rules analysis engine:", err);
    }
  }

  // Fallback Rule Engine if key is absent or API fails
  return getLocalFallbackAnalysis(profile);
}

function getLocalFallbackAnalysis(profile: GitHubRawData): AIAnalysisResult {
  const username = profile.username;
  const isHighRepos = profile.public_repos > 15;
  const isHighFollowers = profile.followers > 50;
  const hasStars = profile.stars_count > 10;
  
  let personality = "The Full-Stack Alchemist";
  let strength = "Writing scalable utility services.";
  let weakness = "Refactoring perfectly working CSS code at 2 AM.";
  let recommended_role = "VP of Infinite Loop Containment";
  let estimated_iq = 115;
  let funny_quote = `Commits code on Friday afternoon immediately prior to boarding a 10-hour flight.`;
  let salary_range = "$150,000 + 4x Unlimited Hydration Packages";

  // Customize based on top language
  const mainLang = profile.top_languages[0] || "JavaScript";
  
  if (mainLang.toLowerCase() === "typescript" || mainLang.toLowerCase() === "javascript") {
    personality = "The Modern Node.js Evangelist";
    strength = "Bridges client-server divides before node_modules consumes disk space.";
    weakness = "Gets physical chills when a variable has type 'any'.";
    recommended_role = "Principal JSON Synthesizer";
    estimated_iq = 125;
    funny_quote = `Has downloaded 4.2GB of node_modules just to center a single Tailwind div on a layout.`;
    salary_range = "$165,000 + 120% Coverage on Carbonated Mate Beverages";
  } else if (mainLang.toLowerCase() === "python") {
    personality = "The Notebook Sorcerer";
    strength = "Executing pandas alignments and linear tensor models.";
    weakness = "Forgetting syntax braces and trying to solve everything with deep learning.";
    recommended_role = "Senior AI Prompter & DataFrame Transposer";
    estimated_iq = 118;
    funny_quote = `Believes a 500-line Jupyter Notebook with no comments is a valid microservice.`;
    salary_range = "$175k + Access to Private GPU Clusters";
  } else if (mainLang.toLowerCase() === "c++" || mainLang.toLowerCase() === "c" || mainLang.toLowerCase() === "rust") {
    personality = "The Bare-Metal Compiler whisperer";
    strength = "Managing manual references and pointers with extreme confidence.";
    weakness = "Treating standard garbage collectors like a personal insult.";
    recommended_role = "Principal Heap Auditor";
    estimated_iq = 142;
    funny_quote = `Refuses to write code in any language that doesn't let them accidentally overflow the thread buffers.`;
    salary_range = "$195k + Dark Mode Mechanical Keyboard Allowance";
  }

  // Adjust IQ based on metrics slightly
  if (isHighFollowers) {
    estimated_iq += 10;
    strength += " High natural open-source community leverage.";
  }
  if (hasStars) {
    estimated_iq += 8;
  }
  if (isHighRepos) {
    personality = "The High-Velocity Repository Spawner";
    funny_quote = `Has created ${profile.public_repos} repositories, out of which exactly 2 are finished and used.`;
  }

  return {
    personality,
    strength,
    weakness,
    recommended_role,
    estimated_iq: Math.min(estimated_iq, 195),
    funny_quote,
    dominant_languages: profile.top_languages.slice(0, 4),
    salary_range,
  };
}
