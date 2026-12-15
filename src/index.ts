/**
 * pi-powershell-default
 *
 * A pi (https://github.com/earendil-works/pi) extension that makes PowerShell 7
 * the default terminal tool on Windows, while keeping the built-in `bash` tool
 * fully available.
 *
 * What it does:
 *  1. Registers a `powershell` tool built on pi's own `createPowerShellTool`
 *     factory. That factory prefers PowerShell 7 (`pwsh.exe` on PATH, then
 *     `%ProgramFiles%\PowerShell\7\pwsh.exe`) and falls back to Windows
 *     PowerShell 5.1. It inherits pi's battle-tested execution path: UTF-8
 *     output handling, exit-code fixes for Windows PowerShell 5.1, output
 *     truncation, and TUI rendering (inherited per-slot because the tool
 *     registers under the built-in `powershell` name).
 *  2. Contributes system-prompt guidance so the agent treats `powershell`
 *     as the default command runner and reaches for `bash` only when
 *     POSIX-specific tooling is actually needed.
 *
 * The built-in `bash` tool is intentionally NOT touched. To make bash itself
 * reliable on Windows (pi otherwise discovers Git Bash dynamically with
 * short timeouts, which can fail intermittently), point `shellPath` in
 * settings.json at your bash.exe:
 *
 *   { "shellPath": "E:\\Git\\bin\\bash.exe" }
 *
 * Requires pi >= 1.8.0 (exports `createPowerShellTool`).
 */

import {
	createPowerShellTool,
	type ExtensionAPI,
} from "@earendil-works/pi-coding-agent";

const DEFAULT_GUIDELINES = [
	"Default to powershell for all terminal commands; it is the primary shell on Windows.",
	"Use bash only when POSIX-specific tooling (grep, sed, awk, cygpath, and similar) is required; bash remains fully available.",
	"You can inspect PI_* environment variables for current model and session details.",
];

export default function (pi: ExtensionAPI) {
	// PowerShell is a Windows-only concern; stay a no-op elsewhere so the
	// extension is safe to install on every machine.
	if (process.platform !== "win32") {
		return;
	}

	// Registering under the built-in `powershell` name means:
	//  - If pi already exposes its built-in powershell tool, ours replaces it
	//    (same-name override is a documented extension mechanism).
	//  - If it does not (default coding toolset ships only read/bash/edit/write),
	//    this adds it.
	//  - Any renderCall/renderResult slot we leave out inherits the built-in
	//    renderer, so TUI output looks native.
	pi.registerTool({
		...createPowerShellTool(process.cwd()),
		label: "PowerShell 7",
		promptSnippet: "Execute PowerShell 7 commands — the default terminal tool on Windows",
		promptGuidelines: DEFAULT_GUIDELINES,
	});

	// Best-effort status probe so the user can see at a glance which engine
	// is backing the tool. Never blocks or fails startup.
	pi.on("session_start", async (_event, ctx) => {
		if (!ctx.hasUI) return;
		try {
			const probe = await pi.exec(
				"pwsh.exe",
				["-NoProfile", "-NonInteractive", "-Command", "$PSVersionTable.PSVersion.ToString()"],
				{ timeout: 5000 },
			);
			if (probe.code === 0 && probe.stdout.trim()) {
				ctx.ui.setStatus(
					"powershell-default",
					`pwsh ${probe.stdout.trim()} (default shell)`,
				);
			} else {
				ctx.ui.setStatus("powershell-default", undefined);
				ctx.ui.notify(
					"pi-powershell-default: pwsh.exe not found — falling back to Windows PowerShell 5.1. Install PowerShell 7 for the best experience.",
					"warning",
				);
			}
		} catch {
			// Probe failures must never surface as extension errors.
			ctx.ui.setStatus("powershell-default", undefined);
		}
	});
}
