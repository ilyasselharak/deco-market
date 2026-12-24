/**
 * Built-in illustrated rooms (4:3, viewBox 1200×900), drawn for Deco Casa: flat shapes, no photo,
 * no stock picture. Each room leaves empty places where the demo looks put the product photos
 * (positions in convex/lib/demoLooks.ts). Decorative only: the scene has its own accessible label.
 */
import type { Illustration } from "@convex/lib/looks";

const C = {
  ink: "#1b2436",
  zellige: "#0f5b4e",
  zelligeDeep: "#0a4239",
  zelligePale: "#dcebe4",
  chaux: "#e9eee8",
  chauxShade: "#dde4dd",
  cedar: "#7a4d2e",
  cedarDark: "#5e3b24",
  cedarLight: "#a26a43",
  brass: "#c9922a",
  stone: "#d8d6cf",
  stoneLine: "#c6c3ba",
  indigo: "#2b3a5c",
  sky: "#cfe0ea",
  wool: "#efe9df",
};

function Floor({ y = 700, tone = C.stone, line = C.stoneLine, tile = 150 }: { y?: number; tone?: string; line?: string; tile?: number }) {
  const lines = [];
  for (let x = -600; x < 1800; x += tile) lines.push(<line key={`v${x}`} x1={600 + (x - 600) * 0.55} y1={y} x2={x} y2={900} stroke={line} strokeWidth="2" />);
  return (
    <g>
      <rect x="0" y={y} width="1200" height={900 - y} fill={tone} />
      {lines}
      {[y + 40, y + 95, y + 165].map((yy) => <line key={yy} x1="0" y1={yy} x2="1200" y2={yy} stroke={line} strokeWidth="2" />)}
      <rect x="0" y={y - 6} width="1200" height="8" fill="#000" opacity="0.06" />
    </g>
  );
}

function Plant({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0c-30-40-58-60-80-64 20 20 36 44 46 70zM6 0c10-52 34-86 64-100-10 34-24 66-44 102zM-6 2c-16-70-6-118 18-150 4 50 0 100-6 150z" fill="#3f7a5e" />
      <path d="M-34 0h68l-10 64h-48z" fill={C.cedarLight} />
      <path d="M-34 0h68v10h-68z" fill={C.cedarDark} />
    </g>
  );
}

function ArchWindow({ x, y, w, h, frame = "#fff" }: { x: number; y: number; w: number; h: number; frame?: string }) {
  const r = w / 2;
  return (
    <g>
      <path d={`M${x} ${y + h}V${y + r}a${r} ${r} 0 0 1 ${w} 0V${y + h}z`} fill={frame} />
      <path d={`M${x + 14} ${y + h - 12}V${y + r}a${r - 14} ${r - 14} 0 0 1 ${w - 28} 0V${y + h - 12}z`} fill={C.sky} />
      <path d={`M${x + 14} ${y + h - 12}l${w * 0.35} -${h * 0.3}l${w * 0.3} ${h * 0.12}l${w * 0.35 - 28} -${h * 0.1}V${y + h - 12}z`} fill="#b7cdd8" />
      <line x1={x + w / 2} y1={y + 14} x2={x + w / 2} y2={y + h - 12} stroke={frame} strokeWidth="8" />
      <line x1={x + 14} y1={y + h * 0.58} x2={x + w - 14} y2={y + h * 0.58} stroke={frame} strokeWidth="8" />
      <rect x={x - 10} y={y + h - 4} width={w + 20} height="14" rx="3" fill={frame} />
    </g>
  );
}

