# pi-powershell-default

A [pi](https://github.com/earendil-works/pi) extension that makes **PowerShell 7 the default terminal tool on Windows** — while keeping the built-in `bash` tool fully available.

## Why

pi's default coding toolset ships `read / bash / edit / write`. On Windows, the `bash` tool depends on discovering a Git Bash / MSYS2 installation — pi checks known locations, then resolves through `where git.exe` and `git var GIT_SHELL_PATH` with short timeouts. When Git is installed outside the default directories (or the system is busy), that discovery can fail intermittently with `No bash shell found`.

Meanwhile PowerShell 7 (`pwsh`) is fast, modern, and natively at home on Windows. This extension:

- **Adds a `powershell` tool** built on pi's own `createPowerShellTool` factory — it prefers PowerShell 7 (`pwsh.exe` on PATH, then `%ProgramFiles%\PowerShell\7\pwsh.exe`) and falls back to Windows PowerShell 5.1 if 7 is not installed.
- **Makes it the default** via system-prompt guidance: the agent runs commands through `powershell` and reaches for `bash` only when POSIX-specific tooling is genuinely needed (`grep`, `sed`, `awk`, `cygpath`, …).
- **Keeps bash untouched.** If you also want bash itself to stop depending on dynamic discovery, pin it in `~/.pi/agent/settings.json`:

  ```json
  {
    "shellPath": "E:\\Git\\bin\\bash.exe"
  }
  ```

  Adjust the path to wherever your bash lives (`where bash.exe`, or inside Git Bash: `cygpath -w /usr/bin/bash`).

## Install

```bash
# From npm (once published)
pi install npm:pi-powershell-default

# From a local checkout
pi install ./pi-powershell-default

# Try it once without installing
pi -e ./pi-powershell-default
```

Requires **pi >= 1.8.0** (that release exports `createPowerShellTool`) and works on Windows only — the extension is a no-op on Linux/macOS.

## What the agent sees

- A `powershell` tool executing commands with `pwsh -NoProfile -NonInteractive -Command`.
- Prompt rules steering it to default to PowerShell, with bash as the escape hatch for Unix tooling.
- A footer status line showing the detected engine, e.g. `pwsh 7.6.11 (default shell)`.

Everything else (output truncation, UTF-8 handling, Windows PowerShell 5.1 exit-code fixes, TUI rendering) is inherited from pi's built-in PowerShell tool implementation, so behavior stays native.

## Notes & limits

- The `!` / `!!` interactive shell prefix still runs bash. That is intentional — it is a user-typed bash entry point. Use `!pwsh -NoProfile -Command "..."` for one-off PowerShell.
- PowerShell 7 is strongly recommended (Windows PowerShell 5.1 works but is slower and has known stderr quirks pi works around).
- No runtime dependencies; only pi's own mapped imports are used.

## License

[MIT](./LICENSE)
