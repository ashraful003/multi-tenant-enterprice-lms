export type IconProps = { className?: string; cutout?: string };

const DEFAULT_CUTOUT = "#fff";

export function HomeSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2.8 L 22 11.2 h -2.6 V 21 h -5.2 v -6 h -4.4 v 6 H 4.6 v -9.8 H 2 Z" />
    </svg>
  );
}

export function TasksSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="3" fill="currentColor" />
      <path d="M7.5 12.3 L 10.6 15.3 L 16.8 8.8" stroke={cutout} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BookSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M11.2 5.6 C 9 4.2 5.4 3.8 2 4.4 V 19.2 C 5.4 18.6 9 19 11.2 20.4 Z" />
      <path d="M12.8 5.6 C 15 4.2 18.6 3.8 22 4.4 V 19.2 C 18.6 18.6 15 19 12.8 20.4 Z" />
    </svg>
  );
}

export function DocumentSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 2.5 h 10 l 4.5 4.5 V 20 a 1.5 1.5 0 0 1 -1.5 1.5 H 5 A 1.5 1.5 0 0 1 3.5 20 V 4 A 1.5 1.5 0 0 1 5 2.5 Z" fill="currentColor" />
      <path d="M7.5 10.5 h 8 M7.5 14 h 8 M7.5 17.5 h 5" stroke={cutout} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function ExamSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.5" y="3.5" width="16" height="18" rx="2" fill="currentColor" />
      <path d="M6 9 h 6 M6 12.5 h 4" stroke={cutout} strokeWidth="1.7" strokeLinecap="round" />
      <path d="M20.6 5.4 L 22 6.8 L 12.6 16.2 L 10.4 16.8 L 11 14.6 Z" fill="currentColor" stroke={cutout} strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

export function TrophySolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M6 3 h 12 v 5.5 a 6 6 0 0 1 -12 0 Z" />
      <path d="M6 5 H 2.5 v 1.5 a 4 4 0 0 0 4.2 4 M18 5 h 3.5 v 1.5 a 4 4 0 0 1 -4.2 4" stroke="currentColor" strokeWidth="1.8" fill="none" />
      <path d="M10.4 14 h 3.2 v 4 h -3.2 Z" />
      <rect x="6.5" y="18" width="11" height="3" rx="1" />
    </svg>
  );
}

export function BellSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2.5 a 1.6 1.6 0 0 1 1.6 1.6 v 0.6 a 6.2 6.2 0 0 1 4.6 6 v 4.2 l 2.2 2.8 v 0.8 H 3.6 v -0.8 l 2.2 -2.8 v -4.2 a 6.2 6.2 0 0 1 4.6 -6 v -0.6 A 1.6 1.6 0 0 1 12 2.5 Z" />
      <path d="M9.4 19.8 h 5.2 a 2.6 2.6 0 0 1 -5.2 0 Z" />
    </svg>
  );
}

export function EnvelopeSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="currentColor" />
      <path d="M3.5 7 L 12 13 L 20.5 7" stroke={cutout} strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function UserCircleSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <circle cx="12" cy="9.5" r="3.4" fill={cutout} />
      <path d="M5.8 18.4 C 7 15.6 9.2 14.4 12 14.4 C 14.8 14.4 17 15.6 18.2 18.4 A 8.4 8.4 0 0 1 5.8 18.4 Z" fill={cutout} />
    </svg>
  );
}

export function GearSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <g fill="currentColor">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
          <rect key={angle} x="10.2" y="1.6" width="3.6" height="5" rx="1" transform={`rotate(${angle} 12 12)`} />
        ))}
        <circle cx="12" cy="12" r="7.2" />
      </g>
      <circle cx="12" cy="12" r="2.8" fill={cutout} />
    </svg>
  );
}

export function QuestionSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="currentColor" />
      <path d="M9.3 9.4 a 2.8 2.8 0 1 1 3.9 2.6 c -0.8 0.4 -1.2 0.9 -1.2 1.8 v 0.6" stroke={cutout} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="12" cy="17.4" r="1.25" fill={cutout} />
    </svg>
  );
}

export function PhoneSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M6.6 2.8 l 2.6 -0.3 l 2 4.8 l -2.1 1.6 a 12 12 0 0 0 5.9 5.9 l 1.6 -2.1 l 4.8 2 l -0.3 2.6 A 2.8 2.8 0 0 1 18.3 20 C 10.3 19.6 4.4 13.7 4 5.7 A 2.8 2.8 0 0 1 6.6 2.8 Z" />
    </svg>
  );
}

export function PinSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 a 7.5 7.5 0 0 1 7.5 7.5 C 19.5 15 12 22 12 22 S 4.5 15 4.5 9.5 A 7.5 7.5 0 0 1 12 2 Z" fill="currentColor" />
      <circle cx="12" cy="9.5" r="2.8" fill={cutout} />
    </svg>
  );
}

