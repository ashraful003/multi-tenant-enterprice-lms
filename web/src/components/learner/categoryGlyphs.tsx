/** Small filled category icons for the learner course screens (Categories card). */
const W = "#fff";

function Tile({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <rect x="1" y="1" width="18" height="18" rx="4" fill={color} />
      {children}
    </svg>
  );
}

const glyphs: Record<string, React.ReactNode> = {
  "All Categories": (
    <Tile color="#1a5cff">
      <path d="M5.5 6.5 10 4l4.5 2.5L10 9z" fill={W} />
      <path d="m5.5 9.5 4.5 2.5 4.5-2.5M5.5 12.5 10 15l4.5-2.5" stroke={W} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Tile>
  ),
  Programming: (
    <Tile color="#3b5bdb">
      <rect x="5" y="5" width="10" height="10" rx="1.5" fill="none" stroke={W} strokeWidth="1.4" />
      <path d="m8.3 8.3-1.7 1.7 1.7 1.7M11.7 8.3l1.7 1.7-1.7 1.7" stroke={W} strokeWidth="1.3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Tile>
  ),
  "Web Development": (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <path d="M3 2h14l-1.3 14.2L10 18.5l-5.7-2.3z" fill="#f05a28" />
      <path d="M10 3.4v13.7l4.5-1.8 1.1-11.9z" fill="#f7743f" />
      <path d="M6.6 6h6.8l-.2 1.6H8.4l.2 1.8h4.4l-.4 4.3-2.6.9-2.6-.9-.2-2h1.5l.1 1 1.2.4 1.2-.4.1-1.7H7.1z" fill={W} />
    </svg>
  ),
  Database: (
    <Tile color="#f5a524">
      <path d="M5.5 6.5h9M5.5 10h9M5.5 13.5h9" stroke={W} strokeWidth="1.6" strokeLinecap="round" />
    </Tile>
  ),
  "Artificial Intelligence": (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <path d="M2 5.5A1.5 1.5 0 0 1 3.5 4h4l1.5 1.8h7.5A1.5 1.5 0 0 1 18 7.3v8.2a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 2 15.5z" fill="#f5a524" />
      <path d="M6 14v-2.5M9 14V9.5M12 14v-3.5M15 14V8.5" stroke={W} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ),
  Design: (
    <Tile color="#ec4899">
      <rect x="5" y="5" width="4" height="4" rx="1" fill={W} />
      <rect x="11" y="5" width="4" height="4" rx="1" fill={W} opacity=".75" />
      <rect x="5" y="11" width="4" height="4" rx="1" fill={W} opacity=".75" />
      <circle cx="13" cy="13" r="2.1" fill={W} />
    </Tile>
  ),
  "Software Engineering": (
    <svg viewBox="0 0 20 20" className="h-[18px] w-[18px] flex-none" aria-hidden="true">
      <path d="M10 1.5 17.5 5.8v8.4L10 18.5l-7.5-4.3V5.8z" fill="#5b4be6" />
      <circle cx="10" cy="10" r="3.4" fill="none" stroke={W} strokeWidth="1.5" />
      <circle cx="10" cy="10" r="1.2" fill={W} />
    </svg>
  ),
  Others: (
    <Tile color="#16a34a">
      <rect x="5" y="5" width="4" height="4" rx=".8" fill={W} />
      <rect x="11" y="5" width="4" height="4" rx=".8" fill={W} />
      <rect x="5" y="11" width="4" height="4" rx=".8" fill={W} />
      <rect x="11" y="11" width="4" height="4" rx=".8" fill={W} />
    </Tile>
  ),
};

export function CategoryGlyph({ category }: { category: string }) {
  return <>{glyphs[category] ?? glyphs.Others}</>;
}
