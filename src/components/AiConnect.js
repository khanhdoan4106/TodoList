// src/components/AiConnect.js
// Khung kết nối AI: chọn hãng, dán key, chọn model. Phụ thuộc: ai.js, Icon.
function AiConnect({ conn, onSave, onClose }) {
  const [provider, setProvider] = React.useState(conn?.provider || null);
  const [key, setKey] = React.useState(conn?.key || "");
  const [base, setBase] = React.useState(conn?.base || "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const info = provider && AI_PROVIDERS[provider];
  const custom = provider === "custom";
  const saved = conn && conn.provider === provider && conn.key === key.trim() && (!custom || conn.base === base.trim());

  const typeKey = (value) => {
    setKey(value); setError("");
    const found = detectProvider(value);
    if (found && !custom) setProvider(found);
  };
  const submit = async (e) => {
    e.preventDefault();
    const clean = key.trim(), owner = detectProvider(clean);
    if (!provider) return setError("Chọn hãng AI của key này.");
    if (!clean && !custom) return setError("Dán API key vào ô bên trên.");
    // Không gửi key của hãng này sang máy chủ hãng khác
    if (owner && owner !== provider && !custom) return setError(`Đây là key của ${AI_PROVIDERS[owner].name}, không phải ${info.name}.`);
    if (custom && !isSafeBase(base.trim())) return setError("Địa chỉ phải bắt đầu bằng https://, hoặc http://localhost nếu AI chạy trên máy bạn.");
    setBusy(true); setError("");
    try {
      onSave(await connectAI({ provider, key: clean, base: custom ? base.trim() : "", model: saved ? conn.model : "" }), true);
    } catch (err) { setError(err.message); }
    setBusy(false);
  };

  return (
    <form className="box ai-connect" onSubmit={submit}>
      <div className="box-head">
        <h2>Kết nối AI</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Đóng khung kết nối AI"><Icon name="close"/></button>
      </div>
      <p className="box-note">Bạn có key của hãng nào thì dùng hãng đó.</p>
      <div className="chips" role="group" aria-label="Hãng AI">
        {Object.entries(AI_PROVIDERS).map(([id, p]) => (
          <button key={id} type="button" className="chip" aria-pressed={provider === id} onClick={() => { setProvider(id); setError(""); }}>{p.name}</button>
        ))}
      </div>
      {custom && (
        <label className="ai-field">
          <span>Địa chỉ API (kiểu OpenAI)</span>
          <input className="text-field" type="url" value={base} onChange={(e) => { setBase(e.target.value); setError(""); }} placeholder="http://localhost:11434/v1"/>
        </label>
      )}
      <label className="ai-field">
        <span>API key{custom && " (nếu có)"}</span>
        <input className="text-field" type="password" autoComplete="off" autoFocus value={key} onChange={(e) => typeKey(e.target.value)} placeholder="Dán key vào đây, app tự nhận hãng nếu được"/>
      </label>
      {saved && (
        <label className="ai-field">
          <span>Model</span>
          <select className="text-field" value={conn.model} onChange={(e) => onSave({ ...conn, model: e.target.value })}>
            {conn.models.map((id) => <option key={id} value={id}>{id.replace(/^models\//, "")}</option>)}
          </select>
        </label>
      )}
      {error && <p className="red" role="alert">{error}</p>}
      <p className="box-note">
        {info?.keys && <React.Fragment><a href={info.keys} target="_blank" rel="noopener noreferrer">Lấy key {info.name}</a>. </React.Fragment>}
        Key chỉ lưu trong trình duyệt này và chỉ gửi tới {info && !custom ? info.name : "hãng bạn chọn"}.
      </p>
      <div className="ai-actions">
        {conn && <button type="button" className="btn btn-plain" onClick={() => onSave(null)}>Xoá key</button>}
        <button type="submit" className="btn btn-ink" disabled={busy}>{busy ? "Đang thử key" : saved ? "Thử lại" : "Kết nối"}</button>
      </div>
    </form>
  );
}
