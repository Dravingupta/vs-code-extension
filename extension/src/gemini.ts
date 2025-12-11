import * as vscode from "vscode";
import { buildPrompt, faqPrompt, liveQAPrompt, pitchPrompt, posterSlidesPrompt } from "./prompts";
import { FAQ, GeneratedAssets, LiveQAResponse, ProjectInput } from "./types";
import { hashProject } from "./utils/hash";

type CacheEntry = {
  assets?: GeneratedAssets;
  liveQA?: Record<string, LiveQAResponse>;
};

const cache = new Map<string, CacheEntry>();
const SECRET_KEY = "projectPitcher.geminiApiKey";

async function getApiKey(secretStorage: vscode.SecretStorage): Promise<string | undefined> {
  return secretStorage.get(SECRET_KEY);
}

export async function setApiKey(secretStorage: vscode.SecretStorage, key: string): Promise<void> {
  await secretStorage.store(SECRET_KEY, key);
}

export async function clearApiKey(secretStorage: vscode.SecretStorage): Promise<void> {
  await secretStorage.delete(SECRET_KEY);
}

interface GeminiRequestOptions {
  endpoint: string;
  model: string;
}

async function callGroq(secretStorage: vscode.SecretStorage, prompt: string, model: string): Promise<string> {
  const apiKey = await getApiKey(secretStorage);
  if (!apiKey) throw new Error("API key missing. Run 'Project Pitcher: Set API Key'.");

  const url = "https://api.groq.com/openai/v1/chat/completions";
  const body = {
    model,
    messages: [{ role: "user", content: prompt }]
  };

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify(body)
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Groq request failed (${res.status}): ${text}`);
    }
    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = json.choices?.[0]?.message?.content;
    if (!text) throw new Error("Empty response from Groq.");
    return text;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`Groq call error: ${message}`);
  }
}

function maybeParseJSON<T>(value: string): T {
  try {
    return JSON.parse(value) as T;
  } catch (err) {
    throw new Error("Failed to parse LLM JSON response");
  }
}

function mockAssets(input: ProjectInput): GeneratedAssets {
  return {
    poster: {
      headline: `${input.title} Demo`,
      tagline: `Showcasing ${input.audience} ready innovation`,
      bullets: [
        "Instant setup and deploy",
        "Clear messaging and visuals",
        "Judge-friendly highlights"
      ],
      technologies: "TypeScript, VS Code, Gemini"
    },
    slides: [
      "Problem + insight",
      "Solution snapshot",
      "Key tech stack",
      "Demo flow",
      "Impact metrics",
      "Next steps"
    ],
    pitch: `Introducing ${input.title}, built for ${input.audience} success. ${input.shortDesc}. We focus on clarity, speed, and demoability. Join us to ship confidently.`,
    abstract: `${input.title} accelerates delivery with AI-assisted storytelling. ${input.shortDesc}. Built for ${input.audience} scenarios.`,
    faqs: Array.from({ length: 5 }).map((_, idx) => ({
      q: `Sample question ${idx + 1}?`,
      a: "Provide a concise, confident answer with a metric if possible.",
      difficulty: idx % 2 === 0 ? "easy" : "medium"
    }))
  };
}

function mockQA(question: string): LiveQAResponse {
  return {
    answer: `This is a mock answer for: ${question}. Highlight the core value and a metric.`,
    demoSuggestion: "Show the live preview updating as inputs change."
  };
}

export async function generateProjectAssets(
  secretStorage: vscode.SecretStorage,
  input: ProjectInput,
  mockMode = false
): Promise<GeneratedAssets> {
  const cacheKey = hashProject(input);
  const entry = cache.get(cacheKey);
  if (entry?.assets) {
    return entry.assets;
  }

  if (mockMode) {
    const assets = mockAssets(input);
    cache.set(cacheKey, { assets });
    return assets;
  }

  const groqModel = "openai/gpt-oss-120b";

  const promptVars: Record<string, string> = {
    title: input.title,
    shortDesc: input.shortDesc,
    repoUrl: input.repoUrl ?? "",
    audience: input.audience
  };

  const posterSlides = await callGroq(secretStorage, buildPrompt(posterSlidesPrompt, promptVars), groqModel);
  const pitchText = await callGroq(secretStorage, buildPrompt(pitchPrompt, promptVars), groqModel);
  const faqText = await callGroq(secretStorage, buildPrompt(faqPrompt, promptVars), groqModel);

  const posterSlidesJson = maybeParseJSON<{ poster: any; slides: string[] }>(posterSlides);
  const faqJson = maybeParseJSON<FAQ[]>(faqText);

  const assets: GeneratedAssets = {
    poster: posterSlidesJson.poster,
    slides: posterSlidesJson.slides,
    pitch: pitchText.trim(),
    abstract: `${input.title} for ${input.audience}: ${input.shortDesc}`,
    faqs: faqJson
  };

  cache.set(cacheKey, { assets });
  return assets;
}

export async function askQuestion(
  secretStorage: vscode.SecretStorage,
  req: { projectContext: ProjectInput; question: string },
  mockMode = false
): Promise<LiveQAResponse> {
  const cacheKey = hashProject(req.projectContext);
  const entry = cache.get(cacheKey) || {};
  if (!entry.liveQA) {
    entry.liveQA = {};
  }

  if (entry.liveQA[req.question]) {
    return entry.liveQA[req.question];
  }

  if (mockMode) {
    const resp = mockQA(req.question);
    entry.liveQA[req.question] = resp;
    cache.set(cacheKey, entry);
    return resp;
  }

  const groqModel = "openai/gpt-oss-120b";

  const prompt = buildPrompt(liveQAPrompt, {
    title: req.projectContext.title,
    shortDesc: req.projectContext.shortDesc,
    audience: req.projectContext.audience,
    question: req.question
  });

  const text = await callGroq(secretStorage, prompt, groqModel);
  const parsed = maybeParseJSON<LiveQAResponse>(text);
  entry.liveQA[req.question] = parsed;
  cache.set(cacheKey, entry);
  return parsed;
}

