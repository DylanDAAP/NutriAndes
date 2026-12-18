export function Mark() {
  return (
    <svg width="60" height="54" viewBox="0 0 64 54" aria-hidden>
      <circle cx="41" cy="14" r="11" fill="#f9b634" />
      <path
        fill="#115d48"
        d="M0 34 23 4l15 19 8-8 18 21Q35 29 31 51Q23 34 0 34"
      />
      <path fill="white" d="m14 22 9-12 9 12-7-4-3 4-3-3z" />
      <path
        fill="#7caa42"
        d="M3 38Q28 35 29 53Q10 52 3 38M35 53Q37 34 62 40Q54 52 35 53"
      />
    </svg>
  );
}
export function Andes() {
  return (
    <svg
      aria-hidden
      className="andes"
      viewBox="0 0 660 270"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="fade">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".36" stopColor="white" />
        </linearGradient>
        <mask id="f">
          <rect fill="url(#fade)" width="660" height="270" />
        </mask>
        <linearGradient id="sun" x2="0" y2="1">
          <stop stopColor="#ffbf45" />
          <stop offset="1" stopColor="#ffe896" />
        </linearGradient>
        <pattern id="maiz" width="14" height="14" patternUnits="userSpaceOnUse">
          <rect width="14" height="14" fill="#d7881a" />
          <rect width="13" height="13" rx="5" fill="#ffcc47" />
          <rect x="2" y="2" width="9" height="6" rx="3" fill="#ffe688" />
        </pattern>
        <pattern
          id="weave"
          width="32"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <rect width="32" height="16" fill="#a74c24" />
          <path
            stroke="#efad58"
            strokeWidth="6"
            strokeDasharray="14 2"
            d="M0 4H32M-8 12H32"
          />
        </pattern>
        <filter id="grain">
          <feTurbulence
            baseFrequency=".55"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      <g mask="url(#f)">
        <circle cx="449" cy="90" r="65" fill="url(#sun)" />
        <path
          fill="#fffdf2"
          d="M122 75q12-16 37-14 29-45 65 0 39-5 49 14M468 60q12-16 35-13 23-40 53-5 36-6 49 18"
        />
        <path
          fill="#abc9b7"
          d="M0 165 169 91l75 28L380 80l84 24 106-37 90 26v144H0"
        />
        <path
          fill="#699f92"
          d="M78 180Q236 110 298 55l23-13 38 4 84 55 154 70Z"
        />
        <path fill="#448479" d="m327 49 22 36-31-9 18 15-70 61 182-38z" />
        <path
          fill="#fffdf1"
          d="m242 95 56-40 23-13 38 4 66 44-49-16 12 18-46-23 4 12-25-17-35 32 12-23z"
        />
        <path fill="#84ad60" d="M0 116Q142 108 327 174Q536 159 660 76V270H0" />
        <path fill="#437f52" d="M660 99Q425 111 283 204L0 145V270H660" />
        <path fill="#c0cd58" d="M0 222Q261 106 660 195V270H0" />
        <path
          fill="#669640"
          d="M0 229Q245 121 515 191Q288 148 0 260M48 270Q311 137 544 213Q310 160 127 270M160 270Q327 167 542 220Q348 193 233 270"
        />
        <path fill="#ffde82" d="M55 270Q249 163 350 176Q222 179 122 270" />
        {[183, 207, 320, 343, 614, 645].map((x, i) => (
          <g
            key={x}
            transform={"translate(" + x + " " + (i > 3 ? 119 : 169) + ")"}
          >
            <rect x="-2" y="-36" width="4" height="42" fill="#714426" />
            <ellipse
              cy={-30 - i * 2}
              rx={8 + i}
              ry={22 + i * 3}
              fill={i % 2 ? "#245c44" : "#38805b"}
            />
          </g>
        ))}
        {[229, 274].map((x, i) => (
          <g key={x} transform={"translate(" + x + " " + (i ? 137 : 145) + ")"}>
            <path fill="#fff3cb" d="M0 9 12 0h28v23H0" />
            <path fill="#e8b572" d="M22 9H40V23H22" />
            <path fill="#ae492a" d="M-4 10 9-3h27l10 13H20L9 2 2 10" />
            <path stroke="#584638" strokeWidth="6" d="M11 23V13M31 13v6" />
          </g>
        ))}
        <path fill="#296a46" d="M162 270Q324 205 447 205Q602 178 660 127V270" />
        <g stroke="#386553" fill="none" strokeWidth="2.6" strokeLinecap="round">
          <path d="M155 92q9-2 14 5 2-8 13-9M209 32q10 0 14 7 4-9 14-9M188 52q6 0 10 5 2-6 11-6" />
        </g>
      </g>
      <ellipse
        cx="474"
        cy="250"
        rx="180"
        ry="16"
        fill="#193b30"
        opacity=".38"
      />
      <g transform="translate(470 173)">
        {[-70, -39, -11, 18, 49, 72].map((v, i) => (
          <g key={v} transform={"rotate(" + v + ")"}>
            <path
              fill={["#55952e", "#367243", "#7cb536"][i % 3]}
              d="M0 8Q-50-50-16-66Q-32-99 1-108Q37-100 22-70Q53-48 0 8"
            />
            <path
              stroke="#adc753"
              strokeWidth="4"
              fill="none"
              d="M0 4V-90M0-35l17-20M0-61l-14-16"
            />
          </g>
        ))}
        <g transform="translate(-27 -6) rotate(-41)">
          <rect
            x="-28"
            y="-119"
            width="55"
            height="132"
            rx="27"
            fill="url(#maiz)"
          />
          <path
            fill="#9bb939"
            d="M0 20Q-54 8-40-91Q-34-49 0-23L35-66Q32 0 0 20"
          />
        </g>
        <g transform="translate(45 0) rotate(28)">
          <path
            fill="#225239"
            d="M-47-38Q-34-120 0-119Q33-119 48-38Q59 20 0 23Q-59 20-47-38"
          />
          <path
            fill="#b5cf50"
            d="M-42-36Q-27-113 0-113Q27-113 42-36Q51 15 0 18Q-50 15-42-36"
          />
          <ellipse cy="-38" rx="34" ry="47" fill="#ffea91" />
          <circle cy="-28" r="26" fill="#90401f" />
          <ellipse cx="-8" cy="-37" rx="11" ry="8" fill="#bd6733" />
        </g>
        {[-88, -27, 113].map((x, i) => (
          <g
            key={x}
            transform={"translate(" + x + " " + (i === 1 ? -15 : -7) + ")"}
          >
            <circle r="34" fill="#c7361b" />
            <circle cx="-5" cy="-6" r="29" fill="#f25729" />
            <ellipse cx="-15" cy="-16" rx="8" ry="5" fill="#ff9061" />
            <path
              fill="#246532"
              d="M0-28l-21-6 14-3-2-14 10 12 20-2-14 9 11 8-15-3-9 8z"
            />
          </g>
        ))}
        <path
          fill="url(#weave)"
          stroke="#8e411c"
          strokeWidth="4"
          d="M-143 0Q-130 89-18 79H45Q130 77 145 0Z"
        />
        <rect x="-152" y="-4" width="307" height="17" rx="9" fill="#9d461d" />
        <path
          d="M-147 3H147"
          stroke="#f5ad4c"
          strokeWidth="10"
          strokeDasharray="10 2"
        />
        <path d="M-124 32H124L111 50H-110Z" fill="#9d361b" />
        <path
          d="M-113 36l14 11 14-11 14 11 14-11 14 11 14-11 14 11 14-11 14 11 14-11 14 11 14-11 14 11 14-11 14 11 14-11"
          stroke="#ffdd88"
          strokeWidth="4"
          fill="none"
        />
      </g>
      <rect
        width="660"
        height="270"
        filter="url(#grain)"
        opacity=".08"
        mask="url(#f)"
      />
    </svg>
  );
}
