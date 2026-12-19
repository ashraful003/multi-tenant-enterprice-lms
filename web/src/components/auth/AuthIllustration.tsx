interface AuthIllustrationProps {
  className?: string;
}

const SKIN = "#f7b692";
const SKIN_SHADE = "#ec9d78";
const NAVY = "#0d1b52";
const SWEATER = "#2f6df0";
const SWEATER_SHADE = "#2459d8";
const BLUSH = "#f59f8b";

const plantLeaves = [
  { x: 484, y: 196, angle: -58, fill: "#1f9d55" },
  { x: 570, y: 196, angle: 58, fill: "#22a95d" },
  { x: 500, y: 150, angle: -26, fill: "#26b566" },
  { x: 554, y: 150, angle: 26, fill: "#1c8f4e" },
  { x: 527, y: 124, angle: 0, fill: "#22a95d" },
];

const books: [number, number, number, string][] = [
  [42, 257, 98, "#2f6df0"],
  [44, 242, 94, "#4c9af5"],
  [58, 226, 78, "#1d3fbf"],
];

export function AuthIllustration({ className }: AuthIllustrationProps) {
  return (
    <svg viewBox="0 0 600 290" className={className} style={{ overflow: "visible" }} role="img" aria-label="Learner studying on a laptop">
      <defs>
        <linearGradient id="auth-floor" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="0.12" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="0.88" stopColor="#ffffff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      <path d="M-90 290 L -90 88 C 0 66, 120 88, 190 162 C 214 190, 232 232, 250 276 L -90 276 Z" fill="#dce7f8" />
      <path d="M112 276 C 140 164, 202 70, 282 68 C 352 66, 386 124, 404 176 L 404 276 Z" fill="#e6eefb" />
      <rect x="-90" y="276" width="690" height="18" fill="url(#auth-floor)" />

      {books.map(([x, y, w, color]) => (
        <g key={y}>
          <rect x={x} y={y} width={w} height="15" rx="3" fill={color} />
          <rect x={x + w - 22} y={y + 3} width="20" height="9" rx="1.5" fill="#f5f8ff" />
          <path d={`M${x + w - 20} ${y + 6} h 16 M${x + w - 20} ${y + 9} h 16`} stroke="#c9d5ee" strokeWidth="0.9" />
        </g>
      ))}

      <TypingLearner />

      <path d="M300 268 L 330 176 L 462 176 L 448 268 Z" fill="#2b3456" />
      <path d="M300 268 L 330 176 L 337 176 L 307 268 Z" fill="#3b4776" />
      <circle cx="386" cy="222" r="10.5" fill="#dfe5ef" />

      {(
        <g>
          <path d="M254 252 C 262 246, 280 246, 290 252 C 296 256, 292 263, 284 263 L 260 263 C 250 263, 248 256, 254 252 Z" fill={SKIN} />
          <path d="M268 256 h 14 M270 259.5 h 12" stroke={SKIN_SHADE} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M288 258 C 294 254, 304 255, 308 260 C 310 264, 304 266, 298 266 L 290 266 C 284 265, 284 261, 288 258 Z" fill={SKIN} />
        </g>
      )}

      <rect x="238" y="266" width="222" height="5" rx="2.5" fill="#1b2548" />
      <rect x="34" y="271" width="432" height="4.5" rx="2.2" fill={NAVY} />

      <g>
        <path d="M500 288 L 492 248 L 562 248 L 554 288 Z" fill="#6d9cf0" />
        <rect x="486" y="240" width="82" height="12" rx="4" fill="#8bb0f5" />
        <path d="M527 240 L 492 206 M 527 240 L 562 206 M 527 240 L 506 164 M 527 240 L 548 164 M 527 240 L 527 150" stroke="#136b39" strokeWidth="2" strokeLinecap="round" />
        {plantLeaves.map((leaf) => (
          <g key={`${leaf.x}-${leaf.y}`} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}>
            <path d="M0 30 C -20 14, -20 -16, 0 -34 C 20 -16, 20 14, 0 30 Z" fill={leaf.fill} />
            <path d="M0 28 L 0 -30" stroke="#0f5a30" strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
          </g>
        ))}
      </g>
    </svg>
  );
}

function TypingLearner() {
  return (
    <g>
      <path d="M150 276 C 150 214, 170 174, 214 160 C 240 152, 262 149, 286 151 C 316 155, 336 176, 342 212 L 342 276 Z" fill={SWEATER} />
      <path d="M214 172 C 198 202, 194 232, 202 262" stroke={SWEATER_SHADE} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M204 206 C 214 238, 236 252, 262 256" stroke={SWEATER} strokeWidth="26" strokeLinecap="round" fill="none" />
      <path d="M198 214 C 208 240, 228 254, 252 260" stroke={SWEATER_SHADE} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />

      <path d="M270 128 h 24 l 2 30 c -8 6 -22 6 -28 0 Z" fill={SKIN_SHADE} />

      <path d="M252 100 C 252 70, 272 55, 295 55 C 320 55, 334 76, 334 101 C 334 126, 318 143, 297 143 C 275 143, 255 128, 252 100 Z" fill={SKIN} />
      <ellipse cx="260" cy="106" rx="8" ry="11" fill={SKIN_SHADE} />
      <path d="M258 102 q 4 3 1 8" stroke="#d98663" strokeWidth="1.6" fill="none" strokeLinecap="round" />

      <g fill={NAVY}>
        <path d="M246 104 C 240 82, 250 62, 272 52 C 296 44, 328 50, 338 72 C 340 80, 336 84, 328 84 C 316 76, 300 74, 286 80 C 276 84, 270 92, 268 104 C 262 94, 254 96, 250 108 Z" />
        <circle cx="258" cy="68" r="13" />
        <circle cx="276" cy="55" r="13" />
        <circle cx="297" cy="50" r="13" />
        <circle cx="318" cy="54" r="12" />
        <circle cx="333" cy="66" r="10" />
        <circle cx="248" cy="86" r="11" />
        <circle cx="252" cy="101" r="7.5" />
      </g>

      <path d="M283 88 q 6 -4 13 -1" stroke={NAVY} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M309 86 q 6 -3 12 1" stroke={NAVY} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <circle cx="290" cy="99" r="3.8" fill={NAVY} />
      <circle cx="314" cy="99" r="3.8" fill={NAVY} />
      <path d="M306 102 q -4 9 3 10" stroke={SKIN_SHADE} strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M291 120 Q 303 129 318 118" stroke={NAVY} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <ellipse cx="283" cy="113" rx="6" ry="3.4" fill={BLUSH} opacity="0.45" />
      <ellipse cx="324" cy="111" rx="5" ry="3.2" fill={BLUSH} opacity="0.45" />
    </g>
  );
}
