import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({
    viewport: { width: 320, height: 844 },
    reducedMotion: "reduce",
  });
  const origin = "http://127.0.0.1:" + process.argv[2];
  let posts = 0;
  await p.addInitScript(() => localStorage.setItem("scs-consent", "denied"));
  await p.route("**/*", (r) => {
    if (
      !r
        .request()
        .url()
        .startsWith(origin + "/")
    )
      return r.abort();
    if (r.request().method() === "GET") return r.continue();
    if (r.request().url() === origin + "/mock-inquiry")
      return r.fulfill({
        status: ++posts === 1 ? 500 : 200,
        json: { ok: posts > 1 },
      });
    if (r.request().url() === origin + "/mock-lead")
      return r.fulfill({ status: 200, json: { ok: true } });
    return r.abort();
  });
  p.setDefaultTimeout(5000);
  for (const route of [
    "/",
    "/app-quote/",
    "/cloud-cost-calculator/",
    "/devops-cloud-engineering/",
    "/website-development-india/",
    "/campaign/mvp/",
  ]) {
    await p.goto(origin + route);
    await p.waitForTimeout(500);
    console.log(
      route,
      await p.evaluate(() => [
        document.documentElement.scrollWidth,
        ...[...document.querySelectorAll("main *")]
          .filter(
            (x) =>
              x.getBoundingClientRect().right > 321 &&
              x.getBoundingClientRect().width < 800 &&
              x.parentElement.getBoundingClientRect().right <= 321,
          )
          .map((x) => x.outerHTML.slice(0, 100))
          .slice(0, 6),
      ]),
    );
  }
  const panel = p.locator("#proposal");
  await panel.getByText(/Continue/).click();
  await panel.locator("button[type=submit]").click();
  assert.ok((await panel.getByRole("alert").count()) >= 2);
  await panel.locator("[name=name]").fill("QA Example");
  await panel.locator("[name=email]").fill("qa@example.invalid");
  await panel.locator("[name=consent]").check();
  await panel.locator("button[type=submit]").click();
  await panel.getByText(/Something went wrong/).waitFor();
  await panel.locator("button[type=submit]").click();
  await p.waitForURL(/\/thanks\/?$/);
  assert.equal(posts, 2);
  console.log("validation, failure, retry, success passed");
  await p.goto(origin + "/app-scoping-guide/");
  const form = p.locator("main form").first();
  for (const f of await form.locator("input:visible").all()) {
    const t = await f.getAttribute("type");
    if (t === "checkbox") await f.check();
    else if ((await f.getAttribute("tabindex")) !== "-1")
      await f.fill(t === "email" ? "qa@example.invalid" : "QA Example");
  }
  await form.locator("[type=submit]").click();
  await p.locator("main a[download]").first().waitFor();
  console.log("resource passed");
} finally {
  await b.close();
}
