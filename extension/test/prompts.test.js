"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const prompts_1 = require("../src/prompts");
describe("prompt templates", () => {
    it("buildPrompt replaces tokens", () => {
        const template = "Hello {{name}}!";
        const result = (0, prompts_1.buildPrompt)(template, { name: "World" });
        expect(result).toBe("Hello World!");
    });
    it("templates are non-empty", () => {
        expect(prompts_1.posterSlidesPrompt.length).toBeGreaterThan(10);
        expect(prompts_1.pitchPrompt.length).toBeGreaterThan(10);
        expect(prompts_1.faqPrompt.length).toBeGreaterThan(10);
    });
});
//# sourceMappingURL=prompts.test.js.map