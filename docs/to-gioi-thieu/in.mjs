// Makes the A4 handout from to-gioi-thieu.html, the picture that a shared link shows, and the icons of the installed app.
// Needs Playwright with Chromium: node docs/to-gioi-thieu/in.mjs
import { createRequire } from "node:module";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderSVG } from "uqr";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const root = fileURLToPath(new URL("../../", import.meta.url));
const url = async (path, type) => `data:${type};base64,${(await readFile(path)).toString("base64")}`;
const picture = (name) => url(join(root, "public/assets", name), "image/webp");
const font = async (part) => `@font-face{font-family:Lexend;font-weight:100 900;src:url(${await url(require.resolve(`@fontsource-variable/lexend/files/lexend-${part}-wght-normal.woff2`), "font/woff2")}) format("woff2");unicode-range:${part === "latin" ? "U+0000-00FF,U+2000-206F" : "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0309,U+0323,U+1EA0-1EF9"}}`;
const fonts = `<style>${await font("latin")}${await font("vietnamese")}</style>`;
const banner = await picture("campaign/desk-night-banner.webp");

let html = await readFile(new URL("to-gioi-thieu.html", import.meta.url), "utf8");
const parts = {
  banner,
  "vu-an": await picture("app/vu-an.webp"),
  "bai-lam": await picture("app/bai-lam.webp"),
  "ket-qua": await picture("app/ket-qua.webp"),
  qr: `data:image/svg+xml;base64,${Buffer.from(renderSVG("https://messenger-co.github.io/focus-buddy-/#/xem-thu", { ecc: "M", border: 1 })).toString("base64")}`,
};
for (const [name, src] of Object.entries(parts)) html = html.replaceAll(`{{${name}}}`, src);
const share = `<style>*{box-sizing:border-box;margin:0}body{position:relative;width:1200px;height:630px;overflow:hidden;background:#081425;color:#eef3ff;font-family:Lexend}img{position:absolute;right:0;bottom:0;width:960px;height:100%;object-fit:cover;object-position:74% 50%;-webkit-mask-image:linear-gradient(to right,transparent,#000 48%)}div{position:absolute;left:76px;top:150px}b{font-size:33px;font-weight:600;color:#ffbf3c}h1{margin:22px 0 26px;font-size:84px;font-weight:640;line-height:1.05;letter-spacing:-.04em}p{max-width:520px;font-size:31px;line-height:1.42;color:#cfd9f2}</style><img src="${banner}" alt=""><div><b>Focus Buddy</b><h1>Gom sự chú ý<br>về một việc</h1><p>Mỗi ngày 20 phút học trên giấy, cất điện thoại sang một bên.</p></div>`;

const work = await mkdtemp(join(tmpdir(), "handout-"));
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const show = async (name, text) => {
    await writeFile(join(work, name), text);
    await page.goto(`file://${join(work, name)}`);
    await page.evaluate(() => document.fonts.ready);
  };
  await show("share.html", `<!doctype html><meta charset="utf-8">${fonts}${share}`);
  await page.screenshot({ path: join(root, "public/assets/share.jpg"), type: "jpeg", quality: 82 });
  await show("a4.html", html.replace("<style>", `${fonts}<style>`));
  // A PDF keeps a JPEG as it is, but unpacks every other picture.
  await page.evaluate(async () => {
    for (const img of document.querySelectorAll('img[src^="data:image/webp"]')) {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      canvas.getContext("2d").drawImage(img, 0, 0);
      img.src = canvas.toDataURL("image/jpeg", 0.86);
      await img.decode();
    }
  });
  await page.pdf({ path: join(root, "public/assets/to-gioi-thieu.pdf"), preferCSSPageSize: true, printBackground: true });
  const mark = await url(join(root, "public/favicon.svg"), "image/svg+xml");
  for (const [name, size, share] of [["icon-192", 192, 1], ["icon-512", 512, 1], ["icon-mask", 512, 0.72], ["icon-apple", 180, 0.84]]) {
    await page.setViewportSize({ width: size, height: size });
    await show("icon.html", `<!doctype html><body style="margin:0;display:grid;place-items:center;height:100vh;background:${share === 1 ? "transparent" : "#0d1b3e"}"><img src="${mark}" style="display:block;width:${share * 100}vw"></body>`);
    await page.screenshot({ path: join(root, `public/assets/${name}.png`), omitBackground: true });
  }
  console.log("public/assets: to-gioi-thieu.pdf, share.jpg, icon-*.png");
} finally {
  await browser.close();
  await rm(work, { recursive: true, force: true });
}
