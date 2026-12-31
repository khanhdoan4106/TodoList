// src/components/FocusPanel.js
// Đồng hồ tập trung cho một việc. Giờ kết thúc nằm trong `focus.endAt` nên tải lại
// trang hoặc để tab chạy nền vẫn đếm đúng.
const FOCUS_MINUTES = [15, 25, 50];

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [659, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const at = ctx.currentTime + i * 0.25;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at); osc.stop(at + 0.65);
    });
    setTimeout(() => ctx.close(), 1500);
  } catch { /* trình duyệt chặn tiếng thì vẫn còn thông báo trên trang */ }
}

function FocusPanel({ focus, taskName, onRestart, onStop, onDone, onFinish }) {
  const [now, setNow] = React.useState(() => Date.now());
  const left = Math.max(0, Math.ceil((focus.endAt - now) / 1000));
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const isBreak = focus.kind === "break";
  const pct = 100 - (left / (focus.minutes * 60)) * 100;

  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  React.useEffect(() => { if (left === 0) { chime(); onFinish(); } }, [left === 0, focus.endAt]);
  React.useEffect(() => {
    const title = document.title;
    return () => { document.title = title; };
  }, []);
  React.useEffect(() => { document.title = `${clock} ${isBreak ? "Nghỉ" : taskName}`; }, [clock]);

  return (
    <section className="focus-panel" aria-label="Hẹn giờ tập trung">
      <div className="focus-head">
        <p className="focus-task">{isBreak ? "Nghỉ một chút" : taskName}</p>
        <p className="focus-clock" role="timer">{clock}</p>
      </div>
      <div className="focus-bar" aria-hidden="true"><span style={{ width: `${pct}%` }}/></div>
      <div className="focus-actions">
        {!isBreak && [...new Set([...FOCUS_MINUTES, focus.minutes])].sort((a, b) => a - b).map((m) => (
          <button key={m} type="button" className="link-btn" aria-pressed={focus.minutes === m} onClick={() => onRestart(m)}>{m} phút</button>
        ))}
        <span style={{ flex: 1 }}/>
        <button type="button" className="btn" onClick={onStop}>{isBreak ? "Bỏ qua" : "Dừng"}</button>
        {!isBreak && <button type="button" className="btn btn-ink" onClick={onDone}>Xong việc</button>}
      </div>
    </section>
  );
}
