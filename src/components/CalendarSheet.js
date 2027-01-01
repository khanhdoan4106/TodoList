// src/components/CalendarSheet.js
// Tờ lịch bloc kẹp ở góc trang: tháng, ngày, ngày âm. Bấm vào thì mở lịch cả tháng.
// Phụ thuộc: DAYS (utils.js), lunarOf (repeat.js).
function CalendarSheet({ date, open, onToggle }) {
  const l = lunarOf(date);
  return (
    <button type="button" className={`bloc${date.getDay() === 0 ? " sunday" : ""}`} onClick={onToggle} aria-expanded={open}
      aria-label={`${DAYS[date.getDay()]} ngày ${date.getDate()} tháng ${date.getMonth() + 1}, âm lịch ${l.day}/${l.month}. ${open ? "Đóng" : "Mở"} lịch cả tháng`}
      title={open ? "Đóng lịch tháng" : "Mở lịch cả tháng"}>
      <span className="bloc-month">Tháng {date.getMonth() + 1}</span>
      <span className="bloc-day">{date.getDate()}</span>
      <span className="bloc-lunar">Âm {l.day}/{l.month}{l.leap ? "n" : ""}</span>
    </button>
  );
}