/** Zellige band: small squares on point, alternating glazes. */
function Zellige({ x, y, w, h, a = C.zellige, b = "#f4f6f2", size = 34 }: { x: number; y: number; w: number; h: number; a?: string; b?: string; size?: number }) {
  const id = `z-${x}-${y}-${size}`;
  return (
    <g>
      <defs>
        <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse" x={x} y={y}>
          <rect width={size} height={size} fill={b} />
          <path d={`M${size / 2} 2L${size - 2} ${size / 2}L${size / 2} ${size - 2}L2 ${size / 2}z`} fill={a} />
          <circle cx={size / 2} cy={size / 2} r={size / 9} fill={b} />
        </pattern>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id})`} />
    </g>
  );
}

function Pendant({ x, len = 120 }: { x: number; len?: number }) {
  return (
    <g>
      <line x1={x} y1="0" x2={x} y2={len} stroke={C.ink} strokeWidth="3" />
      <path d={`M${x - 34} ${len + 42}L${x - 12} ${len}h24l22 42z`} fill={C.brass} />
      <ellipse cx={x} cy={len + 42} rx="34" ry="6" fill="#f2d48a" />
    </g>
  );
}

function CuisineModerne() {
  return (
    <>
      <rect width="1200" height="900" fill={C.chaux} />
      {[90, 210, 330, 450, 570, 690, 810, 930, 1050, 1170].map((x) => <rect key={x} x={x} y="0" width="40" height="700" fill="#fff" opacity="0.12" />)}
      {/* Tall cabinet with the fridge niche */}
      <rect x="18" y="70" width="284" height="630" fill="#2f4a45" />
      <rect x="34" y="86" width="252" height="240" fill="#36544e" />
      <rect x="46" y="330" width="228" height="370" fill="#dfe6df" />
      <rect x="46" y="330" width="228" height="12" fill="#000" opacity="0.08" />
      {/* Upper cabinets */}
      <rect x="330" y="90" width="870" height="200" fill="#c7d2ca" />
      {[330, 548, 766, 984].map((x) => (
        <g key={x}>
          <rect x={x + 6} y="96" width="206" height="188" fill="#cfd9d1" />
          <rect x={x + 96} y="262" width="28" height="5" rx="2" fill={C.ink} opacity="0.55" />
        </g>
      ))}
      <rect x="330" y="290" width="870" height="10" fill="#000" opacity="0.07" />
      {/* Backsplash: large pale tiles */}
      <rect x="330" y="300" width="870" height="250" fill="#f3f5f1" />
      {[300, 383, 466].map((y) => <line key={y} x1="330" y1={y} x2="1200" y2={y} stroke="#dde3dc" strokeWidth="2" />)}
      {[440, 590, 740, 890, 1040].map((x) => <line key={x} x1={x} y1="300" x2={x} y2="550" stroke="#dde3dc" strokeWidth="2" />)}
      <Pendant x={600} len={150} />
      <Pendant x={930} len={150} />
      {/* Counter and lower cabinets in deep green lacquer */}
      <rect x="310" y="548" width="890" height="20" fill="#fbfbf8" />
      <rect x="310" y="566" width="890" height="6" fill="#000" opacity="0.1" />
      <rect x="320" y="572" width="880" height="128" fill="#2f4a45" />
      {[320, 640, 980].map((x) => <rect key={x} x={x + 8} y="580" width={x === 640 ? 300 : 200} height="112" fill="#36544e" />)}
      <rect x="1060" y="520" width="48" height="28" rx="4" fill={C.cedarLight} />
      <path d="M1068 520c2-30 30-30 32 0" fill="#3f7a5e" />
      <Plant x={160} y={6} s={0.55} />
      <Floor y={700} tone="#d9d5cc" line="#c9c4b9" />
    </>
  );
}

function CuisineBeldi() {
  return (
    <>
      <rect width="1200" height="900" fill="#e6ece9" />
      {/* Tadelakt plaster: soft vertical shading */}
      {[0, 160, 340, 520, 700, 880, 1060].map((x, i) => <rect key={x} x={x} y="0" width="120" height="700" fill={i % 2 ? "#fff" : "#cfdad5"} opacity="0.18" />)}
      {/* Horseshoe arch niche behind the hob */}
      <path d="M392 580V290a112 112 0 0 1 224 0V580z" fill="#d3dfda" />
      <path d="M392 290a112 112 0 0 1 224 0" fill="none" stroke={C.zellige} strokeWidth="10" />
      <Zellige x={392} y={300} w={224} h={40} size={20} />
      {/* Cedar shelf with brackets */}
      <rect x="290" y="298" width="170" height="16" fill={C.cedar} />
      <path d="M300 314l20 30h8l-4-30zM430 314l-4 30h8l20-30z" fill={C.cedarDark} />
      <rect x="440" y="250" width="16" height="48" rx="3" fill={C.zellige} />
      {/* Mashrabiya window, top right */}
      <g>
        <path d="M900 330V170a90 90 0 0 1 180 0V330z" fill={C.cedarDark} />
        {[0, 1, 2, 3, 4, 5].map((r) => [0, 1, 2, 3].map((c) => <circle key={`${r}-${c}`} cx={926 + c * 42} cy={150 + r * 32} r="11" fill="#e3c99a" opacity="0.85" />))}
      </g>
      {/* Hanging brass lantern */}
      <line x1="770" y1="0" x2="770" y2="110" stroke={C.ink} strokeWidth="3" />
      <path d="M744 110h52l12 30-12 56h-52l-12-56z" fill={C.brass} />
      <path d="M752 130h36v56h-36z" fill="#f3d58f" />
      {/* Masonry counter: cedar top, zellige front */}
      <rect x="320" y="576" width="880" height="18" fill={C.cedar} />
      <Zellige x={320} y={594} w={880} h={106} size={36} />
      <rect x="320" y="594" width="880" height="6" fill="#000" opacity="0.1" />
      {/* Tagine on the counter, left of the hob */}
      <path d="M330 576h64l-6-12h-52z" fill="#8c4f2c" />
      <path d="M338 564c0-40 48-40 48 0z" fill="#b5663a" />
      <circle cx="362" cy="522" r="6" fill="#8c4f2c" />
      <Floor y={700} tone="#b8c3bc" line="#a6b2aa" tile={110} />
    </>
  );
}

function Buanderie() {
  return (
    <>
      <rect width="1200" height="900" fill="#e8edf0" />
      {/* Subway tiles on the lower wall */}
      <rect x="0" y="380" width="1200" height="320" fill="#f6f8f9" />
      {Array.from({ length: 9 }, (_, r) => (
        <g key={r}>
          <line x1="0" y1={380 + r * 36} x2="1200" y2={380 + r * 36} stroke="#dde4e8" strokeWidth="2" />
          {Array.from({ length: 16 }, (_, c) => <line key={c} x1={c * 80 + (r % 2 ? 40 : 0)} y1={380 + r * 36} x2={c * 80 + (r % 2 ? 40 : 0)} y2={416 + r * 36} stroke="#dde4e8" strokeWidth="2" />)}
        </g>
      ))}
      <ArchWindow x={290} y={90} w={280} h={300} />
      {/* Pipes going up to the water heater */}
      <path d="M840 700V420M888 700V420" stroke="#aab4bb" strokeWidth="10" />
      {/* Shelf with folded fouta towels */}
      <rect x="60" y="250" width="180" height="14" fill={C.cedar} />
      {[["#0f5b4e", 70], ["#e0a42b", 112], ["#2b3a5c", 154]].map(([c, x]) => (
        <g key={String(x)}>
          <rect x={Number(x)} y="206" width="40" height="44" rx="4" fill={String(c)} />
          <rect x={Number(x)} y="218" width="40" height="5" fill="#fff" opacity="0.7" />
          <rect x={Number(x)} y="234" width="40" height="5" fill="#fff" opacity="0.7" />
        </g>
      ))}
      {/* Bench for the iron */}
      <rect x="700" y="570" width="200" height="16" fill={C.cedar} />
      <rect x="712" y="586" width="12" height="114" fill={C.cedarDark} />
      <rect x="876" y="586" width="12" height="114" fill={C.cedarDark} />
      {/* Woven basket */}
      <path d="M590 610h90l-12 90h-66z" fill="#c9a46a" />
      {[630, 650, 670].map((y) => <line key={y} x1="590" y1={y} x2="680" y2={y} stroke="#a7834c" strokeWidth="4" />)}
      <path d="M596 610c10-24 68-24 78 0" fill="#f1efe9" />
      <Floor y={700} tone="#c9cfd3" line="#b4bcc1" tile={120} />
      <Zellige x={0} y={700} w={1200} h={24} a="#2b3a5c" b="#e8edf0" size={24} />
    </>
  );
}

function Salon() {
  return (
    <>
      <rect width="1200" height="900" fill="#e5ebe7" />
      <rect x="0" y="620" width="1200" height="80" fill="#d7dfda" />
      <ArchWindow x={70} y={250} w={300} h={330} frame="#f8faf8" />
      {/* Long curtain */}
      <path d="M40 240h40v460H40z" fill={C.zellige} opacity="0.9" />
      {/* Cedar console for the TV */}
      <rect x="390" y="560" width="420" height="22" fill={C.cedar} />
      <rect x="400" y="582" width="400" height="88" fill={C.cedarDark} />
      {[410, 540, 670].map((x) => (
        <g key={x}>
          <rect x={x} y="592" width="120" height="68" fill={C.cedar} />
          <path d={`M${x + 20} 626h80M${x + 60} 602v48`} stroke={C.cedarLight} strokeWidth="4" />
        </g>
      ))}
      <rect x="420" y="670" width="14" height="30" fill={C.cedarDark} />
      <rect x="766" y="670" width="14" height="30" fill={C.cedarDark} />
      {/* Sedari: low Moroccan bench with striped cushions */}
      <rect x="0" y="600" width="330" height="100" fill={C.indigo} />
      <rect x="0" y="560" width="330" height="48" rx="10" fill={C.wool} />
      {[20, 120, 220].map((x) => <rect key={x} x={x} y="520" width="80" height="54" rx="14" fill={x === 120 ? C.brass : "#c95d3c"} opacity="0.92" />)}
      {[612, 640, 668].map((y) => <rect key={y} x="0" y={y} width="330" height="6" fill="#fff" opacity="0.25" />)}
      {/* Leather pouf */}
      <ellipse cx="900" cy="690" rx="70" ry="20" fill="#8b5a33" />
      <rect x="830" y="640" width="140" height="50" fill="#a46a3c" />
      <ellipse cx="900" cy="640" rx="70" ry="20" fill="#b97c49" />
      <Plant x={1140} y={636} s={0.9} />
      <Floor y={700} tone="#cdb79a" line="#b9a283" tile={90} />
      {/* Berber rug */}
      <path d="M300 760h600l60 120H240z" fill={C.wool} />
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${360 + i * 110} 790l40 30-40 30-40-30z`} fill="none" stroke={C.ink} strokeWidth="5" />)}
    </>
  );
}

