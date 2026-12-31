// src/repeat.js
// Việc lặp lại, theo lịch dương hoặc lịch âm. Hàm thuần, không phụ thuộc React.
// Phải load sau utils.js và lunar.js.
//
// Quy tắc lặp lưu thành chuỗi ngắn trong task.repeat:
//   "day"          mỗi ngày
//   "week:1"       thứ hai hằng tuần (0 = Chủ nhật)
//   "month:31"     ngày 31 hằng tháng; tháng ngắn hơn thì lấy ngày cuối tháng
//   "year:5/3"     5/3 dương lịch hằng năm
//   "lmonth:15"    rằm hằng tháng
//   "lyear:10/3"   10/3 âm lịch hằng năm (giỗ, lễ); không tính tháng nhuận

const REPEAT_RE = /^(day|week:[0-6]|l?month:\d{1,2}|l?year:\d{1,2}\/\d{1,2})$/;

function lunarOf(d) {
  return solarToLunar(d.getDate(), d.getMonth() + 1, d.getFullYear());
}
function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

function occursOn(repeat, d) {
  const [kind, value = ""] = repeat.split(":");
  const [day, month] = value.split("/").map(Number);
  if (kind === "day") return true;
  if (kind === "week") return d.getDay() === day;
  if (kind === "month" || kind === "year") {
    if (month && d.getMonth() + 1 !== month) return false;
    const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    return d.getDate() === Math.min(day, lastDay);
  }
  const l = lunarOf(d);
  if (kind === "lyear" && (l.month !== month || l.leap)) return false;
  // Tháng âm có 29 hoặc 30 ngày; tháng thiếu thì ngày 30 tính là ngày cuối tháng
  return l.day === day || (day === 30 && l.day === 29 && lunarOf(addDays(d, 1)).day === 1);
}

// Ngày đầu tiên khớp quy tắc, tính từ `from` (kể cả ngày đó). Không có thì trả null.
function nextOccurrence(repeat, from) {
  for (let i = 0; i < 800; i++) {
    const d = addDays(from, i);
    if (occursOn(repeat, d)) return toISODate(d);
  }
  return null;
}

// Lần kế tiếp sau khi làm xong: luôn ở sau cả hạn cũ lẫn hôm nay.
function nextDue(task, today) {
  const due = task.due ? fromISODate(task.due) : today;
  return nextOccurrence(task.repeat, addDays(due > today ? due : today, 1));
}

function lunarDayName(day) {
  return day === 15 ? "rằm" : day <= 10 ? `mùng ${day}` : `${day} âm`;
}

function repeatLabel(repeat) {
  const [kind, value = ""] = repeat.split(":");
  switch (kind) {
    case "day": return "Mỗi ngày";
    case "week": return `${DAYS[value]} hằng tuần`;
    case "month": return `Ngày ${value} hằng tháng`;
    case "year": return `${value} hằng năm`;
    case "lmonth": { const s = lunarDayName(Number(value)); return `${s[0].toUpperCase()}${s.slice(1)} hằng tháng`; }
    default: return `${value} âm lịch hằng năm`;
  }
}

// Các kiểu lặp hợp với một ngày hạn, dùng cho ô chọn ở mỗi việc.
function repeatOptions(iso) {
  const d = fromISODate(iso);
  const l = lunarOf(d);
  return [
    "day", `week:${d.getDay()}`, `month:${d.getDate()}`, `year:${d.getDate()}/${d.getMonth() + 1}`,
    `lmonth:${l.day}`, `lyear:${l.day}/${l.month}`,
  ];
}
// Đổi hạn thì quy tắc lặp đi theo ngày mới, vẫn giữ kiểu lặp cũ.
function repeatForDue(repeat, iso) {
  if (!repeat || !iso) return null;
  return repeatOptions(iso).find((r) => r.split(":")[0] === repeat.split(":")[0]);
}

function isDueOn(task, iso) {
  if (!task.due) return false;
  return task.due === iso || (!!task.repeat && iso > task.due && occursOn(task.repeat, fromISODate(iso)));
}
