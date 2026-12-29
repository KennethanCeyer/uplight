import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(rootDir, "dist");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".toml": "text/plain; charset=utf-8",
  ".conf": "text/plain; charset=utf-8",
  ".icls": "application/xml; charset=utf-8",
  ".itermcolors": "application/xml; charset=utf-8",
  ".colortheme": "text/plain; charset=utf-8",
  ".lua": "text/plain; charset=utf-8",
  ".vim": "text/plain; charset=utf-8",
  ".tmTheme": "application/xml; charset=utf-8",
};

function findChromeBinary() {
  const candidates = [
    process.env.CHROME_BIN,
    process.env.CHROMIUM_BIN,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  const pwCache = path.join(os.homedir(), ".cache/ms-playwright");
  if (fs.existsSync(pwCache)) {
    const dirs = fs.readdirSync(pwCache).filter((d) => d.startsWith("chromium-")).sort().reverse();
    for (const d of dirs) {
      const bin = path.join(pwCache, d, "chrome-linux64", "chrome");
      if (fs.existsSync(bin)) return bin;
      const binLegacy = path.join(pwCache, d, "chrome-linux", "chrome");
      if (fs.existsSync(binLegacy)) return binLegacy;
    }
  }
  throw new Error("No Chromium/Chrome binary found. Set CHROME_BIN or install Playwright Chromium.");
}

function startStaticServer(dir) {
  const server = http.createServer((req, res) => {
    const urlPath = (req.url || "/").split("?")[0];
    let filePath = path.join(dir, decodeURIComponent(urlPath));
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, "index.html");
    }
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
    fs.createReadStream(filePath).pipe(res);
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

async function launchCdp(chromeBin) {
  const chrome = spawn(
    chromeBin,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--disable-extensions",
      "--remote-debugging-port=0",
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = "";
    chrome.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) resolve(match[1]);
    });
    chrome.on("exit", (code) => reject(new Error(`Chrome exited (${code}): ${stderr}`)));
    setTimeout(() => reject(new Error(`Chrome startup timeout: ${stderr}`)), 15000);
  });

  const baseHttp = wsUrl.replace("ws://", "http://").split("/devtools/")[0];
  const targets = await (await fetch(`${baseHttp}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === "page");
  if (!pageTarget) throw new Error("No DevTools page target found");

  const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve);
    ws.addEventListener("error", reject);
  });

  let nextId = 0;
  const pending = new Map();
  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });

  const evalJs = async (expression) => {
    const res = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.text || JSON.stringify(res.exceptionDetails));
    }
    return res.result.value;
  };

  await send("Page.enable");
  await send("Runtime.enable");

  return {
    chrome,
    ws,
    send,
    evalJs,
    close() {
      ws.close();
      chrome.kill();
    },
  };
}

const INSPECT_LAYOUT_EXPR = `(() => {
  const vw = window.innerWidth;
  const htmlSw = document.documentElement.scrollWidth;
  const bodySw = document.body.scrollWidth;

  function hasScrollableXAncestor(el) {
    let cur = el.parentElement;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      const st = getComputedStyle(cur);
      if (st.overflowX === "auto" || st.overflowX === "scroll") return true;
      cur = cur.parentElement;
    }
    return false;
  }

  const outOfBounds = [];
  const silentClipped = [];
  const brokenImages = [];

  for (const img of document.querySelectorAll("img")) {
    const st = getComputedStyle(img);
    if (st.display === "none") continue;
    if (!img.complete || img.naturalWidth === 0) {
      brokenImages.push(img.getAttribute("src"));
    }
  }

  for (const el of document.querySelectorAll("*")) {
    if (el === document.documentElement || el === document.body) continue;
    const st = getComputedStyle(el);
    if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") continue;
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) continue;

    const inScrollX = hasScrollableXAncestor(el);
    if (!inScrollX && (rect.right > vw + 1 || rect.left < -1)) {
      outOfBounds.push({
        tag: el.tagName,
        cls: String(el.className || "").slice(0, 60),
        left: Math.round(rect.left),
        right: Math.round(rect.right),
        width: Math.round(rect.width),
      });
    }

    if ((st.overflowX === "hidden" || st.overflowX === "clip") && el.scrollWidth > el.clientWidth + 2) {
      const isIntentionalEllipsis = st.textOverflow === "ellipsis" && st.whiteSpace === "nowrap";
      if (!isIntentionalEllipsis) {
        silentClipped.push({
          tag: el.tagName,
          cls: String(el.className || "").slice(0, 60),
          cw: el.clientWidth,
          sw: el.scrollWidth,
          diff: el.scrollWidth - el.clientWidth,
        });
      }
    }
  }

  return {
    vw,
    htmlSw,
    bodySw,
    htmlOverflow: Math.max(0, htmlSw - vw),
    bodyOverflow: Math.max(0, bodySw - vw),
    brokenImages,
    outOfBounds: outOfBounds.slice(0, 20),
    silentClipped: silentClipped.slice(0, 20),
  };
})()`;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function navigateAndLoad(cdp, url) {
  await cdp.send("Page.navigate", { url });
  await sleep(750);
  await cdp.evalJs(`(async () => {
    for (const img of document.querySelectorAll("img")) {
      img.loading = "eager";
      if (!img.complete) {
        await new Promise((res) => {
          img.addEventListener("load", res, { once: true });
          img.addEventListener("error", res, { once: true });
          setTimeout(res, 3000);
        });
      }
    }
    window.scrollTo(0, 0);
  })()`);
  await sleep(180);
}

async function main() {
  const chromeBin = findChromeBinary();
  const { server, port } = await startStaticServer(distDir);
  const cdp = await launchCdp(chromeBin);
  const failures = [];

  const record = (label, ok, detail = "") => {
    console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` (${detail})` : ""}`);
    if (!ok) failures.push({ label, detail });
  };

  try {
    const mobileViewports = [
      { w: 320, h: 568, mobile: true },
      { w: 375, h: 812, mobile: true },
      { w: 390, h: 844, mobile: true },
    ];

    const keyRoutes = [
      "/",
      "/playground/",
      "/palette/",
      "/install/",
      "/docs/overview/",
      "/docs/four-modes/",
      "/docs/surface-hierarchy/",
      "/docs/syntax-tokens/",
      "/docs/ansi-palette/",
      "/docs/contrast-accessibility/",
      "/docs/install-gpu-terminals/",
      "/docs/web-css-tokens/",
      "/docs/cli-and-audit/",
    ];

    // 1. Mobile layout, broken images & silent clipping sweep across all key pages
    for (const vp of mobileViewports) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.w,
        height: vp.h,
        deviceScaleFactor: 2,
        mobile: vp.mobile,
      });

      for (const route of keyRoutes) {
        await navigateAndLoad(cdp, `http://127.0.0.1:${port}${route}`);
        const audit = await cdp.evalJs(INSPECT_LAYOUT_EXPR);
        const ok =
          audit.htmlOverflow === 0 &&
          audit.bodyOverflow === 0 &&
          audit.brokenImages.length === 0 &&
          audit.outOfBounds.length === 0 &&
          audit.silentClipped.length === 0;
        const summary = `htmlSw=${audit.htmlSw}/${audit.vw}, bodySw=${audit.bodySw}/${audit.vw}, imgs=${audit.brokenImages.length}err, oob=${audit.outOfBounds.length}, clip=${audit.silentClipped.length}`;
        record(`${vp.w}x${vp.h} ${route}`, ok, summary);
        if (!ok) {
          console.log("  details:", JSON.stringify({ brokenImages: audit.brokenImages, outOfBounds: audit.outOfBounds, silentClipped: audit.silentClipped }, null, 2));
        }
      }
    }

    // 2. Interactive mobile checks on 375x812
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 375,
      height: 812,
      deviceScaleFactor: 2,
      mobile: true,
    });

    // 2a. Header mobile drawer & Docs mobile chapter drawer
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/docs/overview/`);
    const mobileDrawers = await cdp.evalJs(`(async () => {
      const menuBtn = document.querySelector(".mobile-menu-btn");
      menuBtn.click();
      await new Promise(r => setTimeout(r, 120));
      const navDrawer = document.querySelector(".mobile-drawer");
      const navLinks = navDrawer ? navDrawer.querySelectorAll(".mobile-drawer-link").length : 0;
      const docsSubLinks = navDrawer ? navDrawer.querySelectorAll(".mobile-docs-link").length : 0;
      const closeBtn = navDrawer && navDrawer.querySelector('button[aria-label="Close menu"]');
      if (closeBtn) closeBtn.click();
      await new Promise(r => setTimeout(r, 120));

      const chToggle = document.querySelector(".docs-mobile-toggle");
      chToggle.click();
      await new Promise(r => setTimeout(r, 120));
      const chDrawer = document.querySelector(".docs-mobile-drawer");
      const chCount = chDrawer ? chDrawer.querySelectorAll(".docs-nav-btn").length : 0;
      chToggle.click();
      return {
        ok: Boolean(navDrawer && navLinks >= 4 && docsSubLinks === 16 && chDrawer && chCount === 16),
        navLinks,
        docsSubLinks,
        chCount,
      };
    })()`);
    record("375x812 Header + Docs mobile drawers (16 chapters)", mobileDrawers.ok, JSON.stringify(mobileDrawers));

    // 2b. Playground mobile code gutter & scroll
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/playground/`);
    const pgMobile = await cdp.evalJs(`(async () => {
      const gutter = document.querySelector(".ul-code-gutter");
      const input = document.querySelector(".ul-code-input");
      const pre = document.querySelector(".ul-code-highlight");
      const gWidth = gutter ? Math.round(gutter.getBoundingClientRect().width) : 999;
      input.scrollLeft = 40;
      input.dispatchEvent(new Event("scroll"));
      await new Promise(r => setTimeout(r, 50));
      const synced = pre.scrollLeft === input.scrollLeft && input.scrollLeft > 0;
      return { ok: gWidth <= 38 && synced, gWidth, synced };
    })()`);
    record("375x812 Playground code stage gutter & horizontal scroll", pgMobile.ok, JSON.stringify(pgMobile));

    // 2c. Palette Studio mobile spectrum inspector, ANSI 16, and 4-mode compare
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/palette/`);
    const palMobile = await cdp.evalJs(`(async () => {
      const bands = Array.from(document.querySelectorAll(".ul-spectrum-band"));
      const inspector = document.querySelector(".ul-spectrum-inspector");
      bands[2].click();
      await new Promise(r => setTimeout(r, 100));
      const inspOk = inspector && getComputedStyle(inspector).display !== "none" && inspector.textContent.includes("Type");

      const compareTab = Array.from(document.querySelectorAll('.ul-filter-row button')).find(b => b.textContent.includes("Compare 4 Modes"));
      if (compareTab) compareTab.click();
      await new Promise(r => setTimeout(r, 100));
      const compareRows = document.querySelectorAll(".ul-compare-table tbody tr").length;

      const ansiTab = Array.from(document.querySelectorAll('.ul-filter-row button')).find(b => b.textContent.includes("ANSI 16"));
      if (ansiTab) ansiTab.click();
      await new Promise(r => setTimeout(r, 100));
      const ansiCells = document.querySelectorAll(".ul-ansi-cell").length;

      return {
        ok: Boolean(inspOk && compareRows >= 10 && ansiCells === 16 && document.documentElement.scrollWidth <= window.innerWidth),
        inspOk,
        compareRows,
        ansiCells,
        htmlSw: document.documentElement.scrollWidth,
        vw: window.innerWidth,
      };
    })()`);
    record("375x812 Palette Studio spectrum, 4-mode compare & ANSI 16", palMobile.ok, JSON.stringify(palMobile));

    // 3. Desktop 1280x800 checks across key pages + interactive features
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });

    for (const route of ["/", "/playground/", "/palette/", "/install/", "/docs/overview/", "/docs/four-modes/", "/docs/web-css-tokens/"]) {
      await navigateAndLoad(cdp, `http://127.0.0.1:${port}${route}`);
      const audit = await cdp.evalJs(INSPECT_LAYOUT_EXPR);
      const ok =
        audit.htmlOverflow === 0 &&
        audit.bodyOverflow === 0 &&
        audit.brokenImages.length === 0 &&
        audit.outOfBounds.length === 0 &&
        audit.silentClipped.length === 0;
      record(`1280x800 ${route}`, ok, `htmlSw=${audit.htmlSw}/${audit.vw}, imgs=${audit.brokenImages.length}err, oob=${audit.outOfBounds.length}, clip=${audit.silentClipped.length}`);
      if (!ok) {
        console.log("  details:", JSON.stringify({ brokenImages: audit.brokenImages, outOfBounds: audit.outOfBounds, silentClipped: audit.silentClipped }, null, 2));
      }
    }

    // 3a. Playground working left rail tabs (Explorer -> Search -> Git -> Debug -> Tokens)
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/playground/`);
    const railAudit = await cdp.evalJs(`(async () => {
      const clickRail = async (label) => {
        const btn = document.querySelector('.ul-ide-rail button[aria-label="' + label + '"]');
        if (btn) btn.click();
        await new Promise(r => setTimeout(r, 60));
        const hdr = document.querySelector(".ul-ide-sidebar-hdr");
        return hdr ? hdr.textContent.trim() : "";
      };
      const s1 = await clickRail("Search");
      const s2 = await clickRail("Git");
      const s3 = await clickRail("Debug");
      const s4 = await clickRail("Tokens");
      const s5 = await clickRail("Explorer");
      return {
        ok: s1.includes("SEARCH") && s2.includes("GIT DIFF") && s3.includes("BREAKPOINTS") && s4.includes("TOKENS") && s5.includes("SAMPLES"),
        headers: [s1, s2, s3, s4, s5],
      };
    })()`);
    record("1280x800 Playground 5-panel interactive left rail", railAudit.ok, JSON.stringify(railAudit));

    // 3b. Palette OKLCH copy + aria-live toast + Light/Dark toggle + Skip-to-Content
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/palette/`);
    const uxAudit = await cdp.evalJs(`(async () => {
      const skip = document.querySelector('a.wu-skip-link[href="#main-content"]');
      const main = document.querySelector("main#main-content");
      const badges = Array.from(document.querySelectorAll(".ul-wcag-badge"));
      const toastRegion = document.querySelector('.ul-toast-region[aria-live="polite"]');
      const oklchBtn = document.querySelector('.ul-quick-copy-btn[aria-label$="as OKLCH"]');
      if (oklchBtn) oklchBtn.click();
      await new Promise(r => setTimeout(r, 100));
      const toastText = toastRegion ? toastRegion.textContent.trim() : "";

      const beforeTheme = document.documentElement.getAttribute("data-theme");
      const themeBtn = document.querySelector('button[aria-label*="Switch to"], button[aria-label*="theme"], .theme-toggle');
      if (themeBtn) themeBtn.click();
      await new Promise(r => setTimeout(r, 100));
      const afterTheme = document.documentElement.getAttribute("data-theme");
      return {
        ok: Boolean(skip && main && badges.length >= 10 && toastText.includes("OKLCH") && toastText.includes("oklch(") && beforeTheme !== afterTheme),
        badgeCount: badges.length,
        toastText: toastText.slice(0, 70),
        themeSwitch: beforeTheme + "->" + afterTheme,
      };
    })()`);
    record("1280x800 Palette UX: WCAG badges, OKLCH copy toast, Skip-to-Content, Light/Dark", uxAudit.ok, JSON.stringify(uxAudit));

    // 3c. Docs interactive navigation (sidebar + Related Docs + Prev/Next + live widget)
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/docs/web-css-tokens/`);
    const docsUx = await cdp.evalJs(`(async () => {
      const sidebarBtns = document.querySelectorAll(".docs-sidebar .docs-nav-btn").length;
      const tocLinks = document.querySelectorAll(".docs-toc .docs-toc-link").length;
      const relatedCards = document.querySelectorAll(".ul-related-card").length;
      const pagerBtns = document.querySelectorAll(".docs-pager-btn").length;

      // Test live data-uplight mode switcher
      const duskBtn = Array.from(document.querySelectorAll('.ul-segmented[aria-label="Live data-uplight attribute"] button')).find(b => b.textContent.trim() === "Dusk");
      if (duskBtn) duskBtn.click();
      await new Promise(r => setTimeout(r, 80));
      const liveAttr = document.querySelector(".ul-css-live-box")?.getAttribute("data-uplight");

      return {
        ok: sidebarBtns === 16 && tocLinks >= 3 && relatedCards >= 2 && pagerBtns === 2 && liveAttr === "uplight-dusk",
        sidebarBtns,
        tocLinks,
        relatedCards,
        pagerBtns,
        liveAttr,
      };
    })()`);
    record("1280x800 Docs layout: 16 sidebar chapters, ToC, Related Docs, Prev/Next, live data-uplight", docsUx.ok, JSON.stringify(docsUx));
  } finally {
    cdp.close();
    server.close();
  }

  if (failures.length > 0) {
    console.error(`\naudit-mobile: ${failures.length} check(s) FAILED`);
    process.exit(1);
  }
  console.log("\naudit-mobile: ALL CHECKS PASS");
}

main().catch((err) => {
  console.error("[audit-mobile] fatal:", err);
  process.exit(1);
});
