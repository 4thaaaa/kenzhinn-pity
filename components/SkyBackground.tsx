const SPARKLES = [
  { top: "8%", left: "12%", size: 16, delay: "0s", color: "text-amber-500" },
  { top: "16%", left: "84%", size: 11, delay: "-2s", color: "text-indigo-400" },
  { top: "38%", left: "5%", size: 10, delay: "-4s", color: "text-indigo-400" },
  { top: "58%", left: "92%", size: 16, delay: "-1s", color: "text-amber-500" },
  { top: "80%", left: "18%", size: 13, delay: "-3s", color: "text-amber-500" },
  { top: "92%", left: "72%", size: 10, delay: "-5s", color: "text-indigo-400" },
];

export default function SkyBackground() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-gradient-to-b from-[#eef0ff] via-[#f5f3ff] to-[#fff7ec]"
    >
      {/* cahaya lembut di sudut */}
      <div className="absolute -left-40 -top-40 size-[40rem] rounded-full bg-indigo-400/25 blur-3xl" />
      <div className="absolute -right-40 top-24 size-[34rem] rounded-full bg-pink-300/20 blur-3xl" />
      <div className="absolute -bottom-48 right-0 size-[38rem] rounded-full bg-amber-300/25 blur-3xl" />

      {/* titik bintang */}
      <svg className="absolute inset-0 size-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="sky-stars" width="520" height="520" patternUnits="userSpaceOnUse">
            <g fill="#6366f1" fillOpacity="0.35">
              <circle cx="40" cy="60" r="1.5" />
              <circle cx="190" cy="30" r="1" />
              <circle cx="330" cy="110" r="1.6" />
              <circle cx="470" cy="50" r="1" />
              <circle cx="90" cy="230" r="1.2" />
              <circle cx="260" cy="270" r="1.5" />
              <circle cx="410" cy="300" r="1" />
              <circle cx="150" cy="410" r="1.6" />
              <circle cx="340" cy="450" r="1.1" />
              <circle cx="30" cy="470" r="1" />
              <circle cx="480" cy="190" r="1.3" />
              <circle cx="220" cy="160" r="1" />
            </g>
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#sky-stars)" />
      </svg>

      {/* kilau yang berkedip */}
      {SPARKLES.map((s, i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={`twinkle absolute ${s.color}`}
          style={{
            top: s.top,
            left: s.left,
            width: s.size,
            height: s.size,
            animationDelay: s.delay,
          }}
        >
          <path d="M12 0l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
        </svg>
      ))}
    </div>
  );
}