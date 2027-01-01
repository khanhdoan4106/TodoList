// src/ics.js
// Xuất việc có hạn thành tệp lịch .ics để điện thoại tự nhắc. Hàm thuần.
// Phải load sau utils.js, lunar.js và repeat.js.
//
// Lặp theo dương lịch viết thành RRULE. Ứng dụng lịch không hiểu âm lịch, nên lặp theo
// âm lịch được đổi sẵn ra các ngày dương sắp tới, mỗi lần là một sự kiện riêng.
const LUNAR_AHEAD = { lmonth: 24, lyear: 5 }; // rằm, mùng 1: khoảng 2 năm; giỗ, lễ: 5 năm

function icsDate(iso) {
  return iso.replace(/-/g, "");
}
function icsText(s) {
  return s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");
}
// Chuẩn RFC 5545: mỗi dòng tối đa 75 byte, dòng nối tiếp bắt đầu bằng dấu cách
function icsFold(line) {
  const size = (ch) => new TextEncoder().encode(ch).length;
  let out = "", used = 0;
  for (const ch of line) {
    if (used + size(ch) > 75) { out += "\r\n "; used = 1; }
    out += ch;
    used += size(ch);
  }
  return out;
}

// Ngày 29, 30, 31 thì lấy ngày cuối tháng khi tháng ngắn hơn, giống occursOn().
function icsRule(repeat) {
  const [kind, value = ""] = repeat.split(":");
  const [day, month] = value.split("/").map(Number);
  const byDay = day <= 28 ? `BYMONTHDAY=${day}`
    : `BYMONTHDAY=${[28, 29, 30, 31].filter((n) => n <= day).join(",")};BYSETPOS=-1`;
  switch (kind) {
    case "day": return "FREQ=DAILY";
    case "week": return `FREQ=WEEKLY;BYDAY=${["SU", "MO", "TU", "WE", "TH", "FR", "SA"][day]}`;
    case "month": return `FREQ=MONTHLY;${byDay}`;
    case "year": return `FREQ=YEARLY;BYMONTH=${month};${byDay}`;
    default: return null;
  }
}

function icsDates(task, today) {
  const ahead = task.repeat && LUNAR_AHEAD[task.repeat.split(":")[0]];
  const todayISO = toISODate(today);
  if (!task.repeat) return [task.due < todayISO ? todayISO : task.due]; // quá hạn thì nhắc ngay hôm nay
  if (!ahead) return [task.due];
  const dates = [];
  let from = fromISODate(task.due < todayISO ? todayISO : task.due);
  while (dates.length < ahead) {
    const iso = nextOccurrence(task.repeat, from);
    if (!iso) break;
    dates.push(iso);
    from = addDays(fromISODate(iso), 1);
  }
  return dates;
}

// Có giờ thì xuất đúng giờ (không có giờ xong thì tính 1 tiếng), không thì là việc cả ngày
function icsWhen(task, iso) {
  if (!task.time) return [`DTSTART;VALUE=DATE:${icsDate(iso)}`, `DTEND;VALUE=DATE:${icsDate(toISODate(addDays(fromISODate(iso), 1)))}`];
  const start = fromISODate(iso);
  start.setHours(+task.time.slice(0, 2), +task.time.slice(3));
  const stop = new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes() + (timeLength(task) || 60));
  const at = (d) => `${icsDate(toISODate(d))}T${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}00`;
  return [`DTSTART:${at(start)}`, `DTEND:${at(stop)}`];
}

function buildICS(tasks, now) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const events = tasks.filter((tk) => tk.due && !tk.done).flatMap((tk) => {
    const rule = tk.repeat && icsRule(tk.repeat);
    return icsDates(tk, now).map((iso) => [
      "BEGIN:VEVENT",
      // UID giữ nguyên giữa các lần xuất để nhập lại thì cập nhật, không tạo việc trùng
      `UID:${tk.id}${tk.repeat && !rule ? `-${icsDate(iso)}` : ""}@todolist`,
      `DTSTAMP:${stamp}`,
      ...icsWhen(tk, iso),
      ...(rule ? [`RRULE:${rule}`] : []),
      `SUMMARY:${icsText(tk.name)}`,
      ...(tk.notes.trim() ? [`DESCRIPTION:${icsText(tk.notes.trim())}`] : []),
      `TRANSP:${tk.time ? "OPAQUE" : "TRANSPARENT"}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${icsText(tk.name)}`, `TRIGGER:${tk.time ? "-PT15M" : "PT8H"}`, "END:VALARM", // trước 15 phút, hoặc 8 giờ sáng
      "END:VEVENT",
    ]);
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//TodoList//VI", "CALSCALE:GREGORIAN", ...events.flat(), "END:VCALENDAR"]
    .map(icsFold).join("\r\n") + "\r\n";
}
