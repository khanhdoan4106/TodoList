// Chạy: node --test
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = ["utils", "ai", "lunar", "repeat", "ics"].map((f) => fs.readFileSync(path.join(__dirname, `../src/${f}.js`), "utf8")).join("\n");
const u = new Function(`${src}; return { detectProvider, chatModels, pickModel, isSafeBase, describeApiError, parseInput, timeLength, parseDue, dueLabel, isISODate, sortTasks, migrateTasks, getDemoSuggestions, DEMO_SUGGESTIONS, parseSuggestions, solarToLunar, nextDue, occursOn, repeatForDue, repeatLabel, isDueOn, buildICS, isUpcoming };`)();
const thu5 = new Date(2026, 11, 31, 15, 0); // thứ Năm 31/12/2026

test("đọc hạn trong câu", () => {
  const cases = [
    ["nộp báo cáo thứ 6", "nộp báo cáo", "2027-01-01"],
    ["họp nhóm thứ năm", "họp nhóm", "2027-01-07"],
    ["họp nhóm thứ 2 tuần sau", "họp nhóm", "2027-01-04"],
    ["về quê chủ nhật tuần sau", "về quê", "2027-01-10"],
    ["về quê CN", "về quê", "2027-01-03"],
    ["mai đi chợ", "Đi chợ", "2027-01-01"],
    ["gọi mẹ hôm nay", "gọi mẹ", "2026-12-31"],
    ["trả sách ngày kia", "trả sách", "2027-01-02"],
    ["thi giải tích 12/1", "thi giải tích", "2027-01-12"],
    ["nộp đơn trước 31/12", "nộp đơn", "2026-12-31"],
    ["nộp đơn 5/3/2028", "nộp đơn", "2028-03-05"],
  ];
  for (const [text, name, due] of cases) assert.deepEqual(u.parseDue(text, thu5), { name, due, repeat: null }, text);
});

test("kết nối AI của nhiều hãng", () => {
  const keys = { "sk-ant-abc": "anthropic", "sk-or-v1-abc": "openrouter", "sk-proj-abc": "openai", gsk_abc: "groq", "xai-abc": "xai", AIzaAbc: "gemini", "sk-abc": null, abc: null };
  for (const [key, provider] of Object.entries(keys)) assert.equal(u.detectProvider(key), provider, key);

  const openai = u.chatModels([{ id: "gpt-4-mini", created: 1 }, { id: "gpt-6-mini", created: 9 }, { id: "gpt-6", created: 9 }, { id: "whisper-1", created: 10 }, { id: "text-embedding-3", created: 11 }]);
  assert.deepEqual(openai, ["gpt-6-mini", "gpt-6", "gpt-4-mini"]);
  assert.equal(u.pickModel(openai, "openai"), "gpt-6-mini");
  assert.equal(u.pickModel(u.chatModels([{ id: "models/gemini-2.5-flash" }, { id: "models/gemini-3-flash" }, { id: "models/gemini-3-pro" }]), "gemini"), "models/gemini-3-flash");
  assert.equal(u.pickModel(["la-hoan-toan"], "groq"), "la-hoan-toan");

  for (const [base, ok] of [["https://ai.example.com/v1", true], ["http://localhost:11434/v1", true], ["http://ai.example.com/v1", false], ["http://localhost.xau.com", false], ["abc", false]]) assert.equal(u.isSafeBase(base), ok, base);
  assert.match(u.describeApiError(400, "Please pass a valid API key"), /không đúng/);
  assert.match(u.describeApiError(429, "You exceeded your current quota"), /hết hạn mức/);
});

test("đọc giờ trong câu", () => {
  const cases = [
    ["họp nhóm 14h thứ 6", "họp nhóm", "2027-01-01", "14:00", null],
    ["họp nhóm thứ 6 lúc 14:30", "họp nhóm", "2027-01-01", "14:30", null],
    ["học từ 19h30 đến 21h", "học", null, "19:30", "21:00"],
    ["học XSTK 19-21h mai", "học XSTK", "2027-01-01", "19:00", "21:00"],
    ["đá bóng 5h chiều", "đá bóng", null, "17:00", null],
    ["họp 2h đến 4h chiều", "họp", null, "14:00", "16:00"],
    ["gặp thầy lúc 3h", "gặp thầy", null, "15:00", null],
    ["đi làm 9h-2h", "đi làm", null, "09:00", "14:00"],
    ["8 giờ sáng nộp đơn", "nộp đơn", null, "08:00", null],
    // không phải giờ hẹn
    ["học 2h", "học 2h", null, null, null],
    ["ngủ 8h", "ngủ 8h", null, null, null],
    ["làm bài trong 7h", "làm bài trong 7h", null, null, null],
    ["14h", "14h", null, null, null],
    ["đọc trang 30-40", "đọc trang 30-40", null, null, null],
  ];
  for (const [text, name, due, time, end] of cases) assert.deepEqual(u.parseInput(text, thu5), { name, due, repeat: null, time, end }, text);
});

