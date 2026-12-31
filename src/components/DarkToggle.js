// src/components/DarkToggle.js
function DarkToggle({ dark, onToggle }) {
  return (
    <button type="button" className="foot-btn" onClick={onToggle}>
      <Icon name={dark ? "sun" : "moon"} size={18}/>{dark ? "Nền sáng" : "Nền tối"}
    </button>
  );
}
