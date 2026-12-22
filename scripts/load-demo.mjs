import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const origin = new URL(process.env.BETTER_AUTH_URL ?? "http://127.0.0.1:3000");
const password = process.env.DEMO_PASSWORD;
assert(["127.0.0.1", "localhost", "[::1]"].includes(origin.hostname), "Use a local app URL.");
assert(password, "Set DEMO_PASSWORD in .env.local and seed the demo accounts first.");

const school = "/schools/demo-school";
const attendance = school + "/attendance";
const demoCalendar = attendance + "?month=2026-11";
const importer = attendance + "/import";
const day = attendance + "/DEMO-001/2026-11-12";
const inbox = attendance + "/corrections";
const payroll = school + "/payroll";
const reason = "I worked my scheduled shift and missed the checkout punch.";
const fixture = fileURLToPath(new URL("../fixtures/school-demo/attendance_2026-11.csv", import.meta.url));
const browser = await chromium.launch({ channel: process.env.DEMO_BROWSER ?? "chrome" });

async function open(path, page, status = 200) {
  const response = await page.goto(new URL(path, origin).href);
  assert.equal(response?.status(), status, path);
}

async function signIn(name, heading, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 850 } });
  const email = `${name}@example.test`;
  const formURL = new URL("/sign-in", origin).href;
  await open(formURL, page);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  const signInButton = page.getByRole("button", { name: "Sign in" });
  async function submit() {
    const result = page.waitForResponse(response => response.url().endsWith("/api/auth/sign-in/email"));
    await signInButton.click();
    return result;
  }
  let result = await submit();
  if (result.status() === 429) {
    const retrySeconds = Number(result.headers()["retry-after"] ?? 10);
    await delay((retrySeconds + 1) * 1000);
    result = await submit();
  }
  assert.equal(result.status(), 200, email);
  await page.getByRole("heading", { name: heading, exact: true }).waitFor();
  console.log(`Verified ${email} at ${width}px`);
  return page;
}

function payableDays(page, count) {
  const totals = page.locator(".payroll-counts");
  return totals.getByText(String(count), { exact: true }).waitFor();
}

try {
  const hr = await signIn("asha.das", "Staff directory");
  await open(school + "/staff/DEMO-001", hr);
  await open(school + "/staff/DEMO-002", hr);
  await open(importer, hr);
  const sampleDownload = await hr.request.get(new URL(importer + "/sample", origin).href);
  assert.equal(sampleDownload.status(), 200);
  assert.deepEqual(await sampleDownload.body(), await readFile(fixture));
  const sampleHistory = hr.getByRole("row").filter({ hasText: "attendance_2026-11.csv" });
  if (!(await sampleHistory.count())) {
    await hr.getByLabel("Attendance CSV").setInputFiles(fixture);
    await hr.getByRole("button", { name: "Preview import" }).click();
    await hr.getByRole("heading", { name: "Review import" }).waitFor();
    await hr.getByRole("button", { name: "Confirm import" }).click();
    await hr.getByText("Attendance imported", { exact: true }).waitFor();
  }
  await sampleHistory.first().waitFor();
  await open(demoCalendar, hr);
  await hr.getByRole("heading", { name: "November 2026" }).waitFor();

  const neha = await signIn("neha.iyer", "Payroll review");
  await open(demoCalendar, neha);
  await neha.getByRole("heading", { name: "November 2026" }).waitFor();
  await open(payroll, neha);
  const locked = neha.getByRole("link", { name: "Download approved CSV" });

  const ananya = await signIn("ananya.rao", "My profile", 390);
  await open(demoCalendar, ananya);
  await ananya.getByRole("heading", { name: "November 2026" }).waitFor();
  await open(day, ananya);
  if (!(await locked.count()) && !(await ananya.getByRole("heading", { name: "Request history" }).count())) {
    await payableDays(neha, 38);
    await ananya.getByLabel("Checkout time").fill("16:00");
    await ananya.getByLabel("Reason for correction").fill(reason);
    await ananya.getByRole("button", { name: "Send request", exact: true }).click();
    await ananya.getByText("Request sent to your manager.").waitFor();
  }

  const meera = await signIn("meera.sen", "My team");
  await open(demoCalendar, meera);
  await meera.getByRole("heading", { name: "November 2026" }).waitFor();
  await open(inbox, meera);
  const correction = meera.locator("article").filter({ hasText: "12 November 2026" })
    .filter({ has: meera.getByRole("heading", { name: "Ananya Rao", exact: true }) })
    .filter({ hasText: reason });
  const approveCorrection = correction.getByRole("button", { name: "Approve", exact: true });
  if (await approveCorrection.count()) {
    await approveCorrection.click();
    await meera.getByText("Decision recorded.").waitFor();
  }
  await open(day, ananya);
  await ananya.getByRole("heading", { name: "Original import" }).waitFor();

  await open(payroll, neha);
  await payableDays(neha, 39);
  const send = neha.getByRole("button", { name: "Send for approval" });
  if (await send.count()) {
    await send.click();
    await neha.getByText("Summary sent for approval.").waitFor();
  }

  const dev = await signIn("dev.patel", "Payroll approvals");
  await open(payroll, dev);
  await payableDays(dev, 39);
  const approvePayroll = dev.getByRole("button", { name: "Approve and lock" });
  if (await approvePayroll.count()) {
    await approvePayroll.click();
    await dev.getByText("Summary approved and locked. The CSV is ready to download.").waitFor();
  }
  const exportLink = dev.getByRole("link", { name: "Download approved CSV" });
  const exported = await dev.request.get(new URL(await exportLink.getAttribute("href"), origin).href);
  assert.equal(exported.status(), 200);
  const csv = await exported.text();
  assert.match(csv, /"DEMO-001","Ananya Rao",20,20,0,0/);
  assert.match(csv, /"DEMO-002","Ravi Kumar",20,19,1,0/);

  const ravi = await signIn("ravi.kumar", "My profile", 390);
  await open(demoCalendar, ravi);
  await ravi.getByRole("heading", { name: "November 2026" }).waitFor();
  await ravi.getByRole("link", { name: /Absent/ }).waitFor();
  await open(attendance + "?employee=DEMO-001", ravi, 404);
  await open(payroll, ananya, 404);

  const kiran = await signIn("kiran.shah", "My team");
  await open(demoCalendar, kiran);
  await kiran.getByRole("heading", { name: "November 2026" }).waitFor();
  await open(inbox, kiran);
  assert.equal(await kiran.getByRole("heading", { name: "Ananya Rao" }).count(), 0);
  await open(day, kiran, 404);
  await open(attendance, dev, 404);
  await open("/schools/another-school/payroll", dev, 404);
  console.log("Demo ready: 40 source rows, Ananya’s approved correction, 39 payable days, and an approved CSV.");
} finally {
  await browser.close();
}
