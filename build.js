// Dịch JSX và gộp mọi file trong src/ thành app.js để trình duyệt không phải tải Babel.
//   npm run build            ghi app.js
//   npm run build -- --watch ghi lại mỗi khi sửa src/
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

// Thứ tự phụ thuộc: file dùng hàm hoặc component của file khác phải đứng sau file đó.
const FILES = [
  "utils", "ai", "theme", "lunar", "repeat", "ics",
  "components/Icon", "components/Desk", "components/PageArt", "components/Fold", "components/IllustGlow", "components/DarkToggle", "components/Checkbox", "components/StarRating",
  "components/SceneClock", "components/Fireworks", "components/CelebrationBanner", "components/FilterHint",
  "components/DemoBanner", "components/SuggestionRow", "components/Menu", "components/AiConnect", "components/Guide", "components/MonthGrid", "components/WeekStrip", "components/CalendarSheet",
  "components/FocusPanel", "components/TaskRow", "components/EmptyIllustration",
  "App",
].map((name) => `src/${name}.js`);

const read = (file) => fs.readFileSync(path.join(__dirname, file), "utf8").replace(/\r\n/g, "\n");
const source = () => FILES.map(read).join("\n");
/** Dấu của mã nguồn, ghi ở dòng đầu app.js; test dùng nó để báo khi quên build lại. */
const stamp = (code) => crypto.createHash("sha256").update(code).digest("hex").slice(0, 12);

function build() {
  const code = source();
  const out = require("esbuild").transformSync(`(() => {\n${code}\n})();`, { loader: "jsx", minify: true, target: "es2020", charset: "utf8" });
  fs.writeFileSync(path.join(__dirname, "app.js"), `/* src:${stamp(code)} — sinh bởi build.js, đừng sửa tay */\n${out.code}`);
  console.log(`app.js: ${Math.round(out.code.length / 1024)} kB`);
}

module.exports = { FILES, source, stamp };

if (require.main === module) {
  build();
  if (process.argv.includes("--watch")) {
    let timer;
    fs.watch(path.join(__dirname, "src"), { recursive: true }, () => {
      clearTimeout(timer);
      timer = setTimeout(() => { try { build(); } catch (e) { console.error(e.message); } }, 100);
    });
  }
}
