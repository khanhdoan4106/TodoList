// src/theme.js
// Bảng màu của cuốn sổ: giấy trắng ngà, mực xanh, bút đỏ và bút dạ vàng.
// Nền tối là chính cuốn sổ đó dưới đèn bàn ban đêm.
// Phải load sau utils.js, trước mọi component dùng useTheme().

function useTheme(dark) {
  return dark
    ? {
        paper:  "#262d42",
        under:  "#1d2335",
        sunken: "#2f3750",
        ink:    "#eef1fb",
        muted:  "#aab3cd",
        faint:  "#939ebd",
        rule:   "#3a4360",
        margin: "#8a4a5a",
        red:    "#ff8080",
        redBg:  "rgba(255, 128, 128, 0.14)",
        marker: "rgba(255, 205, 70, 0.32)",
      }
    : {
        paper:  "#fffefa",
        under:  "#efeee6",
        sunken: "#f1f5fb",
        ink:    "#2b3a67",
        muted:  "#56648c",
        faint:  "#66718f",
        rule:   "#cfdcec",
        margin: "#f0a0a0",
        red:    "#c9302a",
        redBg:  "rgba(201, 48, 42, 0.08)",
        marker: "#ffe45c",
      };
}
