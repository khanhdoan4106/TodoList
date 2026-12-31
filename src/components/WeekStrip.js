// src/components/WeekStrip.js
// Bảy ngày tới là bảy nhãn màu dán ở mép trái cuốn sổ. Bấm nhãn nào thì lật
// sang trang ngày đó. Phụ thuộc: MonthGrid.js (dayCellLabel), utils.js, repeat.js
function WeekStrip({ tasks, today, selected, onSelect }) {
  return (
    <nav className="tabs" aria-label="Lịch 7 ngày">
      {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((d, i) => {
        const iso = toISODate(d);
        const count = tasks.filter((tk) => !tk.done && isDueOn(tk, iso)).length;
        return (
          <button key={iso} type="button" className={`tab tab-${i}`} aria-pressed={selected === iso} aria-current={i === 0 ? "date" : undefined}
            onClick={() => onSelect(iso)} aria-label={dayCellLabel(iso, lunarOf(d), count)}>
            <span className="tab-name">{d.getDay() === 0 ? "CN" : `T${d.getDay() + 1}`}</span>
            <span className="tab-num">{d.getDate()}</span>
            {count > 0 && <span className="tab-dot"/>}
          </button>
        );
      })}
    </nav>
  );
}
