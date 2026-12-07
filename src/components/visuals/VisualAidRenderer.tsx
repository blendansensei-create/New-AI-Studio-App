import React from 'react';
import { ShapeKey, UKCoinValue, VisualAidData } from '../../types/maths';

interface VisualAidRendererProps {
  visual: VisualAidData;
}

export const VisualAidRenderer: React.FC<VisualAidRendererProps> = ({ visual }) => {
  switch (visual.type) {
    case 'counting_dots':
      return <CountingDotsVisual {...visual} />;
    case 'number_line':
      return <NumberLineVisual {...visual} />;
    case 'fraction_bar':
      return <FractionBarVisual {...visual} />;
    case 'uk_coins':
      return <UKCoinsVisual {...visual} />;
    case 'clock_face':
      return <ClockFaceVisual {...visual} />;
    case 'shape_diagram':
      return <ShapeDiagramVisual {...visual} />;
    case 'bar_chart':
      return <BarChartVisual {...visual} />;
    default:
      return null;
  }
};

/* ============================================================================
   1. COUNTING DOTS (Ten-Frames & Multiplication Arrays)
   ============================================================================ */
const CountingDotsVisual: React.FC<Extract<VisualAidData, { type: 'counting_dots' }>> = ({
  groupA,
  groupB = 0,
  crossedOut = 0,
  layout,
  rows,
  cols,
  caption,
}) => {
  if (layout === 'array' && rows && cols) {
    const cell = 34;
    const pad = 20;
    const width = Math.max(220, cols * cell + pad * 2);
    const height = Math.max(110, rows * cell + pad * 2 + 16);
    const dots: React.ReactNode[] = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dots.push(
          <circle
            key={`${r}-${c}`}
            cx={pad + c * cell + cell / 2}
            cy={pad + r * cell + cell / 2}
            r={11}
            fill={r % 2 === 0 ? '#1B4332' : '#2D6A4F'}
          />
        );
      }
    }
    return (
      <div className="flex flex-col items-center justify-center w-full">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[420px] max-h-[210px]">
          <rect
            x="4"
            y="4"
            width={width - 8}
            height={height - 24}
            rx="14"
            fill="#FFFDF9"
            stroke="#DED7C6"
            strokeWidth="1.5"
          />
          {dots}
          <text
            x={width / 2}
            y={height - 4}
            textAnchor="middle"
            className="fill-[#526058] text-[12px] font-medium"
          >
            {caption || `${rows} rows of ${cols}`}
          </text>
        </svg>
      </div>
    );
  }

  // Ten-Frame layout (supports 1 or 2 ten-frames for values up to 20)
  const totalDots = groupA + groupB;
  const frameCount = totalDots > 10 ? 2 : 1;
  const frames = Array.from({ length: frameCount }, (_, fIdx) => fIdx);

  return (
    <div className="flex flex-col items-center justify-center gap-3 w-full">
      <div className="flex flex-wrap items-center justify-center gap-4">
        {frames.map((frameIdx) => (
          <svg
            key={frameIdx}
            viewBox="0 0 260 112"
            className="w-[230px] sm:w-[255px] h-auto"
            aria-label={`Ten frame ${frameIdx + 1}`}
          >
            <rect
              x="4"
              y="4"
              width="252"
              height="104"
              rx="10"
              fill="#FFFDF9"
              stroke="#1B4332"
              strokeOpacity="0.28"
              strokeWidth="2"
            />
            {/* Grid cells */}
            {Array.from({ length: 10 }, (_, cellIdx) => {
              const globalIdx = frameIdx * 10 + cellIdx;
              const col = cellIdx % 5;
              const row = Math.floor(cellIdx / 5);
              const x = 6 + col * 50;
              const y = 6 + row * 50;
              const cx = x + 25;
              const cy = y + 25;

              const isGroupA = globalIdx < groupA;
              const isGroupB = !isGroupA && globalIdx < groupA + groupB;
              const isCrossed = crossedOut > 0 && globalIdx >= groupA - crossedOut && globalIdx < groupA;

              return (
                <g key={cellIdx}>
                  <rect
                    x={x}
                    y={y}
                    width="50"
                    height="50"
                    fill="none"
                    stroke="#DED7C6"
                    strokeWidth="1.2"
                  />
                  {(isGroupA || isGroupB) && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={16}
                      fill={isGroupA ? '#1B4332' : '#B68D40'}
                      fillOpacity={isCrossed ? 0.25 : 1}
                    />
                  )}
                  {isCrossed && (
                    <g stroke="#B91C1C" strokeWidth="3" strokeLinecap="round">
                      <line x1={cx - 11} y1={cy - 11} x2={cx + 11} y2={cy + 11} />
                      <line x1={cx + 11} y1={cy - 11} x2={cx - 11} y2={cy + 11} />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        ))}
      </div>
      {caption && <p className="text-xs font-medium text-[#526058]">{caption}</p>}
    </div>
  );
};

/* ============================================================================
   2. NUMBER LINE (Ticks, Start Marker, Jump Arc)
   ============================================================================ */
const NumberLineVisual: React.FC<Extract<VisualAidData, { type: 'number_line' }>> = ({
  min,
  max,
  step,
  start,
  jump,
  highlight,
}) => {
  const width = 520;
  const height = 128;
  const padX = 36;
  const lineY = 82;
  const span = Math.max(1, max - min);
  const toX = (val: number) => padX + ((val - min) / span) * (width - padX * 2);

  const ticks: number[] = [];
  const count = Math.round((max - min) / step);
  for (let i = 0; i <= count; i++) {
    const val = Number((min + i * step).toFixed(2));
    ticks.push(val);
  }

  const startX = toX(start);
  const targetVal = jump !== undefined ? Number((start + jump).toFixed(2)) : undefined;
  const targetX = targetVal !== undefined ? toX(Math.min(max, Math.max(min, targetVal))) : undefined;
  const midX = targetX !== undefined ? (startX + targetX) / 2 : startX;

  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[540px] h-auto">
        {/* Main horizontal axis */}
        <line
          x1={padX - 10}
          y1={lineY}
          x2={width - padX + 10}
          y2={lineY}
          stroke="#1C2621"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Ticks and numbers */}
        {ticks.map((val, idx) => {
          const x = toX(val);
          const showLabel = ticks.length <= 15 || idx % 2 === 0 || val === start || val === highlight;
          const isZero = val === 0;
          return (
            <g key={val}>
              <line
                x1={x}
                y1={lineY - (isZero ? 10 : 7)}
                x2={x}
                y2={lineY + (isZero ? 10 : 7)}
                stroke={isZero ? '#1B4332' : '#526058'}
                strokeWidth={isZero ? 2.5 : 1.6}
              />
              {showLabel && (
                <text
                  x={x}
                  y={lineY + 26}
                  textAnchor="middle"
                  className="fill-[#1C2621] text-[12px] font-mono tabular-nums"
                  fontWeight={val === start ? 700 : 500}
                >
                  {val}
                </text>
              )}
            </g>
          );
        })}

        {/* Jump Arc */}
        {jump !== undefined && targetX !== undefined && (
          <g>
            <path
              d={`M ${startX} ${lineY - 12} Q ${midX} ${22} ${targetX} ${lineY - 14}`}
              fill="none"
              stroke="#A67C2E"
              strokeWidth="2.6"
              strokeDasharray="5 4"
            />
            <rect
              x={midX - 28}
              y={14}
              width="56"
              height="22"
              rx="6"
              fill="#F6EFE0"
              stroke="#A67C2E"
              strokeWidth="1.2"
            />
            <text
              x={midX}
              y={29}
              textAnchor="middle"
              className="fill-[#1C2621] text-[12px] font-mono font-semibold"
            >
              {jump > 0 ? `+${jump}` : `${jump}`}
            </text>
            {/* Question mark landing point */}
            <circle cx={targetX} cy={lineY} r="7" fill="#F6EFE0" stroke="#A67C2E" strokeWidth="2.5" />
          </g>
        )}

        {/* Start Point */}
        <circle cx={startX} cy={lineY} r="7" fill="#1B4332" stroke="#FFFDF9" strokeWidth="2" />

        {/* Highlight Point (e.g. rounding or reading a value) */}
        {highlight !== undefined && (
          <g>
            <polygon
              points={`${toX(highlight)},${lineY - 12} ${toX(highlight) - 7},${lineY - 26} ${toX(highlight) + 7},${lineY - 26}`}
              fill="#A67C2E"
            />
            <circle cx={toX(highlight)} cy={lineY} r="6.5" fill="#A67C2E" />
          </g>
        )}
      </svg>
    </div>
  );
};

/* ============================================================================
   3. FRACTION BARS (Divided Equal Parts & Comparison Bars)
   ============================================================================ */
const FractionBarVisual: React.FC<Extract<VisualAidData, { type: 'fraction_bar' }>> = ({
  numerator,
  denominator,
  compareNumerator,
  compareDenominator,
  label,
}) => {
  const renderBar = (num: number, den: number, yOffset: number, fillHex: string) => {
    const barW = 420;
    const barH = 44;
    const startX = 30;
    const partW = barW / den;
    return (
      <g>
        {Array.from({ length: den }, (_, idx) => {
          const filled = idx < num;
          return (
            <g key={idx}>
              <rect
                x={startX + idx * partW}
                y={yOffset}
                width={partW}
                height={barH}
                fill={filled ? fillHex : '#FFFDF9'}
                stroke="#1B4332"
                strokeWidth="1.6"
              />
              {den <= 12 && (
                <text
                  x={startX + idx * partW + partW / 2}
                  y={yOffset + barH / 2 + 5}
                  textAnchor="middle"
                  className="font-mono text-[12px] font-semibold"
                  fill={filled ? '#FFFDF9' : '#526058'}
                >
                  1/{den}
                </text>
              )}
            </g>
          );
        })}
      </g>
    );
  };

  const hasSecond = compareNumerator !== undefined && compareDenominator !== undefined;
  const svgH = hasSecond ? 132 : 84;

  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox={`0 0 480 ${svgH}`} className="w-full max-w-[490px] h-auto">
        {renderBar(numerator, denominator, 14, '#1B4332')}
        {hasSecond && renderBar(compareNumerator!, compareDenominator!, 72, '#A67C2E')}
      </svg>
      {label && <p className="text-xs font-medium text-[#526058] mt-1">{label}</p>}
    </div>
  );
};

/* ============================================================================
   4. UK £/p COINS (Authentic Shapes, Metals & Denominations)
   ============================================================================ */
const UKCoin: React.FC<{ value: UKCoinValue }> = ({ value }) => {
  const label = value >= 100 ? `£${value / 100}` : `${value}p`;

  // 20p & 50p: 7-sided Reuleaux-style heptagon (silver)
  if (value === 20 || value === 50) {
    const size = value === 50 ? 64 : 54;
    const r = 44;
    const pts = Array.from({ length: 7 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 7 - Math.PI / 2;
      return `${50 + r * Math.cos(a)},${50 + r * Math.sin(a)}`;
    }).join(' ');
    return (
      <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`${label} coin`}>
        <polygon points={pts} fill="#D8DDE2" stroke="#6E7881" strokeWidth="4" strokeLinejoin="round" />
        <polygon
          points={Array.from({ length: 7 }, (_, i) => {
            const a = (i * 2 * Math.PI) / 7 - Math.PI / 2;
            return `${50 + 36 * Math.cos(a)},${50 + 36 * Math.sin(a)}`;
          }).join(' ')}
          fill="none"
          stroke="#9AA4AE"
          strokeWidth="1.5"
        />
        <text x="50" y="57" textAnchor="middle" fill="#1C2621" className="font-mono font-bold text-[24px]">
          {label}
        </text>
      </svg>
    );
  }

  // £1: 12-sided bimetallic (gold outer ring, silver inner disc)
  if (value === 100) {
    const pts = Array.from({ length: 12 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 12 - Math.PI / 2;
      return `${50 + 45 * Math.cos(a)},${50 + 45 * Math.sin(a)}`;
    }).join(' ');
    return (
      <svg width={64} height={64} viewBox="0 0 100 100" aria-label="£1 coin">
        <polygon points={pts} fill="#D4AF55" stroke="#8C6B1F" strokeWidth="3.5" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="30" fill="#E3E7EB" stroke="#9AA4AE" strokeWidth="1.5" />
        <text x="50" y="58" textAnchor="middle" fill="#1C2621" className="font-mono font-bold text-[26px]">
          £1
        </text>
      </svg>
    );
  }

  // £2: Circular bimetallic (gold outer, silver inner)
  if (value === 200) {
    return (
      <svg width={70} height={70} viewBox="0 0 100 100" aria-label="£2 coin">
        <circle cx="50" cy="50" r="45" fill="#D4AF55" stroke="#8C6B1F" strokeWidth="3.5" />
        <circle cx="50" cy="50" r="31" fill="#E3E7EB" stroke="#9AA4AE" strokeWidth="1.5" />
        <text x="50" y="58" textAnchor="middle" fill="#1C2621" className="font-mono font-bold text-[26px]">
          £2
        </text>
      </svg>
    );
  }

  // 1p, 2p (copper) and 5p, 10p (silver)
  const isCopper = value === 1 || value === 2;
  const size = value === 2 ? 60 : value === 10 ? 58 : value === 1 ? 50 : 48;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-label={`${label} coin`}>
      <circle
        cx="50"
        cy="50"
        r="44"
        fill={isCopper ? '#C87D55' : '#DCE1E6'}
        stroke={isCopper ? '#7D4528' : '#737D87'}
        strokeWidth="4"
      />
      <circle
        cx="50"
        cy="50"
        r="36"
        fill="none"
        stroke={isCopper ? '#E3A482' : '#B2BAC2'}
        strokeWidth="1.5"
      />
      <text
        x="50"
        y="58"
        textAnchor="middle"
        fill={isCopper ? '#FFFDF9' : '#1C2621'}
        className="font-mono font-bold text-[26px]"
      >
        {label}
      </text>
    </svg>
  );
};

