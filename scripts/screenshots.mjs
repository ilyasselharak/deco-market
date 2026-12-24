#!/usr/bin/env node
// Screenshots of the key pages, phone (390 px) and desktop (1280 px).
//   node scripts/screenshots.mjs http://localhost:3700 ../.playwright-mcp [only-name]
// Admin shots need an admin session: set ADMIN_EMAIL and ADMIN_PASSWORD.
import { chromium } from "@playwright/test";

const [base = "http://localhost:3700", outDir = "../.playwright-mcp", only] = process.argv.slice(2);
const VPS = { mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, desktop: { viewport: { width: 1280, height: 900 } } };

const shots = [
  { name: "home", path: "/" },
  { name: "hotspot-open", path: "/", act: async (p) => { await p.locator(".hotspot").first().click(); await p.waitForTimeout(400); await p.locator('[role="dialog"]').first().scrollIntoViewIfNeeded(); } },
  { name: "look-page", path: "/ambiance/cuisine-moderne-inox", act: async (p) => { await p.getByRole("button", { name: /Changer/ }).first().click(); await p.waitForTimeout(300); await p.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); }))); await p.getByRole("button", { name: /Ajouter tout le look/ }).scrollIntoViewIfNeeded(); } , full: true },
  { name: "product", path: null, act: null, full: true },
  { name: "finish-landing", path: "/deco/cuisine-inox", full: false },
  { name: "cart", path: "/panier", before: async (p) => { await p.goto(base + "/ambiance/cuisine-moderne-inox", { waitUntil: "networkidle" }); await p.getByRole("button", { name: /Ajouter tout le look/ }).click(); await p.waitForTimeout(500); }, full: true },
  { name: "checkout", path: "/commande", full: true },
  { name: "arabic", path: "/ar/ambiance/cuisine-beldi", full: false },
  { name: "admin-looks-editor", path: "/admin/ambiances", admin: true, act: async (p) => { await p.locator('a[href^="/admin/ambiances/"]').nth(1).click(); await p.waitForURL(/admin\/ambiances\/.+/); await p.waitForTimeout(800); await p.evaluate(() => Promise.all([...document.images].map((i) => { i.loading = "eager"; return i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }); }))); } },
];

const browser = await chromium.launch();
for (const [vp, opts] of Object.entries(VPS)) {
  const ctx = await browser.newContext({ ...opts, locale: "fr-MA" });
  const page = await ctx.newPage();
  if (process.env.ADMIN_EMAIL) {
    await page.goto(base + "/connexion", { waitUntil: "networkidle" });
    await page.getByLabel(/E-mail/).fill(process.env.ADMIN_EMAIL);
    await page.getByLabel(/Mot de passe/).fill(process.env.ADMIN_PASSWORD ?? "");
    await page.getByRole("button", { name: /Se connecter/ }).click();
    await page.waitForURL((u) => !u.pathname.includes("connexion"), { timeout: 20000 }).catch(() => {});
  }
  for (const s of shots) {
    if (only && s.name !== only) continue;
    if (s.admin && !process.env.ADMIN_EMAIL) continue;
    try {
      if (s.before) await s.before(page);
      let path = s.path;
      if (s.name === "product") {
        await page.goto(base + "/ambiance/cuisine-moderne-inox", { waitUntil: "networkidle" });
        path = await page.locator('a[href^="/produit/"]').first().getAttribute("href");
      }
      await page.goto(base + path, { waitUntil: "networkidle", timeout: 90000 });
      await page.waitForTimeout(700);
      if (s.act) await s.act(page);
      const file = `${outDir}/deco-${s.name}-${vp}.png`;
      await page.screenshot({ path: file, fullPage: Boolean(s.full) });
      console.log("ok", file);
    } catch (e) {
      console.log("fail", s.name, vp, String(e.message).split("\n")[0]);
    }
  }
  await ctx.close();
}
await browser.close();
