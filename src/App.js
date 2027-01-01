// src/App.js
// Phải load SAU CÙNG — dùng utils.js, theme.js và toàn bộ components/*.js ở trên.
const { useState, useEffect, useRef } = React;

function App() {
  const [tasks, setTasks] = useState(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || localStorage.getItem("focus_tasks_v3") || "[]");
      return migrateTasks(raw);
    } catch { return []; }
  });
  const [input, setInput]               = useState("");
  const [aiState, setAiState]           = useState("hidden");
  const [suggestions, setSuggestions]   = useState([]);
  const [newIds, setNewIds]             = useState(new Set());
  const [ai, setAi]                     = useState(loadAI); // { provider, key, base, model, models }
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [dark, setDark]                 = useState(() => localStorage.getItem("focus_dark") === "1");
  const [isDemo, setIsDemo]             = useState(false);
  const [aiError, setAiError]           = useState("");
  const [addedSuggestions, setAddedSuggestions] = useState(new Set());
  const [celebrateShow, setCelebrateShow] = useState(false);
  const wasAllCompleteRef = useRef(false);
  const celebrateMountedRef = useRef(false);
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const toggledRef = useRef(false);
  const [sort, setSort]                 = useState(() => SORTS[localStorage.getItem("focus_view")] ? localStorage.getItem("focus_view") : "due");
  const [openId, setOpenId]             = useState(null);  // việc đang mở khung sửa
  const [showLater, setShowLater]       = useState(false);
  const [showDone, setShowDone]         = useState(false);
  const [showMonth, setShowMonth]       = useState(false);
  const [skipDue, setSkipDue]           = useState(false);
  const [toast, setToast]               = useState(null); // { text, removed? }
  const [today, setToday]               = useState(() => new Date());
  const [showGuide, setShowGuide]       = useState(false);
  const [clock, setClock]               = useState(clockNow); // "HH:MM", để biết việc nào đang tới giờ
  const [day, setDay]                   = useState(null); // ngày đang xem trên dải 7 ngày
  const [focus, setFocus]               = useState(() => {
    try { return JSON.parse(localStorage.getItem("focus_timer")); } catch { return null; }
  }); // { taskId, kind: "work" | "break", minutes, endAt }
  const t = useTheme(dark);

  const sorted = sortTasks(tasks, sort);
  const active = sorted.filter(tk => !tk.done);
  const todayISO = toISODate(today);
  // Việc xong hôm nay vẫn nằm trên trang, gạch đỏ; việc xong từ hôm trước cất vào giấy nhớ "Đã xong"
  const doneToday = sorted.filter(tk => tk.done && tk.doneAt === todayISO);
  const doneBefore = sorted.filter(tk => tk.done && tk.doneAt !== todayISO);
  // Tiến độ và lời chúc chỉ tính việc của hôm nay
  const pending = active.filter(tk => !isUpcoming(tk, today));
  const allComplete = pending.length === 0 && doneToday.length > 0;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    if (!celebrateMountedRef.current) {
      celebrateMountedRef.current = true;
      wasAllCompleteRef.current = allComplete;
      return;
    }
    // Chỉ ăn mừng khi vừa tick xong, không phải khi xoá nốt việc còn lại
    if (allComplete && !wasAllCompleteRef.current && toggledRef.current) {
      setCelebrateShow(true);
      const timer = setTimeout(() => setCelebrateShow(false), 3000);
      wasAllCompleteRef.current = true;
      return () => clearTimeout(timer);
    }
    if (!allComplete) {
      wasAllCompleteRef.current = false;
    }
  }, [allComplete]);

  // Đưa bảng màu lên :root để CSS (styles.css) và các component dùng chung
  useEffect(() => {
    const root = document.documentElement;
    Object.entries(t).forEach(([key, value]) => root.style.setProperty(`--${key}`, value));
    root.style.colorScheme = dark ? "dark" : "light";
    document.body.className = dark ? "dark" : "light";
    localStorage.setItem("focus_dark", dark ? "1" : "0");
  }, [dark]);

  useEffect(() => { localStorage.setItem("focus_view", sort); }, [sort]);
  useEffect(() => {
    if (focus) localStorage.setItem("focus_timer", JSON.stringify(focus));
    else localStorage.removeItem("focus_timer");
  }, [focus]);

  // Qua nửa đêm thì "Hôm nay", "Quá hạn" tự tính lại
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      setClock(clockNow());
      setToday((prev) => (toISODate(now) === toISODate(prev) ? prev : now));
    }, 20 * 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(id);
  }, [toast]);

  // Phím "/" nhảy tới ô thêm việc
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const parsed = parseInput(input, today);
  if (parsed.time && !parsed.due) parsed.due = day || todayISO; // chỉ gõ giờ thì là giờ của trang đang mở
  const willSetDue = parsed.due && !skipDue;

  function addTask(text, tag) {
    const fromInput = !text;
    const val = (fromInput ? (willSetDue ? parsed.name : input) : text).trim();
    if (!val) return;
    const id = Date.now() + Math.random();
    setTasks((prev) => {
      const nextOrder = prev.length ? Math.max(...prev.map((tk) => tk.order)) + 1 : 1;
      return [...prev, {
        id,
        order: nextOrder,
        name: val,
        priority: 0,
        priorityUserSet: false,
        notes: "",
        due: fromInput && willSetDue ? parsed.due : day,
        repeat: fromInput && willSetDue ? parsed.repeat : null,
        time: fromInput && willSetDue ? parsed.time : null,
        end: fromInput && willSetDue ? parsed.end : null,
        focused: 0,
        nextId: null,
        done: false,
        tag: tag || null,
      }];
    });
    setNewIds((prev) => new Set([...prev, id]));
    setTimeout(() => setNewIds((prev) => { const n = new Set(prev); n.delete(id); return n; }), 400);
    if (fromInput) {
      setInput(""); setSkipDue(false);
      // Việc của ngày sau không hiện ở danh sách hôm nay, nên báo nó nằm ở đâu
      if (willSetDue && isUpcoming(parsed, today) && parsed.due !== day && !showLater) {
        setToast({ text: `Đã thêm vào Sắp tới, ${dueLabel(parsed.due, today).toLowerCase()}` });
      }
    }
  }
  function openTask(id) {
    const last = tasks.find((tk) => tk.id === openId);
    if (last && !last.done && !day && !showLater && isUpcoming(last, today)) {
      setToast({ text: `Đã chuyển sang Sắp tới, ${dueLabel(last.due, today).toLowerCase()}` });
    }
    setOpenId(id);
  }
  function updateTask(id, patch) {
    const { priority, priorityUserSet, ...safe } = patch;
    setTasks((prev) => prev.map((tk) => (tk.id === id ? { ...tk, ...safe } : tk)));
  }
  function setTaskPriority(id, priority) {
    const p = Math.min(5, Math.max(0, priority));
    setTasks((prev) => prev.map((tk) => (tk.id === id ? {
      ...tk,
      priority: p,
      priorityUserSet: p > 0,
    } : tk)));
  }
  function toggleTask(id) {
    toggledRef.current = true;
    const nextId = Date.now() + Math.random();
    setTasks((prev) => {
      const task = prev.find((tk) => tk.id === id);
      if (!task) return prev;
      const list = prev.map((tk) => (tk.id === id ? { ...tk, done: !tk.done, doneAt: tk.done ? null : todayISO, nextId: null } : tk));
      // Bỏ tick thì rút lại lần sau đã tạo, để không thành hai việc giống nhau
      if (task.done) return list.filter((tk) => !(task.nextId && tk.id === task.nextId && !tk.done));
      const due = task.repeat && nextDue(task, today);
      if (!due) return list;
      return [...list.map((tk) => (tk.id === id ? { ...tk, nextId } : tk)), { ...task, id: nextId, due, focused: 0, nextId: null }];
    });
    if (focus?.taskId === id) stopFocus();
  }

  /* ---------- Hẹn giờ tập trung ---------- */
  function startFocus(taskId, minutes = 25, kind = "work") {
    setFocus({ taskId, kind, minutes, endAt: Date.now() + minutes * 60000 });
  }
  function addFocused(minutes) {
    if (minutes > 0) setTasks((prev) => prev.map((tk) => (tk.id === focus.taskId ? { ...tk, focused: tk.focused + minutes } : tk)));
  }
  function stopFocus() {
    if (focus.kind === "work") addFocused(Math.min(focus.minutes, Math.floor(focus.minutes - (focus.endAt - Date.now()) / 60000)));
    setFocus(null);
  }
  function finishFocus() {
    if (focus.kind === "work") {
      addFocused(focus.minutes);
      startFocus(focus.taskId, focus.minutes >= 50 ? 10 : 5, "break");
      setToast({ text: `Đã tập trung ${focus.minutes} phút. Nghỉ một chút rồi làm tiếp.` });
    } else {
      setFocus(null);
      setToast({ text: "Hết giờ nghỉ" });
    }
  }
  // Giữ nguyên order của việc còn lại để Hoàn tác đưa việc về đúng chỗ cũ
  function removeTasks(removed, text) {
    const ids = new Set(removed.map((tk) => tk.id));
    toggledRef.current = false;
    setTasks((prev) => prev.filter((tk) => !ids.has(tk.id)));
    if (focus && ids.has(focus.taskId)) setFocus(null);
    if (ids.has(openId)) setOpenId(null);
    setToast({ text, removed });
  }
  function deleteTask(id) {
    const task = tasks.find((tk) => tk.id === id);
    if (task) removeTasks([task], `Đã xoá “${task.name}”`);
  }
  function clearDone() {
    removeTasks(doneBefore, `Đã xoá ${doneBefore.length} việc đã xong`);
  }
  function undoRemove() {
    toggledRef.current = false;
    setTasks((prev) => [...prev, ...toast.removed]);
    setToast(null);
  }

  function download(name, type, text) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  // Bản sao lưu chỉ gồm danh sách việc, không có API key
  function exportTasks() {
    download(`todolist-${toISODate(new Date())}.json`, "application/json", JSON.stringify({ app: "TodoList", tasks }, null, 2));
  }
  function exportCalendar() {
    download("todolist.ics", "text/calendar", buildICS(tasks, new Date()));
    setToast({ text: "Mở tệp todolist.ics trên điện thoại để thêm vào lịch, lịch sẽ nhắc bạn" });
  }
  async function importTasks(e) {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data?.tasks;
      if (!Array.isArray(list)) throw new Error("sai định dạng");
      const have = new Set(tasks.map((tk) => tk.id));
      const last = tasks.length ? Math.max(...tasks.map((tk) => tk.order)) : 0;
      const fresh = sortByOrder(migrateTasks(list)).filter((tk) => !have.has(tk.id) && have.add(tk.id))
        .map((tk, i) => ({ ...tk, order: last + i + 1 }));
      toggledRef.current = false;
      setTasks((prev) => [...prev, ...fresh]);
      setToast({ text: fresh.length ? `Đã thêm ${fresh.length} việc từ bản sao lưu` : "Mọi việc trong tệp đã có sẵn ở đây" });
    } catch {
      setToast({ text: "Không đọc được tệp này. Hãy chọn tệp .json do nút Sao lưu tạo ra." });
    }
  }

  async function askAI() {
    const task = input.trim();
    if (!task) {
      setToast({ text: "Viết một mục tiêu vào dòng trống trước, rồi chọn lại gợi ý AI" });
      inputRef.current?.focus();
      return;
    }

    setAiState("loading");
    setSuggestions([]);
    setAddedSuggestions(new Set());
    setAiError("");
    setIsDemo(false);

    if (!ai) {
      // Demo mode
      await new Promise(r => setTimeout(r, 900));
      setSuggestions(getDemoSuggestions(task));
      setAiState("done");
      setIsDemo(true);
      return;
    }

    try {
      const items = await suggestTasks(ai, task);
      setSuggestions(items);
      setAiState("done");
    } catch(e) {
      console.error(e);
      setAiError(e.message);
      setAiState("error");
    }
  }

  function changeAI(conn, connected) {
    saveAI(conn);
    setAi(conn);
    if (connected) setToast({ text: `Đã kết nối ${conn.provider === "custom" ? "AI của bạn" : AI_PROVIDERS[conn.provider].name}. Viết một mục tiêu rồi bấm Gợi ý AI.` });
    if (!conn) { setShowKeyInput(false); setToast({ text: "Đã xoá key AI khỏi trình duyệt này" }); }
  }
  function addSuggestion(index) {
    if (addedSuggestions.has(index)) return;
    addTask(suggestions[index], "AI");
    setAddedSuggestions(prev => new Set(prev).add(index));
  }
  function addAll() {
    suggestions.forEach((s, i) => { if (!addedSuggestions.has(i)) addTask(s, "AI"); });
    setAddedSuggestions(new Set(suggestions.map((_, i) => i)));
  }
  const allSuggestionsAdded = suggestions.length > 0 && addedSuggestions.size >= suggestions.length;

  // Việc đang mở khung sửa mà đổi sang ngày sau thì vẫn đứng yên tới khi đóng khung
  const isLater = tk => isUpcoming(tk, today) && (showLater || tk.id !== openId);
  const items = day ? sorted.filter(tk => isDueOn(tk, day)).sort((a, b) => a.done - b.done) : [...active.filter(tk => !isLater(tk)), ...doneToday];
  const total = items.length;
  const finished = items.filter(tk => tk.done).length;
  const later = sortTasks(active.filter(isLater), "due");
  const focusTask = focus && tasks.find(tk => tk.id === focus.taskId);
  const pageDate = day ? fromISODate(day) : today;
  const openDay = (iso) => { setDay(iso === todayISO ? null : iso); setOpenId(null); setShowMonth(false); };

  const menu = [
    { title: "Sắp xếp", items: Object.entries(SORTS).map(([key, label]) => ({ label, checked: sort === key, onClick: () => setSort(key) })) },
    { title: "Dữ liệu", items: [
      active.some(tk => tk.due) && { label: "Xuất ra lịch", note: ".ics", onClick: exportCalendar },
      tasks.length > 0 && { label: "Sao lưu", note: ".json", onClick: exportTasks },
      { label: "Khôi phục từ tệp", onClick: () => fileRef.current.click() },
    ].filter(Boolean) },
    { title: "Gợi ý AI", items: [
      { label: "Kết nối AI", note: ai ? AI_PROVIDERS[ai.provider].name : "chưa có key", onClick: () => setShowKeyInput(true) },
      !ai && { label: "Thử gợi ý mẫu", onClick: askAI },
    ].filter(Boolean) },
  ];

  // Đang xem đúng ngày của việc thì không nhắc lại ngày đó
  const renderRow = (task) => (
    <TaskRow key={task.id} task={task} showDue={task.due !== (day || todayISO)} clock={clock}
      open={openId === task.id} onOpen={openTask}
      onToggle={toggleTask} onUpdate={updateTask} onSetPriority={setTaskPriority} onDelete={deleteTask} onFocus={startFocus}
      focusing={focus?.taskId === task.id} animating={newIds.has(task.id)} today={today} t={t}/>
  );

  return (
    <React.Fragment>
    {celebrateShow && <Fireworks active={celebrateShow}/>}
    {celebrateShow && <CelebrationBanner/>}
    <Desk/>
    <div className="book">
      <WeekStrip tasks={tasks} today={today} selected={day || todayISO} onSelect={openDay}/>
      <div className="paper" aria-hidden="true"><i/><b/></div>
      <main className="page">
        <header className="page-head">
          <h1>{day ? dayTitle(day, today) : "Việc hôm nay"}
            <svg className="title-stars" viewBox="0 0 54 40" aria-hidden="true">
              <path d="M17 8l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="#ffd65c"/><path d="M40 2l2.500 5.500L48 10l-5.500 2.500L40 18l-2.500-5.500L32 10l5.500-2.500z" fill="#ff9c92"/><path d="M43 26l1.800 4 4 1.800-4 1.800-1.800 4-1.800-4-4-1.800 4-1.800z" fill="#93dccb"/>
            </svg>
          </h1>
          <p>
            {day ? `Âm lịch ${lunarLabel(pageDate).replace(/, .*/, "")}` : `${DAYS[today.getDay()]}, ${
              total === 0 ? "chưa có việc nào" : allComplete ? `xong cả ${total} việc` : `xong ${finished}/${total} việc`}`}
            {day && <button type="button" className="link-btn" onClick={() => openDay(todayISO)}>Về hôm nay</button>}
          </p>
          <CalendarSheet date={pageDate} open={showMonth} onToggle={() => setShowMonth(!showMonth)}/>
        </header>
        <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total || 1} aria-valuenow={finished} aria-label="Số việc đã xong trên trang này">
            <span style={{ width: `${total ? (finished / total) * 100 : 0}%` }}/>
          </div>

        {showMonth && <div className="card"><MonthGrid tasks={tasks} today={today} selected={day} onSelect={(iso) => openDay(iso || todayISO)}/></div>}

        {focusTask && (
          <FocusPanel key={focus.kind} focus={focus} taskName={focusTask.name}
            onRestart={(m) => startFocus(focus.taskId, m)} onStop={stopFocus}
            onDone={() => toggleTask(focus.taskId)} onFinish={finishFocus}/>
        )}

        {/* ── Danh sách, dòng cuối là chỗ viết thêm ── */}
        {items.length > 0 && <ul className="today-list" key={day || "today"}>{items.map(renderRow)}</ul>}
        <div className="add-box ruled">
          <Icon name="plus" size={22}/>
          <input ref={inputRef} value={input} onChange={e => { setInput(e.target.value); setSkipDue(false); }}
            onKeyDown={e => { if (e.key === "Enter" && !e.nativeEvent.isComposing) addTask(); }}
            placeholder={day ? `Viết việc cho ${dayTitle(day, today).toLowerCase()}` : window.innerWidth < 560 ? "Viết thêm việc…" : "Viết thêm việc, ví dụ: họp 14h thứ 6"}
            aria-label="Công việc mới"
            title="Bấm / để nhảy tới ô này"/>
          {input.trim() && <button type="button" className="btn btn-ink" onClick={() => addTask()}>Thêm</button>}
          {/* Chưa kết nối AI thì gợi ý AI nằm gọn trong Tuỳ chọn */}
          {ai && <button type="button" className={`btn btn-ai${input.trim() ? " short" : ""}`} onClick={askAI} disabled={aiState === "loading"}
            title="Viết một mục tiêu, AI chia thành các việc nhỏ">
            <svg width="15" height="15" viewBox="0 0 12 12" aria-hidden="true">
              <path d="M6 1l1.2 3.3L11 5l-3.3 1.2L6.5 10 5.3 6.2 1 5l4.3-1.2z" fill="currentColor"/>
            </svg>
            <span className="btn-text">Gợi ý AI</span>
          </button>}
        </div>
        <div aria-live="polite">
          {willSetDue && (
            <p className="due-hint">
              Hạn: <strong>{dueLabel(parsed.due, today)}{parsed.time && `, ${timeLabel(parsed)}`}</strong>{parsed.repeat && `, lặp lại ${repeatLabel(parsed.repeat).toLowerCase()}`}
              <button type="button" className="link-btn" onClick={() => { setSkipDue(true); inputRef.current?.focus(); }}>Không đặt hạn</button>
            </p>
          )}
        </div>

        {showKeyInput && <AiConnect key={ai ? "on" : "off"} conn={ai} onSave={changeAI} onClose={() => setShowKeyInput(false)}/>}

        {/* ── Gợi ý AI ── */}
        {aiState !== "hidden" && (
          <section className="box" aria-live="polite">
            <div className="box-head">
              <h2>
                {aiState === "loading" && <span className="spinner" aria-hidden="true"/>}
                {aiState === "loading" ? "Đang chia nhỏ mục tiêu" : aiState === "error" ? "Chưa tạo được gợi ý" : isDemo ? "Gợi ý mẫu" : `${ai && ai.provider !== "custom" ? AI_PROVIDERS[ai.provider].name : "AI"} gợi ý`}
              </h2>
              <button type="button" className="icon-btn" onClick={() => setAiState("hidden")} aria-label="Đóng khung gợi ý"><Icon name="close"/></button>
            </div>
            {isDemo && aiState === "done" && <DemoBanner t={t} onOpenKey={() => setShowKeyInput(true)}/>}
            {aiState === "error" && <p className="red">{aiError || "Không tạo được gợi ý. Thử lại sau."}</p>}
            {aiState === "done" && (
              <React.Fragment>
                <ul>
                  {suggestions.map((s, i) => (
                    <SuggestionRow key={i} text={s} added={addedSuggestions.has(i)} onAdd={() => addSuggestion(i)} t={t}/>
                  ))}
                </ul>
                <div className="box-foot">
                  <button type="button" className="btn btn-ink" onClick={addAll} disabled={allSuggestionsAdded}>
                    {allSuggestionsAdded ? "Đã thêm cả " + suggestions.length + " việc" : "Thêm cả " + suggestions.length + " việc"}
                  </button>
                </div>
              </React.Fragment>
            )}
          </section>
        )}

        {!day && allComplete && <EmptyIllustration dark={dark} variant="victory" compact={false}/>}
        {!day && tasks.length === 0 && <EmptyIllustration dark={dark} variant="empty" compact={false}/>}

        {!day && (
          <React.Fragment>
            <div className="notes">
              <StickyNote tone="pink" label="Sắp tới" count={later.length} open={showLater} onToggle={() => setShowLater(!showLater)}
                note={later.length > 0 && `${dueLabel(later[0].due, today)}: ${later[0].name}`}/>
              <StickyNote tone="blue" label="Đã xong" count={doneBefore.length} open={showDone} onToggle={() => setShowDone(!showDone)}
                note="Từ những hôm trước"/>
            </div>
            {showLater && later.length > 0 && (
              <section aria-label="Sắp tới">
                <div className="group-head ruled"><h2>Sắp tới</h2></div>
                <ul>{later.map(renderRow)}</ul>
              </section>
            )}
            {showDone && doneBefore.length > 0 && (
              <section aria-label="Đã xong">
                <div className="group-head ruled"><h2>Đã xong</h2><button type="button" className="link-btn" onClick={clearDone}>Xoá các việc này</button></div>
                <FilterHint filter="done" t={t} show/>
                <ul>{doneBefore.map(renderRow)}</ul>
              </section>
            )}
          </React.Fragment>
        )}
        <div className="blank">{(day || (tasks.length > 0 && !allComplete)) && <PageArt/>}</div>
        <footer className="page-foot">
          <DarkToggle dark={dark} onToggle={() => setDark(d => !d)}/>
          <button type="button" className="foot-btn" onClick={() => setShowGuide(true)}><Icon name="help" size={18}/>Hướng dẫn</button>
          <Menu sections={menu}/>
          <input ref={fileRef} type="file" accept=".json,application/json" onChange={importTasks} hidden/>
        </footer>
      </main>
    </div>
    {showGuide && <Guide onClose={() => setShowGuide(false)} onAI={() => setShowKeyInput(true)}
      onTry={(text) => { setInput(text); setSkipDue(false); setTimeout(() => inputRef.current?.focus()); }}/>}
    <div className="toast-region" role="status">
      {toast && (
        <div className="toast">
          <span>{toast.text}</span>
          {toast.removed && <button type="button" onClick={undoRemove}>Hoàn tác</button>}
        </div>
      )}
    </div>
    </React.Fragment>
  );
}

if ("serviceWorker" in navigator) {
  // Lần mở đầu tiên sw.js chưa kịp chặn các tệp vừa tải, nên gửi danh sách để nó lưu bù
  navigator.serviceWorker.register("sw.js")
    .then(() => navigator.serviceWorker.ready)
    .then((reg) => reg.active.postMessage([location.pathname, ...performance.getEntriesByType("resource").map((r) => r.name)]))
    .catch(() => {});
}

const rootEl = document.getElementById("root");
const appEl = React.createElement(App);
if (ReactDOM.createRoot) {
  ReactDOM.createRoot(rootEl).render(appEl);
} else {
  ReactDOM.render(appEl, rootEl);
}
