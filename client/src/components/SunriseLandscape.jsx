// Calm layered vector landscape (sun, rolling teal hills, pines, winding river)
// Scales sharply on desktop and mobile with zero external asset loading.
function SunriseLandscape({ variant = 'banner', className = '' }) {
  const isAuth = variant === 'auth';

  return (
    <svg
      viewBox={isAuth ? '0 0 420 260' : '0 0 560 220'}
      preserveAspectRatio={isAuth ? 'xMidYMax slice' : 'xMaxYMax slice'}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e6f9f4" />
          <stop offset="55%" stopColor="#c4efe4" />
          <stop offset="100%" stopColor="#9ce0d2" />
        </linearGradient>
        <radialGradient id={`sunHalo-${variant}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde6a8" stopOpacity="0.95" />
          <stop offset="55%" stopColor="#fceabb" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#e8f9f3" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`sun-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fcd078" />
          <stop offset="100%" stopColor="#f7b96b" />
        </linearGradient>
        <linearGradient id={`river-${variant}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ebf9f4" />
          <stop offset="100%" stopColor="#c8efe6" />
        </linearGradient>
      </defs>

      {isAuth ? (
        <>
          <rect width="420" height="260" fill="transparent" />
          {/* Sun halo & sun */}
          <circle cx="290" cy="112" r="95" fill={`url(#sunHalo-${variant})`} />
          <circle cx="290" cy="112" r="46" fill={`url(#sun-${variant})`} />

          {/* Soft clouds */}
          <g fill="#f0fcf8" fillOpacity="0.88">
            <rect x="65" y="102" width="74" height="16" rx="8" />
            <circle cx="88" cy="100" r="14" />
            <circle cx="110" cy="96" r="18" />
            <rect x="295" y="80" width="90" height="16" rx="8" />
            <circle cx="322" cy="78" r="14" />
            <circle cx="348" cy="74" r="16" />
          </g>

          {/* Subtle birds */}
          <g stroke="#2a6a60" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity="0.55">
            <path d="M188 76 Q193 70 198 76 Q203 70 208 76" />
            <path d="M210 92 Q214 88 218 92 Q222 88 226 92" />
            <path d="M174 96 Q178 92 182 96 Q186 92 190 96" />
          </g>

          {/* Distant rolling hills */}
          <path d="M0 156 Q95 112 205 148 T420 132 L420 260 L0 260 Z" fill="#8fd2c4" opacity="0.6" />
          <path d="M0 176 Q115 130 230 162 T420 138 L420 260 L0 260 Z" fill="#46a392" opacity="0.8" />
          <path d="M0 198 Q125 146 250 184 T420 152 L420 260 L0 260 Z" fill="#187e6d" />

          {/* Winding sunlit river */}
          <path
            d="M212 162 Q232 178 190 198 T152 260 L96 260 Q144 218 176 196 T204 162 Z"
            fill={`url(#river-${variant})`}
          />

          {/* Foreground dark pine slope right */}
          <path d="M235 260 Q315 190 420 166 L420 260 Z" fill="#0d5c4e" />
          <g fill="#08453a">
            <polygon points="318,225 328,184 338,225" />
            <polygon points="342,216 355,156 368,216" />
            <polygon points="368,208 383,142 398,208" />
            <polygon points="392,202 406,154 420,202" />
            <polygon points="292,240 301,208 310,240" />
          </g>
          {/* Left subtle slope */}
          <path d="M0 228 Q70 202 128 238 L108 260 L0 260 Z" fill="#2a8f7d" opacity="0.7" />
        </>
      ) : (
        <>
          <rect width="560" height="220" fill={`url(#sky-${variant})`} />
          {/* Soft fade on the left so reading text stays crisp */}
          <circle cx="408" cy="78" r="90" fill={`url(#sunHalo-${variant})`} />
          <circle cx="408" cy="78" r="44" fill={`url(#sun-${variant})`} />

          {/* Clouds */}
          <g fill="#f2fcf9" fillOpacity="0.88">
            <rect x="265" y="64" width="66" height="14" rx="7" />
            <circle cx="288" cy="61" r="12" />
            <circle cx="308" cy="59" r="15" />
            <rect x="442" y="54" width="84" height="15" rx="7.5" />
            <circle cx="468" cy="52" r="13" />
            <circle cx="494" cy="48" r="16" />
          </g>

          {/* Subtle birds */}
          <g stroke="#2a6a60" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.5">
            <path d="M294 34 Q299 28 304 34 Q309 28 314 34" />
            <path d="M316 48 Q320 44 324 48 Q328 44 332 48" />
            <path d="M278 52 Q282 48 286 52 Q290 48 294 52" />
          </g>

          {/* Distant rolling hills */}
          <path d="M120 220 Q235 120 355 138 T560 105 L560 220 Z" fill="#8fd2c4" opacity="0.55" />
          <path d="M180 220 Q290 128 405 148 T560 112 L560 220 Z" fill="#46a392" opacity="0.78" />
          <path d="M220 220 Q335 140 435 156 T560 122 L560 220 Z" fill="#187e6d" />

          {/* Winding river */}
          <path
            d="M362 138 Q386 156 346 176 T292 220 L238 220 Q298 186 326 170 T356 138 Z"
            fill={`url(#river-${variant})`}
          />

          {/* Foreground dark pine slope right */}
          <path d="M370 220 Q445 150 560 128 L560 220 Z" fill="#0d5c4e" />
          <g fill="#074439">
            <polygon points="444,200 454,158 464,200" />
            <polygon points="468,192 481,132 494,192" />
            <polygon points="494,186 508,118 522,186" />
            <polygon points="518,184 532,126 546,184" />
            <polygon points="418,210 427,178 436,210" />
          </g>
        </>
      )}
    </svg>
  );
}

export default SunriseLandscape;
