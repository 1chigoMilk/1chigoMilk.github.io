/**
 * V26.12.14.2325 — regression checks for the public portal, Ch1llTime and Kinetic.
 * Run: npm install --no-save --package-lock=false playwright@1.62.1
 *      npx --no-install playwright install --with-deps chromium
 *      node tools/check-browser.mjs
 * Inventory only (no browser required): node tools/check-browser.mjs --list
 *
 * The only remote page resource allowed is the existing public Tea image path.
 * Its failures are reported as external warnings; local failures fail the job.
 * No Discord requests, authentication attempts or external form submissions run.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readdir, realpath, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const ARTIFACTS = join(ROOT, "browser-check-artifacts");
const WIDTHS = [320, 390, 768, 1366];
const HEIGHT = 900;
const SHARED_ORIGIN = "https://1chigomilk.github.io";
const SHARED_PREFIX = "/TeaPartyDiscordServer/assets/images/";
const EXPECTED_PLAYWRIGHT = "1.62.1";
const report = {
  version: "V26.12.14.2325",
  startedAt: new Date().toISOString(),
  commit: process.env.GITHUB_SHA || null,
  runId: process.env.GITHUB_RUN_ID || null,
  playwright: EXPECTED_PLAYWRIGHT,
  widths: WIDTHS,
  viewportHeight: HEIGHT,
  policy: {
    scope: "Portal 1, Ch1llTime 7, Kinetic 60 pages at the reviewed revision; inventory is discovered from disk.",
    browser: "Chromium only",
    localFailures: "Fail the job",
    sharedTeaImages: "Live public dependency; warn separately without claiming a local regression",
    externalActions: "No Discord send, login, invite or external form submission"
  },
  inventory: {},
  pages: [],
  interactions: [],
  fatalError: null
};

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const found = [];
  for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const path = join(directory, entry.name);
    if (entry.isDirectory()) found.push(...await htmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) found.push(path);
  }
  return found;
}

const chillFiles = await htmlFiles(join(ROOT, "Ch1llTimeBotOfficialSite"));
const kineticFiles = await htmlFiles(join(ROOT, "KineticKickSite"));
assert.ok(chillFiles.length && kineticFiles.length, "Both sites must contain HTML pages");
await stat(join(ROOT, "index.html"));
const paths = ["/", ...[...chillFiles, ...kineticFiles].map(file => "/" + relative(ROOT, file).split(sep).join("/"))];
report.inventory = {
  portal: 1, chill: chillFiles.length, kinetic: kineticFiles.length,
  total: paths.length, expectedLayoutChecks: paths.length * WIDTHS.length,
  paths
};
if (process.argv.includes("--list")) {
  console.log(JSON.stringify(report.inventory, null, 2));
  process.exit(0);
}

const contentTypes = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8",
  ".png": "image/png", ".webp": "image/webp", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".gif": "image/gif",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff",
  ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8"
};

const server = createServer(async (request, response) => {
  try {
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405).end("Read-only test server");
      return;
    }
    const url = new URL(request.url, "http://127.0.0.1");
    const pathname = decodeURIComponent(url.pathname);
    if (pathname.startsWith(SHARED_PREFIX)) {
      response.writeHead(302, { Location: SHARED_ORIGIN + url.pathname + url.search }).end();
      return;
    }
    if (!(pathname === "/" || pathname === "/index.html" ||
          pathname.startsWith("/Ch1llTimeBotOfficialSite/") ||
          pathname.startsWith("/KineticKickSite/")) ||
        pathname.split("/").some(part => part.startsWith("."))) {
      response.writeHead(404).end("Not in the site test scope");
      return;
    }
    let file = resolve(ROOT, "." + pathname);
    let info = await stat(file);
    if (info.isDirectory()) {
      file = join(file, "index.html");
      info = await stat(file);
    }
    const actual = await realpath(file);
    if (!actual.startsWith(ROOT + sep) || !info.isFile()) {
      response.writeHead(404).end("Not found");
      return;
    }
    response.writeHead(200, {
      "Content-Type": contentTypes[extname(actual).toLowerCase()] || "application/octet-stream",
      "Content-Length": info.size,
      "Cache-Control": "no-store"
    });
    if (request.method === "HEAD") response.end();
    else createReadStream(actual).on("error", () => response.destroy()).pipe(response);
  } catch (error) {
    response.writeHead(error.code === "ENOENT" ? 404 : 500).end("Unable to read test asset");
  }
});

let origin = "";
let browser;
function sharedDependency(value) {
  try {
    const url = new URL(value, origin || "http://127.0.0.1");
    return (url.origin === origin || url.origin === SHARED_ORIGIN) && url.pathname.startsWith(SHARED_PREFIX);
  } catch {
    return false;
  }
}
function artifactName(value) {
  return value.replace(/[^a-zA-Z0-9_-]+/g, "_").replace(/^_+|_+$/g, "") || "portal";
}
function errorText(error) {
  return error instanceof Error ? error.message : String(error);
}

async function newPage(width) {
  const context = await browser.newContext({
    viewport: { width, height: HEIGHT }, locale: "ja-JP",
    reducedMotion: "reduce", acceptDownloads: true,
    permissions: ["clipboard-read", "clipboard-write"]
  });
  const telemetry = { pageErrors: [], consoleErrors: [], networkErrors: [], blockedRequests: [] };
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const readable = ["GET", "HEAD"].includes(request.method());
    const local = url.origin === origin;
    const shared = sharedDependency(url.href) && url.origin === SHARED_ORIGIN && request.resourceType() === "image";
    if (["data:", "blob:"].includes(url.protocol) || readable && (local || shared)) {
      await route.continue();
    } else {
      telemetry.blockedRequests.push({ url: url.href, method: request.method(), type: request.resourceType() });
      await route.abort("blockedbyclient");
    }
  });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(20000);
  page.on("pageerror", error => telemetry.pageErrors.push(errorText(error)));
  page.on("console", message => {
    if (message.type() === "error") telemetry.consoleErrors.push({
      text: message.text(), url: message.location().url || ""
    });
  });
  page.on("response", response => {
    if (response.status() >= 400) telemetry.networkErrors.push({
      url: response.url(), status: response.status(), type: response.request().resourceType()
    });
  });
  page.on("requestfailed", request => {
    telemetry.networkErrors.push({
      url: request.url(), error: request.failure()?.errorText || "Request failed", type: request.resourceType()
    });
  });
  return { context, page, telemetry };
}

async function settleImages(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = Array.from(document.images).filter(image => image.getClientRects().length);
    // Scroll actual image elements into view so lazy loading is exercised.
    for (const image of images) {
      image.scrollIntoView({ block: "center", behavior: "instant" });
      await new Promise(resolve => requestAnimationFrame(resolve));
    }
    await Promise.all(images.map(image => image.complete ? Promise.resolve() : new Promise(resolve => {
      let timer;
      const done = () => {
        clearTimeout(timer);
        image.removeEventListener("load", done);
        image.removeEventListener("error", done);
        resolve();
      };
      image.addEventListener("load", done, { once: true });
      image.addEventListener("error", done, { once: true });
      timer = setTimeout(done, 10000);
      if (image.complete) done();
    })));
    window.scrollTo({ top: 0, behavior: "instant" });
    await new Promise(resolve => requestAnimationFrame(resolve));
  });
}

async function measure(page) {
  return page.evaluate(() => {
    const viewport = document.documentElement.clientWidth;
    const scrollWidth = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
    const overflow = scrollWidth > viewport + 1;
    const offenders = overflow ? Array.from(document.body.querySelectorAll("*")).filter(element => {
      const rect = element.getBoundingClientRect();
      return element.getClientRects().length && (rect.right > viewport + 1 || rect.left < -1);
    }).slice(0, 20).map(element => ({
      tag: element.tagName.toLowerCase(), id: element.id,
      class: typeof element.className === "string" ? element.className : "",
      left: Math.round(element.getBoundingClientRect().left),
      right: Math.round(element.getBoundingClientRect().right)
    })) : [];
    const images = Array.from(document.images).map(image => ({
      src: image.currentSrc || image.src, alt: image.alt, complete: image.complete,
      naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight,
      rendered: Boolean(image.getClientRects().length)
    }));
    return {
      viewport, scrollWidth, overflow, offenders, imageCount: images.length,
      missingImages: images.filter(image => image.rendered && (!image.complete || image.naturalWidth === 0))
    };
  });
}

function assess(result, metrics, telemetry) {
  result.metrics = metrics;
  result.telemetry = telemetry;
  if (metrics.overflow) result.failures.push("Document horizontal overflow: " + metrics.scrollWidth + " > " + metrics.viewport);
  for (const image of metrics.missingImages) {
    const record = { kind: "missing-image", ...image };
    if (sharedDependency(image.src)) result.externalWarnings.push(record);
    else result.failures.push(record);
  }
  result.failures.push(...telemetry.pageErrors.map(message => ({ kind: "browser-js-error", message })));
  for (const error of telemetry.networkErrors) {
    if (error.error === "net::ERR_ABORTED") continue;
    if (sharedDependency(error.url)) result.externalWarnings.push({ kind: "external-network", ...error });
    else result.failures.push({ kind: "local-network", ...error });
  }
  for (const error of telemetry.consoleErrors) {
    // Resource failures are accounted for by the network/image records above.
    if (/^Failed to load resource:/u.test(error.text)) continue;
    if (sharedDependency(error.url)) result.externalWarnings.push({ kind: "external-console", ...error });
    else result.failures.push({ kind: "browser-console-error", ...error });
  }
  result.failures.push(...telemetry.blockedRequests.map(request => ({ kind: "unexpected-network-request", ...request })));
}

async function saveScreenshot(page, name) {
  const filename = artifactName(name) + ".png";
  await page.screenshot({ path: join(ARTIFACTS, filename), fullPage: true, animations: "disabled", timeout: 20000 });
  return filename;
}

async function checkLayout(pathname, width) {
  const result = { pathname, width, failures: [], externalWarnings: [], screenshot: null };
  const { context, page, telemetry } = await newPage(width);
  try {
    const response = await page.goto(origin + pathname, { waitUntil: "domcontentloaded" });
    assert.equal(response.status(), 200, "HTML response must be 200");
    await settleImages(page);
    assess(result, await measure(page), telemetry);
    result.screenshot = await saveScreenshot(page, pathname + "__" + width);
  } catch (error) {
    result.failures.push(errorText(error));
    result.telemetry ||= telemetry;
    try { result.screenshot = await saveScreenshot(page, pathname + "__" + width + "__failed"); } catch {}
  } finally {
    await context.close();
  }
  result.status = result.failures.length ? "failed" : result.externalWarnings.length ? "passed-with-external-warnings" : "passed";
  report.pages.push(result);
  console.log(result.status + " layout " + width + " " + pathname);
}

async function interaction(name, width, execute) {
  const result = { name, width, checks: [], files: [], failures: [], externalWarnings: [], screenshot: null };
  const { context, page, telemetry } = await newPage(width);
  try {
    await execute(page, result);
    await settleImages(page);
    assess(result, await measure(page), telemetry);
  } catch (error) {
    result.failures.push(errorText(error));
    result.telemetry ||= telemetry;
  } finally {
    try { result.screenshot = await saveScreenshot(page, "interaction__" + name + "__" + width); } catch (error) {
      result.failures.push("Screenshot: " + errorText(error));
    }
    await context.close();
  }
  result.status = result.failures.length ? "failed" : result.externalWarnings.length ? "passed-with-external-warnings" : "passed";
  report.interactions.push(result);
  console.log(result.status + " interaction " + name);
}

async function openComposer(page) {
  await page.goto(origin + "/Ch1llTimeBotOfficialSite/guide.html", { waitUntil: "domcontentloaded" });
  await page.locator("#question-studio > summary").click();
  await page.locator("#composer").waitFor({ state: "visible" });
}
async function openOptions(page) {
  if (!await page.locator("#studio-options").evaluate(element => element.open)) {
    await page.locator("#studio-options > summary").click();
  }
}
async function copiedText(page, button, expected) {
  await page.locator(button).click();
  await page.waitForFunction(async expectedText => await navigator.clipboard.readText() === expectedText, expected);
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), expected);
}
async function downloadedText(page, expectedFilename, expectedText, result) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator("#studio-download").click()
  ]);
  assert.equal(download.suggestedFilename(), expectedFilename);
  assert.equal(await download.failure(), null);
  const stream = await download.createReadStream();
  assert.ok(stream, "Download must have a readable stream");
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const actual = Buffer.concat(chunks);
  assert.deepEqual(actual, Buffer.from(expectedText, "utf8"), "Downloaded UTF-8 bytes must preserve the complete input");
  result.files.push({
    filename: expectedFilename, utf16Length: expectedText.length, bytes: actual.length,
    sha256: createHash("sha256").update(actual).digest("hex"), exactMatch: true
  });
  await download.delete();
}
async function outputWithinLimit(page) {
  const text = await page.locator("#studio-output").textContent();
  assert.ok(text.length > 0 && text.length <= 2000, "Copied message must contain 1–2,000 UTF-16 units");
  assert.equal(await page.locator("#studio-count").textContent(), new Intl.NumberFormat("ja-JP").format(text.length) + " / 2,000文字");
  return text;
}

async function runInteractions() {
  await interaction("composer-short-and-boundary", 1366, async (page, result) => {
    await openComposer(page);
    await page.locator("#studio-topic").fill("ちるたいむ、交流会を考えて");
    await openOptions(page);
    await page.locator("#studio-conditions").fill("6人");
    await page.locator("#studio-format").fill("短く");
    const short = "ちるたいむ、交流会を考えて。\n条件：6人。\n答え方：短く。";
    assert.equal(await page.locator("#studio-output").textContent(), short);
    await copiedText(page, "#copy-generated", short);
    assert.equal(await page.locator("#studio-download").isVisible(), false);
    result.checks.push("Short request and actual clipboard match the original format");

    await page.locator("#composer button[type=reset]").click();
    await page.locator("#studio-topic").fill("読んで");
    await openOptions(page);
    const prefix = "ちるたいむ、読んで。\n\n参考にする文章：\n";
    const reference = "あ".repeat(2000 - prefix.length);
    await page.locator("#studio-reference").fill(reference);
    assert.equal(await outputWithinLimit(page), prefix + reference);
    assert.equal(await page.locator("#studio-count").textContent(), "2,000 / 2,000文字");
    await copiedText(page, "#copy-generated", prefix + reference);
    assert.equal(await page.locator("#studio-download").isVisible(), false);
    result.checks.push("Exactly 2,000 characters remain inline and copy completely");

    await page.locator("#studio-reference").fill(reference + "終");
    const message = await outputWithinLimit(page);
    assert.ok(message.includes("chilltime-reference.txt"));
    await copiedText(page, "#copy-generated", message);
    await downloadedText(page, "chilltime-reference.txt", reference + "終", result);
    result.checks.push("2,001-character completion becomes short copy plus the complete reference TXT");
  });

  await interaction("composer-reference-3724", 390, async (page, result) => {
    await openComposer(page);
    await page.locator("#studio-topic").fill("内容をまとめて");
    await openOptions(page);
    const start = " \n\t🍓参考資料\n";
    const end = "\n末尾 \t";
    const reference = start + "資".repeat(3724 - start.length - end.length) + end;
    await page.locator("#studio-reference").fill(reference);
    assert.equal(await page.locator("#studio-reference").inputValue(), reference);
    const message = await outputWithinLimit(page);
    assert.ok(message.includes("chilltime-reference.txt"));
    assert.ok((await page.locator("#studio-delivery-note").textContent()).includes("同じDiscordの投稿に添付"));
    await copiedText(page, "#copy-generated", message);
    await downloadedText(page, "chilltime-reference.txt", reference, result);
    result.checks.push("3,724-character reference including surrounding whitespace, newlines and emoji survives actual download");
  });

  await interaction("composer-full-request-and-reset", 390, async (page, result) => {
    await openComposer(page);
    const values = {
      topic: " 依頼🍓\n" + "あ".repeat(2100) + "\n依頼の末尾  ",
      conditions: " 条件を保持 ", format: " 箇条書き ",
      reference: " \n資料🍓\n参考の末尾 \t"
    };
    await page.locator("#studio-topic").fill(values.topic);
    await openOptions(page);
    await page.locator("#studio-conditions").fill(values.conditions);
    await page.locator("#studio-format").fill(values.format);
    await page.locator("#studio-reference").fill(values.reference);
    await page.locator("#studio-verify").check();
    const message = await outputWithinLimit(page);
    assert.ok(message.includes("chilltime-request.txt"));
    await copiedText(page, "#copy-generated", message);
    const prefix = "やってほしいこと：\n" + values.topic +
      "\n\n条件：\n" + values.conditions + "\n\n答え方：\n" + values.format +
      "\n\n確認方針：\n公式情報を優先し、確認できない点は分けて教えて。\n\n参考にする文章：\n";
    await downloadedText(page, "chilltime-request.txt", prefix + values.reference, result);
    result.checks.push("Long topic, conditions, format, verification instruction and reference remain complete in one TXT");

    const oldUrl = await page.locator("#studio-download").getAttribute("href");
    await page.locator("#studio-reference").fill(values.reference + "更新");
    assert.notEqual(await page.locator("#studio-download").getAttribute("href"), oldUrl);
    await downloadedText(page, "chilltime-request.txt", prefix + values.reference + "更新", result);
    result.checks.push("Editing inputs updates the downloadable content");

    await page.locator("#composer button[type=reset]").click();
    for (const field of ["topic", "conditions", "format", "reference"]) {
      assert.equal(await page.locator("#studio-" + field).inputValue(), "");
    }
    assert.equal(await page.locator("#studio-verify").isChecked(), false);
    assert.equal(await page.locator("#studio-count").textContent(), "0 / 2,000文字");
    assert.equal(await page.locator("#copy-generated").isDisabled(), true);
    assert.equal(await page.locator("#studio-download").isVisible(), false);
    assert.equal(await page.locator("#studio-download").getAttribute("href"), null);
    assert.equal(await page.locator("#studio-options").evaluate(element => element.open), false);
    await page.locator('[data-preset="write"]').click();
    assert.equal(await page.locator('[data-preset="write"]').getAttribute("aria-pressed"), "true");
    assert.ok((await page.locator("#studio-reference").inputValue()).length > 0);
    await copiedText(page, "#copy-generated", await outputWithinLimit(page));
    result.checks.push("Reset removes stale files and restores inputs; existing presets still copy");
  });

  await interaction("faq-filter", 1366, async (page, result) => {
    await page.goto(origin + "/Ch1llTimeBotOfficialSite/faq.html", { waitUntil: "domcontentloaded" });
    const all = await page.locator(".faq-item").count();
    assert.ok(all > 0);
    await page.locator(".faq-item > summary").first().click();
    await page.locator("#faq-search").fill("画像");
    const matches = await page.locator(".faq-item:not([hidden])").count();
    assert.ok(matches > 0 && matches < all);
    assert.equal(await page.locator("#faq-empty").isVisible(), false);
    await page.locator("#faq-search").fill("zz-no-matching-question-2048");
    assert.equal(await page.locator(".faq-item:not([hidden])").count(), 0);
    assert.equal(await page.locator("#faq-empty").isVisible(), true);
    await page.locator(".faq-search button[type=reset]").click();
    assert.equal(await page.locator("#faq-search").inputValue(), "");
    assert.equal(await page.locator(".faq-item:not([hidden])").count(), all);
    assert.equal(await page.locator(".faq-item").first().evaluate(element => element.open), true);
    result.checks.push("Filter, no-result state and reset restore the existing FAQ state");
  });

  await interaction("install-dialog", 1366, async (page, result) => {
    await page.goto(origin + "/Ch1llTimeBotOfficialSite/setup.html", { waitUntil: "domcontentloaded" });
    await page.locator("#install").click();
    await page.locator("#install-dialog[open]").waitFor({ state: "visible" });
    assert.equal(await page.locator("#install-password").evaluate(element => element === document.activeElement), true);
    await page.locator("#install-password").fill("表示確認用");
    await page.locator("#install-password-toggle").click();
    assert.equal(await page.locator("#install-password").getAttribute("type"), "text");
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("#install-dialog").evaluate(element => element.open), false);
    assert.equal(await page.locator("#install").evaluate(element => element === document.activeElement), true);
    await page.locator("#install").click();
    assert.equal(await page.locator("#install-password").inputValue(), "");
    await page.locator("[data-install-close]").click();
    assert.equal(await page.locator("#install-dialog").evaluate(element => element.open), false);
    result.checks.push("Dialog opens, manages focus, toggles visibility and resets on close; authentication is never submitted");
  });

  await interaction("chill-mobile-navigation", 390, async (page, result) => {
    await page.goto(origin + "/Ch1llTimeBotOfficialSite/guide.html", { waitUntil: "domcontentloaded" });
    const menu = page.locator(".mobile-nav");
    await page.locator(".mobile-nav > summary").click();
    assert.equal(await menu.evaluate(element => element.open), true);
    await page.keyboard.press("Escape");
    assert.equal(await menu.evaluate(element => element.open), false);
    await page.locator(".mobile-nav > summary").click();
    await Promise.all([
      page.waitForURL("**/Ch1llTimeBotOfficialSite/faq.html"),
      page.locator('.mobile-links a[href="faq.html"]').click()
    ]);
    await page.locator("#faq-search").waitFor({ state: "visible" });
    assert.equal(await page.locator(".mobile-nav").evaluate(element => element.open), false);
    result.checks.push("Mobile menu opens, closes with Escape, and reaches the local FAQ page");
  });

  await interaction("kinetic-roles-and-copy", 390, async (page, result) => {
    await page.goto(origin + "/KineticKickSite/", { waitUntil: "domcontentloaded" });
    assert.equal(await page.locator("details.role").count(), 7);
    await page.locator('[data-role-action="open"]').click();
    assert.equal(await page.locator("details.role[open]").count(), 7);
    const expanded = await measure(page);
    assert.equal(expanded.overflow, false, "Expanded role content must fit the page");
    await page.locator('[data-role-action="close"]').click();
    assert.equal(await page.locator("details.role[open]").count(), 0);
    await page.locator("#class-bow > summary").click();
    assert.equal(await page.locator("#class-bow").evaluate(element => element.open), true);
    await page.locator('[data-role-action="close"]').click();
    assert.equal(await page.locator("details.role[open]").count(), 0);
    await page.goto(origin + "/KineticKickSite/#class-bow", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.getElementById("class-bow").open);
    assert.equal(await page.locator("#class-bow").evaluate(element => element.open), true);
    await copiedText(page, 'button[data-copy="match-code"]', "4440976634");
    assert.ok((await page.locator("#copy-status").textContent()).includes("4440976634"));
    result.checks.push("Seven roles open/close, an individual role and deep link reveal content, existing code copy works");
  });

  await interaction("kinetic-guide-toc-and-language-menu", 390, async (page, result) => {
    await page.goto(origin + "/KineticKickSite/en/guide.html", { waitUntil: "domcontentloaded" });
    await page.locator('.guide-nav a[href="#combos"]').click();
    await page.waitForFunction(() => window.location.hash === "#combos");
    assert.equal(await page.locator("#combos").count(), 1);
    await page.waitForFunction(() => {
      const top = document.getElementById("combos").getBoundingClientRect().top;
      return top >= -1 && top < window.innerHeight;
    });
    await page.locator('a.back[href="#top"]').click();
    await page.waitForFunction(() => document.scrollingElement.scrollTop <= 1);
    await page.goto(origin + "/KineticKickSite/en/", { waitUntil: "domcontentloaded" });
    await page.locator(".locale-menu > summary").click();
    assert.equal(await page.locator(".locale-menu").evaluate(element => element.open), true);
    assert.equal(await page.locator(".locale-options a").count(), 15);
    assert.equal((await measure(page)).overflow, false, "Open language menu must fit the page");
    await page.locator(".locale-menu > summary").click();
    assert.equal(await page.locator(".locale-menu").evaluate(element => element.open), false);
    result.checks.push("Translated table of contents reaches its section, back-to-top scrolls, and the 15-language menu opens");
  });
}