export function CalendarSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="3" y="4.5" width="18" height="17" rx="2.5" fill="currentColor" />
      <rect x="6.8" y="2.5" width="2.2" height="4.5" rx="1" fill="currentColor" />
      <rect x="15" y="2.5" width="2.2" height="4.5" rx="1" fill="currentColor" />
      <rect x="4.6" y="9" width="14.8" height="10.8" rx="1" fill={cutout} />
      <g fill="currentColor">
        {[7, 11, 15].flatMap((x) => [11.2, 15].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="2.2" height="2.2" rx="0.5" />))}
      </g>
    </svg>
  );
}

export function PencilSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M16.6 2.9 a 1.8 1.8 0 0 1 2.5 0 l 2 2 a 1.8 1.8 0 0 1 0 2.5 L 9 19.5 L 3 21 l 1.5 -6 Z" />
    </svg>
  );
}

export function CameraSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M8.5 4 h 7 l 1.6 2.4 H 20 a 2 2 0 0 1 2 2 V 18 a 2 2 0 0 1 -2 2 H 4 a 2 2 0 0 1 -2 -2 V 8.4 a 2 2 0 0 1 2 -2 h 2.9 Z" fill="currentColor" />
      <circle cx="12" cy="13" r="4" fill="none" stroke={cutout} strokeWidth="2" />
    </svg>
  );
}

export function GraduationCapSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 3.5 L 23 9 L 12 14.5 L 1 9 Z" />
      <path d="M5.5 11.8 V 16 c 1.8 1.8 4 2.7 6.5 2.7 s 4.7 -0.9 6.5 -2.7 v -4.2 L 12 15 Z" />
      <path d="M21 10 v 5.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function BarsSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <rect x="3.5" y="12.5" width="4.4" height="8.5" rx="1" />
      <rect x="9.8" y="7.5" width="4.4" height="13.5" rx="1" />
      <rect x="16.1" y="3" width="4.4" height="18" rx="1" />
    </svg>
  );
}

export function LockSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M7.5 10 V 7.5 a 4.5 4.5 0 0 1 9 0 V 10" stroke="currentColor" strokeWidth="2.4" fill="none" />
      <rect x="4.5" y="10" width="15" height="12" rx="2.5" fill="currentColor" />
      <circle cx="12" cy="15.2" r="1.7" fill={cutout} />
    </svg>
  );
}

export function ExternalLinkSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13.5 3.5 h 7 v 7 M20.5 3.5 L 11 13" />
      <path d="M18 14 v 5 a 1.5 1.5 0 0 1 -1.5 1.5 h -11 A 1.5 1.5 0 0 1 4 19 V 8 a 1.5 1.5 0 0 1 1.5 -1.5 h 5" />
    </svg>
  );
}

export function PersonSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M3.5 21 C 3.5 15.8 7.3 13 12 13 C 16.7 13 20.5 15.8 20.5 21 Z" />
    </svg>
  );
}

export function DatabaseSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4 5.5 C 4 3.6 7.6 2.5 12 2.5 S 20 3.6 20 5.5 V 18.5 C 20 20.4 16.4 21.5 12 21.5 S 4 20.4 4 18.5 Z" fill="currentColor" />
      <path d="M4 5.8 C 4 7.7 7.6 8.8 12 8.8 S 20 7.7 20 5.8 M4 10.8 C 4 12.7 7.6 13.8 12 13.8 S 20 12.7 20 10.8 M4 15.8 C 4 17.7 7.6 18.8 12 18.8 S 20 17.7 20 15.8" stroke={cutout} strokeWidth="1.6" fill="none" />
    </svg>
  );
}

export function ShieldSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2 L 20 5 V 11 C 20 16.5 16.6 20.6 12 22 C 7.4 20.6 4 16.5 4 11 V 5 Z" fill="currentColor" />
      <path d="M12 5.6 L 16.8 7.4 V 11.2 C 16.8 14.6 14.8 17.2 12 18.2 Z" fill={cutout} opacity="0.9" />
    </svg>
  );
}

