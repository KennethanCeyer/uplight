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
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/KennethanCeyer/uplight?style=flat&label=license&labelColor=222222&color=555555" alt="License" /></a>
  <a href="https://github.com/KennethanCeyer/up"><img src="https://img.shields.io/badge/built%20with-up-555555?style=flat&labelColor=222222" alt="Built with up" /></a>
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
| UpLight Dark | Dark | `#12161F` | `#EEF3FA` | `#6FB8FF` | `#78E2F0` | `#7AE2C4` | `#9CE3A2` | `#F6BC90` | `#A9CEFA` |
| UpLight Light | Light | `#FFFFFF` | `#17202E` | `#1F6FE0` | `#087F9A` | `#0C8375` | `#248246` | `#BA5720` | `#3266BC` |
| UpLight Dusk | Dark | `#171D29` | `#F0F5FC` | `#84C4FF` | `#8CE8F4` | `#8CE8CE` | `#AAE8AE` | `#F8C89E` | `#B8D8FC` |
| UpLight Paper | Light | `#FAF9F6` | `#1C2430` | `#1E6AD6` | `#087B94` | `#0B7E70` | `#227D43` | `#B6541E` | `#3060B2` |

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
| Background | `#12161F` | `#FFFFFF` |
| Text | `#EEF3FA` | `#17202E` |
| Cursor | `#6FB8FF` | `#1F6FE0` |
| Selection | `#243A59` | `#D6E8FF` |
| ANSI 0 to 3 (Black, Red, Green, Yellow) | `#1F2533` `#F4979E` `#9CE3A2` `#F4D488` | `#1F2A3A` `#C83E4F` `#248246` `#A46608` |
| ANSI 4 to 7 (Blue, Rose, Cyan, White) | `#6FB8FF` `#F4A6BA` `#78E2F0` `#DAE4F2` | `#1F6FE0` `#BA416C` `#087F9A` `#E6ECF4` |
| ANSI 8 to 11 (Bright Black to Yellow) | `#56657D` `#F9B4BA` `#BAEFC0` `#FAE3AA` | `#62748C` `#DE5566` `#2E9B56` `#C27D12` |
| ANSI 12 to 15 (Bright Blue to White) | `#99CEFF` `#FAC2D1` `#A2EEF7` `#F4F8FD` | `#3B86F2` `#D15B85` `#1299B8` `#101824` |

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
<summary>CLI, capture framing, and building from source</summary>

```bash
up build -O3 -o dist/uplight src/main.up
./dist/uplight --list
./dist/uplight --audit
./dist/uplight --contrast uplight-dark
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
