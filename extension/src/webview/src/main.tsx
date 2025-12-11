/* eslint-disable @typescript-eslint/no-explicit-any */
declare const acquireVsCodeApi: any;
/* eslint-enable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { FAQ, GeneratedAssets, ProjectInput, ProjectRecord } from "../../types";

const vscode = acquireVsCodeApi();

type Status = { message: string; kind: "info" | "success" | "error" } | null;

const defaultInput: ProjectInput = {
  title: "",
  shortDesc: "",
  repoUrl: "",
  audience: "Hackathon"
};

function useVsMessages(onMessage: (event: MessageEvent<any>) => void) {
  useEffect(() => {
    const handler = (event: MessageEvent<any>) => onMessage(event);
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [onMessage]);
}

export function ProjectForm({
  value,
  onChange,
  onGenerate
}: {
  value: ProjectInput;
  onChange: (val: ProjectInput) => void;
  onGenerate: () => void;
}) {
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Project Details</h2>
        <button className="button-secondary" onClick={onGenerate}>
          Generate All
        </button>
      </div>
      <label className="block space-y-1">
        <span className="section-title">Title</span>
        <input
          className="input"
          value={value.title}
          onChange={(e) => onChange({ ...value, title: e.target.value })}
          placeholder="Project title"
        />
      </label>
      <label className="block space-y-1">
        <span className="section-title">Short Description</span>
        <textarea
          className="input"
          value={value.shortDesc}
          rows={3}
          onChange={(e) => onChange({ ...value, shortDesc: e.target.value })}
          placeholder="One-liner description"
        />
      </label>
      <label className="block space-y-1">
        <span className="section-title">GitHub URL (optional)</span>
        <input
          className="input"
          value={value.repoUrl || ""}
          onChange={(e) => onChange({ ...value, repoUrl: e.target.value })}
          placeholder="https://github.com/..."
        />
      </label>
      <label className="block space-y-1">
        <span className="section-title">Audience</span>
        <select
          className="input"
          value={value.audience}
          onChange={(e) => onChange({ ...value, audience: e.target.value as any })}
        >
          <option>Hackathon</option>
          <option>Conference</option>
          <option>Interview</option>
        </select>
      </label>
      <div className="flex flex-wrap gap-2">
        <button className="button-primary" onClick={onGenerate}>
          Generate
        </button>
        <button
          className="button-secondary"
          onClick={() => vscode.postMessage({ type: "setApiKey" })}
        >
          Set API Key
        </button>
      </div>
    </div>
  );
}

export function PosterPreview({ poster }: { poster?: GeneratedAssets["poster"] }) {
  if (!poster) return <Placeholder title="Poster" />;
  return (
    <div className="card">
      <h3 className="text-lg font-semibold mb-1">{poster.headline}</h3>
      <p className="text-slate-600 mb-2">{poster.tagline}</p>
      <ul className="list-disc pl-5 space-y-1 text-sm">
        {poster.bullets.map((b, i) => (
          <li key={i}>{b}</li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-slate-500">Tech: {poster.technologies}</p>
    </div>
  );
}

export function SlidesPreview({ slides }: { slides?: string[] }) {
  if (!slides) return <Placeholder title="Slides" />;
  return (
    <div className="card">
      <h3 className="font-semibold mb-2">Slides (6 bullets)</h3>
      <ol className="list-decimal pl-5 space-y-1 text-sm">
        {slides.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
    </div>
  );
}

export function PitchPanel({ pitch }: { pitch?: string }) {
  const speak = () => {
    if (!pitch) return;
    const utter = new SpeechSynthesisUtterance(pitch);
    utter.rate = 1;
    speechSynthesis.speak(utter);
  };
  if (!pitch) return <Placeholder title="Pitch" />;
  return (
    <div className="card space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Pitch</h3>
        <button className="button-secondary" onClick={speak}>
          Play
        </button>
      </div>
      <p className="text-sm leading-relaxed whitespace-pre-line">{pitch}</p>
    </div>
  );
}

export function FAQList({ faqs }: { faqs?: FAQ[] }) {
  if (!faqs) return <Placeholder title="FAQs" />;
  return (
    <div className="card">
      <h3 className="font-semibold mb-2">FAQs</h3>
      <div className="space-y-2">
        {faqs.map((f, i) => (
          <details key={i} className="border border-slate-200 rounded-lg p-2">
            <summary className="font-medium text-sm">
              {f.q} <span className="text-xs text-slate-500">[{f.difficulty}]</span>
            </summary>
            <p className="text-sm mt-1 text-slate-700">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function LiveQAModal({
  open,
  onClose,
  onSubmit,
  answer
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (question: string) => void;
  answer: { answer?: string; demoSuggestion?: string; error?: string } | null;
}) {
  const [question, setQuestion] = useState("");
  if (!open) return null;
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-lg">Live Q&A</h3>
          <button onClick={onClose} className="text-sm text-slate-600">
            Close
          </button>
        </div>
        <textarea
          className="input"
          rows={3}
          placeholder="Ask a question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
        />
        <div className="flex gap-2">
          <button className="button-primary" onClick={() => onSubmit(question)}>
            Ask
          </button>
          <button className="button-secondary" onClick={() => setQuestion("")}>
            Clear
          </button>
        </div>
        {answer?.answer && (
          <div className="border border-slate-200 rounded-lg p-3 space-y-1 text-sm">
            <p className="font-medium">Answer</p>
            <p>{answer.answer}</p>
            {answer.demoSuggestion && (
              <p className="text-xs text-slate-600">Demo suggestion: {answer.demoSuggestion}</p>
            )}
            <button
              className="button-secondary mt-2"
              onClick={() => navigator.clipboard.writeText(answer.answer || "")}
            >
              Copy
            </button>
          </div>
        )}
        {answer?.error && <p className="text-sm text-red-600">{answer.error}</p>}
      </div>
    </div>
  );
}

export function ProjectList({
  projects,
  onSelect,
  onDelete
}: {
  projects: ProjectRecord[];
  onSelect: (p: ProjectRecord) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="sidebar space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">Saved Projects</h3>
        <button
          className="text-xs text-indigo-600"
          onClick={() => vscode.postMessage({ type: "setApiKey" })}
        >
          Set Key
        </button>
      </div>
      {projects.length === 0 && <p className="text-sm text-slate-500">No saved projects yet.</p>}
      <div className="space-y-2">
        {projects.map((p) => (
          <div
            key={p.id}
            className="border border-slate-200 rounded-lg p-2 hover:border-indigo-400 transition"
          >
            <div className="flex items-center justify-between">
              <button className="text-left" onClick={() => onSelect(p)}>
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-slate-500">{p.audience}</p>
              </button>
              <button className="text-xs text-red-500" onClick={() => onDelete(p.id)}>
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
      <button
        className="button-secondary w-full"
        onClick={() => vscode.postMessage({ type: "exportProjectList" })}
      >
        Export All (JSON)
      </button>
    </div>
  );
}

function Placeholder({ title }: { title: string }) {
  return (
    <div className="card text-sm text-slate-500">
      <p>{title} not generated yet.</p>
    </div>
  );
}

function Dashboard() {
  const [input, setInput] = useState<ProjectInput>(defaultInput);
  const [assets, setAssets] = useState<GeneratedAssets | undefined>();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [status, setStatus] = useState<Status>(null);
  const [qaOpen, setQaOpen] = useState(false);
  const [qaAnswer, setQaAnswer] = useState<{ answer?: string; demoSuggestion?: string; error?: string } | null>(
    null
  );
  const [needKey, setNeedKey] = useState(false);

  useEffect(() => {
    vscode.postMessage({ type: "ready" });
  }, []);

  useVsMessages((event) => {
    const msg = event.data;
    if (msg.type === "init") {
      setProjects(msg.data.projects || []);
    }
    if (msg.type === "status") {
      setStatus({ message: msg.payload.message, kind: msg.payload.kind });
    }
    if (msg.type === "generated") {
      const record = msg.payload as ProjectRecord;
      setAssets(record.assets);
      setProjects((prev) => {
        const exists = prev.find((p) => p.id === record.id);
        if (exists) return prev.map((p) => (p.id === record.id ? record : p));
        return [record, ...prev];
      });
      setStatus({ message: "Generated successfully", kind: "success" });
    }
    if (msg.type === "error") {
      const message: string = msg.payload;
      if (message.toLowerCase().includes("api key")) {
        setNeedKey(true);
      }
      setStatus({ message, kind: "error" });
    }
    if (msg.type === "answer") {
      setQaAnswer(msg.payload);
    }
    if (msg.type === "saved") {
      const record = msg.payload as ProjectRecord;
      setProjects((prev) => {
        const exists = prev.find((p) => p.id === record.id);
        if (exists) return prev.map((p) => (p.id === record.id ? record : p));
        return [record, ...prev];
      });
      setStatus({ message: "Project saved", kind: "success" });
    }
    if (msg.type === "deleted") {
      const id = msg.payload as string;
      setProjects((prev) => prev.filter((p) => p.id !== id));
    }
  });

  const handleGenerate = () => {
    setNeedKey(false);
    setStatus({ message: "Submitting to Gemini...", kind: "info" });
    vscode.postMessage({ type: "generate", payload: input });
  };

  const handleAsk = (question: string) => {
    if (!question) return;
    setQaAnswer(null);
    vscode.postMessage({ type: "ask", payload: { project: input, question } });
  };

  const handleSelectProject = (p: ProjectRecord) => {
    setInput({
      title: p.title,
      shortDesc: p.shortDesc,
      repoUrl: p.repoUrl,
      audience: p.audience
    });
    setAssets(p.assets);
  };

  const handleDeleteProject = (id: string) => {
    vscode.postMessage({ type: "deleteProject", payload: id });
  };

  const exportJson = () => {
    if (!assets) return;
    const record: ProjectRecord = {
      ...input,
      id: input.title || "project",
      updatedAt: Date.now(),
      assets
    };
    vscode.postMessage({ type: "exportProject", payload: record });
  };

  const hasAssets = useMemo(() => Boolean(assets), [assets]);

  return (
    <div className="min-h-screen p-4 lg:p-6 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Project Pitcher</h1>
          <p className="text-slate-600 text-sm">
            Create posters, slides, pitches, abstracts, FAQs, and run live Q&A.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="button-secondary" onClick={() => window.print()}>
            Print to PDF
          </button>
          <button className="button-secondary" onClick={exportJson} disabled={!hasAssets}>
            Export JSON
          </button>
          <button className="button-primary" onClick={() => setQaOpen(true)}>
            Live Q&A
          </button>
        </div>
      </header>

      {status && (
        <div
          className={`border rounded-lg p-3 text-sm ${
            status.kind === "error"
              ? "bg-red-50 border-red-200 text-red-700"
              : status.kind === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700"
              : "bg-slate-100 border-slate-200 text-slate-700"
          }`}
        >
          {status.message}
        </div>
      )}

      {needKey && (
        <div className="card border-amber-200 bg-amber-50">
          <p className="text-sm mb-2">
            API key missing. Click below to set your Gemini API key (stored securely in SecretStorage).
          </p>
          <button className="button-primary" onClick={() => vscode.postMessage({ type: "setApiKey" })}>
            Set API Key
          </button>
        </div>
      )}

      <div className="grid lg:grid-cols-[1fr_18rem] gap-4">
        <div className="space-y-3">
          <ProjectForm value={input} onChange={setInput} onGenerate={handleGenerate} />
          <div className="grid md:grid-cols-2 gap-3">
            <PosterPreview poster={assets?.poster} />
            <SlidesPreview slides={assets?.slides} />
            <PitchPanel pitch={assets?.pitch} />
            <FAQList faqs={assets?.faqs} />
          </div>
        </div>
        <ProjectList projects={projects} onSelect={handleSelectProject} onDelete={handleDeleteProject} />
      </div>

      <LiveQAModal open={qaOpen} onClose={() => setQaOpen(false)} onSubmit={handleAsk} answer={qaAnswer} />
    </div>
  );
}

const root = createRoot(document.getElementById("root")!);
root.render(<Dashboard />);