await mkdir(ARTIFACTS, { recursive: true });
try {
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  origin = "http://127.0.0.1:" + server.address().port;
  const { chromium } = await import("playwright");
  browser = await chromium.launch({ headless: true });
  report.chromium = browser.version();
  for (const width of WIDTHS) {
    for (const pathname of paths) await checkLayout(pathname, width);
  }
  await runInteractions();
} catch (error) {
  report.fatalError = errorText(error);
  console.error("Browser checks could not finish: " + report.fatalError);
} finally {
  if (browser) await browser.close();
  if (server.listening) {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
  const all = [...report.pages, ...report.interactions];
  report.finishedAt = new Date().toISOString();
  report.summary = {
    layoutChecks: report.pages.length,
    interactionChecks: report.interactions.length,
    failedChecks: all.filter(result => result.failures.length).length,
    checksWithExternalWarnings: all.filter(result => result.externalWarnings.length).length,
    completed: !report.fatalError && report.pages.length === report.inventory.expectedLayoutChecks
  };
  report.summary.status = report.fatalError || report.summary.failedChecks || !report.summary.completed
    ? "failed"
    : report.summary.checksWithExternalWarnings ? "passed-with-external-warnings" : "passed";
  await writeFile(join(ARTIFACTS, "results.json"), JSON.stringify(report, null, 2) + "\n");
  const summary = [
    "# Site browser checks",
    "",
    "- Status: " + report.summary.status,
    "- Layout checks: " + report.summary.layoutChecks + " / " + report.inventory.expectedLayoutChecks,
    "- Interaction checks: " + report.summary.interactionChecks,
    "- Failed checks: " + report.summary.failedChecks,
    "- Checks with external Tea-image warnings: " + report.summary.checksWithExternalWarnings,
    "- Chromium: " + (report.chromium || "not started"),
    "",
    "Read results.json for exact page/viewport, failed assertions, missing resources and external dependencies.",
    "Screenshots are observations, not pixel-diff baselines or an assertion of visual/accessibility conformance.",
    "No Discord message, login, invite or other external submission is performed.",
    report.fatalError ? "\nExecution error: " + report.fatalError : ""
  ].join("\n");
  await writeFile(join(ARTIFACTS, "summary.md"), summary + "\n");
  console.log(JSON.stringify(report.summary));
  if (report.summary.status === "failed") process.exitCode = 1;
}

