// src/components/Checkbox.js
// Ô vuông vẽ tay bằng mực xanh; làm xong thì đánh dấu bằng bút đỏ.
function Checkbox({ checked, onChange, label }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={onChange}
        aria-label={checked ? `Bỏ đánh dấu xong: ${label}` : `Đánh dấu xong: ${label}`}/>
      <svg viewBox="0 0 28 28" aria-hidden="true">
        <path className="check-box" d="M5 6c6-2 13-1 18-1 1 6 0 12 0 18-6 1-12 0-18 0-1-6 0-11 0-17z"/>
        {checked && <path className="check-mark" pathLength="1" d="M8 14l5 6L25 3"/>}
      </svg>
    </label>
  );
}
