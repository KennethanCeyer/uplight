<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo_dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo_light.svg" />
    <img src="docs/assets/logo_dark.svg" alt="UpLight Logo" width="84" />
  </picture>
</p>

<h1 align="center">UpLight</h1>
<p align="center">
  <strong>Clear pastel sky-blue color theme system for up, UpStudio, UpTerm, VS Code, JetBrains, iTerm2, macOS Terminal, Microsoft Terminal, Ghostty, Alacritty, and Kitty.</strong>
</p>

<p align="center">
  <a href="https://uplight.uplang.dev"><img src="https://img.shields.io/badge/website-uplight.uplang.dev-6FB8FF" alt="Interactive Playground & Palette" /></a>
  <a href="https://github.com/KennethanCeyer/uplight/actions/workflows/ci.yml"><img src="https://github.com/KennethanCeyer/uplight/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/variants-Dark%20%7C%20Light%20%7C%20Dusk%20%7C%20Paper-78E2F0" alt="4 Variants" />
  <img src="https://img.shields.io/badge/WCAG-AA%2B%20Verified-82DFB4" alt="WCAG Verified" />
  <img src="https://img.shields.io/badge/license-Apache--2.0-9AA8BE" alt="License" />
</p>

---

**UpLight** pairs quiet, flat tonal surfaces with a **crisp, airy, clear-pastel palette** anchored in **signature sky blue** (`func`, `class`, `import`, `return`) — balanced with glacier cyan functions, crystal seafoam types, fresh mint strings, soft apricot numbers, and sakura accents (zero harsh neon purple).

Every theme file in `themes/` is generated deterministically from a single pure-`up` source of truth ([`src/palette.up`](src/palette.up)) and verified against WCAG 2.1 AA+ contrast ratios.