test("việc có giờ: xếp thứ tự và xuất lịch", () => {
  const list = u.migrateTasks([
    { id: 1, name: "a", due: "2027-01-01", priority: 5, priorityUserSet: true }, { id: 2, name: "b", due: "2027-01-01", time: "14:00", end: "15:30" },
    { id: 3, name: "c", due: "2027-01-01", time: "23:30" }, { id: 4, name: "d", time: "08:00" },
  ]);
  assert.deepEqual(u.sortTasks(list, "due").map((tk) => tk.id), [2, 3, 1, 4]);
  assert.equal(list[3].time, null); // không có ngày thì không có giờ
  assert.equal(u.timeLength({ time: "15:00", end: "14:00" }), 0);
  const ics = u.buildICS(list, thu5);
  assert.match(ics, /DTSTART:20270101T140000\r\nDTEND:20270101T153000/);
  assert.match(ics, /DTSTART:20270101T233000\r\nDTEND:20270102T003000/);
  assert.match(ics, /TRIGGER:-PT15M/);
});

test("không nhận nhầm hạn", () => {
  for (const text of ["gặp chị Mai", "mai", "đọc chương 30/2", "học bài thứ 8", "thứ 6", "khai mai mối"]) {
    assert.equal(u.parseDue(text, thu5).due, null, text);
  }
});

test("đọc việc lặp lại và âm lịch", () => {
  const cases = [
    ["tưới cây mỗi ngày", "tưới cây", "2026-12-31", "day"],
    ["họp nhóm mỗi thứ 2", "họp nhóm", "2027-01-04", "week:1"],
    ["họp nhóm thứ năm hằng tuần", "họp nhóm", "2026-12-31", "week:4"],
    ["làm web bán hàng thứ 7", "làm web bán hàng", "2027-01-02", null],
    ["đi lễ CN hàng tuần", "đi lễ", "2027-01-03", "week:0"],
    ["đóng tiền nhà ngày 5 hàng tháng", "đóng tiền nhà", "2027-01-05", "month:5"],
    ["sinh nhật Lan 5/3 hằng năm", "sinh nhật Lan", "2027-03-05", "year:5/3"],
    // Tết Đinh Mùi là 6/2/2027
    ["đi chùa mùng 1 tháng 1", "đi chùa", "2027-02-06", null],
    ["thắp hương rằm tháng 1 hằng năm", "thắp hương", "2027-02-20", "lyear:15/1"],
    ["giỗ tổ 10/3 âm hằng năm", "giỗ tổ", "2027-04-16", "lyear:10/3"],
  ];
  for (const [text, name, due, repeat] of cases) assert.deepEqual(u.parseDue(text, thu5), { name, due, repeat }, text);
  const ram = u.parseDue("thắp hương rằm hằng tháng", thu5);
  assert.equal(ram.repeat, "lmonth:15");
  const [y, m, d] = ram.due.split("-").map(Number);
  assert.equal(u.solarToLunar(d, m, y).day, 15);
  assert.equal(u.parseDue("ăn mùng 45", thu5).due, null);
});

test("lần kế tiếp của việc lặp", () => {
  const next = (repeat, due) => u.nextDue({ repeat, due }, thu5);
  assert.equal(next("day", "2026-12-20"), "2027-01-01"); // trễ nhiều ngày vẫn chỉ tạo một lần sau
  assert.equal(next("week:1", "2027-01-04"), "2027-01-11"); // làm sớm thì qua tuần kế
  assert.equal(next("month:31", "2027-01-31"), "2027-02-28");
  assert.equal(next("year:29/2", "2027-02-28"), "2028-02-29");
  // Rằm trong hai năm: mỗi tháng âm đúng một lần, kể cả tháng nhuận
  let due = "2026-12-31", count = 0;
  while (due < "2028-12-31") { due = next("lmonth:15", due); count++; }
  assert.ok(count >= 24 && count <= 26, String(count));
  // Ngày 30 âm: tháng thiếu tính ngày 29, nên cũng không bỏ tháng nào
  due = "2026-12-31"; count = 0;
  while (due < "2028-12-31") { due = next("lmonth:30", due); count++; }
  assert.ok(count >= 24 && count <= 26, String(count));
});

test("đổi hạn thì quy tắc lặp đi theo", () => {
  assert.equal(u.repeatForDue("week:1", "2027-01-05"), "week:2");
  assert.equal(u.repeatForDue("week:1", ""), null);
  assert.equal(u.repeatLabel("lmonth:15"), "Rằm hằng tháng");
  assert.ok(u.isDueOn({ due: "2027-01-04", repeat: "week:1" }, "2027-01-18"));
  assert.ok(!u.isDueOn({ due: "2027-01-04", repeat: "week:1" }, "2026-12-28"));
});

