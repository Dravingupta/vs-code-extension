import { buildPrompt, faqPrompt, pitchPrompt, posterSlidesPrompt } from "../src/prompts";

describe("prompt templates", () => {
  it("buildPrompt replaces tokens", () => {
    const template = "Hello {{name}}!";
    const result = buildPrompt(template, { name: "World" });
    expect(result).toBe("Hello World!");
  });

  it("templates are non-empty", () => {
    expect(posterSlidesPrompt.length).toBeGreaterThan(10);
    expect(pitchPrompt.length).toBeGreaterThan(10);
    expect(faqPrompt.length).toBeGreaterThan(10);
  });
});

