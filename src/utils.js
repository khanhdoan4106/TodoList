// src/utils.js
// Hằng số và hàm thuần (không phụ thuộc React) dùng chung trong toàn app.
// File này phải được load TRƯỚC mọi component vì chúng dùng các hàm/hằng số ở đây.

const STORAGE_KEY = "focus_tasks_v4";
const AI_MODEL = "claude-sonnet-5-6";

// Lấy JSON array các string từ câu trả lời của AI, chịu được markdown fence hoặc chữ thừa.
function parseSuggestions(raw) {
  const text = String(raw || "").replace(/```(?:json)?/g, "");
  const start = text.indexOf("[");
  const end = text.lastIndexOf("]");
  if (start === -1 || end <= start) return [];
  let items;
  try { items = JSON.parse(text.slice(start, end + 1)); } catch { return []; }
  if (!Array.isArray(items)) return [];
  return items
    .map((it) => (typeof it === "string" ? it : it?.text ?? it?.title ?? ""))
    .map((it) => String(it).trim())
    .filter(Boolean)
    .slice(0, 8);
}

function describeApiError(status, message) {
  if (status === 401 || (status === 400 && /api key/i.test(message))) return "API key không đúng. Kiểm tra lại key và hãng AI đã chọn.";
  if (status === 403) return "API key không có quyền dùng model này.";
  if (status === 402 || (status === 429 && /quota|balance|billing/i.test(message))) return "Tài khoản của key này đã hết hạn mức. Kiểm tra lại ở trang của hãng AI.";
  if (status === 404) return "Không tìm thấy model này. Chọn model khác trong Kết nối AI.";
  if (status === 429) return "Gửi quá nhiều yêu cầu. Đợi một lát rồi thử lại.";
  if (status === 529 || status >= 500) return "Máy chủ AI đang quá tải. Thử lại sau ít phút.";
  return message ? `Lỗi ${status}: ${message}` : `Lỗi ${status}. Thử lại sau.`;
}

function migrateTasks(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item === "object").map((item, i) => {
    const userSet = !!item.priorityUserSet;
    const priority = userSet
      ? Math.min(5, Math.max(0, Number(item.priority) || 0))
      : 0;
    return {
      id: item.id ?? Date.now() + i,
      order: item.order ?? i + 1,
      name: String(item.name ?? item.text ?? "").trim(),
      priority,
      priorityUserSet: userSet,
      notes: String(item.notes ?? ""),
      due: isISODate(item.due) ? item.due : null,
      time: isISODate(item.due) && isTime(item.time) ? item.time : null,
      end: isISODate(item.due) && isTime(item.time) && isTime(item.end) ? item.end : null,
      repeat: isISODate(item.due) && REPEAT_RE.test(item.repeat) ? item.repeat : null,
      focused: Math.max(0, Number(item.focused) || 0),
      nextId: item.nextId ?? null,
      done: !!item.done,
      doneAt: item.done && isISODate(item.doneAt) ? item.doneAt : null,
      tag: item.tag ?? null,
    };
  }).filter((task) => task.name);
}

function sortByOrder(list) {
  return [...list].sort((a, b) => a.order - b.order);
}

const SORTS = { due: "Theo ngày", priority: "Theo mức ưu tiên", order: "Theo thứ tự thêm" };

// Việc không có hạn xếp sau; cùng ngày thì theo giờ, việc không đặt giờ đứng sau và xếp theo ưu tiên.
function sortTasks(list, sort) {
  const byOrder = sortByOrder(list);
  if (sort === "due") return byOrder.sort((a, b) => (a.due || "9999").localeCompare(b.due || "9999") || (a.time || "99").localeCompare(b.time || "99") || b.priority - a.priority);
  if (sort === "priority") return byOrder.sort((a, b) => b.priority - a.priority);
  return byOrder;
}

// Việc của hôm nay gồm cả việc quá hạn và việc chưa đặt hạn; còn lại là việc của ngày sau.
function isUpcoming(task, today) {
  return !!task.due && daysUntil(task.due, today) > 0;
}

/* ---------- Hạn chót: lưu dạng "YYYY-MM-DD" theo giờ máy ---------- */
function toISODate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function fromISODate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function isISODate(v) {
  return typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && toISODate(fromISODate(v)) === v;
}
function daysUntil(iso, today) {
  const day = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000;
  return day(fromISODate(iso)) - day(today);
}
function shortDate(iso) {
  const d = fromISODate(iso);
  return `${d.getDate()}/${d.getMonth() + 1}`;
}
function dueLabel(iso, today) {
  const n = daysUntil(iso, today);
  if (n < 0) return `Quá hạn ${-n} ngày`;
  if (n === 0) return "Hôm nay";
  if (n === 1) return "Ngày mai";
  const d = fromISODate(iso);
  const date = shortDate(iso);
  if (n < 7) return `${DAYS[d.getDay()]}, ${date}`;
  return d.getFullYear() === today.getFullYear() ? date : `${date}/${d.getFullYear()}`;
}

function dayTitle(iso, today) {
  const n = daysUntil(iso, today);
  const d = fromISODate(iso);
  const date = `${DAYS[d.getDay()]}, ${shortDate(iso)}`;
  return n === 1 ? "Ngày mai" : date;
}

/* ---------- Giờ: lưu dạng "HH:MM", end là giờ xong (không bắt buộc) ---------- */
function isTime(v) {
  return typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
}
/** Số phút từ giờ bắt đầu tới giờ xong; 0 nếu thiếu giờ hoặc giờ xong không nằm sau. */
function timeLength({ time, end }) {
  if (!time || !end) return 0;
  const min = (v) => +v.slice(0, 2) * 60 + +v.slice(3);
  return Math.max(0, min(end) - min(time));
}
function clockNow() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}
function timeLabel(task) {
  return timeLength(task) ? `${task.time}–${task.end}` : task.time;
}

const TIME_PART = "(\\d{1,2})(?:h(\\d{2})?|:(\\d{2})| giờ(?: (\\d{2}))?)(?: ?(sáng|trưa|chiều|tối))?";
const TIME_BEFORE = "(?<!(?:trong|khoảng|mất|suốt|ngủ))(^|[\\s,])((?:lúc|từ|vào) )?";
const TIME_RES = [
  `${TIME_BEFORE}(\\d{1,2})()()()() ?[-–] ?${TIME_PART}`, // 19-21h
  `${TIME_BEFORE}${TIME_PART}(?: ?(?:[-–]|đến|tới) ?${TIME_PART})?`, // 14h, 19h30-21h, từ 2h đến 4h chiều
].map((p) => new RegExp(`${p}(?=$|[\\s,])`, "i"));

// Đọc giờ rồi mới đọc ngày: "họp nhóm 14h thứ 6", "học từ 19h30 đến 21h mỗi ngày".
// Trả về kết quả của parseDue kèm { time, end }.
function parseInput(text, today) {
  const src = String(text).normalize("NFC").trim();
  const none = { ...parseDue(src, today), time: null, end: null };
  const m = TIME_RES.map((re) => src.match(re)).find(Boolean);
  if (!m) return none;
  const [, , marker, h1, a1, b1, c1, part1, h2, a2, b2, c2, part2] = m;
  const read = (h, min, part) => {
    let hour = +h;
    if (/chiều|tối/i.test(part) && hour < 12) hour += 12;
    if (/trưa/i.test(part) && hour < 10) hour += 12;
    return hour <= 23 && +min <= 59 ? hour * 60 + +min : NaN;
  };
  let end = h2 ? read(h2, a2 || b2 || c2 || 0, part2) : null;
  let start = read(h1, a1 || b1 || c1 || 0, part1 || (part2 && +h1 <= +h2 ? part2 : ""));
  if (!part1 && !part2 && start < 360) {
    if (!marker && !h2) return none; // "học 2h" thường là học hai tiếng, không phải lúc 2 giờ
    start += 720; // "lúc 3h", "2h-4h" hiểu là buổi chiều
  }
  if (end !== null && end <= start) end += 720;
  const rest = src.replace(m[0], " ").replace(/\s+/g, " ").trim();
  if (Number.isNaN(start) || Number.isNaN(end) || !/[\p{L}\d]/u.test(rest)) return none;
  const show = (v) => `${String(Math.floor(v / 60)).padStart(2, "0")}:${String(v % 60).padStart(2, "0")}`;
  return { ...parseDue(rest, today), time: show(start), end: end !== null && end < 1440 ? show(end) : null };
}

const WEEKDAY_WORDS = { hai: 1, "2": 1, ba: 2, "3": 2, "tư": 3, "4": 3, "năm": 4, "5": 4, "sáu": 5, "6": 5, "bảy": 6, "7": 6 };

// Đọc hạn viết ở đầu hoặc cuối câu: "nộp báo cáo thứ 6", "mai đi chợ", "thi 12/1".
// Có cả lặp lại và âm lịch: "tưới cây mỗi ngày", "thắp hương rằm hằng tháng", "giỗ ông 12/3 âm hằng năm".
// Trả về { name, due, repeat }; không thấy ngày thì due = null và name giữ nguyên.
function parseDue(text, today) {
  const src = String(text).normalize("NFC").trim();
  const after = (n) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + n);
  const weekday = (target, nextWeek) => {
    const now = today.getDay();
    if (nextWeek) return after(((target + 6) % 7) - ((now + 6) % 7) + 7); // tuần bắt đầu từ thứ Hai
    return after((target - now + 7) % 7 || 7);
  };
  const every = "(?:hằng|hàng|mỗi)";
  // "bán hàng thứ 7" là hàng hoá, không phải "hằng thứ 7"
  const everyDay = "(?:hằng|(?<!(?:bán|mua|giao|nhận|đặt|trả|lấy|gửi|cửa|ngân|xếp|đơn|khách) )hàng|mỗi)";
  const rule = (repeat, keep) => { const due = nextOccurrence(repeat, after(0)); return due && { due, repeat: keep ? repeat : null }; };
  const lunar = (day, month, keep) => (day >= 1 && day <= 30 && (!month || month <= 12)
    ? rule(month ? `lyear:${day}/${month}` : `lmonth:${day}`, keep) : null);
  const rules = [
    [`${every} ngày`, () => rule("day", true)],
    [`${everyDay} (?:thứ (hai|ba|tư|năm|sáu|bảy|[2-7])|(chủ nhật|cn))|(?:thứ (hai|ba|tư|năm|sáu|bảy|[2-7])|(chủ nhật|cn)) ${every} tuần`,
      (m) => rule(`week:${m[3] || m[5] ? 0 : WEEKDAY_WORDS[(m[2] || m[4]).toLowerCase()]}`, true)],
    [`ngày (\\d{1,2}) ${every} tháng`, (m) => (+m[2] >= 1 && +m[2] <= 31 ? rule(`month:${+m[2]}`, true) : null)],
    // "rằm", "mùng 1", "rằm tháng 7" luôn hiểu theo âm lịch
    [`(?:ngày )?(?:(rằm)|(?:mùng|mồng) (\\d{1,2}))(?: tháng (\\d{1,2}))?(?: âm lịch| âm)?( ${every} (?:tháng|năm))?`,
      (m) => lunar(m[2] ? 15 : +m[3], +m[4] || 0, !!m[5])],
    [`(?:ngày )?(\\d{1,2})/(\\d{1,2}) (?:âm lịch|âm)( ${every} năm)?`, (m) => lunar(+m[2], +m[3], !!m[4])],
    [`(?:ngày )?(\\d{1,2})/(\\d{1,2}) ${every} năm`, (m) => {
      const d = new Date(2028, +m[3] - 1, +m[2]); // 2028 nhuận nên nhận cả 29/2
      return d.getDate() === +m[2] && d.getMonth() + 1 === +m[3] ? rule(`year:${+m[2]}/${+m[3]}`, true) : null;
    }],
    ["hôm nay", () => after(0)],
    // "Mai" viết hoa giữa câu thường là tên người nên chỉ nhận chữ thường (hoặc đầu câu)
    ["ngày mai|mai", (m, atStart) => (m[1] === "Mai" && !atStart ? null : after(1))],
    ["ngày kia|ngày mốt", () => after(2)],
    ["(?:thứ (hai|ba|tư|năm|sáu|bảy|[2-7])|(chủ nhật|cn))( tuần sau)?",
      (m) => weekday(m[3] ? 0 : WEEKDAY_WORDS[m[2].toLowerCase()], !!m[4])],
    ["(?:ngày )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{4}))?", (m) => {
      const day = +m[2], month = +m[3] - 1;
      const make = (y) => { const d = new Date(y, month, day); return d.getMonth() === month && d.getDate() === day ? d : null; };
      if (m[4]) return make(+m[4]);
      const d = make(today.getFullYear());
      return d && d < after(0) ? make(today.getFullYear() + 1) : d;
    }],
  ];
  for (const [pattern, toDate] of rules) {
    for (const atStart of [false, true]) {
      const re = atStart
        ? new RegExp(`^(${pattern})[\\s,:]+(?=\\S)`, "i")
        : new RegExp(`[\\s,]+(?:(?:hạn|trước|vào) )?(${pattern})$`, "i");
      const m = src.match(re);
      const found = m && toDate(m, atStart);
      if (!found) continue;
      const { due, repeat } = found instanceof Date ? { due: toISODate(found), repeat: null } : found;
      const name = src.replace(re, "").trim();
      return { name: atStart ? name.charAt(0).toUpperCase() + name.slice(1) : name, due, repeat };
    }
  }
  return { name: src, due: null, repeat: null };
}

const DAYS = ["Chủ nhật","Thứ hai","Thứ ba","Thứ tư","Thứ năm","Thứ sáu","Thứ bảy"];

// Demo suggestions by keyword
const DEMO_SUGGESTIONS = {
  default: [
    "Xác định mục tiêu cụ thể và deadline",
    "Chia nhỏ thành các bước hành động 15-30 phút",
    "Ưu tiên theo mức độ quan trọng và khẩn cấp",
    "Loại bỏ điều gây phân tâm trong lúc làm",
    "Đặt lịch nhắc nhở và kiểm tra tiến độ"
  ],
  học: [
    "Đọc tài liệu và ghi chú nhanh ý chính",
    "Làm flashcard cho các khái niệm quan trọng",
    "Giải bài tập / bài kiểm tra thử",
    "Ôn lại sau 24h để ghi nhớ sâu hơn",
    "Giải thích lại cho người khác để kiểm tra hiểu biết"
  ],
  code: [
    "Đọc và hiểu rõ yêu cầu bài toán",
    "Phác thảo thuật toán / flow trên giấy",
    "Viết test case trước khi code",
    "Code từng phần nhỏ và test ngay",
    "Review lại code và tối ưu nếu cần"
  ],
  project: [
    "Định nghĩa rõ scope và deliverable",
    "Lên timeline với các milestone cụ thể",
    "Phân công và ước tính effort từng task",
    "Xác định rủi ro và phương án dự phòng",
    "Họp kick-off và đồng bộ với team"
  ]
};

function getDemoSuggestions(text) {
  // So nguyên từ, để "không" không bị hiểu là "ôn" hay "thiết kế" là "thi"
  const words = ` ${text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{N}]+/u).join(" ")} `;
  const has = (...keys) => keys.some((k) => words.includes(` ${k} `));
  if (has("học", "ôn", "thi")) return DEMO_SUGGESTIONS.học;
  if (has("code", "lập trình", "app", "web")) return DEMO_SUGGESTIONS.code;
  if (has("project", "dự án", "team")) return DEMO_SUGGESTIONS.project;
  return DEMO_SUGGESTIONS.default;
}

function formatSceneClock() {
  const d = new Date();
  return {
    time: d.toLocaleTimeString("vi-VN", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    }),
    date: d.toLocaleDateString("vi-VN", {
      weekday: "short", day: "numeric", month: "short",
    }),
  };
}

const VICTORY_QUOTE = {
  text: "All we have to decide is what to do with the time that is given us.",
  author: "Gandalf",
  source: "The Lord of the Rings"
};

const FILTER_HINT = {
  done: {
    icon: "🎉",
    title: "Chúc mừng bạn!",
    body: "Đây là những gì bạn đã chinh phục. Hãy tự hào và dành cho mình chút thời gian nghỉ ngơi xứng đáng.",
  },
};
