// src/components/Menu.js
// Nút Tuỳ chọn ở chân trang, gom các lựa chọn ít dùng: cách sắp xếp, tệp lịch, sao lưu, API key.
// sections: [{ title, items: [{ label, note, checked, onClick }] }]. Phụ thuộc: Icon.
function Menu({ sections }) {
  const [open, setOpen] = React.useState(false);
  const boxRef = React.useRef(null);
  const btnRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return;
    const away = (e) => { if (!boxRef.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); btnRef.current.focus(); } };
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="menu" ref={boxRef}>
      <button ref={btnRef} type="button" className="foot-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        <Icon name="sliders" size={18}/>Tuỳ chọn
      </button>
      {open && (
        <div className="menu-pop">
          {sections.map(({ title, items }) => (
            <section key={title} aria-label={title}>
              <p className="menu-title">{title}</p>
              {items.map(({ label, note, checked, onClick }) => (
                <button key={label} type="button" className="menu-item" aria-pressed={checked} onClick={() => { setOpen(false); btnRef.current.focus(); onClick(); }}>
                  <span>{label}</span>
                  {note && <small>{note}</small>}
                  {checked && <Icon name="check"/>}
                </button>
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
