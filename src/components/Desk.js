// src/components/Desk.js
// Mặt bàn học phía sau cuốn sổ: nắng qua cửa sổ, bóng lá, cốc cà phê, bút chì, quả quýt
// và chậu cây. Ban đêm nắng tắt, đèn bàn sáng. Chỉ để trang trí nên trình đọc màn hình bỏ qua.
const LEAF = "M0 0C-34 -34 -40 -96 0 -168 40 -96 34 -34 0 0Z";
const PLANT = [[-14, 1.12, "#2f6a4c"], [104, 1.05, "#2f6a4c"], [14, 1.32, "#3c7d59"], [82, 1.28, "#3c7d59"], [34, 1.5, "#4c936a"], [58, 1.42, "#5aa679"]];
const FROND = [-62, -38, -14, 12, 36, 60];

function Desk() {
  return (
    <div className="desk" aria-hidden="true">
      <svg className="desk-light" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
        <defs>
          <filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
          <filter id="softer" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter>
        </defs>
        <g filter="url(#soft)" fill="#fff2c4" transform="translate(40 -120) skewX(-24)">
          {[0, 1, 2, 3].map((c) => [0, 1, 2].map((r) => <rect key={`${c}${r}`} x={210 + c * 262} y={r * 340} width="236" height="312" rx="4"/>))}
        </g>
        <g filter="url(#softer)" fill="#2c6149" opacity="0.32">
          {[[1010, 330, 1.25, 200], [250, 210, 1.1, 150], [1130, 640, 1, 250]].map(([x, y, s, turn]) => (
            <g key={x} transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
              {FROND.map((a) => <path key={a} d={LEAF} transform={`rotate(${a}) scale(0.62 1.15)`}/>)}
            </g>
          ))}
        </g>
      </svg>

      <svg className="desk-item desk-cup" viewBox="0 0 260 260">
        <ellipse cx="140" cy="146" rx="112" ry="110" fill="#20513c" opacity="0.28"/>
        <circle cx="128" cy="130" r="110" fill="#fdfaf3"/>
        <circle cx="128" cy="130" r="92" fill="#f1ebdf"/>
        <rect x="20" y="118" width="64" height="24" rx="12" fill="#fffdf8" stroke="#d8cfbf" strokeWidth="3" transform="rotate(-38 128 130)"/>
        <ellipse cx="136" cy="139" rx="70" ry="69" fill="#c9bfae" opacity="0.7"/>
        <circle cx="128" cy="130" r="68" fill="#fffdf8"/>
        <circle cx="128" cy="130" r="58" fill="#8a5432"/>
        <circle cx="128" cy="130" r="50" fill="#a86d43"/>
        <path d="M128 172c-26-22-38-36-34-54 4-16 26-18 34 0 8-18 30-16 34 0 4 18-8 32-34 54Z" fill="#f7e6cd"/>
        <path d="M128 156c-14-12-20-20-18-30 3-8 14-9 18 1 4-10 15-9 18-1 2 10-4 18-18 30Z" fill="#a86d43"/>
      </svg>

      <svg className="desk-item desk-pencil" viewBox="0 0 330 70">
        <path d="M10 44h296l14 14H30z" fill="#20513c" opacity="0.25"/>
        <path d="M0 27l48-15v30z" fill="#f3d6ac"/><path d="M0 27l17-5.300v10.600z" fill="#2b3a67"/>
        <path d="M48 12h226v10H42z" fill="#ffd65c"/><path d="M42 22h232v10H42z" fill="#f7bf35"/><path d="M42 32h232v10H48z" fill="#e2a41f"/>
        <rect x="274" y="11" width="20" height="32" fill="#c8ced8"/><path d="M280 11v32M287 11v32" stroke="#98a2b3" strokeWidth="2"/>
        <path d="M294 11h16a10 10 0 0 1 10 10v12a10 10 0 0 1-10 10h-16z" fill="#f2808a"/>
      </svg>

      <svg className="desk-item desk-fruit" viewBox="0 0 180 170">
        <ellipse cx="96" cy="100" rx="70" ry="64" fill="#20513c" opacity="0.28"/>
        <circle cx="84" cy="88" r="64" fill="#f58b2b"/>
        <path d="M84 24a64 64 0 0 1 0 128 84 84 0 0 0 0-128Z" fill="#e5761a" opacity="0.55"/>
        <ellipse cx="62" cy="64" rx="17" ry="11" fill="#ffc27d" opacity="0.8" transform="rotate(-38 62 64)"/>
        <path d="M88 82c14-34 44-44 80-38-10 30-42 46-80 38Z" fill="#3f8a5f"/><path d="M90 82c24-8 46-20 70-34" stroke="#2d6d49" strokeWidth="2.500" fill="none"/>
        <circle cx="87" cy="83" r="6" fill="#2d6d49"/>
      </svg>

      <svg className="desk-item desk-photo" viewBox="0 0 180 200">
        <rect x="10" y="12" width="166" height="186" rx="4" fill="#20513c" opacity="0.25"/><rect width="166" height="186" rx="4" fill="#fffdf8"/>
        <rect x="12" y="12" width="142" height="128" fill="#bfe3f5"/><circle cx="112" cy="50" r="17" fill="#ffd65c"/>
        <path d="M12 104c10-34 22-52 32-50 14 2 16 34 26 50z" fill="#5f9f8d"/><path d="M58 104c8-26 20-40 30-38 14 2 20 22 28 38z" fill="#7bb5a0"/><path d="M104 104c8-20 18-30 28-28 10 2 16 10 22 20v8z" fill="#5f9f8d"/>
        <rect x="12" y="102" width="142" height="38" fill="#5eaebf"/><path d="M22 114h30M96 124h40M40 130h26" stroke="#a9dbe3" strokeWidth="3" strokeLinecap="round"/>
        <path d="M62 116h38l-7 10H69z" fill="#7a4a2b"/><path d="M80 114V84c-12 6-16 18-16 30zM84 114V88c10 6 13 16 13 26z" fill="#e2664f"/>
        <text x="83" y="169" textAnchor="middle" fontSize="19" fill="#2b3a67">Hạ Long</text>
      </svg>

      <svg className="desk-item desk-clips" viewBox="0 0 100 90" fill="none" strokeWidth="4.500" strokeLinecap="round">
        <g transform="rotate(28 30 40)"><path d="M22 24v30a9 9 0 0 0 18 0V18a12 12 0 0 0-24 0v38" stroke="#20513c" opacity="0.22" transform="translate(4 5)"/><path d="M22 24v30a9 9 0 0 0 18 0V18a12 12 0 0 0-24 0v38" stroke="#e2664f"/></g>
        <g transform="translate(42 14) rotate(-34 30 40)"><path d="M22 24v30a9 9 0 0 0 18 0V18a12 12 0 0 0-24 0v38" stroke="#20513c" opacity="0.22" transform="translate(4 5)"/><path d="M22 24v30a9 9 0 0 0 18 0V18a12 12 0 0 0-24 0v38" stroke="#3f7fd0"/></g>
      </svg>

      <svg className="desk-item desk-plant" viewBox="0 0 330 330">
        <g transform="translate(22 312) scale(1.12)">
          {PLANT.map(([a, s, fill]) => (
            <g key={a} transform={`rotate(${a}) scale(${s})`}>
              <path d={LEAF} fill="#20513c" opacity="0.22" transform="translate(9 7)"/>
              <path d={LEAF} fill={fill}/>
              <path d="M0 0V-150M0 -40l-18-22M0 -40l18-22M0 -78l-19-22M0 -78l19-22" stroke="#a9d8b8" strokeWidth="1.800" opacity="0.65" fill="none"/>
            </g>
          ))}
        </g>
      </svg>
      <div className="desk-lamp"/>
    </div>
  );
}
