// Reproducible UI-only smoke & automated accessibility checks for every registered route.
// Run against an authorized local dev/preview only; no provider or external actions.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "playwright");
const axeFile = process.env.AXE_SCRIPT || require.resolve("axe-core/axe.min.js");
const origin = process.env.G0_ORIGIN || "http://127.0.0.1:4192";
if (!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin))
  throw new Error("G0 requires a loopback origin");
const routes = [
  ...fs.readFileSync("docs/FEATURE_REGISTRY.md", "utf8").matchAll(/\| `(\/[^\x60]*)` \|/g),
].map((m) => m[1]);
if (routes.length < 80 || new Set(routes).size !== routes.length)
  throw new Error("Invalid feature registry");
const sizes = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];
const jobs = sizes.flatMap((size) => routes.map((route) => ({ size, route })));
const browser = await chromium.launch({
  headless: true,
  ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
const results = [];
const output = process.env.G0_REPORT || "/tmp/g0-browser-results.json";
const screenshotDir = process.env.G0_SCREENSHOTS;
if (screenshotDir) fs.mkdirSync(screenshotDir, { recursive: true });
const next = () => jobs.shift();
const worker = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await context.route("**/*", (r) =>
    r.request().url().startsWith(origin) || r.request().url().startsWith("data:")
      ? r.continue()
      : r.abort(),
  );
  const page = await context.newPage();
  let job;
  while ((job = next())) {
    const { size, route } = job;
    const errors = [];
    const onError = (e) => errors.push(String(e.message || e));
    page.on("pageerror", onError);
    const result = { route, viewport: size.name, errors, status: 0, overflow: 0, violations: [] };
    try {
      await page.setViewportSize({ width: size.width, height: size.height });
      const response = await page.goto(origin + route, {
        waitUntil: "domcontentloaded",
        timeout: 40000,
      });
      result.status = response?.status() ?? 0;
      await page.locator("main").waitFor({ timeout: 15000 });
      await page.locator('[data-omni-hydrated="true"]').waitFor({ timeout: 15000 });
      await page
        .locator('[aria-label="Loading screen"]')
        .waitFor({ state: "hidden", timeout: 15000 });
      await page.waitForTimeout(100);
      result.bodyError = (await page.locator("body").innerText()).includes("This page didn't load");
      result.overflow = await page.evaluate(() =>
        Math.max(
          0,
          document.documentElement.scrollWidth - innerWidth,
          document.querySelector("main").scrollWidth - document.querySelector("main").clientWidth,
        ),
      );
      if (screenshotDir)
        await page.screenshot({
          path: path.join(
            screenshotDir,
            size.name + "-" + (route.slice(1).replaceAll("/", "-") || "home") + ".png",
          ),
          animations: "disabled",
        });
      await page.addScriptTag({ path: axeFile });
      result.violations = await page.evaluate(async () => {
        const r = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
        });
        return r.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
        }));
      });
    } catch (e) {
      errors.push(String(e.message || e));
    } finally {
      page.off("pageerror", onError);
      results.push(result);
    }
    fs.writeFileSync(output, JSON.stringify(results, null, 2));
  }
  await context.close();
};
const interactionResults = [];
async function interactions() {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await context.route("**/*", (r) =>
    r.request().url().startsWith(origin) || r.request().url().startsWith("data:")
      ? r.continue()
      : r.abort(),
  );
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  async function ready(route) {
    await page.goto(origin + route);
    await page.locator('[data-omni-hydrated="true"]').waitFor();
  }
  async function check(name, fn) {
    try {
      await fn();
      interactionResults.push({ name, passed: true });
    } catch (e) {
      interactionResults.push({ name, passed: false, error: String(e.message || e) });
    }
  }
  await check("mobile navigation opens and navigates", async () => {
    await ready("/");
    await page.getByRole("button", { name: "Open navigation" }).click();
    await page.getByRole("dialog").getByRole("link", { name: "Projects", exact: true }).click();
    await page.waitForURL("**/command/projects");
    await page.getByRole("dialog").waitFor({ state: "hidden" });
  });
  await check("keyboard skip link focuses main", async () => {
    await ready("/intelligence/memory");
    await page.keyboard.press("Tab");
    if (
      (await page.evaluate(() => document.activeElement?.textContent?.trim())) !== "Skip to content"
    )
      throw Error("Skip link is not first focus");
    await page.keyboard.press("Enter");
    if ((await page.evaluate(() => document.activeElement?.id)) !== "main")
      throw Error("Main did not receive focus");
  });
  await check("memory session create, search, edit, delete", async () => {
    await page.getByLabel("Title", { exact: true }).fill("G0 regression record");
    await page.getByLabel("What to remember").fill("Synthetic QA only");
    await page.getByRole("button", { name: "Add memory", exact: true }).click();
    await page.getByText("Synthetic QA only", { exact: true }).waitFor();
    await page.getByLabel("Search memory").fill("not matching");
    await page.getByText("Nothing remembered here").waitFor();
    await page.getByLabel("Search memory").clear();
    await page.getByRole("button", { name: "Edit G0 regression record" }).click();
    await page.getByLabel("What to remember").fill("Updated synthetic QA");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.getByText("Updated synthetic QA", { exact: true }).waitFor();
    await page.getByRole("button", { name: "Delete G0 regression record" }).click();
    await page.getByText("Nothing remembered here").waitFor();
  });
  await check("unknown route fails safely", async () => {
    await ready("/command/g0-unknown-screen");
    await page.getByText("This screen does not exist", { exact: true }).waitFor();
  });
  await context.close();
}
try {
  if (process.env.G0_INTERACTIONS_ONLY !== "1")
    await Promise.all(Array.from({ length: Number(process.env.G0_CONCURRENCY || 4) }, worker));
  await interactions();
} finally {
  await browser.close();
}
fs.writeFileSync(
  output.replace(/\.json$/, "-interactions.json"),
  JSON.stringify(interactionResults, null, 2),
);
console.log(JSON.stringify(interactionResults));
if (interactionResults.some((r) => !r.passed)) process.exitCode = 1;
const failures = results.filter(
  (r) => r.status !== 200 || r.bodyError || r.errors.length || r.overflow > 1,
);
const a11y = results.filter((r) => r.violations.length);
console.log(
  JSON.stringify({
    routes: routes.length,
    checks: results.length,
    smokeFailures: failures.length,
    a11yAffected: a11y.length,
    report: output,
  }),
);
if (
  process.env.G0_INTERACTIONS_ONLY !== "1" &&
  (failures.length || a11y.length || results.length !== routes.length * sizes.length)
)
  process.exitCode = 1;
