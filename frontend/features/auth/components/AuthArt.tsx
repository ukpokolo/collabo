/**
 * The picture beside the sign-in form: a board at work. One teammate drags a
 * card across, another leaves a comment. Decorative, so hidden from readers.
 */

function Cursor({ color, name, className }: { color: string; name: string; className: string }) {
  return (
    <g className={className}>
      <path d="M0 0 L0 20 L5.500 15 L9.500 23 L13.500 21 L9.500 13.500 L17 13.500 Z" fill={color} stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="14" y="22" width={name.length * 8 + 18} height="22" rx="11" fill={color} />
      <text x="23" y="37" fontSize="12" fontWeight="700" fill="#161A46">
        {name}
      </text>
    </g>
  );
}

function CardShape({ x, y, tag, width = 160 }: { x: number; y: number; tag: string; width?: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={width} height="78" rx="12" fill="#fff" />
      <rect x="14" y="14" width="34" height="8" rx="4" fill={tag} />
      <rect x="14" y="32" width={width - 42} height="8" rx="4" fill="#232857" />
      <rect x="14" y="46" width={width - 76} height="8" rx="4" fill="#C9CCE4" />
      <circle cx={width - 22} cy="60" r="9" fill={tag} opacity="0.85" />
    </g>
  );
}

export function AuthArt({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 560" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid meet">
      <defs>
        <pattern id="art-dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.6" fill="#fff" opacity="0.12" />
        </pattern>
      </defs>
      <rect width="600" height="560" fill="url(#art-dots)" />

      <circle cx="505" cy="92" r="58" fill="#FFB020" className="art-float" />
      <path d="M40 470 C 140 520, 250 430, 340 488 S 520 520, 570 440" fill="none" stroke="#FFB020" strokeWidth="3" opacity="0.6" className="art-flow" />

      {/* three columns */}
      {[36, 226, 416].map((x, index) => (
        <g key={x}>
          <rect x={x} y="110" width="172" height="330" rx="18" fill="#fff" opacity="0.07" />
          <circle cx={x + 22} cy="134" r="5" fill={['#9AA0D8', '#FFB020', '#35D0A0'][index]} />
          <rect x={x + 34} y="130" width="62" height="8" rx="4" fill="#fff" opacity="0.55" />
        </g>
      ))}

      <CardShape x={42} y={154} tag="#8B93F5" />
      <CardShape x={232} y={154} tag="#FFB020" />
      <CardShape x={422} y={154} tag="#35D0A0" />
      <CardShape x={422} y={244} tag="#35D0A0" />

      {/* the card being carried from To do to In progress */}
      <g transform="translate(42 244)">
        <g className="art-carried">
          <rect width="160" height="78" rx="12" fill="#fff" />
          <rect x="14" y="14" width="34" height="8" rx="4" fill="#FF5C66" />
          <rect x="14" y="32" width="112" height="8" rx="4" fill="#232857" />
          <rect x="14" y="46" width="76" height="8" rx="4" fill="#C9CCE4" />
          <circle cx="136" cy="60" r="10" fill="#E9F9F2" />
          <path d="M131 60 l4 4 7 -8" fill="none" stroke="#0E9F6E" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="art-check" />
        </g>
      </g>

      {/* like */}
      <g transform="translate(372 316)">
        <g className="art-pop">
          <circle r="19" fill="#FF5C66" />
          <path d="M0 8 C -12 0, -9 -10, -3 -8 Q 0 -7 0 -3 Q 0 -7 3 -8 C 9 -10, 12 0, 0 8 Z" fill="#fff" />
        </g>
      </g>

      {/* comment */}
      <g transform="translate(330 452)">
        <g className="art-bubble">
          <path d="M14 0 H196 A14 14 0 0 1 210 14 V44 A14 14 0 0 1 196 58 H22 L0 74 V14 A14 14 0 0 1 14 0 Z" fill="#fff" />
          <text x="18" y="25" fontSize="14" fontWeight="700" fill="#161A46">Amara</text>
          <text x="18" y="44" fontSize="13" fill="#4B5180">Nice. Shipping it today.</text>
        </g>
      </g>

      <Cursor color="#FFB020" name="Tobi" className="art-cursor-a" />
      <Cursor color="#35D0A0" name="Amara" className="art-cursor-b" />
    </svg>
  );
}
