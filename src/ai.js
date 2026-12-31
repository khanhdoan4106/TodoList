// src/ai.js
// Gọi AI của nhiều hãng bằng API key của người dùng. Trừ Claude, các hãng còn lại dùng chung
// một kiểu API (/models và /chat/completions) nên thêm hãng mới chỉ cần thêm một dòng.
// Phải load sau utils.js.
//
// prefer: model nên chọn sẵn, thử lần lượt từng mẫu; người dùng đổi được trong khung Kết nối AI.
const AI_PROVIDERS = {
  openai:     { name: "ChatGPT",    base: "https://api.openai.com/v1", keys: "https://platform.openai.com/api-keys", prefer: [/^gpt-[\d.]+-mini$/, /^gpt-[\d.]+$/, /^gpt/] },
  gemini:     { name: "Gemini",     base: "https://generativelanguage.googleapis.com/v1beta/openai", keys: "https://aistudio.google.com/apikey", prefer: [/gemini-flash-latest$/, /gemini-[\d.]+-flash$/, /gemini.*flash/] },
  anthropic:  { name: "Claude",     base: "https://api.anthropic.com/v1", keys: "https://console.anthropic.com/settings/keys", prefer: [/^claude-sonnet/, /^claude/] },
  groq:       { name: "Groq",       base: "https://api.groq.com/openai/v1", keys: "https://console.groq.com/keys", prefer: [/versatile$/, /gpt-oss/, /llama/] },
  deepseek:   { name: "DeepSeek",   base: "https://api.deepseek.com", keys: "https://platform.deepseek.com/api_keys", prefer: [/chat|flash/] },
  openrouter: { name: "OpenRouter", base: "https://openrouter.ai/api/v1", keys: "https://openrouter.ai/settings/keys", prefer: [/:free$/] },
  mistral:    { name: "Mistral",    base: "https://api.mistral.ai/v1", keys: "https://console.mistral.ai/api-keys", prefer: [/small-latest$/, /latest$/] },
  xai:        { name: "Grok",       base: "https://api.x.ai/v1", keys: "https://console.x.ai", prefer: [/fast|mini/] },
  custom:     { name: "Khác",       base: "", keys: "", prefer: [] },
};

// Chỉ nhận hãng khi phần đầu của key là riêng của hãng đó; "sk-..." trơn thì để người dùng chọn.
function detectProvider(key) {
  const rules = [["anthropic", /^sk-ant-/], ["openrouter", /^sk-or-/], ["openai", /^sk-(?:proj|svcacct|admin)-/], ["groq", /^gsk_/], ["xai", /^xai-/], ["gemini", /^AIza/]];
  return (rules.find(([, re]) => re.test(key.trim())) || [null])[0];
}

// Bỏ model không trò chuyện được (đọc ảnh, giọng nói, nhúng...), mới nhất đứng trước.
function chatModels(list) {
  const skip = /embed|tts|whisper|audio|speech|voice|image|imagen|veo|sora|dall-e|moderation|realtime|transcri|guard|ocr|rerank|instruct$|babbage|davinci|aqa|robotics|computer-use/i;
  return (Array.isArray(list) ? list : [])
    .filter((m) => m && typeof m.id === "string" && !skip.test(m.id))
    .sort((a, b) => (Number(b.created) || 0) - (Number(a.created) || 0) || b.id.localeCompare(a.id, "en", { numeric: true }))
    .map((m) => m.id);
}
function pickModel(ids, provider) {
  for (const re of AI_PROVIDERS[provider].prefer) {
    const found = ids.find((id) => re.test(id));
    if (found) return found;
  }
  return ids[0];
}

// Địa chỉ tự nhập phải là https, trừ AI chạy ngay trên máy (Ollama, LM Studio)
function isSafeBase(base) {
  try {
    const url = new URL(base);
    return url.protocol === "https:" || (url.protocol === "http:" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname));
  } catch { return false; }
}

async function aiFetch({ provider, key, base }, path, body) {
  const headers = provider === "anthropic"
    ? { "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }
    : key ? { Authorization: `Bearer ${key}` } : {};
  let res;
  try {
    res = await fetch((AI_PROVIDERS[provider].base || base).replace(/\/+$/, "") + path, body
      ? { method: "POST", headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify(body) }
      : { headers });
  } catch {
    throw new Error(provider === "custom"
      ? "Không kết nối được. Kiểm tra địa chỉ, và dịch vụ có cho phép gọi từ trình duyệt không."
      : "Không kết nối được tới máy chủ AI. Kiểm tra mạng rồi thử lại.");
  }
  let data = await res.json().catch(() => ({}));
  if (Array.isArray(data)) data = data[0] || {};
  if (!res.ok) throw new Error(describeApiError(res.status, data?.error?.message || (typeof data?.error === "string" ? data.error : data?.message)));
  return data;
}

/** Thử key bằng cách tải danh sách model; trả về kết nối đã chọn sẵn model. */
async function connectAI(conn) {
  if (conn.provider === "openrouter") await aiFetch(conn, "/key"); // danh sách model của hãng này không cần key nên phải thử riêng
  const models = chatModels((await aiFetch(conn, "/models")).data);
  if (!models.length) throw new Error("Kết nối được nhưng không thấy model nào dùng được với key này.");
  return { ...conn, models, model: models.includes(conn.model) ? conn.model : pickModel(models, conn.provider) };
}

async function suggestTasks(conn, goal) {
  const system = "Bạn là trợ lý quản lý công việc. Chia mục tiêu thành 4-6 việc nhỏ cụ thể có thể hành động ngay. Trả lời CHỈ bằng JSON array các string ngắn gọn, không markdown, không giải thích.";
  const data = conn.provider === "anthropic"
    ? await aiFetch(conn, "/messages", { model: conn.model, max_tokens: 1500, system, messages: [{ role: "user", content: goal }] })
    : await aiFetch(conn, "/chat/completions", { model: conn.model, messages: [{ role: "system", content: system }, { role: "user", content: goal }] });
  const text = conn.provider === "anthropic" ? data.content?.find((b) => b.type === "text")?.text : data.choices?.[0]?.message?.content;
  const items = parseSuggestions(Array.isArray(text) ? text.map((b) => b.text || "").join("") : text);
  if (!items.length) throw new Error("AI không trả về gợi ý hợp lệ. Thử diễn đạt lại mục tiêu, hoặc đổi model.");
  return items;
}

// Bản cũ chỉ lưu key của Claude ở "focus_api_key"
function loadAI() {
  try {
    const saved = JSON.parse(localStorage.getItem("focus_ai"));
    if (saved && AI_PROVIDERS[saved.provider] && saved.model) return saved;
  } catch { /* dữ liệu hỏng thì coi như chưa kết nối */ }
  const old = localStorage.getItem("focus_api_key");
  return old ? { provider: "anthropic", key: old, model: AI_MODEL, models: [AI_MODEL] } : null;
}
function saveAI(conn) {
  localStorage.removeItem("focus_api_key");
  if (conn) localStorage.setItem("focus_ai", JSON.stringify(conn));
  else localStorage.removeItem("focus_ai");
}