- Interactive live editor, palette explorer, and downloads: **[uplight.uplang.dev](https://uplight.uplang.dev)**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_upstudio_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_upstudio_light.webp" />
    <img src="docs/assets/guide_upstudio_dark.webp" alt="UpStudio IDE running UpLight theme" width="100%" />
  </picture>
</p>

---

## Color Philosophy & 4 Variants

| Variant | Mode | Canvas | Primary Ink | Keyword (`func`) | Function | Type | String | Number | Property |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **UpLight Dark** | Dark | `#12161F` | `#EEF3FA` | `#6FB8FF` | `#78E2F0` | `#7AE2C4` | `#9CE3A2` | `#F6BC90` | `#A9CEFA` |
| **UpLight Light** | Light | `#FFFFFF` | `#17202E` | `#1F6FE0` | `#087F9A` | `#0C8375` | `#248246` | `#BA5720` | `#3266BC` |
| **UpLight Dusk** | Dark | `#171D29` | `#F0F5FC` | `#84C4FF` | `#8CE8F4` | `#8CE8CE` | `#AAE8AE` | `#F8C89E` | `#B8D8FC` |
| **UpLight Paper** | Light | `#FAF9F6` | `#1C2430` | `#1E6AD6` | `#087B94` | `#0B7E70` | `#227D43` | `#B6541E` | `#3060B2` |

- **Signature Language Color:** Keywords (`func`, `class`, `import`, `if`, `return`) and UI focus accents share UpLight's clear sky blue (`#6FB8FF` Dark / `#1F6FE0` Light).
- **Zero Harsh Violet:** No garish neon purple or muddy tones; every syntax token on Dark/Dusk passes **WCAG AAA (8.4:1 – 12.6:1)** and every syntax token on Light/Paper passes **WCAG AA (4.65:1 – 5.80:1)**.

---

## Quick Installation Matrix

| Environment | Platforms | Theme Files | Jump to Guide |
| --- | --- | --- | --- |
| **UpStudio** | macOS, Windows, Linux | Built-in + `themes/upstudio/*.json` | [Setup](#1-upstudio-built-in) |
| **UpTerm** | macOS, Windows, Linux | Built-in + `themes/upterm/*.colortheme` | [Setup](#2-upterm-built-in) |
| **VS Code / Cursor / Windsurf** | macOS, Windows, Linux | `themes/vscode/` | [Setup](#3-vs-code-cursor--windsurf) |
| **iTerm2** | macOS | `themes/iterm2/UpLight-*.itermcolors` | [Setup](#4-iterm2-macos) |
| **macOS Terminal.app** | macOS | Profile hex table + `themes/tokens/uplight.json` | [Setup](#5-macos-terminalapp) |
| **Microsoft Terminal** | Windows 11 / 10 | `themes/windows-terminal/uplight.json` | [Setup](#6-microsoft-terminal-windows-terminal) |
| **JetBrains IDEs** | macOS, Windows, Linux | `themes/jetbrains/UpLight-*.icls` | [Setup](#7-jetbrains-ides-intellij-webstorm-rustrover-goland-pycharm) |
| **Ghostty** | macOS, Linux | `themes/ghostty/uplight-*` | [Setup](#8-ghostty) |
| **Alacritty** | macOS, Windows, Linux | `themes/alacritty/uplight-*.toml` | [Setup](#9-alacritty) |
| **Kitty** | macOS, Linux | `themes/kitty/uplight-*.conf` | [Setup](#10-kitty) |
| **Web / CSS & JSON Tokens** | Any | `themes/css/uplight.css`, `themes/tokens/uplight.json` | [Setup](#11-web-css--design-tokens) |

---

## Step-by-Step Installation & Application Guides

### 1. UpStudio (Built-In)

All 4 variants (`uplight-dark`, `uplight-light`, `uplight-dusk`, `uplight-paper`) ship built into UpStudio by default.

1. **GUI Theme Switcher:** Open UpStudio and press **`Cmd + Shift + T`** (macOS) or **`Ctrl + Shift + T`** (Windows / Linux) — or click the Settings gear icon -> **Preferences & UpLight Color Theme** -> pick **Dark**, **Light**, **Dusk**, or **Paper**.
2. **CLI Launch:**
   ```bash
   upstudio --theme uplight-dark .
   upstudio --theme uplight-light .
   upstudio --theme uplight-dusk .
   upstudio --theme uplight-paper .
   ```

---

### 2. UpTerm (Built-In & `.colortheme`)

UpTerm ships with all 4 UpLight variants built in and also supports custom `.colortheme` overrides.

1. **CLI Launch or Live Command:**
   ```bash
   upterm --theme uplight-dark
   # Or switch inside a running UpTerm session:
   # @theme uplight-light
   ```
2. **Install / Update `.colortheme` files manually:**
   - **macOS / Linux (`~/.config/upterm/themes/`):**
     ```bash
     mkdir -p ~/.config/upterm/themes
     for v in uplight-dark uplight-light uplight-dusk uplight-paper; do
       curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/upterm/${v}.colortheme" \
         -o "$HOME/.config/upterm/themes/${v}.colortheme"
     done
     ```
   - **Windows PowerShell (`%APPDATA%\upterm\themes\`):**
     ```powershell
     $dir = "$env:APPDATA\upterm\themes"
     New-Item -ItemType Directory -Force $dir | Out-Null
     @("uplight-dark","uplight-light","uplight-dusk","uplight-paper") | ForEach-Object {
       Invoke-WebRequest "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/upterm/$_.colortheme" -OutFile "$dir\$_.colortheme"
     }
     ```

---

### 3. VS Code, Cursor & Windsurf

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_vscode_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_vscode_light.webp" />
    <img src="docs/assets/guide_vscode_dark.webp" alt="VS Code with UpLight theme" width="90%" />
  </picture>
</p>

Installs all 4 variants (**UpLight Dark**, **UpLight Light**, **UpLight Dusk**, **UpLight Paper**) plus matching integrated terminal ANSI colors and Git gutter markers.

#### macOS & Linux
```bash
# For VS Code (use ~/.cursor/extensions or ~/.windsurf/extensions for Cursor / Windsurf)
EXT="$HOME/.vscode/extensions/uplight-theme"
mkdir -p "$EXT"
for f in package.json uplight-dark-color-theme.json uplight-light-color-theme.json uplight-dusk-color-theme.json uplight-paper-color-theme.json; do
  curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/vscode/$f" -o "$EXT/$f"
done
```

#### Windows (PowerShell)
```powershell
# For VS Code (replace .vscode with .cursor for Cursor)
$ext = "$env:USERPROFILE\.vscode\extensions\uplight-theme"
New-Item -ItemType Directory -Force $ext | Out-Null
@("package.json","uplight-dark-color-theme.json","uplight-light-color-theme.json","uplight-dusk-color-theme.json","uplight-paper-color-theme.json") | ForEach-Object {
  Invoke-WebRequest "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/vscode/$_" -OutFile "$ext\$_"
}
```

#### Apply in Editor
1. Reload the editor: press **`Cmd + Shift + P`** (macOS) or **`Ctrl + Shift + P`** (Windows/Linux) -> run **`Developer: Reload Window`**.
2. Open the Color Theme picker: press **`Cmd + K` then `Cmd + T`** (macOS) or **`Ctrl + K` then `Ctrl + T`** (Windows/Linux).
3. Select **UpLight Dark**, **UpLight Light**, **UpLight Dusk**, or **UpLight Paper**.

---

### 4. iTerm2 (macOS)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_iterm2_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_iterm2_light.webp" />
    <img src="docs/assets/guide_iterm2_dark.webp" alt="iTerm2 with UpLight theme" width="90%" />
  </picture>
</p>

1. Download and import any (or all) `.itermcolors` presets:
   ```bash
   for v in UpLight-Dark UpLight-Light UpLight-Dusk UpLight-Paper; do
     curl -fsSLO "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/iterm2/${v}.itermcolors"
     open "${v}.itermcolors"
   done
   ```
2. Open **iTerm2 Settings (`Cmd + ,`) -> Profiles -> Colors**.
3. Click **Color Presets...** (bottom-right) and choose **UpLight-Dark**, **UpLight-Light**, **UpLight-Dusk**, or **UpLight-Paper**.
4. **Pro Tip (Auto Dark/Light):** Check **"Use different colors for light and dark mode"** at the top of the Colors tab, then select **UpLight-Light** for Light Mode and **UpLight-Dark** for Dark Mode.

---

### 5. macOS Terminal.app

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_terminal_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_terminal_light.webp" />
    <img src="docs/assets/guide_terminal_dark.webp" alt="macOS Terminal.app with UpLight theme" width="90%" />
  </picture>
</p>

1. Open **Terminal.app -> Settings (`Cmd + ,`) -> Profiles**.
2. Click **`+`** (or gear icon -> **Duplicate Profile**) and name it **`UpLight Dark`** (or **`UpLight Light`**).
3. Enter the exact hex colors in the **Background**, **Text**, **Selection**, **Cursor**, and **ANSI Colors** color pickers (Color Sliders -> RGB Sliders -> Hex Color #):

| Slot | UpLight Dark | UpLight Light |
| --- | --- | --- |
| **Background** | `#12161F` | `#FFFFFF` |
| **Text / Bold** | `#EEF3FA` | `#17202E` |
| **Cursor** | `#6FB8FF` | `#1F6FE0` |
| **Selection** | `#243A59` | `#D6E8FF` |
| **ANSI 0–3 (Black / Red / Green / Yellow)** | `#1F2533` `#F4979E` `#9CE3A2` `#F4D488` | `#1F2A3A` `#C83E4F` `#248246` `#A46608` |
| **ANSI 4–7 (Blue / Rose / Cyan / White)** | `#6FB8FF` `#F4A6BA` `#78E2F0` `#DAE4F2` | `#1F6FE0` `#BA416C` `#087F9A` `#E6ECF4` |
| **ANSI 8–11 (Bright Black..Yellow)** | `#56657D` `#F9B4BA` `#BAEFC0` `#FAE3AA` | `#62748C` `#DE5566` `#2E9B56` `#C27D12` |
| **ANSI 12–15 (Bright Blue..White)** | `#99CEFF` `#FAC2D1` `#A2EEF7` `#F4F8FD` | `#3B86F2` `#D15B85` `#1299B8` `#101824` |

4. Click **Default** at the bottom of the Profiles list to make it your default Terminal.app profile.

---

### 6. Microsoft Terminal (Windows Terminal)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_wt_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_wt_light.webp" />
    <img src="docs/assets/guide_wt_dark.webp" alt="Microsoft Terminal with UpLight theme" width="90%" />
  </picture>
</p>

1. Open **Microsoft Terminal** and press **`Ctrl + ,`** to open Settings.
2. Click **Open JSON file** at the bottom-left of the Settings sidebar.
   - Default file path: `%LOCALAPPDATA%\Packages\Microsoft.WindowsTerminal_8wekyb3d8bbwe\LocalState\settings.json`
3. Copy the 4 schemes from [`themes/windows-terminal/uplight.json`](themes/windows-terminal/uplight.json) into your `"schemes": [ ... ]` array.
4. Set `"colorScheme": "UpLight Dark"` (or `"UpLight Light"`, `"UpLight Dusk"`, `"UpLight Paper"`) inside `"profiles" -> "defaults"`:
   ```json
   "profiles": {
     "defaults": {
       "colorScheme": "UpLight Dark"
     }
   }
   ```
5. Save `settings.json` — Windows Terminal reloads the theme immediately without restarting.

---

### 7. JetBrains IDEs (IntelliJ, WebStorm, RustRover, GoLand, PyCharm)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_jetbrains_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_jetbrains_light.webp" />
    <img src="docs/assets/guide_jetbrains_dark.webp" alt="JetBrains IDE with UpLight theme" width="90%" />
  </picture>
</p>

1. Download your preferred `.icls` file from [`themes/jetbrains/`](themes/jetbrains/):
   - `UpLight-Dark.icls`, `UpLight-Light.icls`, `UpLight-Dusk.icls`, or `UpLight-Paper.icls`
2. Open **Settings**:
   - **macOS:** `Cmd + ,` -> **Editor -> Color Scheme**
   - **Windows / Linux:** `Ctrl + Alt + S` -> **Editor -> Color Scheme**
3. Click the **gear icon** next to the Scheme dropdown -> **Import Scheme -> IntelliJ IDEA color scheme (`.icls`)**.
4. Select the downloaded `.icls` file, click **OK**, and click **Apply**.
5. **Direct directory copy (optional):**
   - **macOS:** `~/Library/Application Support/JetBrains/<IDE><Version>/colors/`
   - **Linux:** `~/.config/JetBrains/<IDE><Version>/colors/`
   - **Windows:** `%APPDATA%\JetBrains\<IDE><Version>\colors\`

---

### 8. Ghostty

```bash
mkdir -p ~/.config/ghostty/themes
for v in uplight-dark uplight-light uplight-dusk uplight-paper; do
  curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/ghostty/${v}" \
    -o "$HOME/.config/ghostty/themes/${v}"
done

# Auto-switch between UpLight Dark and UpLight Light with OS appearance:
echo "theme = dark:uplight-dark,light:uplight-light" >> ~/.config/ghostty/config
# Or pin a single variant:
# echo "theme = uplight-dark" >> ~/.config/ghostty/config
```

Press **`Cmd + Shift + ,`** (macOS) or **`Ctrl + Shift + ,`** (Linux) to reload Ghostty config live.

---

### 9. Alacritty

```bash
mkdir -p ~/.config/alacritty/themes
curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/alacritty/uplight-dark.toml" \
  -o "$HOME/.config/alacritty/themes/uplight-dark.toml"
```

Add to `~/.config/alacritty/alacritty.toml` (Windows: `%APPDATA%\alacritty\alacritty.toml`):

```toml
[general]
import = ["~/.config/alacritty/themes/uplight-dark.toml"]
```

---

### 10. Kitty

```bash
mkdir -p ~/.config/kitty
curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/kitty/uplight-dark.conf" \
  -o "$HOME/.config/kitty/uplight-dark.conf"
echo "include uplight-dark.conf" >> ~/.config/kitty/kitty.conf
```

Reload Kitty immediately with **`Ctrl + Shift + F5`** (or **`Cmd + Ctrl + ,`** on macOS).

---

### 11. Web / CSS & Design Tokens

Use [`themes/css/uplight.css`](themes/css/uplight.css) directly in web apps and docs:

```html
<html lang="en" data-uplight="uplight-dark">
  <head>
    <link rel="stylesheet" href="themes/css/uplight.css" />
  </head>
</html>
```

```css
.editor {
  background: var(--ul-bg-canvas);
  color: var(--ul-text-primary);
}
.tok-keyword { color: var(--ul-syn-keyword); } /* #6FB8FF */
.tok-func    { color: var(--ul-syn-func); }    /* #78E2F0 */
.tok-type    { color: var(--ul-syn-type); }    /* #7AE2C4 */
```

For tooling, compilers, and design systems, consume [`themes/tokens/uplight.json`](themes/tokens/uplight.json) — includes HEX, RGB, HSL, role metadata, and WCAG 2.1 contrast ratios for all 40 tokens across all 4 variants.

---

## UpLight CLI, Framing Real Captures & Verification

### CLI Usage
```bash
up build -O3 -o dist/uplight src/main.up
./dist/uplight --list                    # List all 4 variants
./dist/uplight --audit                   # Verify WCAG AA+ contrast & 16 ANSI slots
./dist/uplight --contrast uplight-dark   # Print per-token contrast ratios
./dist/uplight --export themes           # Regenerate all 36 theme files
```

### Framing Real Desktop Captures (Transparent + Subtle 10px Round + Soft Drop Shadow)
To capture any real running application window (iTerm2, Terminal.app, VS Code, IntelliJ IDEA, Windows Terminal, UpStudio) and frame it with subtle 10px rounding, a soft two-layer Gaussian drop shadow, and a transparent RGBA WebP background:

```bash
# On macOS (interactive click-to-capture window -> framed transparent WebP):
bash scripts/capture_macos_real.sh iterm2 dark
bash scripts/capture_macos_real.sh vscode light

# Or frame any existing PNG/WebP screenshot on macOS / Linux:
python3 scripts/frame_real_capture.py raw_window.png docs/assets/guide_vscode_dark.webp --mode dark --radius 10
```

### Full Automated Verification
```bash
bash scripts/test_all.sh
```

Verifies `up check`, `up lint` (0 issues), `up test --coverage --min-coverage 95`, WCAG AA+ contrast audit, all 36 exported theme files, transparent-alpha WebP captures, and the interactive `.upx` SSR website (`website/`).
