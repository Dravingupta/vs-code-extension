export const posterSlidesPrompt = `SYSTEM: You are a professional technical presenter and copywriter.
USER: Given the following project details, produce a JSON object with keys: poster, slides.
- poster should contain: headline (max 8 words), tagline (max 12 words), 3 bullets (each max 12 words), technologies (comma separated).
- slides should be an array of 6 strings (each slide bullet max 10 words).
Project Title: {{title}}
Short Description: {{shortDesc}}
Audience: {{audience}}
Return only valid JSON.`;

export const pitchPrompt = `SYSTEM: You are an experienced conference presenter.
USER: Given the project info below, write a 60-second elevator pitch that is easy to read aloud and uses no more than 120 words.
Project Title: {{title}}
Short Description: {{shortDesc}}
Audience: {{audience}}
Return plain text only.`;

export const faqPrompt = `SYSTEM: You are a strict technical judge who writes fair but challenging questions.
USER: Given the project details, generate 10 likely judge questions with concise answers (each answer <= 3 sentences). Return a JSON array of objects: [{ "q": "...", "a": "...", "difficulty": "easy|medium|hard" }]
Project Title: {{title}}
Short Description: {{shortDesc}}
Audience: {{audience}}
Return only valid JSON.`;

export const liveQAPrompt = `SYSTEM: You are an expert engineer and presenter.
USER: The project details: {{title}} - {{shortDesc}}.
Question: {{question}}
Task: Answer the question in 3-4 sentences based on the project context. After the answer, add a one-line "demo suggestion" that shows a short physical or UI demo related to the answer.
Return a JSON object: { "answer": "...", "demoSuggestion": "..." }`;

export function buildPrompt(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (acc, [key, val]) => acc.replace(new RegExp(`{{${key}}}`, "g"), val),
    template
  );
}

