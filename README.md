<p align="center">
  <img src="./docs/assets/logo_dark.svg#gh-dark-mode-only" width="84" alt="uplight logo" />
  <img src="./docs/assets/logo_light.svg#gh-light-mode-only" width="84" alt="uplight logo" />
</p>

<h1 align="center">uplight</h1>

<p align="center">
  Pastel color theme system with sky blue keywords for UpStudio, UpTerm, VS Code, JetBrains, iTerm2, macOS Terminal, Microsoft Terminal, Ghostty, Alacritty, and Kitty.
</p>

<p align="center">
  <a href="https://uplight.uplang.dev"><img src="https://img.shields.io/badge/website-uplight.uplang.dev-555555?style=flat&labelColor=222222" alt="Website" /></a>
  <a href="https://github.com/KennethanCeyer/uplight/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/KennethanCeyer/uplight/ci.yml?branch=main&style=flat&label=CI&labelColor=222222" alt="CI" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-555555?style=flat&labelColor=222222" alt="License" /></a>
  <a href="https://github.com/KennethanCeyer/up/releases/tag/v0.5.16"><img src="https://img.shields.io/badge/built%20with-up%20v0.5.16-555555?style=flat&labelColor=222222" alt="Built with up v0.5.16" /></a>
</p>

<p align="center">
  <img src="./docs/assets/guide_upstudio_dark.webp#gh-dark-mode-only" width="820" alt="UpStudio with UpLight Dark" />
  <img src="./docs/assets/guide_upstudio_light.webp#gh-light-mode-only" width="820" alt="UpStudio with UpLight Light" />
</p>

UpLight generates all theme files from [`src/palette.up`](./src/palette.up) across 4 variants (Dark, Light, Dusk, Paper). Language keywords such as `func`, `class`, and `import` use sky blue, paired with cyan functions, seafoam types, mint strings, apricot numbers, and rose decorators. All syntax tokens meet WCAG AA+ contrast against their canvas.

