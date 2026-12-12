// RSS-стрічка окремої читалки: komediia.xml збирається з book.json.
// Кожна сцена з "date" — окремий запис: назва, посилання на сцену в цій читалці й анонс
// ("teaser" сцени або "about" гілки; сам текст сцени в стрічку не йде, як і в застосунку).
//   node tools/rss.js          — переписати komediia.xml
//   node tools/rss.js --check  — вийти з помилкою, якщо komediia.xml застарів
// Адреса сайту: SITE нижче, або змінна середовища SITE (наприклад, коли з'явиться свій домен).
const fs = require("fs");
const path = require("path");
const { readBook, checkBook } = require("./book.js");

const ROOT = path.join(__dirname, "..");
const SITE = (process.env.SITE || "https://rxvkbr.github.io/bozhestvienna-komediia").replace(/\/$/, "");
const xml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const teaser = (c, b) => c.teaser || b.about;
const rfc822 = (iso) => new Date(iso).toUTCString().replace("GMT", "+0000");

function build(book) {
  const items = [];
  for (const b of book.branches) for (const c of b.chapters) {
    if (!c.date) continue;
    const link = `${SITE}/#${b.id}/${c.id}`;
    items.push({ date: c.date, order: items.length, s:
      `    <item>\n      <title>${xml(b.title + " · " + c.title)}</title>\n      <link>${xml(link)}</link>\n      <guid isPermaLink="true">${xml(link)}</guid>\n` +
      `      <pubDate>${rfc822(c.date)}</pubDate>\n      <category>${xml(b.kick + " · " + b.title)}</category>\n      <description>${xml(teaser(c, b))}</description>\n    </item>\n` });
  }
  items.sort((a, z) => (Date.parse(z.date) - Date.parse(a.date)) || (z.order - a.order));
  const last = items.length ? rfc822(items[0].date) : rfc822("2026-11-25T00:00:00Z");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Зібрано з book.json: node tools/rss.js. Руками не правити. -->\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n` +
    `    <title>${xml(book.title)}</title>\n    <link>${SITE}/</link>\n` +
    `    <atom:link href="${SITE}/komediia.xml" rel="self" type="application/rss+xml"/>\n` +
    `    <description>${xml(book.author + ". " + book.title + " " + book.sub + ". Нові сцени, щойно автор їх напише." + (book.krapka ? "" : " Далі буде."))}</description>\n` +
    `    <language>uk</language>\n    <lastBuildDate>${last}</lastBuildDate>\n` +
    items.map((i) => i.s).join("") + `  </channel>\n</rss>\n`;
}
module.exports = { build };

if (require.main === module) {
  const book = checkBook(readBook(fs.readFileSync(path.join(ROOT, "book.json"), "utf8")));
  const out = build(book), file = path.join(ROOT, "komediia.xml");
  if (process.argv.includes("--check")) {
    const now = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (now !== out) { console.error("komediia.xml is stale: run node tools/rss.js"); process.exit(1); }
    console.log("komediia.xml is up to date");
  } else { fs.writeFileSync(file, out); console.log("komediia.xml written"); }
}