export function BulbSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M12 2.5 a 7 7 0 0 1 4.2 12.6 c -0.7 0.6 -1.1 1.3 -1.1 2.1 V 18 H 8.9 v -0.8 c 0 -0.8 -0.4 -1.5 -1.1 -2.1 A 7 7 0 0 1 12 2.5 Z" fill="currentColor" />
      <rect x="9" y="19" width="6" height="1.8" rx="0.9" fill="currentColor" />
      <rect x="10" y="21.4" width="4" height="1.4" rx="0.7" fill="currentColor" />
      <path d="M12 9 v 5" stroke={cutout} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SaveSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M4.5 3 h 12 l 4 4 V 19.5 a 1.5 1.5 0 0 1 -1.5 1.5 H 4.5 A 1.5 1.5 0 0 1 3 19.5 V 4.5 A 1.5 1.5 0 0 1 4.5 3 Z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <rect x="7" y="3.5" width="8" height="5" rx="0.6" fill="currentColor" />
      <rect x="6.5" y="12.5" width="11" height="7.5" rx="1" fill="currentColor" />
      <path d="M9 15.5 h 6" stroke={cutout} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function DownloadSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3.5 v 11 M7.5 10.5 L 12 15 L 16.5 10.5" />
      <path d="M4 16.5 V 19 a 1.5 1.5 0 0 0 1.5 1.5 h 13 A 1.5 1.5 0 0 0 20 19 v -2.5" />
    </svg>
  );
}

export function CheckCircleSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="10.5" fill="currentColor" />
      <path d="M7 12.4 L 10.4 15.6 L 17 8.8" stroke={cutout} strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function MegaphoneSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M18.5 3.5 a 1 1 0 0 1 1.5 0.9 v 13.2 a 1 1 0 0 1 -1.5 0.9 L 12.4 15 H 7 a 3 3 0 0 1 -3 -3 v -1 a 3 3 0 0 1 3 -3 h 5.4 Z" />
      <path d="M7.4 15.8 h 3.4 l 1.2 4.4 a 1.1 1.1 0 0 1 -1.1 1.3 h -1 a 1.2 1.2 0 0 1 -1.2 -0.9 Z" />
      <rect x="21" y="9.5" width="1.8" height="4" rx="0.9" />
    </svg>
  );
}

export function ChatSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M5 3.5 h 14 a 2.5 2.5 0 0 1 2.5 2.5 v 9 a 2.5 2.5 0 0 1 -2.5 2.5 H 10 l -4.6 3.6 a 0.6 0.6 0 0 1 -1 -0.5 V 17.5 A 2.5 2.5 0 0 1 2.5 15 V 6 A 2.5 2.5 0 0 1 5 3.5 Z" fill="currentColor" />
      <path d="M7 8.5 h 10 M7 12.5 h 7" stroke={cutout} strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function FunnelSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M3 4 h 18 a 1 1 0 0 1 0.8 1.6 L 14.5 13.5 V 20 a 1 1 0 0 1 -1.5 0.9 l -2.5 -1.5 A 1 1 0 0 1 10 18.5 v -5 L 2.2 5.6 A 1 1 0 0 1 3 4 Z" />
    </svg>
  );
}

export function ListSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      {[5, 12, 19].map((y) => (
        <g key={y}>
          <rect x="2.5" y={y - 1.4} width="2.8" height="2.8" rx="0.8" />
          <rect x="7.5" y={y - 1.2} width="14" height="2.4" rx="1.2" />
        </g>
      ))}
    </svg>
  );
}

export function BoltSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M13.5 2 L 5 13.5 H 11 L 10 22 L 19 10 H 13 Z" />
    </svg>
  );
}

export function ArchiveSolid({ className, cutout = DEFAULT_CUTOUT }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="2.5" y="3.5" width="19" height="5" rx="1.2" fill="currentColor" />
      <path d="M4 9.5 h 16 V 19 a 1.5 1.5 0 0 1 -1.5 1.5 h -13 A 1.5 1.5 0 0 1 4 19 Z" fill="currentColor" />
      <rect x="9" y="12" width="6" height="2" rx="1" fill={cutout} />
    </svg>
  );
}

export function CheckSolid({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.5 12.5 L 9.5 17.5 L 19.5 6.5" />
    </svg>
  );
}

export function KebabIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <circle cx="12" cy="5" r="2" />
      <circle cx="12" cy="12" r="2" />
      <circle cx="12" cy="19" r="2" />
    </svg>
  );
}

export const learnerNavIcons: Record<string, (props: IconProps) => JSX.Element> = {
  "/learn": HomeSolid,
  "/learn/tasks": TasksSolid,
  "/learn/courses": BookSolid,
  "/learn/assignments": DocumentSolid,
  "/learn/exams": ExamSolid,
  "/learn/certificates": TrophySolid,
  "/notifications": BellSolid,
  "/learn/messages": EnvelopeSolid,
  "/profile": UserCircleSolid,
  "/account-settings": GearSolid,
  "/help": QuestionSolid,
  "/studio": HomeSolid,
  "/studio/courses": BookSolid,
  "/studio/question-banks": DocumentSolid,
  "/studio/grading": TasksSolid,
  "/studio/cohorts": UserCircleSolid,
  "/studio/live-classes": CalendarSolid,
  "/studio/messages": EnvelopeSolid,
};
