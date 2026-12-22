/** Landing page illustrations. Strokes marked `draw` sketch themselves in on scroll. */

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` });
const INK = '#161A46';
const BLUE = '#3D47D9';
const GOLD = '#FFB020';
const MINT = '#35D0A0';
const CORAL = '#FA5A63';

/** One change travelling from a laptop, through the server, to two other screens. */
export function SyncArt() {
  const paths = {
    in: 'M208 150 C 270 150, 300 210, 366 210',
    top: 'M454 190 C 520 170, 520 96, 588 96',
    bottom: 'M454 230 C 520 250, 520 318, 588 318',
  };

  return (
    <svg viewBox="0 0 760 420" className="w-full" role="img" aria-label="A card moved on one screen travels through the server and appears on two others">
      {Object.values(paths).map((d) => (
        <path key={d} d={d} fill="none" stroke="#fff" strokeOpacity="0.35" strokeWidth="2.5" className="art-flow" />
      ))}

      {/* sender */}
      <g>
        <rect x="24" y="84" width="184" height="128" rx="12" fill="#fff" />
        <path d="M8 222 H224 L214 236 H18 Z" fill="#C9CCE4" />
        <rect x="38" y="98" width="48" height="100" rx="7" fill="#EEF0FA" />
        <rect x="92" y="98" width="48" height="100" rx="7" fill="#EEF0FA" />
        <rect x="146" y="98" width="48" height="100" rx="7" fill="#EEF0FA" />
        <rect x="42" y="106" width="40" height="24" rx="5" fill={BLUE} opacity="0.25" />
        <rect x="96" y="106" width="40" height="24" rx="5" fill={GOLD} />
        <path d="M108 118 l6 6 10 -12" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* server */}
      <circle cx="410" cy="210" r="62" fill="none" stroke={GOLD} strokeOpacity="0.4" strokeWidth="2" className="art-flow" />
      <circle cx="410" cy="210" r="44" fill={GOLD} />
      <path d="M420 182 L394 214 H410 L400 238 L428 204 H412 Z" fill={INK} />

      {/* laptop receiver */}
      <g>
        <rect x="588" y="42" width="148" height="100" rx="11" fill="#fff" />
        <path d="M574 150 H750 L741 162 H583 Z" fill="#C9CCE4" />
        <rect x="600" y="54" width="38" height="76" rx="6" fill="#EEF0FA" />
        <rect x="643" y="54" width="38" height="76" rx="6" fill="#EEF0FA" />
        <rect x="686" y="54" width="38" height="76" rx="6" fill="#EEF0FA" />
        <rect x="646" y="60" width="32" height="20" rx="4" fill={GOLD} />
      </g>

      {/* phone receiver */}
      <g>
        <rect x="622" y="252" width="86" height="150" rx="16" fill="#fff" />
        <rect x="650" y="261" width="30" height="5" rx="2.5" fill="#C9CCE4" />
        <rect x="632" y="278" width="66" height="30" rx="6" fill={GOLD} />
        <rect x="632" y="314" width="66" height="30" rx="6" fill="#EEF0FA" />
        <rect x="632" y="350" width="66" height="30" rx="6" fill="#EEF0FA" />
      </g>

      {/* the change itself */}
      <g className="sync-packets">
        {[
          { path: paths.in, begin: '0s' },
          { path: paths.top, begin: '1.2s' },
          { path: paths.bottom, begin: '1.2s' },
        ].map(({ path, begin }, index) => (
          <rect key={index} x="-13" y="-9" width="26" height="18" rx="5" fill={index ? MINT : '#fff'} opacity="0">
            <animateMotion dur="2.4s" begin={begin} repeatCount="indefinite" path={path} keyPoints="0;1;1" keyTimes="0;0.5;1" calcMode="linear" />
            <animate attributeName="opacity" dur="2.4s" begin={begin} repeatCount="indefinite" values="1;1;0;0" keyTimes="0;0.48;0.52;1" />
          </rect>
        ))}
      </g>
    </svg>
  );
}

function Frame({ children, tint }: { children: React.ReactNode; tint: string }) {
  return (
    <svg viewBox="0 0 440 320" className="w-full" aria-hidden="true">
      <rect width="440" height="320" rx="28" fill={tint} />
      {children}
    </svg>
  );
}

const line = (d: string, color: string, at: number, width = 4) => (
  <path d={d} pathLength={1} className="draw" style={delay(at)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
);

export function TaskArt() {
  return (
    <Frame tint="#E6E8FF">
      <rect x="70" y="34" width="300" height="252" rx="18" fill="#fff" />
      <rect x="96" y="60" width="168" height="14" rx="7" fill={INK} />
      <g className="rise" style={delay(0.2)}>
        <rect x="96" y="90" width="62" height="20" rx="6" fill="#FFE9B8" />
        <rect x="166" y="90" width="50" height="20" rx="6" fill="#D9F5EA" />
      </g>
      {[134, 168, 202].map((y, i) => (
        <g key={y}>
          <rect x="96" y={y} width="20" height="20" rx="6" fill="none" stroke="#C9CCE4" strokeWidth="2.5" />
          <rect x="128" y={y + 6} width={[170, 132, 150][i]} height="8" rx="4" fill="#C9CCE4" />
          {i < 2 && line(`M100 ${y + 10} l5 5 8 -10`, BLUE, 0.5 + i * 0.45)}
        </g>
      ))}
      <g className="rise" style={delay(1.4)}>
        <rect x="96" y="238" width="132" height="30" rx="8" fill="#EEF0FA" />
        <path d="M110 253 h8 M122 253 h8 M114 253 h12" stroke={BLUE} strokeWidth="3" strokeLinecap="round" />
        <rect x="138" y="249" width="74" height="8" rx="4" fill={BLUE} opacity="0.6" />
        <rect x="246" y="238" width="96" height="30" rx="15" fill={GOLD} />
        <text x="294" y="258" fontSize="13" fontWeight="700" textAnchor="middle" fill={INK}>Friday</text>
      </g>
    </Frame>
  );
}

export function TalkArt() {
  return (
    <Frame tint="#FFF0CC">
      <g className="rise" style={delay(0.1)}>
        <path d="M70 60 H300 a18 18 0 0 1 18 18 v40 a18 18 0 0 1 -18 18 H92 l-30 24 V78 a18 18 0 0 1 8 -18z" fill="#fff" />
        <rect x="90" y="80" width="56" height="10" rx="5" fill={INK} />
        <rect x="90" y="102" width="190" height="9" rx="4.500" fill="#C9CCE4" />
      </g>
      <g className="rise" style={delay(0.7)}>
        <path d="M140 176 H360 a18 18 0 0 1 18 18 v64 l-30 -24 H140 a18 18 0 0 1 -18 -18 v-22 a18 18 0 0 1 18 -18z" fill={BLUE} />
        <rect x="142" y="194" width="52" height="10" rx="5" fill="#fff" />
        <rect x="142" y="214" width="170" height="9" rx="4.500" fill="#fff" opacity="0.6" />
      </g>
      <g className="rise" style={delay(1.3)}>
        <circle cx="354" cy="104" r="36" fill="#fff" />
        {line('M354 120 C 334 108, 336 88, 346 90 Q 354 91 354 100 Q 354 91 362 90 C 372 88, 374 108, 354 120 Z', CORAL, 1.5, 5)}
      </g>
      {line('M70 262 C 90 232, 110 292, 132 262 S 170 248, 184 270', GOLD, 0.9, 5)}
    </Frame>
  );
}

export function TodayArt() {
  return (
    <Frame tint="#DCF6EC">
      <rect x="66" y="44" width="308" height="232" rx="18" fill="#fff" />
      <path d="M66 62 a18 18 0 0 1 18 -18 H356 a18 18 0 0 1 18 18 V96 H66z" fill={INK} />
      <rect x="90" y="64" width="90" height="12" rx="6" fill="#fff" />
      {Array.from({ length: 15 }, (_, i) => (
        <rect key={i} x={88 + (i % 5) * 54} y={114 + Math.floor(i / 5) * 50} width="42" height="38" rx="8" fill="#EEF0FA" />
      ))}
      <g className="rise" style={delay(0.3)}>
        <rect x="142" y="114" width="42" height="38" rx="8" fill={BLUE} />
        <rect x="250" y="164" width="42" height="38" rx="8" fill={GOLD} />
        <rect x="196" y="214" width="42" height="38" rx="8" fill={MINT} />
      </g>
      {line('M271 154 C 318 146, 326 214, 290 218 C 238 224, 226 158, 278 156', CORAL, 0.8, 4)}
      {line('M206 233 l8 8 14 -16', '#fff', 1.5, 5)}
    </Frame>
  );
}
