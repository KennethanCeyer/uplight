import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const rootDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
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
    outOfBounds: outOfBounds.slice(0, 20),
    silentClipped: silentClipped.slice(0, 20),
  };
})()`;

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function navigateAndLoad(cdp, url) {
  await cdp.send("Page.navigate", { url });
  await sleep(900);
  // Trigger lazy-loaded images and wait for all visible images to decode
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
  await sleep(250);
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
    const routes = ["/", "/palette/", "/guides/"];

    // 1. Full layout & silent-clipping sweep across all mobile viewports and routes
    for (const vp of mobileViewports) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.w,
        height: vp.h,
        deviceScaleFactor: 2,
        mobile: vp.mobile,
      });

      for (const route of routes) {
        await navigateAndLoad(cdp, `http://127.0.0.1:${port}${route}`);
        const audit = await cdp.evalJs(INSPECT_LAYOUT_EXPR);
        const ok =
          audit.htmlOverflow === 0 &&
          audit.bodyOverflow === 0 &&
          audit.outOfBounds.length === 0 &&
          audit.silentClipped.length === 0;
        const summary = `htmlSw=${audit.htmlSw}/${audit.vw}, bodySw=${audit.bodySw}/${audit.vw}, oob=${audit.outOfBounds.length}, clip=${audit.silentClipped.length}`;
        record(`${vp.w}x${vp.h} ${route} layout & clipping`, ok, summary);
        if (!ok) {
          console.log("  details:", JSON.stringify({ outOfBounds: audit.outOfBounds, silentClipped: audit.silentClipped }, null, 2));
        }
      }
    }

    // 2. Interactive checks on 320x568 and 375x812
    for (const vp of [
      { w: 320, h: 568 },
      { w: 375, h: 812 },
      { w: 390, h: 844 },
    ]) {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: vp.w,
        height: vp.h,
        deviceScaleFactor: 2,
        mobile: true,
      });
      await navigateAndLoad(cdp, `http://127.0.0.1:${port}/`);

      // 2a. Mobile drawer open/close
      const drawerResult = await cdp.evalJs(`(async () => {
        const btn = document.querySelector(".mobile-menu-btn");
        if (!btn) return { ok: false, reason: "missing .mobile-menu-btn" };
        const btnRect = btn.getBoundingClientRect();
        if (btnRect.width === 0 || btnRect.height === 0) return { ok: false, reason: "menu button hidden" };
        btn.click();
        await new Promise(r => setTimeout(r, 150));
        const drawer = document.querySelector(".mobile-drawer");
        if (!drawer) return { ok: false, reason: "drawer did not open" };
        const dRect = drawer.getBoundingClientRect();
        const links = Array.from(drawer.querySelectorAll(".mobile-drawer-link"));
        const linksInBounds = links.every(a => {
          const r = a.getBoundingClientRect();
          return r.width > 0 && r.left >= -1 && r.right <= window.innerWidth + 1;
        });
        const closeBtn = drawer.querySelector('button[aria-label="Close menu"]');
        if (!closeBtn) return { ok: false, reason: "missing close button" };
        closeBtn.click();
        await new Promise(r => setTimeout(r, 150));
        const stillOpen = !!document.querySelector(".mobile-drawer");
        return {
          ok: dRect.width > 0 && dRect.right <= window.innerWidth + 1 && links.length >= 4 && linksInBounds && !stillOpen,
          drawerWidth: Math.round(dRect.width),
          linkCount: links.length,
          closed: !stillOpen,
        };
      })()`);
      record(`${vp.w}x${vp.h} mobile drawer open/close`, drawerResult.ok, JSON.stringify(drawerResult));

      // 2b. Spectrum bar touch inspector
      const specResult = await cdp.evalJs(`(async () => {
        const bar = document.querySelector(".ul-spectrum-bar");
        const bands = Array.from(document.querySelectorAll(".ul-spectrum-band"));
        const inspector = document.querySelector(".ul-spectrum-inspector");
        if (!bar || bands.length < 8 || !inspector) return { ok: false, reason: "missing spectrum elements" };
        const beforeText = inspector.textContent.trim();
        bands[2].click(); // Type
        await new Promise(r => setTimeout(r, 100));
        const afterText = inspector.textContent.trim();
        const st = getComputedStyle(inspector);
        const iRect = inspector.getBoundingClientRect();
        return {
          ok: bar.scrollWidth <= bar.clientWidth + 1 && st.display !== "none" && afterText.includes("Type") && afterText.includes("#") && afterText.includes("Copied") && afterText !== beforeText && iRect.right <= window.innerWidth + 1,
          barCw: bar.clientWidth,
          barSw: bar.scrollWidth,
          inspectorText: afterText.slice(0, 80),
        };
      })()`);
      record(`${vp.w}x${vp.h} spectrum tap inspector`, specResult.ok, JSON.stringify(specResult));

      // 2c. Code stage gutter width & horizontal scroll
      const codeResult = await cdp.evalJs(`(async () => {
        const gutter = document.querySelector(".ul-code-gutter");
        const stack = document.querySelector(".ul-editor-stack");
        const input = document.querySelector(".ul-code-input");
        const pre = document.querySelector(".ul-code-highlight");
        if (!gutter || !stack || !input || !pre) return { ok: false, reason: "missing code stage elements" };
        const gWidth = Math.round(gutter.getBoundingClientRect().width);
        const stackOx = getComputedStyle(stack).overflowX;
        const inputOx = getComputedStyle(input).overflowX;
        const canScrollX = input.scrollWidth > input.clientWidth;
        input.scrollLeft = 40;
        input.dispatchEvent(new Event("scroll"));
        await new Promise(r => setTimeout(r, 50));
        const synced = pre.scrollLeft === input.scrollLeft && input.scrollLeft > 0;
        input.scrollLeft = 0;
        input.dispatchEvent(new Event("scroll"));
        return {
          ok: gWidth <= 38 && (stackOx === "auto" || inputOx === "auto") && canScrollX && synced,
          gWidth,
          stackOx,
          inputOx,
          inputCw: input.clientWidth,
          inputSw: input.scrollWidth,
          synced,
        };
      })()`);
      record(`${vp.w}x${vp.h} code stage gutter & horizontal scroll`, codeResult.ok, JSON.stringify(codeResult));

      // 2d. ANSI 16 matrix zero overlap & zero clipping
      const ansiResult = await cdp.evalJs(`(() => {
        const cells = Array.from(document.querySelectorAll(".ul-ansi-cell"));
        if (cells.length !== 16) return { ok: false, reason: "expected 16 ANSI cells, got " + cells.length };
        let overlapCount = 0;
        let clippedCount = 0;
        let oobCount = 0;
        const rects = cells.map(c => c.getBoundingClientRect());
        for (let i = 0; i < cells.length; i++) {
          const r = rects[i];
          if (r.right > window.innerWidth + 1 || r.left < -1) oobCount++;
          for (const sub of cells[i].querySelectorAll("small, code")) {
            if (sub.scrollWidth > sub.clientWidth + 1) clippedCount++;
          }
          for (let j = i + 1; j < cells.length; j++) {
            const b = rects[j];
            const overlapX = Math.min(r.right, b.right) - Math.max(r.left, b.left);
            const overlapY = Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top);
            if (overlapX > 1 && overlapY > 1) overlapCount++;
          }
        }
        return {
          ok: overlapCount === 0 && clippedCount === 0 && oobCount === 0,
          cells: cells.length,
          cellWidth: Math.round(rects[0].width),
          overlapCount,
          clippedCount,
          oobCount,
        };
      })()`);
      record(`${vp.w}x${vp.h} ANSI 16 matrix readability & zero overlap`, ansiResult.ok, JSON.stringify(ansiResult));

      // 2e. CSS format stress test + all 8 Install Guides tabs
      const guidesStress = await cdp.evalJs(`(async () => {
        // Switch palette copy format to CSS (longest labels)
        const cssBtn = Array.from(document.querySelectorAll('.ul-segmented[aria-label="Color copy format"] button')).find(b => b.textContent.trim() === "CSS");
        if (cssBtn) cssBtn.click();
        await new Promise(r => setTimeout(r, 80));

        const tabs = Array.from(document.querySelectorAll('.ul-filter-row[aria-label="Supported applications"] button'));
        const issues = [];
        for (const tab of tabs) {
          tab.click();
          await new Promise(r => setTimeout(r, 80));
          const osBtns = Array.from(document.querySelectorAll('.ul-guide-title-row .ul-segmented button'));
          for (const osBtn of (osBtns.length ? osBtns : [null])) {
            if (osBtn) {
              osBtn.click();
              await new Promise(r => setTimeout(r, 60));
            }
            const vw = window.innerWidth;
            const panel = document.querySelector(".ul-guide-panel");
            const pRect = panel.getBoundingClientRect();
            if (document.documentElement.scrollWidth > vw || document.body.scrollWidth > vw || pRect.right > vw + 1) {
              issues.push({
                app: tab.textContent.trim(),
                os: osBtn ? osBtn.textContent.trim() : "default",
                htmlSw: document.documentElement.scrollWidth,
                bodySw: document.body.scrollWidth,
                panelRight: Math.round(pRect.right),
              });
            }
          }
        }
        return { ok: issues.length === 0, testedTabs: tabs.length, issues };
      })()`);
      record(`${vp.w}x${vp.h} CSS format & all 8 install guides`, guidesStress.ok, JSON.stringify(guidesStress));
    }

    // 3. Desktop 1280x800 sanity check + UX/A11y verification
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
    await navigateAndLoad(cdp, `http://127.0.0.1:${port}/`);
    const desktopAudit = await cdp.evalJs(INSPECT_LAYOUT_EXPR);
    const desktopOk =
      desktopAudit.htmlOverflow === 0 &&
      desktopAudit.bodyOverflow === 0 &&
      desktopAudit.outOfBounds.length === 0 &&
      desktopAudit.silentClipped.length === 0;
    record(
      "1280x800 / desktop sanity",
      desktopOk,
      `htmlSw=${desktopAudit.htmlSw}/${desktopAudit.vw}, bodySw=${desktopAudit.bodySw}/${desktopAudit.vw}, oob=${desktopAudit.outOfBounds.length}, clip=${desktopAudit.silentClipped.length}`
    );
    if (!desktopOk) {
      console.log("  details:", JSON.stringify({ outOfBounds: desktopAudit.outOfBounds, silentClipped: desktopAudit.silentClipped }, null, 2));
    }

    // 4. WCAG badges, OKLCH one-click copy + aria-live polite toast, Skip-to-Content, and Light/Dark toggle
    const uxAudit = await cdp.evalJs(`(async () => {
      const skip = document.querySelector('a.wu-skip-link[href="#main-content"]');
      const main = document.querySelector("main#main-content");
      const badges = Array.from(document.querySelectorAll(".ul-wcag-badge"));
      const hasAAA = badges.some((b) => /AAA\\s+\\d+\\.\\d+:1/.test(b.textContent || ""));
      const hasAA = badges.some((b) => /\\bAA\\s+\\d+\\.\\d+:1/.test(b.textContent || ""));
      const toastRegion = document.querySelector('.ul-toast-region[aria-live="polite"]');

      // Click one-click OKLCH button on first syntax card and verify polite toast
      const oklchBtn = document.querySelector('.ul-quick-copy-btn[aria-label$="as OKLCH"]');
      if (oklchBtn) oklchBtn.click();
      await new Promise((r) => setTimeout(r, 120));
      const toastText = toastRegion ? toastRegion.textContent.trim() : "";

      // Toggle Light/Dark via header button and verify data-theme changes cleanly
      const beforeTheme = document.documentElement.getAttribute("data-theme");
      const themeBtn = document.querySelector('button[aria-label*="Switch to"], button[aria-label*="theme"], .theme-toggle');
      if (themeBtn) themeBtn.click();
      await new Promise((r) => setTimeout(r, 120));
      const afterTheme = document.documentElement.getAttribute("data-theme");

      return {
        ok: Boolean(skip && main && badges.length >= 20 && hasAAA && hasAA && toastRegion && toastText.includes("OKLCH") && toastText.includes("oklch(") && beforeTheme && afterTheme && beforeTheme !== afterTheme),
        hasSkip: Boolean(skip),
        hasMain: Boolean(main),
        badgeCount: badges.length,
        hasAAA,
        hasAA,
        toastText: toastText.slice(0, 80),
        themeSwitch: beforeTheme + "->" + afterTheme,
      };
    })()`);
    record("1280x800 UX: WCAG badges, OKLCH copy toast, Skip-to-Content, Light/Dark switch", uxAudit.ok, JSON.stringify(uxAudit));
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
