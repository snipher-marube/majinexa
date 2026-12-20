const rings = Array.from({ length: 40 }, (_, i) => i);
export default function Survey({ lang }: { lang: "en" | "sw" }) {
  return (
    <aside className="survey">
      <h1>
        {lang === "en"
          ? "Water infrastructure monitoring"
          : "Ufuatiliaji wa miundombinu ya maji"}
      </h1>
      <svg
        aria-hidden="true"
        viewBox="0 0 600 355"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <pattern
            id="survey-grid"
            width="60"
            height="60"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 60V0H60"
              fill="none"
              stroke="#82d9fa"
              strokeOpacity=".19"
            />
          </pattern>
        </defs>
        <rect width="600" height="355" fill="url(#survey-grid)" />
        <g fill="none" stroke="#82d9fa">
          {rings.map((i) => (
            <path
              key={i}
              opacity={i % 5 === 0 ? 0.45 : 0.22}
              d={`M-40 ${70 + i * 10} C 98 ${-25 + i * 12}, 92 ${120 + i * 8}, 198 ${113 + i * 11} S 323 ${-66 + i * 12}, 440 ${38 + i * 9} S 550 ${-18 + i * 11}, 685 ${62 + i * 7}`}
            />
          ))}
          <path
            d="M650 12C500 16 558 144 398 115S344 270 178 229S92 338 -60 335"
            strokeWidth="9"
          />
          <path
            d="M398 115 Q450 154 448 204 T337 374 M178 229 Q203 189 120 141 T-30 80"
            strokeWidth="3"
          />
          <circle
            cx="398"
            cy="115"
            r="26"
            stroke="white"
            strokeDasharray="3 4"
          />
          <circle
            cx="398"
            cy="115"
            r="12"
            fill="#102f4c"
            stroke="white"
            strokeWidth="3"
          />
          <circle cx="398" cy="115" r="4" fill="white" />
          <path
            d="M46 307h80m-80 -6v12m40 -12v12m40 -12v12"
            stroke="white"
            strokeWidth="2"
          />
        </g>
      </svg>
    </aside>
  );
}
