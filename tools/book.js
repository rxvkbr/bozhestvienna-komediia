// Спільний формат книги. Той самий об'єкт живе у двох місцях:
//   - тут, у book.json (окрема читалка);
//   - у застосунку, у блоці <script type="application/json" id="book"> файлу komediia.html репозиторію rxvkbr/minvaibvet.
// readBook дістає книгу з будь-якого з них, checkBook перевіряє, що в ній є все, без чого читалка не відкриється.
function readBook(text) {
  const t = String(text).trim();
  if (t.startsWith("{")) return JSON.parse(t);
  const m = t.match(/<script type="application\/json" id="book">([\s\S]*?)<\/script>/);
  if (!m) throw new Error("no book data: expected book.json or komediia.html");
  return JSON.parse(m[1]);
}
function checkBook(b) {
  const bad = [];
  if (!b || typeof b.title !== "string") bad.push("title");
  if (!Array.isArray(b && b.branches) || !b.branches.length) bad.push("branches");
  else for (const br of b.branches) {
    if (!br.id || !br.title || !Array.isArray(br.chapters)) { bad.push("branch " + (br.id || "?")); continue; }
    const seen = new Set();
    for (const c of br.chapters) {
      if (!c.id || !c.title || typeof c.html !== "string") bad.push(br.id + "/" + (c.id || "?"));
      if (seen.has(c.id)) bad.push("duplicate " + br.id + "/" + c.id);
      seen.add(c.id);
      if (c.date && isNaN(Date.parse(c.date))) bad.push("date " + br.id + "/" + c.id);
    }
  }
  if (bad.length) throw new Error("book is incomplete: " + bad.join(", "));
  return b;
}
// book.json пишеться з відступами, щоб у git було видно, яка саме сцена додалась.
const dump = (b) => JSON.stringify(b, null, 1) + "\n";
module.exports = { readBook, checkBook, dump };
