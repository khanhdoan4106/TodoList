// src/components/PageArt.js
// Hình vẽ ở phần giấy còn trống cuối trang: mèo ngủ trên chồng sách, máy bay giấy và một
// câu nói truyền cảm hứng. Chỉ để trang trí nên trình đọc màn hình bỏ qua hình, vẫn đọc câu.
function PageArt() {
  return (
    <div className="page-art">
      <svg className="art-plane" viewBox="0 0 230 90" fill="none" stroke="var(--faint)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 70c26 16 52 12 58-6 5-16-18-22-20-6-2 20 46 22 92-14" strokeDasharray="1 8"/>
        <path d="M150 40 220 10l-26 56-17-17z" fill="#cfe6ff" stroke="var(--ink)"/><path d="M220 10 177 49l-3 19 12-12" stroke="var(--ink)"/>
      </svg>
      <p className="art-quote" lang="en">It does not matter how slowly you go as long as you do not stop.
        <svg viewBox="0 0 200 12" aria-hidden="true"><path d="M3 8c30-7 54 3 84-2s60-5 110 0" fill="none" stroke="#ff9c92" strokeWidth="4" strokeLinecap="round"/></svg>
      </p>
      <svg className="art-cat" viewBox="0 0 300 220" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <g stroke="#2b3a67" strokeWidth="2.6">
          <path d="M34 188h218a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H34c-9-8-9-22 0-30z" fill="#7cc4a4"/><path d="M40 195h218v16H40c-4-5-4-11 0-16z" fill="#fffdf6"/>
          <path d="M52 158h204c-8 9-8 21 0 30H52a6 6 0 0 1-6-6v-18a6 6 0 0 1 6-6z" fill="#ff9c92"/><path d="M46 165h204c-3 5-3 11 0 16H46z" fill="#fffdf6"/>
          <path d="M66 130h176a6 6 0 0 1 6 6v16a6 6 0 0 1-6 6H66c-8-8-8-20 0-28z" fill="#ffd65c"/><path d="M71 137h177v14H71c-3-4-3-10 0-14z" fill="#fffdf6"/>
          <path d="M226 118c26 2 34 22 26 42-5 14 8 20 14 10" fill="none" stroke="#2b3a67" strokeWidth="19"/>
          <path d="M226 118c26 2 34 22 26 42-5 14 8 20 14 10" fill="none" stroke="#f6a85c" strokeWidth="13.500"/>
          <path d="M96 130c-6-46 30-74 78-72 42 2 68 30 66 72z" fill="#f6a85c"/>
          <path d="M186 60c3 10 3 16 1 24M206 68c3 8 3 14 0 22M223 82c1 7 0 12-3 18" stroke="#d9803a" strokeWidth="5" fill="none"/>
          <path d="M68 74 66 42l25 15c10-3 20-3 30 0l25-15-2 34c9 28-8 54-39 54S58 104 68 74z" fill="#f9b872"/>
          <path d="M74 60v-8l8 6M138 60v-8l-8 6" fill="#ffb7ad" stroke="none"/>
          <path d="M106 57v14M95 59l2 10M117 59l-2 10" stroke="#d9803a" strokeWidth="4.500"/>
          <path d="M80 92c4 6 12 6 16 0M116 92c4 6 12 6 16 0M106 102v3c-1 5-8 6-10 2M106 105c1 5 8 6 10 2" fill="none"/>
          <path d="M102 99h8l-4 4z" fill="#f2808a"/>
          <path d="M126 130c0-12 26-12 26 0z" fill="#fff1dc"/>
        </g>
        <ellipse cx="78" cy="104" rx="7" ry="4.500" fill="#ff9c92" opacity="0.7"/><ellipse cx="134" cy="104" rx="7" ry="4.500" fill="#ff9c92" opacity="0.7"/>
        <g fill="none" stroke="var(--faint)" strokeWidth="2.600"><path d="M158 40h12l-12 13h12"/><path d="M180 18h16l-16 17h16"/><path d="M208 0h10l-10 11h10" transform="translate(4 2)"/></g>
      </svg>
    </div>
  );
}
