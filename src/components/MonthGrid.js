// src/components/MonthGrid.js
// Lịch tháng: ngày dương, ngày âm nhỏ bên dưới, chấm ở ngày có việc. Bấm một ngày
// để xem và thêm việc cho ngày đó. Phụ thuộc: utils.js, lunar.js, repeat.js
function MonthGrid({ tasks, today, selected, onSelect }) {
  const [shift, setShift] = React.useState(0); // số tháng lệch so với tháng này
  const first = new Date(today.getFullYear(), today.getMonth() + shift, 1);
  const lead = (first.getDay() + 6) % 7; // tuần bắt đầu từ thứ Hai
  const length = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: Math.ceil((lead + length) / 7) * 7 }, (_, i) => addDays(first, i - lead));
  const active = tasks.filter((tk) => !tk.done);
  const todayISO = toISODate(today);

  return (
    <nav className="month" aria-label="Lịch tháng">
      <div className="month-head">
        <h2 aria-live="polite">Tháng {first.getMonth() + 1}, {first.getFullYear()}</h2>
        {shift !== 0 && <button type="button" className="link-btn" onClick={() => setShift(0)}>Tháng này</button>}
        <button type="button" className="icon-btn" onClick={() => setShift(shift - 1)} aria-label="Tháng trước"><Icon name="left"/></button>
        <button type="button" className="icon-btn" onClick={() => setShift(shift + 1)} aria-label="Tháng sau"><Icon name="right"/></button>
      </div>
      <div className="month-grid">
        {["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => <span key={d} className="month-dow" aria-hidden="true">{d}</span>)}
        {cells.map((d) => {
          const iso = toISODate(d);
          const l = lunarOf(d);
          const count = active.filter((tk) => isDueOn(tk, iso)).length;
          const cls = ["day-cell", d.getDay() === 0 && "sunday", iso === todayISO && "today", d.getMonth() !== first.getMonth() && "outside"];
          return (
            <button key={iso} type="button" className={cls.filter(Boolean).join(" ")}
              aria-pressed={selected === iso} aria-current={iso === todayISO ? "date" : undefined}
              onClick={() => onSelect(selected === iso ? null : iso)}
              aria-label={dayCellLabel(iso, l, count)}>
              <span className="day-num">{d.getDate()}</span>
              <LunarMark lunar={l}/>
              {count > 0 && <span className="day-dot"/>}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function dayCellLabel(iso, l, count) {
  return `${DAYS[fromISODate(iso).getDay()]} ${shortDate(iso)}, âm lịch ${l.day}/${l.month}${l.leap ? " nhuận" : ""}, ${count} việc`;
}

// Mùng một ghi kèm tháng, ngày rằm in đỏ như lịch giấy
function LunarMark({ lunar }) {
  const special = lunar.day === 1 || lunar.day === 15;
  return <span className={`day-lunar${special ? " special" : ""}`}>{lunar.day === 1 ? `1/${lunar.month}` : lunar.day === 15 ? "rằm" : lunar.day}</span>;
}
