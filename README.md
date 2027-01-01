# TodoList

TodoList là sổ việc hằng ngày chạy trong trình duyệt. Giao diện là một trang vở: mở ra thấy ngay việc của hôm nay, nhãn màu ở mép trái để lật sang ngày khác.

## [▶ Mở bản demo](https://khanhdoan4106.github.io/TodoList/)

[![Trang việc hôm nay của TodoList](docs/screenshot.png)](https://khanhdoan4106.github.io/TodoList/)

Mở link là dùng được ngay, không cần cài đặt hay tài khoản. Việc bạn viết chỉ lưu trên trình duyệt của bạn.

## Tính năng

**Viết việc**

* Tự đọc ngày, giờ và lịch lặp trong câu: “họp nhóm 14h thứ 6”, “học tiếng Anh 19h30-21h mỗi ngày”, “thi 12/1”
* Lặp theo ngày, tuần, tháng, năm, và theo **âm lịch**: “thắp hương rằm hằng tháng”, “giỗ ông 10/3 âm lịch hằng năm”
* Bấm tên việc để thêm ghi chú, đổi hạn, đặt giờ bắt đầu và giờ xong, chọn sao ưu tiên, xoá (có Hoàn tác)

**Xem việc**

* Trang chính chỉ có việc hôm nay, kèm việc quá hạn và việc chưa đặt hạn; việc ngày sau nằm ở giấy nhớ Sắp tới
* Việc trong ngày xếp theo giờ. Tô vàng việc quá hạn, đang tới giờ hoặc từ 4 sao; giờ đã qua thì chuyển đỏ
* Nhãn màu của 7 ngày tới, tờ lịch có ngày âm, bấm vào mở lịch cả tháng
* Nền sáng và nền tối, dùng được trên điện thoại

**Làm việc**

* Đồng hồ tập trung 15, 25, 50 phút hoặc đúng thời lượng của việc, tự chuyển sang giờ nghỉ và cộng dồn thời gian đã làm
* AI chia một mục tiêu thành các việc nhỏ, dùng key của hãng nào cũng được (xem bên dưới)

**Dữ liệu**

* Lưu trong Local Storage của trình duyệt, không cần tài khoản
* Xuất ra tệp `.ics` để lịch điện thoại nhắc: việc có giờ nhắc trước 15 phút, việc cả ngày nhắc lúc 8 giờ sáng
* Sao lưu và khôi phục bằng tệp `.json` (không kèm API key)
* Cài được như ứng dụng và dùng được khi mất mạng

Hướng dẫn cho người dùng nằm ở nút **Hướng dẫn** cuối trang.

## Công nghệ

* React 18 (UMD, nạp từ cdnjs)
* esbuild: gộp `src/` thành một file `app.js` để trang mở nhanh, nhất là trên điện thoại
* JavaScript (ES2020+)
* HTML5, CSS3
* API kiểu OpenAI (`/models`, `/chat/completions`) và Anthropic Messages API, gọi thẳng từ trình duyệt

## Cấu trúc thư mục

```
TodoList/
├── index.html            # Trang chính, nạp React và app.js
├── app.js                # File trình duyệt chạy, sinh từ src/ (không sửa tay)
├── build.js, package.json  # Gộp src/ thành app.js
├── manifest.webmanifest, sw.js, icon.svg   # Cài như ứng dụng, chạy khi mất mạng
├── README.md
├── docs/screenshot.png   # Ảnh trong README
├── tests/                # Test hàm thuần, và kiểm tra app.js khớp với src/
└── src/
    ├── App.js            # Component gốc — nạp sau cùng
    ├── utils.js          # Hằng số, hàm thuần, đọc ngày giờ trong câu
    ├── ai.js             # Danh sách hãng AI, gọi AI
    ├── theme.js          # Bảng màu sáng/tối (useTheme)
    ├── lunar.js          # Đổi ngày dương sang âm lịch (thuật toán Hồ Ngọc Đức)
    ├── repeat.js         # Quy tắc lặp lại, dương lịch và âm lịch
    ├── ics.js            # Xuất việc có hạn ra tệp lịch .ics
    ├── styles.css        # CSS toàn cục, animation
    └── components/       # Các component giao diện
        ├── Desk.js, PageArt.js                      # Mặt bàn và hình vẽ cuối trang
        ├── TaskRow.js, Checkbox.js, StarRating.js   # Dòng việc và khung sửa
        ├── WeekStrip.js, CalendarSheet.js, MonthGrid.js  # Nhãn ngày, tờ lịch, lịch tháng
        ├── Fold.js                                  # Giấy nhớ Sắp tới, Đã xong
        ├── FocusPanel.js                            # Đồng hồ tập trung
        ├── AiConnect.js, SuggestionRow.js, DemoBanner.js  # Gợi ý AI
        ├── Guide.js, Menu.js, DarkToggle.js, Icon.js, FilterHint.js
        ├── EmptyIllustration.js, IllustGlow.js, SceneClock.js
        └── Fireworks.js, CelebrationBanner.js
```

Các file trong `src/` dùng chung một phạm vi nên không có `import`. Khi thêm component mới, thêm tên file vào danh sách `FILES` trong `build.js`, **trước** các file dùng nó.

## Sửa mã nguồn

```bash
npm install          # một lần, để có esbuild
npm run build        # tạo lại app.js sau khi sửa src/
node build.js --watch  # tự tạo lại mỗi khi lưu
```

Nhớ đưa cả `app.js` vào commit: GitHub Pages chạy thẳng file này. Quên chạy build thì `node --test` báo lỗi.

## Chạy ứng dụng

Muốn dùng ngay thì mở [bản demo](https://khanhdoan4106.github.io/TodoList/). Chạy trên máy thì không cần cài gì, nhưng nên dùng một local server, vì cài như ứng dụng và chạy khi mất mạng không hoạt động khi mở thẳng file:

```bash
# Python
python -m http.server 8000
# hoặc Node
npx serve .
```

Rồi mở `http://localhost:8000`.

## Chạy test

```bash
node --test
```

## Gợi ý bằng AI

Bấm **Tuỳ chọn**, **Kết nối AI**, rồi dán API key. Dùng được key của ChatGPT, Gemini, Claude, Groq, DeepSeek, OpenRouter, Mistral, Grok, hoặc địa chỉ riêng theo kiểu API của OpenAI (ví dụ Ollama ở `http://localhost:11434/v1`; máy chủ đó phải cho phép gọi từ trình duyệt).

App thử key bằng cách tải danh sách model, chọn sẵn một model và cho đổi. Key chỉ lưu trong `localStorage` và chỉ gửi tới hãng đã chọn. Chưa có key thì vẫn xem được gợi ý mẫu trong **Tuỳ chọn**.

Muốn thêm hãng mới, thêm một dòng vào `AI_PROVIDERS` trong `src/ai.js`.
