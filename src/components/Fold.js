// src/components/Fold.js
// Giấy nhớ dán cuối trang cho nhóm việc không thuộc hôm nay. Bấm vào thì các việc hiện
// ngay bên dưới. Trống thì không dán.
function StickyNote({ tone, label, count, note, open, onToggle }) {
  if (!count) return null;
  return (
    <button type="button" className={`sticky ${tone}`} onClick={onToggle} aria-expanded={open}>
      <strong>{label}: {count} việc</strong>
      <span>{note}</span>
    </button>
  );
}
