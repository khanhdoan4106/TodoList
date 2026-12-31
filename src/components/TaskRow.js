// src/components/TaskRow.js
// Một việc = một dòng: ô tick, tên, thông tin đã điền. Bấm vào tên thì mở khung sửa
// ngay bên dưới, có đủ ghi chú, hạn, lặp lại, ưu tiên, hẹn giờ và xoá.
// Phụ thuộc: Icon, StarRating, Checkbox (phải load trước file này)
function TaskRow({ task, open, onOpen, showDue, onToggle, onUpdate, onSetPriority, onDelete, onFocus, focusing, animating, today, clock, t }) {
  const nameRef = React.useRef(null);
  const wasOpen = React.useRef(false);
  const late = task.due && !task.done && daysUntil(task.due, today) < 0;
  const priority = task.priorityUserSet ? task.priority : 0;
  const timed = task.time && !task.done && task.due === toISODate(today);
  const length = timeLength(task);
  const passed = timed && clock >= (length ? task.end : task.time);
  const now = timed && length > 0 && clock >= task.time && !passed;
  // Việc trễ, đang tới giờ hoặc từ 4 sao thì tô bút dạ
  const marked = !task.done && (late || now || priority >= 4);

  // Đóng khung thì trả con trỏ bàn phím về tên việc
  React.useEffect(() => {
    if (wasOpen.current && !open && document.activeElement === document.body) nameRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  return (
    <li className={`task-row${open ? " open" : ""}${task.done ? " done" : ""}${marked ? " marked" : ""}`} style={{ animation: animating ? "fadeSlide 0.2s ease" : "none" }}>
      <div className="task-line ruled">
        <Checkbox checked={task.done} onChange={() => onToggle(task.id)} label={task.name} t={t}/>
        <button ref={nameRef} type="button" className="task-open" onClick={() => onOpen(open ? null : task.id)} aria-expanded={open}>
          <span className="task-text">
            <span className="task-name"><span>{task.name}</span></span>
            {task.notes && !open && <span className="task-note">{task.notes}</span>}
          </span>
          <span className="task-meta">
            {now && !focusing && <span className="red">Đang tới giờ</span>}
            {task.time && <span className={passed ? "red" : "task-date"} title={passed ? "Đã qua giờ" : undefined}>{timeLabel(task)}</span>}
            {task.tag && <span title="Việc do AI gợi ý">{task.tag}</span>}
            {focusing && <span className="red">Đang tập trung</span>}
            {!focusing && task.focused > 0 && <span title="Thời gian đã tập trung">{task.focused} phút</span>}
            {priority > 0 && <span className="red" aria-label={`Ưu tiên ${priority} trên 5`}>{"★".repeat(priority)}</span>}
            {task.repeat && !task.done && <span className="task-repeat"><Icon name="repeat" size={13}/>{repeatLabel(task.repeat)}</span>}
            {task.due && showDue && <span className={late ? "red" : "task-date"}>{task.done ? shortDate(task.due) : dueLabel(task.due, today)}</span>}
          </span>
          <Icon name={open ? "up" : "down"}/>
        </button>
      </div>
      {open && <TaskEditor {...{ task, priority, today, t, onOpen, onUpdate, onSetPriority, onDelete, onFocus, focusing }}/>}
    </li>
  );
}

function TaskEditor({ task, priority, today, t, onOpen, onUpdate, onSetPriority, onDelete, onFocus, focusing }) {
  const nameBefore = React.useRef(task.name);
  const nameNow = React.useRef(task.name);
  nameNow.current = task.name;
  const nameRef = React.useRef(null);
  const dateRef = React.useRef(null);
  const quick = [["Hôm nay", toISODate(today)], ["Ngày mai", toISODate(addDays(today, 1))]];
  const other = task.due && !quick.some(([, iso]) => iso === task.due);
  const setDue = (due) => onUpdate(task.id, { due, repeat: repeatForDue(task.repeat, due), ...(due ? {} : { time: null, end: null }) });
  // Đặt giờ cho việc chưa có hạn thì tính là hôm nay
  const setTime = (time) => onUpdate(task.id, time ? { time, due: task.due || toISODate(today) } : { time: null, end: null });
  const length = timeLength(task);
  const focusMinutes = length > 0 && length <= 180 ? length : 25;
  const close = () => onOpen(null);
  const closeOnEnter = (e) => { if (e.key === "Enter" && !e.nativeEvent.isComposing) close(); };
  const openDatePicker = () => { try { dateRef.current.showPicker(); } catch { dateRef.current.focus(); } };

  // Có chuột thì đặt sẵn con trỏ vào tên; trên điện thoại thì không, để bàn phím không bật lên che mất
  React.useEffect(() => { if (window.matchMedia("(hover: hover)").matches) nameRef.current.focus(); }, []);
  // Xoá trắng tên rồi đóng thì lấy lại tên cũ
  React.useEffect(() => () => { if (!nameNow.current.trim()) onUpdate(task.id, { name: nameBefore.current }); }, []);

  return (
    <div className="editor" onKeyDown={(e) => { if (e.key === "Escape") close(); }}>
      <label className="field">
        <span>Tên việc</span>
        <input ref={nameRef} className="text-field" value={task.name} onKeyDown={closeOnEnter} onChange={(e) => onUpdate(task.id, { name: e.target.value })}/>
      </label>
      <label className="field">
        <span>Ghi chú</span>
        <input className="text-field" value={task.notes} onKeyDown={closeOnEnter} onChange={(e) => onUpdate(task.id, { notes: e.target.value })}/>
      </label>
      <div className="field" role="group" aria-label="Hạn">
        <span>Hạn</span>
        <div className="chips">
          {quick.map(([label, iso]) => (
            <button key={iso} type="button" className="chip" aria-pressed={task.due === iso} onClick={() => setDue(task.due === iso ? null : iso)}>{label}</button>
          ))}
          <span className="date-pick">
            <button type="button" className="chip" aria-pressed={!!other} onClick={openDatePicker}>{other ? dueLabel(task.due, today) : "Chọn ngày"}</button>
            <input ref={dateRef} type="date" tabIndex={-1} aria-hidden="true" value={task.due || ""} onChange={(e) => setDue(e.target.value || null)}/>
          </span>
          {task.due && <button type="button" className="link-btn" onClick={() => setDue(null)}>Bỏ hạn</button>}
        </div>
      </div>
      <div className="field" role="group" aria-label="Giờ">
        <span>Giờ</span>
        <div className="chips">
          <input type="time" className="text-field time-field" aria-label="Giờ bắt đầu" value={task.time || ""} onChange={(e) => setTime(e.target.value || null)}/>
          {task.time && (
            <React.Fragment>
              <span>đến</span>
              <input type="time" className="text-field time-field" aria-label="Giờ xong" value={task.end || ""} onChange={(e) => onUpdate(task.id, { end: e.target.value || null })}/>
              {length > 0 && <span className="time-length">{length} phút</span>}
              <button type="button" className="link-btn" onClick={() => setTime(null)}>Bỏ giờ</button>
            </React.Fragment>
          )}
          {task.end && !length && <span className="red">Giờ xong phải sau giờ bắt đầu</span>}
        </div>
      </div>
      {task.due && !task.done && (
        <label className="field">
          <span>Lặp lại</span>
          <select className="text-field" value={task.repeat || ""} onChange={(e) => onUpdate(task.id, { repeat: e.target.value || null })}>
            <option value="">Không lặp</option>
            {[...new Set([task.repeat, ...repeatOptions(task.due)])].filter(Boolean).map((r) => <option key={r} value={r}>{repeatLabel(r)}</option>)}
          </select>
        </label>
      )}
      <div className="field">
        <span>Ưu tiên</span>
        <StarRating value={priority} onChange={(p) => onSetPriority(task.id, p)} t={t}/>
      </div>
      <div className="editor-actions">
        {!task.done && (
          <button type="button" className="btn" onClick={() => { onFocus(task.id, focusMinutes); close(); }} disabled={focusing}>
            <Icon name="timer"/>Tập trung {focusMinutes} phút
          </button>
        )}
        <button type="button" className="btn btn-plain" onClick={() => onDelete(task.id)}><Icon name="trash"/>Xoá</button>
        <button type="button" className="btn btn-ink" onClick={close}>Đóng</button>
      </div>
    </div>
  );
}
