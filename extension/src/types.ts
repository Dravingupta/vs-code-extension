export type Audience = "Hackathon" | "Conference" | "Interview";

export interface ProjectInput {
  title: string;
  shortDesc: string;
  repoUrl?: string;
  audience: Audience;
}

export interface Poster {
  headline: string;
  tagline: string;
  bullets: string[];
  technologies: string;
}

export interface GeneratedAssets {
  poster: Poster;
  slides: string[];
  pitch: string;
  abstract: string;
  faqs: FAQ[];
}

export interface FAQ {
  q: string;
  a: string;
  difficulty: "easy" | "medium" | "hard";
}

export interface ProjectRecord extends ProjectInput {
  id: string;
  assets?: GeneratedAssets;
  updatedAt: number;
}

export interface LiveQARequest {
  projectContext: ProjectInput;
  question: string;
}

export interface LiveQAResponse {
  answer: string;
  demoSuggestion: string;
}

export interface GeminiResult {
  assets: GeneratedAssets;
  error?: string;
}

export interface StatusMessage {
  type: "info" | "error" | "success";
  message: string;
}

