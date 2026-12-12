// Синхронізація з застосунком: бере книгу зі сторінки комедії у Вайбкет FM і кладе її в book.json.
// Джерело — komediia.html на гілці main публічного репозиторію rxvkbr/minvaibvet, тобто тільки те, що вже опубліковано.
//   node tools/sync.js                 — завантажити з GitHub і переписати book.json, якщо щось змінилось
//   node tools/sync.js шлях/komediia.html — те саме з локального файлу
//   node tools/sync.js --check         — лише сказати, чи book.json відстає від застосунку
// Після синхронізації запусти node tools/rss.js (GitHub Action робить обидва кроки сам).
const fs = require("fs");
const path = require("path");
const { readBook, checkBook, dump } = require("./book.js");

const ROOT = path.join(__dirname, "..");
const SRC = process.env.KOMEDIIA_SRC || "https://raw.githubusercontent.com/rxvkbr/minvaibvet/main/komediia.html";

async function source(arg) {
  if (arg) return fs.readFileSync(arg, "utf8");
  const r = await fetch(SRC, { headers: { "cache-control": "no-cache" } });
  if (!r.ok) throw new Error(`${SRC}: HTTP ${r.status}`);
  return r.text();
}

(async () => {
  const args = process.argv.slice(2), check = args.includes("--check");
  const file = args.find((a) => !a.startsWith("--"));
  const book = checkBook(readBook(await source(file)));
  const out = dump(book), dest = path.join(ROOT, "book.json");
  const now = fs.existsSync(dest) ? fs.readFileSync(dest, "utf8") : "";
  let n = 0; book.branches.forEach((b) => { n += b.chapters.length; });
  if (now === out) { console.log(`book.json is in sync (${n} scenes)`); return; }
  if (check) { console.error("book.json differs from the app: run node tools/sync.js"); process.exit(1); }
  fs.writeFileSync(dest, out);
  console.log(`book.json updated from the app (${n} scenes)`);
})().catch((e) => { console.error(String(e && e.message || e)); process.exit(1); });
