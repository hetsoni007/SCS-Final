import { chromium } from "playwright";
import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
const phase = process.argv[2],
  base = "http://127.0.0.1:" + process.argv[3];
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--disable-gpu"],
});
const ctx = await browser.newContext({ reducedMotion: "reduce" });
await ctx.addInitScript(() => { if (location.protocol === "http:" || location.protocol === "https:") localStorage.setItem("scs-consent", "denied"); });
await ctx.route("**/*", (r) =>
  r
    .request()
    .url()
    .startsWith(base + "/") && r.request().method() === "GET"
    ? r.continue()
    : r.abort(),
);
const p = await ctx.newPage(),
  errors = [],
  rows = [],
  widths = [
    320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1366, 1440, 1920, 2560,
  ];
p.on("pageerror", (e) => errors.push([p.url(), e.message]));
const routes = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => /index.html$/.test(x))
  .map(
    (x) =>
      "/" +
      x.replaceAll("\\", "/").replace(/^(?!demos\/)(.*)index.html$/, "$1"),
  )
  .concat("/404.html");
for (const path of routes.sort((a, b) => a.length - b.length)) {
  await p.setViewportSize({ width: 1366, height: 900 });
  await p.goto("about:blank");
  const res = await p.goto(base + path, { waitUntil: "domcontentloaded" });
  const check = [
    "/",
    "/contact/",
    "/app-cost-calculator/",
    "/work/hr-payroll/",
    "/website-development-india/",
  ].includes(path);
  await p.waitForTimeout(check ? 1400 : 1100);
  await p.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((a) => a.constructor.name === "ViewTransition")
        .map((a) => a.finished),
    ),
  );
  const row = await p.evaluate(() => ({
    ids: [...document.querySelectorAll("[id]")].map((e) => e.id),
    og: document.querySelector("meta[property='og:image']")?.content,
    title: document.title,
    desc: document.querySelector("meta[name=description]")?.content,
    canonical: document.querySelector("link[rel=canonical]")?.href,
    h1: document.querySelectorAll("h1").length,
    links: [...document.links].map((a) => a.getAttribute("href")),
    images: [...document.images].map((a) => a.getAttribute("src")),
    alt: document.querySelectorAll("img:not([alt])").length,
    schema: [
      ...document.querySelectorAll('script[type="application/ld+json"]'),
    ].map((s) => JSON.parse(s.textContent)["@type"]),
    fcp: performance.getEntriesByName("first-contentful-paint")[0]?.startTime,
    bytes: performance.getEntriesByType("navigation")[0].decodedBodySize,
    text: document.body.innerText,
  }));
  Object.assign(row, { path, status: res.status(), overflow: [] });
  for (const width of check ? widths : [320]) {
    await p.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    if (check) await p.waitForTimeout(130);
    if (
      await p.evaluate(
        () => document.documentElement.scrollWidth > innerWidth + 1,
      )
    )
      row.overflow.push(width);
    if (check && [390, 1366].includes(width))
      await p.screenshot({
        path:
          "../outputs/" +
          phase +
          "-" +
          (path.split("/")[1] || "home") +
          "-" +
          width +
          ".png",
        animations: "disabled",
        timeout: 10000,
      });
  }
  if (check)
    row.axe = (
      await new AxeBuilder({ page: p })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations.map((v) => [v.id, v.nodes.length, v.nodes[0].target]);
  rows.push(row);
  fs.writeFileSync(
    "../work/" + phase + ".json",
    JSON.stringify({ rows, errors }),
  );
}
await browser.close();