const UKCoinsVisual: React.FC<Extract<VisualAidData, { type: 'uk_coins' }>> = ({
  coins,
  itemPricePence,
}) => {
  const formatPence = (p: number) =>
    p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`;

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      <div className="flex flex-wrap items-center justify-center gap-2.5 px-4 py-3 rounded-xl bg-[#F7F4EC] border border-[#DED7C6]">
        {coins.map((c, idx) => (
          <UKCoin key={`${c}-${idx}`} value={c} />
        ))}
      </div>
      {itemPricePence !== undefined && (
        <div className="text-sm font-medium text-[#1C2621] tabular-nums">
          Item price tag: <span className="font-mono font-semibold text-[#1B4332]">{formatPence(itemPricePence)}</span>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   5. ANALOGUE CLOCK FACE
   ============================================================================ */
const SingleClock: React.FC<{ hours: number; minutes: number; label?: string }> = ({
  hours,
  minutes,
  label,
}) => {
  const cx = 100;
  const cy = 100;
  const r = 84;
  const minuteAngle = (minutes / 60) * 360 - 90;
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * 360 - 90;

  const handCoords = (angleDeg: number, length: number) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: cx + length * Math.cos(rad),
      y: cy + length * Math.sin(rad),
    };
  };

  const hourEnd = handCoords(hourAngle, 44);
  const minEnd = handCoords(minuteAngle, 65);

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg viewBox="0 0 200 200" className="w-[168px] sm:w-[184px] h-auto" aria-label={`Clock showing ${hours}:${String(minutes).padStart(2, '0')}`}>
        <circle cx={cx} cy={cy} r={r + 4} fill="#1B4332" />
        <circle cx={cx} cy={cy} r={r - 1} fill="#FFFDF9" stroke="#C59B43" strokeWidth="2.5" />

        {/* 60 minute ticks */}
        {Array.from({ length: 60 }, (_, i) => {
          const rad = ((i * 6 - 90) * Math.PI) / 180;
          const isHour = i % 5 === 0;
          const inner = isHour ? r - 11 : r - 6;
          return (
            <line
              key={i}
              x1={cx + inner * Math.cos(rad)}
              y1={cy + inner * Math.sin(rad)}
              x2={cx + (r - 2) * Math.cos(rad)}
              y2={cy + (r - 2) * Math.sin(rad)}
              stroke={isHour ? '#1C2621' : '#9AA39C'}
              strokeWidth={isHour ? 2.2 : 1}
            />
          );
        })}

        {/* 1 to 12 numerals */}
        {Array.from({ length: 12 }, (_, idx) => {
          const num = idx + 1;
          const rad = ((num * 30 - 90) * Math.PI) / 180;
          const tx = cx + (r - 23) * Math.cos(rad);
          const ty = cy + (r - 23) * Math.sin(rad) + 5;
          return (
            <text
              key={num}
              x={tx}
              y={ty}
              textAnchor="middle"
              className="fill-[#1C2621] font-mono text-[14px] font-semibold"
            >
              {num}
            </text>
          );
        })}

        {/* Hour hand (Forest Green) */}
        <line
          x1={cx}
          y1={cy}
          x2={hourEnd.x}
          y2={hourEnd.y}
          stroke="#1B4332"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Minute hand (Gold / Charcoal) */}
        <line
          x1={cx}
          y1={cy}
          x2={minEnd.x}
          y2={minEnd.y}
          stroke="#A67C2E"
          strokeWidth="3.8"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="6" fill="#1B4332" stroke="#FFFDF9" strokeWidth="2" />
      </svg>
      {label && <span className="text-xs font-medium text-[#526058]">{label}</span>}
    </div>
  );
};

const ClockFaceVisual: React.FC<Extract<VisualAidData, { type: 'clock_face' }>> = ({
  hours,
  minutes,
  secondClock,
}) => {
  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <SingleClock hours={hours} minutes={minutes} label={secondClock ? 'Start time' : undefined} />
      {secondClock && (
        <SingleClock hours={secondClock.hours} minutes={secondClock.minutes} label="Finish time" />
      )}
    </div>
  );
};

/* ============================================================================
   6. 2D & 3D GEOMETRIC SHAPES + ANGLES
   ============================================================================ */
const ShapeDiagramVisual: React.FC<Extract<VisualAidData, { type: 'shape_diagram' }>> = ({
  shape,
  widthLabel,
  heightLabel,
  angleDegrees,
  showVertices,
}) => {
  const renderShape = (s: ShapeKey) => {
    switch (s) {
      case 'triangle':
        return (
          <g>
            <polygon points="130,26 214,158 46,158" fill="#EBF1EC" stroke="#1B4332" strokeWidth="3" strokeLinejoin="round" />
            {showVertices &&
              [[130, 26], [214, 158], [46, 158]].map(([x, y], i) => (
                <circle key={i} cx={x} cy={y} r="5" fill="#A67C2E" />
              ))}
          </g>
        );
      case 'square':
        return (
          <g>
            <rect x="68" y="32" width="124" height="124" fill="#EBF1EC" stroke="#1B4332" strokeWidth="3" />
            <rect x="68" y="140" width="16" height="16" fill="none" stroke="#A67C2E" strokeWidth="2" />
            {widthLabel && (
              <text x="130" y="176" textAnchor="middle" className="fill-[#1C2621] font-mono text-[13px] font-semibold">
                {widthLabel}
              </text>
            )}
          </g>
        );
      case 'rectangle':
        return (
          <g>
            <rect x="44" y="46" width="172" height="98" fill="#EBF1EC" stroke="#1B4332" strokeWidth="3" />
            <rect x="44" y="128" width="16" height="16" fill="none" stroke="#A67C2E" strokeWidth="2" />
            {widthLabel && (
              <text x="130" y="166" textAnchor="middle" className="fill-[#1C2621] font-mono text-[13px] font-semibold">
                {widthLabel}
              </text>
            )}
            {heightLabel && (
              <text x="232" y="100" textAnchor="middle" className="fill-[#1C2621] font-mono text-[13px] font-semibold">
                {heightLabel}
              </text>
            )}
          </g>
        );
      case 'pentagon':
      case 'hexagon':
      case 'octagon': {
        const sides = s === 'pentagon' ? 5 : s === 'hexagon' ? 6 : 8;
        const pts = Array.from({ length: sides }, (_, i) => {
          const a = (i * 2 * Math.PI) / sides - Math.PI / 2;
          return [130 + 68 * Math.cos(a), 96 + 68 * Math.sin(a)];
        });
        return (
          <g>
            <polygon
              points={pts.map((p) => p.join(',')).join(' ')}
              fill="#EBF1EC"
              stroke="#1B4332"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {showVertices &&
              pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.5" fill="#A67C2E" />)}
          </g>
        );
      }
      case 'circle':
        return (
          <g>
            <circle cx="130" cy="96" r="64" fill="#EBF1EC" stroke="#1B4332" strokeWidth="3" />
            <circle cx="130" cy="96" r="3" fill="#A67C2E" />
          </g>
        );
      case 'right_angle':
      case 'acute_angle':
      case 'obtuse_angle': {
        const deg = angleDegrees ?? (s === 'right_angle' ? 90 : s === 'acute_angle' ? 45 : 130);
        const rad = (-deg * Math.PI) / 180;
        const vx = 108;
        const vy = 142;
        const len = 104;
        const endX = vx + len * Math.cos(rad);
        const endY = vy + len * Math.sin(rad);
        const arcR = 32;
        const arcEndX = vx + arcR * Math.cos(rad);
        const arcEndY = vy + arcR * Math.sin(rad);
        return (
          <g>
            <line x1={vx} y1={vy} x2={vx + len} y2={vy} stroke="#1B4332" strokeWidth="3.5" strokeLinecap="round" />
            <line x1={vx} y1={vy} x2={endX} y2={endY} stroke="#1B4332" strokeWidth="3.5" strokeLinecap="round" />
            {deg === 90 ? (
              <rect x={vx} y={vy - 20} width="20" height="20" fill="none" stroke="#A67C2E" strokeWidth="2.5" />
            ) : (
              <path
                d={`M ${vx + arcR} ${vy} A ${arcR} ${arcR} 0 0 0 ${arcEndX} ${arcEndY}`}
                fill="none"
                stroke="#A67C2E"
                strokeWidth="3"
              />
            )}
            <circle cx={vx} cy={vy} r="4.5" fill="#1B4332" />
            {angleDegrees && (
              <text x={vx + 44} y={vy - 22} className="fill-[#A67C2E] font-mono text-[14px] font-bold">
                {angleDegrees}°
              </text>
            )}
          </g>
        );
      }
      case 'cube':
        return (
          <g strokeLinejoin="round">
            {/* Hidden edges */}
            <line x1="108" y1="36" x2="108" y2="122" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="68" y1="154" x2="108" y2="122" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="108" y1="122" x2="194" y2="122" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            {/* Front face */}
            <polygon points="68,68 154,68 154,154 68,154" fill="#EBF1EC" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
            {/* Top face */}
            <polygon points="68,68 108,36 194,36 154,68" fill="#D4E2D7" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
            {/* Right face */}
            <polygon points="154,68 194,36 194,122 154,154" fill="#BFD4C4" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
          </g>
        );
      case 'cuboid':
        return (
          <g strokeLinejoin="round">
            <line x1="88" y1="42" x2="88" y2="118" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="48" y1="148" x2="88" y2="118" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="88" y1="118" x2="214" y2="118" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <polygon points="48,72 174,72 174,148 48,148" fill="#EBF1EC" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
            <polygon points="48,72 88,42 214,42 174,72" fill="#D4E2D7" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
            <polygon points="174,72 214,42 214,118 174,148" fill="#BFD4C4" fillOpacity="0.85" stroke="#1B4332" strokeWidth="2.8" />
          </g>
        );
      case 'cylinder':
        return (
          <g>
            <path d="M 78 52 V 142 A 52 18 0 0 0 182 142 V 52 Z" fill="#EBF1EC" stroke="#1B4332" strokeWidth="2.8" />
            <ellipse cx="130" cy="52" rx="52" ry="18" fill="#D4E2D7" stroke="#1B4332" strokeWidth="2.8" />
            <path d="M 78 142 A 52 18 0 0 1 182 142" fill="none" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
          </g>
        );
      case 'cone':
        return (
          <g>
            <path d="M 130 26 L 74 146 A 56 18 0 0 0 186 146 Z" fill="#EBF1EC" stroke="#1B4332" strokeWidth="2.8" strokeLinejoin="round" />
            <path d="M 74 146 A 56 18 0 0 1 186 146" fill="none" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
          </g>
        );
      case 'square_pyramid':
        return (
          <g strokeLinejoin="round">
            <line x1="100" y1="122" x2="130" y2="26" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="58" y1="152" x2="100" y2="122" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="100" y1="122" x2="202" y2="122" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <polygon points="130,26 58,152 162,152" fill="#EBF1EC" fillOpacity="0.88" stroke="#1B4332" strokeWidth="2.8" />
            <polygon points="130,26 162,152 202,122" fill="#BFD4C4" fillOpacity="0.88" stroke="#1B4332" strokeWidth="2.8" />
          </g>
        );
      case 'triangular_prism':
        return (
          <g strokeLinejoin="round">
            <line x1="112" y1="118" x2="210" y2="118" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="56" y1="154" x2="112" y2="118" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <line x1="112" y1="118" x2="152" y2="40" stroke="#1B4332" strokeOpacity="0.35" strokeWidth="1.8" strokeDasharray="4 4" />
            <polygon points="56,154 96,74 156,154" fill="#EBF1EC" stroke="#1B4332" strokeWidth="2.8" />
            <polygon points="96,74 152,40 210,118 156,154" fill="#BFD4C4" stroke="#1B4332" strokeWidth="2.8" />
          </g>
        );
    }
  };

  return (
    <div className="flex items-center justify-center w-full">
      <svg viewBox="0 0 264 190" className="w-[240px] sm:w-[264px] h-auto" aria-label={`Geometry diagram: ${shape.replace('_', ' ')}`}>
        {renderShape(shape)}
      </svg>
    </div>
  );
};

/* ============================================================================
   7. BAR CHART (Handling Data)
   ============================================================================ */
const BarChartVisual: React.FC<Extract<VisualAidData, { type: 'bar_chart' }>> = ({
  title,
  yAxisLabel,
  bars,
  maxY,
  stepY,
}) => {
  const width = 480;
  const height = 220;
  const padL = 52;
  const padR = 24;
  const padT = 32;
  const padB = 42;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const yTicks: number[] = [];
  for (let v = 0; v <= maxY; v += stepY) {
    yTicks.push(v);
  }

  const slotW = chartW / Math.max(1, bars.length);
  const barW = Math.min(54, slotW * 0.56);

  return (
    <div className="w-full flex flex-col items-center">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full max-w-[490px] h-auto" aria-label={`Bar chart: ${title}`}>
        <text x={width / 2} y="18" textAnchor="middle" className="fill-[#1C2621] text-[13px] font-semibold">
          {title}
        </text>

        {/* Horizontal Gridlines & Y-Axis Ticks */}
        {yTicks.map((val) => {
          const y = padT + chartH - (val / maxY) * chartH;
          return (
            <g key={val}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={val === 0 ? '#1C2621' : '#DED7C6'}
                strokeWidth={val === 0 ? 1.8 : 1}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-[#526058] font-mono text-[11px] tabular-nums"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Y-Axis Line & Label */}
        <line x1={padL} y1={padT} x2={padL} y2={padT + chartH} stroke="#1C2621" strokeWidth="1.8" />
        <text
          x="14"
          y={padT + chartH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + chartH / 2})`}
          className="fill-[#526058] text-[11px] font-medium"
        >
          {yAxisLabel}
        </text>

        {/* Bars */}
        {bars.map((b, i) => {
          const h = (b.value / maxY) * chartH;
          const x = padL + i * slotW + (slotW - barW) / 2;
          const y = padT + chartH - h;
          const isAccent = i % 2 === 1;
          return (
            <g key={b.label}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx="4"
                fill={isAccent ? '#2D6A4F' : '#1B4332'}
              />
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-[#1C2621] font-mono text-[11px] font-semibold tabular-nums"
              >
                {b.value}
              </text>
              <text
                x={x + barW / 2}
                y={padT + chartH + 18}
                textAnchor="middle"
                className="fill-[#1C2621] text-[11px] font-medium"
              >
                {b.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
