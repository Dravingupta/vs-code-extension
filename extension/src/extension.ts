import * as vscode from "vscode";
import path from "path";
import { askQuestion, clearApiKey, generateProjectAssets, setApiKey } from "./gemini";
import { ProjectInput, ProjectRecord } from "./types";
import { hashProject } from "./utils/hash";

let panel: vscode.WebviewPanel | undefined;

const GLOBAL_PROJECTS_KEY = "projectPitcher.projects";

function getMediaPath(webview: vscode.Webview, extensionUri: vscode.Uri, file: string): string {
  const filePath = vscode.Uri.joinPath(extensionUri, "src", "webview", "dist", file);
  return webview.asWebviewUri(filePath).toString();
}

function getHtml(webview: vscode.Webview, extensionUri: vscode.Uri): string {
  const scriptUri = getMediaPath(webview, extensionUri, "main.js");
  const styleUri = getMediaPath(webview, extensionUri, "styles.css");
  const nonce = Date.now().toString();

  return /* html */ `<!DOCTYPE html>
  <html lang="en">
    <head>
      <meta charset="UTF-8" />
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${webview.cspSource} https: data:; script-src 'nonce-${nonce}' https://cdn.tailwindcss.com; style-src ${webview.cspSource} 'unsafe-inline' https://cdn.tailwindcss.com; font-src ${webview.cspSource} https://fonts.googleapis.com https://fonts.gstatic.com;">
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <link rel="stylesheet" href="${styleUri}" />
      <script nonce="${nonce}" src="https://cdn.tailwindcss.com"></script>
      <title>Project Pitcher</title>
    </head>
    <body class="bg-slate-50 text-slate-900">
      <div id="root"></div>
      <script nonce="${nonce}" src="${scriptUri}"></script>
    </body>
  </html>`;
}

function getSavedProjects(context: vscode.ExtensionContext): ProjectRecord[] {
  return context.globalState.get<ProjectRecord[]>(GLOBAL_PROJECTS_KEY, []);
}

async function saveProjects(context: vscode.ExtensionContext, projects: ProjectRecord[]) {
  await context.globalState.update(GLOBAL_PROJECTS_KEY, projects);
}

function findProject(projects: ProjectRecord[], id: string): ProjectRecord | undefined {
  return projects.find((p) => p.id === id);
}

async function handleSetApiKey(secretStorage: vscode.SecretStorage) {
  const key = await vscode.window.showInputBox({
    prompt: "Enter Gemini API key",
    ignoreFocusOut: true,
    password: true
  });
  if (!key) {
    vscode.window.showWarningMessage("No API key entered.");
    return;
  }
  await setApiKey(secretStorage, key.trim());
  vscode.window.showInformationMessage("Gemini API key saved securely.");
}

function postState(state: unknown) {
  if (panel) {
    panel.webview.postMessage(state);
  }
}