Interactive preview and downloads are available at [uplight.uplang.dev](https://uplight.uplang.dev).

## Variants

| Variant | Mode | Canvas | Ink | Keyword (`func`) | Function | Type | String | Number | Property |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UpLight Dark | Dark | `#0A0C10` | `#F2F5FA` | `#6EB8FF` | `#7FE5F2` | `#7BE5C2` | `#A6E89F` | `#F9C48C` | `#C5DCFA` |
| UpLight Light | Light | `#FFFFFF` | `#0E131B` | `#1864CF` | `#07718A` | `#0A7568` | `#1E753E` | `#B04E18` | `#2858AD` |
| UpLight Dusk | Dark | `#11141B` | `#F3F6FC` | `#7EC2FF` | `#8AEAF6` | `#87ECCB` | `#B2EDA9` | `#FAD09E` | `#CFE2FC` |
| UpLight Paper | Light | `#FAF8F5` | `#131820` | `#1760C6` | `#076C84` | `#0A7063` | `#1C703B` | `#A94A16` | `#2653A4` |

## Install

### UpStudio and UpTerm

All 4 variants (`uplight-dark`, `uplight-light`, `uplight-dusk`, `uplight-paper`) ship built into UpStudio and UpTerm.

```bash
upstudio --theme uplight-dark .
upterm --theme uplight-dark
```

In UpStudio, press `Cmd + Shift + T` on macOS or `Ctrl + Shift + T` on Windows and Linux to switch variants. In UpTerm, run `@theme uplight-light` in the command bar, or place custom `.colortheme` files from [`themes/upterm/`](./themes/upterm/) in `~/.config/upterm/themes/` (`%APPDATA%\upterm\themes\` on Windows).

### VS Code, Cursor, and Windsurf

<p align="center">
  <img src="./docs/assets/guide_vscode_dark.webp#gh-dark-mode-only" width="760" alt="VS Code with UpLight Dark" />
  <img src="./docs/assets/guide_vscode_light.webp#gh-light-mode-only" width="760" alt="VS Code with UpLight Light" />
</p>

macOS / Linux (replace `.vscode` with `.cursor` or `.windsurf` if needed):

```bash
EXT="$HOME/.vscode/extensions/uplight-theme"
mkdir -p "$EXT"
for f in package.json uplight-dark-color-theme.json uplight-light-color-theme.json uplight-dusk-color-theme.json uplight-paper-color-theme.json; do
  curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/vscode/$f" -o "$EXT/$f"
done
```

Windows (PowerShell):

```powershell
$ext = "$env:USERPROFILE\.vscode\extensions\uplight-theme"
New-Item -ItemType Directory -Force $ext | Out-Null
@("package.json","uplight-dark-color-theme.json","uplight-light-color-theme.json","uplight-dusk-color-theme.json","uplight-paper-color-theme.json") | ForEach-Object {
  Invoke-WebRequest "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/vscode/$_" -OutFile "$ext\$_"
}
```

Reload the window (`Developer: Reload Window`), press `Cmd + K` then `Cmd + T` (`Ctrl + K` then `Ctrl + T` on Windows and Linux), and select an UpLight variant.

### iTerm2 (macOS)

<p align="center">
  <img src="./docs/assets/guide_iterm2_dark.webp#gh-dark-mode-only" width="760" alt="iTerm2 with UpLight Dark" />
  <img src="./docs/assets/guide_iterm2_light.webp#gh-light-mode-only" width="760" alt="iTerm2 with UpLight Light" />
</p>

```bash
for v in UpLight-Dark UpLight-Light UpLight-Dusk UpLight-Paper; do
  curl -fsSLO "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/iterm2/${v}.itermcolors"
  open "${v}.itermcolors"
done
```

Open iTerm2 Settings (`Cmd + ,`), go to Profiles > Colors > Color Presets, and pick a preset. Enable "Use different colors for light and dark mode" to switch between UpLight-Light and UpLight-Dark automatically.

### macOS Terminal.app

<p align="center">
  <img src="./docs/assets/guide_terminal_dark.webp#gh-dark-mode-only" width="760" alt="macOS Terminal with UpLight Dark" />
  <img src="./docs/assets/guide_terminal_light.webp#gh-light-mode-only" width="760" alt="macOS Terminal with UpLight Light" />
</p>

Open Terminal Settings (`Cmd + ,`) > Profiles, create a new profile, and enter the hex values below in the RGB color sliders:

| Slot | UpLight Dark | UpLight Light |
| --- | --- | --- |
| Background | `#0A0C10` | `#FFFFFF` |
| Text | `#F2F5FA` | `#0E131B` |
| Cursor | `#6EB8FF` | `#1864CF` |
| Selection | `#1A3252` | `#CCE2FF` |
| ANSI 0 to 3 (Black, Red, Green, Yellow) | `#1A1E26` `#F7969B` `#A6E89F` `#F7DA8C` | `#171D26` `#BE3445` `#1E753E` `#9A5D06` |
| ANSI 4 to 7 (Blue, Rose, Cyan, White) | `#6EB8FF` `#F7A6BE` `#7FE5F2` `#E2E8F2` | `#1864CF` `#AE3762` `#07718A` `#E6E8EC` |
| ANSI 8 to 11 (Bright Black to Yellow) | `#768092` `#FBB5B9` `#C2F2BC` `#FCE8AD` | `#5B6778` `#D44859` `#288D4E` `#B4710E` |
| ANSI 12 to 15 (Bright Blue to White) | `#99CEFF` `#FBC4D4` `#A8F0F8` `#F7FAFE` | `#327BE6` `#C54E78` `#108AA6` `#0E131B` |

### Microsoft Terminal (Windows)

<p align="center">
  <img src="./docs/assets/guide_wt_dark.webp#gh-dark-mode-only" width="760" alt="Microsoft Terminal with UpLight Dark" />
  <img src="./docs/assets/guide_wt_light.webp#gh-light-mode-only" width="760" alt="Microsoft Terminal with UpLight Light" />
</p>

Press `Ctrl + ,` in Microsoft Terminal and click **Open JSON file**. Copy the schemes from [`themes/windows-terminal/uplight.json`](./themes/windows-terminal/uplight.json) into `"schemes"`, then set `"colorScheme": "UpLight Dark"` (or Light, Dusk, Paper) under `"profiles" > "defaults"`.

### JetBrains IDEs

<p align="center">
  <img src="./docs/assets/guide_jetbrains_dark.webp#gh-dark-mode-only" width="760" alt="JetBrains IDE with UpLight Dark" />
  <img src="./docs/assets/guide_jetbrains_light.webp#gh-light-mode-only" width="760" alt="JetBrains IDE with UpLight Light" />
</p>

Download an `.icls` file from [`themes/jetbrains/`](./themes/jetbrains/). Open Settings (`Cmd + ,` on macOS, `Ctrl + Alt + S` on Windows and Linux) > Editor > Color Scheme, click the gear icon, and select Import Scheme > IntelliJ IDEA color scheme (`.icls`).

### Ghostty, Alacritty, and Kitty

Ghostty:

```bash
mkdir -p ~/.config/ghostty/themes
for v in uplight-dark uplight-light uplight-dusk uplight-paper; do
  curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/ghostty/${v}" \
    -o "$HOME/.config/ghostty/themes/${v}"
done
echo "theme = dark:uplight-dark,light:uplight-light" >> ~/.config/ghostty/config
```

Alacritty:

```bash
mkdir -p ~/.config/alacritty/themes
curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/alacritty/uplight-dark.toml" \
  -o "$HOME/.config/alacritty/themes/uplight-dark.toml"
```

Add `import = ["~/.config/alacritty/themes/uplight-dark.toml"]` under `[general]` in `~/.config/alacritty/alacritty.toml`.

Kitty:

```bash
mkdir -p ~/.config/kitty
curl -fsSL "https://raw.githubusercontent.com/KennethanCeyer/uplight/main/themes/kitty/uplight-dark.conf" \
  -o "$HOME/.config/kitty/uplight-dark.conf"
echo "include uplight-dark.conf" >> ~/.config/kitty/kitty.conf
```

### Web CSS and JSON tokens

Import [`themes/css/uplight.css`](./themes/css/uplight.css) and set `data-uplight="uplight-dark"` on the `html` element, or consume [`themes/tokens/uplight.json`](./themes/tokens/uplight.json) directly for HEX, RGB, HSL, and contrast values.

<details>
<summary>CLI, capture framing, and building from source (standalone up v0.5.16)</summary>

`uplight` pins `up = "0.5.16"` under `[toolchain]` in [`upkg.toml`](./upkg.toml). Install the standalone `up v0.5.16` toolchain (with embedded LLVM 18 + LLD, no Zig or external C compiler required):

```bash
curl -fsSL https://raw.githubusercontent.com/KennethanCeyer/up/v0.5.16/install.sh | UP_VERSION=0.5.16 sh
up version --verbose
up build -O3 -o dist/uplight src/main.up
./dist/uplight --version
./dist/uplight --list
./dist/uplight check-contrast --json
./dist/uplight export --format css
./dist/uplight export --format vscode --theme uplight-light
./dist/uplight --export themes
```

To frame real desktop captures with subtle 10px rounding, soft drop shadow, and transparent WebP background:

```bash
# macOS interactive window capture
bash scripts/capture_macos_real.sh iterm2 dark

# Or frame an existing screenshot
python3 scripts/frame_real_capture.py raw_window.png docs/assets/guide_vscode_dark.webp --mode dark --radius 10
```

Run the full check suite:

```bash
bash scripts/test_all.sh
```

</details>

## License

[Apache-2.0](./LICENSE)
