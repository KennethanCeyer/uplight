<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/logo_dark.svg" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/logo_light.svg" />
    <img src="docs/assets/logo_dark.svg" alt="UpLight Logo" width="84" />
  </picture>
</p>

<h1 align="center">UpLight</h1>
<p align="center">
  <strong>The standard color theme system for up, UpStudio, UpTerm, VS Code, JetBrains, iTerm2, and Microsoft Terminal.</strong>
</p>

<p align="center">
  <a href="https://github.com/KennethanCeyer/uplight/actions/workflows/ci.yml"><img src="https://github.com/KennethanCeyer/uplight/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/variants-Dark%20%7C%20Light%20%7C%20Dusk%20%7C%20Paper-60A5FA" alt="4 Variants" />
  <img src="https://img.shields.io/badge/WCAG-AA%2B%20Verified-34D399" alt="WCAG Verified" />
  <img src="https://img.shields.io/badge/license-Apache--2.0-9BA4B5" alt="License" />
</p>

---

UpLight pairs quiet, flat, minimal-border tonal surfaces with crisp, vivid, WCAG AA+ verified syntax highlighting and a harmonized 16-color ANSI palette. Every target file in `themes/` is generated deterministically from a single pure-`up` source of truth (`src/palette.up`).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_upstudio_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_upstudio_light.webp" />
    <img src="docs/assets/guide_upstudio_dark.webp" alt="UpStudio with UpLight theme on macOS" width="100%" />
  </picture>
</p>

## Variants

| Variant | Mode | Canvas | Primary Ink | Keyword | Type | Function | String | Number |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **UpLight Dark** | Dark | `#111318` | `#ECEFF4` | `#C084FC` | `#38BDF8` | `#60A5FA` | `#4ADE80` | `#FB923C` |
| **UpLight Light** | Light | `#FFFFFF` | `#12161F` | `#7C3AED` | `#0369A1` | `#1D4ED8` | `#15803D` | `#C2410C` |
| **UpLight Dusk** | Dark | `#161925` | `#ECEFF4` | `#D8B4FE` | `#67E8F9` | `#7DD3FC` | `#6EE7B7` | `#FDBA74` |
| **UpLight Paper** | Light | `#FAF8F5` | `#1C1917` | `#7C3AED` | `#0369A1` | `#1D4ED8` | `#15803D` | `#C2410C` |

## Installation Guides (macOS & Cross-Platform)

### iTerm2 (macOS)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_iterm2_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_iterm2_light.webp" />
    <img src="docs/assets/guide_iterm2_dark.webp" alt="iTerm2 with UpLight theme on macOS" width="88%" />
  </picture>
</p>

1. Download `themes/iterm2/UpLight-Dark.itermcolors` (or `UpLight-Light.itermcolors`).
2. Double-click the `.itermcolors` file in Finder to import it into iTerm2.
3. Open **iTerm2 Settings (`Cmd + ,`) -> Profiles -> Colors -> Color Presets...** and select **UpLight-Dark** or **UpLight-Light**.

```bash
curl -fsSLO https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/iterm2/UpLight-Dark.itermcolors
open UpLight-Dark.itermcolors
```

### VS Code

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_vscode_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_vscode_light.webp" />
    <img src="docs/assets/guide_vscode_dark.webp" alt="VS Code with UpLight theme" width="88%" />
  </picture>
</p>

```bash
mkdir -p ~/.vscode/extensions/uplight-theme
cp -r themes/vscode/* ~/.vscode/extensions/uplight-theme/
# Reload VS Code, then press Cmd+K Cmd+T and pick "UpLight Dark"
```

### Microsoft Terminal (Windows Terminal)

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/guide_wt_dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/guide_wt_light.webp" />
    <img src="docs/assets/guide_wt_dark.webp" alt="Microsoft Terminal with UpLight theme" width="88%" />
  </picture>
</p>

1. Press `Ctrl + ,` in Microsoft Terminal and click **Open JSON file**.
2. Add the schemes from `themes/windows-terminal/uplight.json` to your `"schemes"` array.
3. Go to **Profiles -> Defaults -> Appearance -> Color scheme** and pick **UpLight Dark** or **UpLight Light**.

### JetBrains IDEs (IntelliJ IDEA, WebStorm, RustRover, GoLand)

1. Open **Settings (`Cmd + ,`) -> Editor -> Color Scheme**.
2. Click the gear icon next to the Scheme dropdown -> **Import Scheme -> IntelliJ IDEA color scheme (`.icls`)**.
3. Select `themes/jetbrains/UpLight-Dark.icls` or `themes/jetbrains/UpLight-Light.icls`.

### UpStudio & UpTerm (Built-In)

```bash
upstudio --theme uplight-dark .
upterm --theme uplight-dark
```

### Ghostty, Alacritty & Kitty

- **Ghostty:** copy `themes/ghostty/uplight-dark` to `~/.config/ghostty/themes/` and add `theme = uplight-dark`.
- **Alacritty:** import `themes/alacritty/uplight-dark.toml` in `~/.config/alacritty/alacritty.toml`.
- **Kitty:** add `include uplight-dark.conf` from `themes/kitty/` to `~/.config/kitty/kitty.conf`.

## CLI & Automated Verification

```bash
bash scripts/test_all.sh
```

Verifies `up check`, `up lint` (0 issues), `up test --coverage --min-coverage 95`, WCAG AA+ contrast audit, all 36 exported theme targets, and the interactive `.upx` SSR website (`website/`).