function createPanel(context: vscode.ExtensionContext) {
  if (panel) {
    panel.reveal();
    return;
  }

  panel = vscode.window.createWebviewPanel(
    "projectPitcher",
    "Project Pitcher",
    vscode.ViewColumn.One,
    {
      enableScripts: true,
      retainContextWhenHidden: true,
      localResourceRoots: [vscode.Uri.joinPath(context.extensionUri, "src", "webview", "dist")]
    }
  );

  panel.webview.html = getHtml(panel.webview, context.extensionUri);

  panel.onDidDispose(() => {
    panel = undefined;
  });

  panel.webview.onDidReceiveMessage(async (msg) => {
    const mockMode = vscode.workspace.getConfiguration().get<boolean>("projectPitcher.mockMode", false);
    const projects = getSavedProjects(context);
    switch (msg.type) {
      case "ready": {
        postState({ type: "init", data: { projects } });
        break;
      }
      case "generate": {
        const input = msg.payload as ProjectInput;
        postState({ type: "status", payload: { message: "Generating...", kind: "info" } });
        try {
          const assets = await generateProjectAssets(context.secrets, input, mockMode);
          const id = hashProject(input);
          const existing = findProject(projects, id);
          const record: ProjectRecord = {
            ...input,
            id,
            updatedAt: Date.now(),
            assets
          };
          let updated: ProjectRecord[];
          if (existing) {
            updated = projects.map((p) => (p.id === id ? record : p));
          } else {
            updated = [record, ...projects];
          }
          await saveProjects(context, updated);
          postState({ type: "generated", payload: record });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          postState({ type: "error", payload: message });
        }
        break;
      }
      case "ask": {
        const { project, question } = msg.payload as { project: ProjectInput; question: string };
        try {
          const response = await askQuestion(context.secrets, { projectContext: project, question }, mockMode);
          postState({ type: "answer", payload: response });
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          postState({ type: "error", payload: message });
        }
        break;
      }
      case "saveProject": {
        const record = msg.payload as ProjectRecord;
        const existing = findProject(projects, record.id);
        const updated = existing
          ? projects.map((p) => (p.id === record.id ? record : p))
          : [record, ...projects];
        await saveProjects(context, updated);
        postState({ type: "saved", payload: record });
        break;
      }
      case "deleteProject": {
        const id = msg.payload as string;
        const updated = projects.filter((p) => p.id !== id);
        await saveProjects(context, updated);
        postState({ type: "deleted", payload: id });
        break;
      }
      case "exportProject": {
        const record = msg.payload as ProjectRecord;
        const uri = await vscode.window.showSaveDialog({
          filters: { JSON: ["json"] },
          saveLabel: "Export Project JSON",
          defaultUri: vscode.Uri.file(path.join(process.cwd(), `${record.title}.json`))
        });
        if (uri) {
          await vscode.workspace.fs.writeFile(uri, Buffer.from(JSON.stringify(record, null, 2), "utf8"));
          vscode.window.showInformationMessage("Project exported.");
        }
        break;
      }
      case "exportProjectList": {
        const uri = await vscode.window.showSaveDialog({
          filters: { JSON: ["json"] },
          saveLabel: "Export Projects JSON",
          defaultUri: vscode.Uri.file(path.join(process.cwd(), `project-pitcher-projects.json`))
        });
        if (uri) {
          await vscode.workspace.fs.writeFile(uri, Buffer.from(JSON.stringify(projects, null, 2), "utf8"));
          vscode.window.showInformationMessage("Projects exported.");
        }
        break;
      }
      case "setApiKey": {
        await handleSetApiKey(context.secrets);
        break;
      }
    }
  });
}

async function importExamples(context: vscode.ExtensionContext) {
  const examples: ProjectRecord[] = [
    {
      id: "example-1",
      title: "Vision Scout",
      shortDesc: "Edge vision inference with auto-labeling and offline-first UX.",
      repoUrl: "https://github.com/example/vision-scout",
      audience: "Hackathon",
      updatedAt: Date.now(),
      assets: undefined
    },
    {
      id: "example-2",
      title: "DataPulse",
      shortDesc: "Streaming BI dashboard with anomaly alerts and smart summaries.",
      repoUrl: "https://github.com/example/datapulse",
      audience: "Conference",
      updatedAt: Date.now(),
      assets: undefined
    }
  ];

  const current = getSavedProjects(context);
  const merged = [...examples, ...current.filter((p) => !examples.find((e) => e.id === p.id))];
  await saveProjects(context, merged);
  vscode.window.showInformationMessage("Example projects imported.");
  if (panel) {
    postState({ type: "init", data: { projects: merged } });
  }
}

export function activate(context: vscode.ExtensionContext) {
  context.subscriptions.push(
    vscode.commands.registerCommand("projectPitcher.open", () => {
      createPanel(context);
    }),
    vscode.commands.registerCommand("projectPitcher.generate", () => {
      createPanel(context);
      postState({ type: "triggerGenerate" });
    }),
    vscode.commands.registerCommand("projectPitcher.ask", () => {
      createPanel(context);
      postState({ type: "triggerAsk" });
    }),
    vscode.commands.registerCommand("projectPitcher.setApiKey", async () => {
      await handleSetApiKey(context.secrets);
    }),
    vscode.commands.registerCommand("projectPitcher.clearApiKey", async () => {
      await clearApiKey(context.secrets);
      vscode.window.showInformationMessage("Gemini API key cleared.");
    }),
    vscode.commands.registerCommand("projectPitcher.importExamples", async () => {
      await importExamples(context);
    })
  );
}

export function deactivate() {
  // no-op
}