function Chambre() {
  return (
    <>
      <rect width="1200" height="900" fill="#e9ecef" />
      {[0, 200, 400, 600, 800, 1000].map((x, i) => <rect key={x} x={x} y="0" width="200" height="700" fill={i % 2 ? "#fff" : "#d8dde6"} opacity="0.2" />)}
      {/* Arched headboard in indigo */}
      <path d="M380 560V360a220 140 0 0 1 440 0V560z" fill={C.indigo} />
      <path d="M404 560V366a196 118 0 0 1 392 0V560z" fill="none" stroke={C.brass} strokeWidth="5" />
      {/* Bed */}
      <rect x="340" y="540" width="520" height="70" rx="12" fill="#f5f3ee" />
      <rect x="420" y="500" width="150" height="56" rx="18" fill="#fff" />
      <rect x="630" y="500" width="150" height="56" rx="18" fill="#fff" />
      <rect x="340" y="586" width="520" height="114" fill={C.zellige} />
      <path d="M340 600h520" stroke={C.zelligePale} strokeWidth="6" />
      {[380, 500, 620, 740].map((x) => <path key={x} d={`M${x} 640l20 20-20 20-20-20z`} fill={C.zelligePale} opacity="0.6" />)}
      {/* Night table with lamp (right of the bed) */}
      <rect x="880" y="560" width="90" height="14" fill={C.cedar} />
      <rect x="888" y="574" width="74" height="96" fill={C.cedarDark} />
      <rect x="920" y="500" width="10" height="60" fill={C.ink} />
      <path d="M890 500h70l-14-46h-42z" fill="#f2d48a" />
      {/* Window with sheer curtain, left */}
      <rect x="40" y="170" width="200" height="300" fill={C.sky} />
      <path d="M40 160h220v26H40z" fill={C.cedar} />
      <path d="M40 186c60 40 40 200 30 320H40z" fill="#fff" opacity="0.85" />
      <path d="M240 186c-40 60-30 200-10 320h30V186z" fill="#fff" opacity="0.85" />
      <Floor y={700} tone="#cdb79a" line="#b9a283" tile={90} />
      <path d="M260 740h680l50 100H210z" fill={C.wool} />
      <path d="M300 790h600" stroke={C.brass} strokeWidth="6" strokeDasharray="30 18" />
    </>
  );
}

const ROOMS: Record<Illustration, () => React.ReactElement> = {
  "cuisine-moderne": CuisineModerne,
  "cuisine-beldi": CuisineBeldi,
  buanderie: Buanderie,
  salon: Salon,
  chambre: Chambre,
};

export function RoomIllustration({ id, className }: { id: string; className?: string }) {
  const Room = ROOMS[id as Illustration] ?? CuisineModerne;
  return (
    <svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden focusable="false">
      <Room />
    </svg>
  );
}

/** Names shown in Admin when choosing a built-in room. */
export const ILLUSTRATION_LABELS: Record<Illustration, string> = {
  "cuisine-moderne": "Cuisine moderne (façades vert foncé)",
  "cuisine-beldi": "Cuisine beldi (zellige et cèdre)",
  buanderie: "Buanderie (fenêtre en arc)",
  salon: "Salon (meuble en cèdre, sedari)",
  chambre: "Chambre (tête de lit en arc)",
};
