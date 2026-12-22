import fs from "node:fs";
import path from "node:path";
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SOL_DIR = path.join(ROOT, "03_reference_solution");
const require = createRequire(path.join(SOL_DIR, "package.json"));
const { chromium } = require("playwright");

const MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

async function waitForServer(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function run() {
  const results = [];
  const record = (id, pass, detail) => {
    results.push({ id, status: pass ? "PASS" : "FAIL", detail });
  };

  const tok = JSON.parse(fs.readFileSync(path.join(ROOT, "02_assets/tokens.json"), "utf-8"));
  const storyboardExists = fs.existsSync(path.join(ROOT, "02_assets/diagrams/storyboard.svg"));
  record("Q-10", storyboardExists && tok.defaults?.seed === 42, `tok=${tok.defaults?.seed}, storyboard=${storyboardExists}`);

  let buildOk = false;
  try {
    execSync("npm run typecheck && npm run build", { cwd: SOL_DIR, stdio: "pipe" });
    buildOk = fs.existsSync(path.join(SOL_DIR, "dist/index.html"));
  } catch (err) {
    console.error("Q-09 build failed:", err?.message || err);
  }
  record("Q-09", buildOk, `tscAndViteBuildExit0=${buildOk}`);

  const previewProc = spawn("npm", ["run", "preview"], {
    cwd: SOL_DIR,
    stdio: "ignore",
    detached: true,
  });

  const baseUrl = "http://127.0.0.1:4185";
  let browser;
  try {
    await waitForServer(baseUrl);
    const launchOpts = fs.existsSync(MAC_CHROME)
      ? { executablePath: MAC_CHROME, headless: true }
      : { headless: true };
    browser = await chromium.launch(launchOpts);

    const ssDir = path.join(ROOT, "docs/screenshots");
    fs.mkdirSync(ssDir, { recursive: true });

    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const page = await ctx.newPage();
    const consoleErrors = [];
    const pageErrors = [];
    page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    page.on("pageerror", (err) => pageErrors.push(String(err)));

    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.waitForSelector("#particle-stage-svg");

    const deskM = await page.evaluate(() => ({
      hdrBg: getComputedStyle(document.querySelector("header.topbar")).backgroundColor,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
      inspBorder: getComputedStyle(document.querySelector('[data-testid="inspector-card"]')).borderLeftColor,
    }));
    record("V-01", deskM.hdrBg.includes("8, 18, 33"), `hdrBg=${deskM.hdrBg}`);
    record("V-10", deskM.sw <= deskM.iw, `sw=${deskM.sw}/${deskM.iw}`);
    record("V-08", deskM.inspBorder.includes("13, 148, 136"), `border=${deskM.inspBorder}`);

    const hudTime = await page.getByTestId("hud-time").textContent();
    const hudPhase = await page.getByTestId("hud-phase").textContent();
    const hudLayers = await page.getByTestId("hud-layers").textContent();
    const pCountInit = await page.locator("circle[data-particle-id]").count();
    const hotspotCount = await page.locator("[data-hotspot]").count();
    const bookmarkCount = await page.locator("[data-phase-bookmark]").count();

    record("V-02", Boolean(hudTime && hudLayers), `${hudTime}/${hudLayers}`);
    record("V-03", (await page.locator("#particle-stage-svg").count()) === 1, "main SVG present");
    record("V-04", pCountInit === 48, `particles=${pCountInit}`);
    record("V-05", hotspotCount === 2, `hotspots=${hotspotCount}`);
    record("V-09", bookmarkCount === 5, `bookmarks=${bookmarkCount}`);
    record("Q-02", Boolean(hudPhase && hudPhase.includes("Resonance") && hudPhase.includes("58%")) && pCountInit === 48 && hudLayers === "Layers: 3 / 3", `${hudPhase}/${pCountInit}/${hudLayers}`);

    const contrastStats = await page.evaluate(() => {
      const parseRgb = (str) => (str.match(/\d+/g) || [0, 0, 0]).slice(0, 3).map(Number);
      const lum = ([r, g, b]) => {
        const s = [r, g, b].map((c) => {
          const v = c / 255;
          return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * s[0] + 0.7152 * s[1] + 0.0722 * s[2];
      };
      const ratio = (fg, bg) => {
        const l1 = lum(parseRgb(fg));
        const l2 = lum(parseRgb(bg));
        return Number(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)).toFixed(2));
      };
      const hdr = getComputedStyle(document.querySelector("header.topbar"));
      const body = getComputedStyle(document.body);
      return { hdrContrast: ratio(hdr.color, hdr.backgroundColor), bodyContrast: ratio(body.color, body.backgroundColor) };
    });
    record("V-12", contrastStats.hdrContrast >= 4.5 && contrastStats.bodyContrast >= 4.5, `hdr=${contrastStats.hdrContrast}:1, body=${contrastStats.bodyContrast}:1`);
    await page.screenshot({ path: path.join(ssDir, "01_particles_4s.png"), fullPage: false });

    // Fixed-seed (seed=42) multi-timestamp particle sampling (F-14)
    const sampleCoords = async () =>
      page.locator("circle[data-particle-id]").evaluateAll((els) =>
        els.slice(0, 12).map((el) => ({
          id: el.getAttribute("data-particle-id"),
          cx: Number(el.getAttribute("cx")),
          cy: Number(el.getAttribute("cy")),
        })),
      );
    await page.click('button[data-phase-bookmark="Emission"]');
    const pts0 = await sampleCoords();
    const initPhase = await page.getByTestId("hud-phase").textContent();
    await page.click('button[data-phase-bookmark="Acceleration"]');
    const pts2 = await sampleCoords();
    await page.click('button[data-phase-bookmark="Resonance"]');
    const pts4 = await sampleCoords();
    await page.click('button[data-phase-bookmark="Equilibrium"]');
    const pts8 = await sampleCoords();
    const endPhase = await page.getByTestId("hud-phase").textContent();
    await page.screenshot({ path: path.join(ssDir, "02_particles_8s.png"), fullPage: false });

    // Revisit 2.0s to prove exact determinism under seed=42
    await page.click('button[data-phase-bookmark="Acceleration"]');
    const pts2Repeat = await sampleCoords();

    const maxShift0to2 = Math.max(...pts0.map((p, i) => Math.hypot(pts2[i].cx - p.cx, pts2[i].cy - p.cy)));
    const maxShift2to8 = Math.max(...pts2.map((p, i) => Math.hypot(pts8[i].cx - p.cx, pts8[i].cy - p.cy)));
    const exactRepeat2s = pts2.every((p, i) => p.cx === pts2Repeat[i].cx && p.cy === pts2Repeat[i].cy);
    record(
      "F-14",
      pts0.length === 12 && maxShift0to2 > 20 && maxShift2to8 > 20 && exactRepeat2s,
      `shift0->2=${maxShift0to2.toFixed(1)}px, shift2->8=${maxShift2to8.toFixed(1)}px, repeat2sBitExact=${exactRepeat2s}`,
    );

    // Seed switch (F-13) + Particle count switch (Q-05)
    await page.click('button[data-seed-btn="108"]');
    const pts2Seed108 = await sampleCoords();
    const seedChanged = pts2.some((p, i) => p.cx !== pts2Seed108[i].cx || p.cy !== pts2Seed108[i].cy);
    await page.click('button[data-seed-btn="42"]');
    await page.click('button[data-count-btn="72"]');
    const cnt72 = await page.locator("circle[data-particle-id]").count();
    await page.click('button[data-count-btn="48"]');
    record("F-13", seedChanged, `seed42_vs_108_diff=${seedChanged}`);
    record("Q-05", cnt72 === 72, `cnt72=${cnt72}`);

    // Play / speed / reset (F-01..F-05, Q-03, Q-04)
    await page.click('button[data-speed-btn="2"]');
    const speed2Active = await page.locator('button[data-speed-btn="2"].active').count();
    await page.getByTestId("play-btn").click();
    await page.waitForTimeout(450);
    await page.getByTestId("play-btn").click();
    const timeAfterPlay = await page.getByTestId("hud-time").textContent();
    await page.getByTestId("reset-btn").click();
    const timeAfterReset = await page.getByTestId("hud-time").textContent();

    record("F-01", timeAfterPlay !== "2.0s / 8.0s", `afterPlay=${timeAfterPlay}`);
    record("F-02", timeAfterReset === "t=0.0s / 8.0s", `afterReset=${timeAfterReset}`);
    record("F-03", speed2Active === 1, `speed2=${speed2Active === 1}`);
    record("F-04", Boolean(endPhase && endPhase.includes("100%")), `endPhase=${endPhase}`);
    record("F-05", Boolean(initPhase?.includes("Emission") && endPhase?.includes("Equilibrium")), `${initPhase}->${endPhase}`);
    record("Q-03", Boolean(initPhase && initPhase.includes("10%")), `init=${initPhase}`);
    record("Q-04", Boolean(endPhase && endPhase.includes("100%")), `end=${endPhase}`);

    // Hotspots (F-06, F-07)
    await page.locator('[data-hotspot="resonator"]').click();
    const inspRes = await page.getByTestId("inspector-title").textContent();
    await page.locator('[data-hotspot="emitter"]').click();
    const inspEmit = await page.getByTestId("inspector-title").textContent();
    record("F-06", Boolean(inspRes && inspRes.includes("Resonator Ring")), `inspRes=${inspRes}`);
    record("F-07", Boolean(inspEmit && inspEmit.includes("Emitter Core")), `inspEmit=${inspEmit}`);

    // 3 SVG <g> Layer toggles (F-08, F-09, F-10, V-07, Q-06)
    await page.click('button[data-layer-toggle="grid"]');
    const gridOff = (await page.locator('g[data-layer="grid"]').count()) === 0;
    await page.click('button[data-layer-toggle="trails"]');
    const trailsOff = (await page.locator('g[data-layer="trails"]').count()) === 0;
    await page.click('button[data-layer-toggle="halo"]');
    const haloOff = (await page.locator('g[data-layer="halo"]').count()) === 0;
    const layersZero = await page.getByTestId("hud-layers").textContent();
    record("F-08", gridOff, `gridOff=${gridOff}`);
    record("F-09", trailsOff, `trailsOff=${trailsOff}`);
    record("F-10", haloOff, `haloOff=${haloOff}`);
    record("V-07", gridOff && trailsOff && haloOff, "all 3 SVG <g> layers toggle off cleanly");
    record("Q-06", layersZero === "Layers: 0 / 3", `layers=${layersZero}`);

    // Export SVG snapshot & XML DOM verification (F-11, Q-07)
    // Restore trails & halo, keep grid toggled OFF so exported SVG must reflect exact active layer visibility (grid absent, trails+halo present)
    await page.click('button[data-layer-toggle="trails"]');
    await page.click('button[data-layer-toggle="halo"]');
    await page.click('button[data-phase-bookmark="Equilibrium"]');
    const [svgDl] = await Promise.all([
      page.waitForEvent("download"),
      page.getByTestId("export-svg-btn").click(),
    ]);
    const svgContent = fs.readFileSync(await svgDl.path(), "utf-8");
    const svgParsedCheck = await page.evaluate((xmlStr) => {
      const doc = new DOMParser().parseFromString(xmlStr, "image/svg+xml");
      const rootSvg = doc.querySelector("svg");
      if (!rootSvg || doc.querySelector("parsererror")) return { ok: false, reason: "xmlParseError" };
      const expLayers = Array.from(rootSvg.querySelectorAll("g[data-layer]")).map((g) => g.getAttribute("data-layer"));
      const domLayers = Array.from(document.querySelectorAll("#particle-stage-svg g[data-layer]")).map((g) => g.getAttribute("data-layer"));
      const layersMatch = JSON.stringify(expLayers) === JSON.stringify(domLayers) && !expLayers.includes("grid") && expLayers.includes("trails") && expLayers.includes("halo");

      const expParticles = Array.from(rootSvg.querySelectorAll("circle[data-particle-id]")).map((c) => ({
        id: c.getAttribute("data-particle-id"),
        cx: c.getAttribute("cx"),
        cy: c.getAttribute("cy"),
        fill: c.getAttribute("fill"),
      }));
      const domParticles = Array.from(document.querySelectorAll("#particle-stage-svg circle[data-particle-id]")).map((c) => ({
        id: c.getAttribute("data-particle-id"),
        cx: c.getAttribute("cx"),
        cy: c.getAttribute("cy"),
        fill: c.getAttribute("fill"),
      }));
      const particlesMatch =
        expParticles.length === 48 &&
        expParticles.length === domParticles.length &&
        expParticles.every((p, i) => p.id === domParticles[i].id && p.cx === domParticles[i].cx && p.cy === domParticles[i].cy && p.fill === domParticles[i].fill);
      return { ok: layersMatch && particlesMatch, layersMatch, particlesMatch, count: expParticles.length, layers: expLayers };
    }, svgContent);
    await page.click('button[data-layer-toggle="grid"]');
    const svgValid = svgParsedCheck.ok && svgContent.includes("SEED=42") && svgContent.includes("PHASE=EQUILIBRIUM");
    record("F-11", svgValid, `file=${svgDl.suggestedFilename()}, layers=${JSON.stringify(svgParsedCheck.layers)}, particles=${svgParsedCheck.count}, exact=${svgParsedCheck.ok}`);
    record("Q-07", svgValid, `bytes=${svgContent.length}, particlesExact=${svgParsedCheck.particlesMatch}, layersExact=${svgParsedCheck.layersMatch}`);

    await page.getByTestId("reduced-motion-btn").click();
    const redAttr = await page.locator("[data-reduced-motion]").getAttribute("data-reduced-motion");
    const playDis = await page.getByTestId("play-btn").isDisabled();
    await page.screenshot({ path: path.join(ssDir, "03_reduced_motion.png"), fullPage: false });
    record("V-06", redAttr === "true", `reduced=${redAttr}`);
    record("F-12", redAttr === "true" && playDis, `disabled=${playDis}`);

    // Mobile 390x844
    const mobCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobPage = await mobCtx.newPage();
    mobPage.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(msg.text()); });
    mobPage.on("pageerror", (err) => pageErrors.push(String(err)));
    await mobPage.goto(baseUrl, { waitUntil: "networkidle" });
    await mobPage.waitForSelector("#particle-stage-svg");
    const mobM = await mobPage.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
    await mobPage.screenshot({ path: path.join(ssDir, "04_mobile_390.png"), fullPage: false });

    record("V-11", mobM.sw <= mobM.iw, `mobScrollW=${mobM.sw}/${mobM.iw}`);
    record("Q-08", deskM.sw <= deskM.iw && mobM.sw <= mobM.iw, `desk=${deskM.iw}, mob=${mobM.iw}`);
    record("Q-01", consoleErrors.length === 0 && pageErrors.length === 0, `consoleErr=${consoleErrors.length}, pageErr=${pageErrors.length}`);

    await mobCtx.close();
    await ctx.close();
  } finally {
    if (browser) await browser.close();
    try {
      process.kill(-previewProc.pid);
    } catch {}
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.length - passed;
  console.log(JSON.stringify({ benchmark: "B1-11941 AetherField SVG Particles", total: results.length, passed, failed, results }, null, 2));
  if (failed > 0) process.exit(1);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