test("nhãn hạn", () => {
  assert.equal(u.dueLabel("2026-12-29", thu5), "Quá hạn 2 ngày");
  assert.equal(u.dueLabel("2026-12-31", thu5), "Hôm nay");
  assert.equal(u.dueLabel("2027-01-01", thu5), "Ngày mai");
  assert.equal(u.dueLabel("2027-01-04", thu5), "Thứ hai, 4/1");
  assert.equal(u.dueLabel("2027-01-12", thu5), "12/1/2027");
  assert.equal(u.isISODate("2026-02-30"), false);
});

test("sắp xếp", () => {
  const list = [{ id: 1, order: 1, priority: 0, due: null }, { id: 2, order: 2, priority: 1, due: "2027-02-01" }, { id: 3, order: 3, priority: 5, due: "2027-01-01" }];
  const ids = (s) => u.sortTasks(list, s).map((x) => x.id);
  assert.deepEqual([ids("order"), ids("due"), ids("priority")], [[1, 2, 3], [3, 2, 1], [3, 2, 1]]);
});

test("dữ liệu cũ hoặc hỏng không làm sập app", () => {
  const out = u.migrateTasks([null, 5, { name: "" }, { text: "cũ" }, { name: 12, due: "xx" }]);
  assert.deepEqual(out.map((x) => [x.name, x.due]), [["cũ", null], ["12", null]]);
});

test("gợi ý mẫu so nguyên từ", () => {
  assert.equal(u.getDemoSuggestions("không ăn vặt"), u.DEMO_SUGGESTIONS.default);
  assert.equal(u.getDemoSuggestions("thiết kế logo"), u.DEMO_SUGGESTIONS.default);
  assert.equal(u.getDemoSuggestions("ôn thi"), u.DEMO_SUGGESTIONS.học);
});

test("xuất lịch .ics", () => {
  const make = (tasks) => u.buildICS(u.migrateTasks(tasks), thu5);
  const starts = (ics) => [...ics.matchAll(/DTSTART;VALUE=DATE:(\d{8})/g)].map((m) => m[1]);
  const one = (repeat, due) => make([{ id: 1, name: "x", due, repeat }]);

  // Chỉ xuất việc có hạn và chưa xong; quá hạn thì nhắc hôm nay
  const plain = make([
    { id: 1, name: "a", due: "2027-01-05" }, { id: 2, name: "b" },
    { id: 3, name: "c", due: "2027-01-05", done: true }, { id: 4, name: "d", due: "2026-12-01" },
  ]);
  assert.deepEqual(starts(plain), ["20270105", "20261231"]);

  assert.match(one("week:5", "2027-01-01"), /RRULE:FREQ=WEEKLY;BYDAY=FR\r\n/);
  assert.match(one("month:12", "2027-01-12"), /RRULE:FREQ=MONTHLY;BYMONTHDAY=12\r\n/);
  assert.match(one("month:31", "2027-01-31"), /RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1\r\n/);
  assert.match(one("year:29/2", "2027-02-28"), /RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=28,29;BYSETPOS=-1\r\n/);

  // Rằm: 24 ngày dương khác nhau, ngày nào cũng đúng là 15 âm lịch
  const full = one("lmonth:15", "2027-01-22");
  assert.ok(!full.includes("RRULE"));
  const days = starts(full);
  assert.equal(new Set(days).size, 24);
  for (const d of days) assert.equal(u.solarToLunar(+d.slice(6), +d.slice(4, 6), +d.slice(0, 4)).day, 15, d);
  assert.equal(new Set([...full.matchAll(/UID:(.*)/g)].map((m) => m[1])).size, 24);
  assert.equal(starts(one("lyear:10/3", "2027-04-16")).length, 5);

  // Ký tự đặc biệt được thoát, dòng dài được gấp và ghép lại vẫn nguyên vẹn
  const name = "Nộp báo cáo; mục 1, 2 \\ và phần kết luận thật dài để vượt quá bảy mươi lăm byte của một dòng";
  const long = make([{ id: 1, name, due: "2027-01-05" }]);
  for (const line of long.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(long.replace(/\r\n /g, "").includes(`SUMMARY:${name.replace(/[\\;,]/g, "\\$&")}`));
});

test("việc hôm nay gồm việc quá hạn và chưa đặt hạn", () => {
  const upcoming = (due) => u.isUpcoming({ due }, thu5);
  assert.deepEqual([null, "2026-12-29", "2026-12-31", "2027-01-01", "2027-02-01"].map(upcoming), [false, false, false, true, true]);
});

test("app.js khớp với src/ (sửa src/ xong phải chạy npm run build)", () => {
  const { FILES, source, stamp } = require("../build.js");
  const built = fs.readFileSync(path.join(__dirname, "../app.js"), "utf8");
  assert.equal(built.match(/src:(\w+)/)[1], stamp(source()));
  const all = fs.readdirSync(path.join(__dirname, "../src"), { recursive: true }).filter((f) => f.endsWith(".js")).map((f) => `src/${f.replaceAll("\\", "/")}`);
  assert.deepEqual([...FILES].sort(), all.sort(), "file mới trong src/ phải thêm vào FILES của build.js");
});
