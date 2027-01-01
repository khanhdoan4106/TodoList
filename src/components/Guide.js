// src/components/Guide.js
// Hướng dẫn sử dụng, mở từ nút ở chân trang. Dùng <dialog> sẵn có của trình duyệt nên phím Esc
// và việc giữ con trỏ trong khung không phải tự viết. Phụ thuộc: Icon.
const GUIDE_EXAMPLES = ["họp nhóm 14h thứ 6", "học tiếng Anh 19h30-21h mỗi ngày", "đóng tiền nhà ngày 5 hằng tháng", "giỗ ông 10/3 âm lịch hằng năm"];

/** onTry(câu): chép câu ví dụ vào dòng viết việc. */
function Guide({ onTry, onAI, onClose }) {
  const ref = React.useRef(null);
  React.useEffect(() => { ref.current.showModal(); }, []);
  const leave = (action) => { ref.current.close(); action(); };

  const parts = [
    ["Viết việc kèm ngày, giờ", (
      <React.Fragment>
        <p>Viết vào dòng trống cuối danh sách rồi nhấn Enter. App tự đọc ngày, giờ và lịch lặp trong câu. Bấm một câu để thử:</p>
        <div className="guide-tries">
          {GUIDE_EXAMPLES.map((text) => <button key={text} type="button" className="chip" onClick={() => leave(() => onTry(text))}>{text}</button>)}
        </div>
        <p>App hiểu sai thì bấm "Không đặt hạn" ở dòng nhắc bên dưới.</p>
      </React.Fragment>
    )],
    ["Sửa, xoá, đánh dấu xong", (
      <ul>
        <li>Bấm ô vuông khi làm xong. Việc lặp lại sẽ tự có lần kế tiếp.</li>
        <li>Bấm tên việc để thêm ghi chú, đổi hạn, đặt giờ, chọn sao ưu tiên hoặc xoá.</li>
        <li>Lỡ xoá thì bấm "Hoàn tác" ở thông báo vừa hiện.</li>
      </ul>
    )],
    ["Xem ngày khác", (
      <ul>
        <li>Nhãn màu bên trái là 7 ngày tới. Nhãn có chấm nghĩa là ngày đó có việc.</li>
        <li>Bấm tờ lịch ở góc phải để mở cả tháng, có ngày âm.</li>
        <li>Đang ở trang ngày nào thì việc viết thêm thuộc ngày đó.</li>
      </ul>
    )],
    ["Chữ tô vàng và chữ đỏ", (
      <ul>
        <li><mark>Tô vàng</mark>: việc quá hạn, đang tới giờ, hoặc từ 4 sao trở lên.</li>
        <li><span className="red">Giờ màu đỏ</span>: đã qua giờ mà chưa đánh dấu xong.</li>
      </ul>
    )],
    ["Tập trung làm một việc", (
      <p>Bấm tên việc rồi chọn "Tập trung". Đồng hồ chạy 25 phút, hoặc đúng thời lượng nếu việc có giờ bắt đầu và giờ xong. Hết giờ app nhắc bạn nghỉ.</p>
    )],
    ["Nhờ AI chia nhỏ việc lớn", (
      <React.Fragment>
        <p>Dùng được key của ChatGPT, Gemini, Claude và nhiều hãng khác. Kết nối xong, viết một mục tiêu như "làm web bán hàng" rồi bấm "Gợi ý AI".</p>
        <button type="button" className="btn btn-plain guide-go" onClick={() => leave(onAI)}>Kết nối AI</button>
      </React.Fragment>
    )],
    ["Nhắc trên điện thoại, sao lưu", (
      <ul>
        <li>App không tự báo khi đến giờ. Vào Tuỳ chọn, "Xuất ra lịch", rồi mở tệp đó bằng ứng dụng lịch để điện thoại nhắc.</li>
        <li>Việc chỉ lưu trong trình duyệt này. Muốn chuyển sang máy khác thì "Sao lưu" ở đây và "Khôi phục từ tệp" ở máy kia.</li>
      </ul>
    )],
  ];

  return (
    <dialog ref={ref} className="guide" aria-labelledby="guideTitle" onClose={onClose} onClick={(e) => { if (e.target === ref.current) ref.current.close(); }}>
      <div className="guide-page">
        <div className="box-head">
          <h2 id="guideTitle">Hướng dẫn sử dụng</h2>
          <button type="button" className="icon-btn" onClick={() => ref.current.close()} aria-label="Đóng hướng dẫn"><Icon name="close"/></button>
        </div>
        {parts.map(([title, body], i) => (
          <details key={title} name="huong-dan" open={i === 0}>
            <summary>{title}<Icon name="down"/></summary>
            <div className="guide-body">{body}</div>
          </details>
        ))}
      </div>
    </dialog>
  );
}
