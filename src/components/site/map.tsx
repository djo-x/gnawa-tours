// The engraved map, ported from mapSvg() in design/mockup/index.html.
// Real outline of Algeria, dotted flight from the departure city to Djanet,
// and a round inset with one point per published trip that has a position.
import type { Program } from "@/types/program";

const DZ =
  "M465.6 19.9L466.2 21.5L466.3 23.0L463.7 24.4L462.1 25.2L460.1 29.0L456.4 31.6L455.8 32.4L455.9 33.2L458.3 34.4L459.1 35.4L459.6 37.0L458.4 42.3L457.8 46.5L456.8 51.9L456.8 53.9L457.8 56.4L458.7 58.4L459.0 60.5L458.7 65.9L459.9 69.0L460.7 71.9L458.5 75.4L457.7 78.6L457.0 83.2L456.8 86.0L455.4 88.6L453.6 91.1L451.5 92.6L449.0 93.9L446.0 95.7L443.7 100.4L438.5 104.2L437.5 105.6L437.0 108.7L437.1 113.0L437.9 116.5L440.4 121.5L442.6 127.1L443.2 130.0L444.0 131.0L447.1 132.8L452.3 135.3L453.3 136.3L455.9 140.2L458.3 147.1L459.1 151.7L464.0 155.3L468.4 158.7L472.6 161.6L477.3 164.9L478.0 165.9L479.5 172.6L481.0 179.3L482.8 186.8L484.4 194.2L486.4 203.0L487.5 208.0L489.0 214.0L490.6 221.1L487.9 222.6L485.0 224.5L487.1 228.2L491.2 234.1L493.7 238.9L494.6 241.0L496.6 246.9L498.1 252.7L498.5 254.5L499.2 259.0L498.4 271.2L499.5 286.7L501.1 294.4L498.7 301.4L496.6 308.1L496.8 311.4L497.8 316.7L499.0 320.5L500.5 322.6L500.2 329.1L499.5 331.4L495.0 334.9L489.8 338.0L488.4 340.6L488.0 343.6L488.7 346.0L492.2 351.3L497.4 359.3L503.3 368.0L503.8 370.3L504.0 376.5L506.4 384.3L509.1 387.7L510.0 390.3L511.9 392.1L513.7 393.4L514.9 393.6L521.5 391.5L532.6 395.0L543.2 398.5L544.0 399.3L546.3 403.8L550.1 411.2L552.9 417.1L555.4 422.5L541.7 431.6L528.0 440.8L514.2 450.0L500.5 459.1L486.9 468.3L473.1 477.4L459.4 486.6L445.7 495.7L436.6 501.8L430.8 507.2L423.5 513.9L416.7 520.6L411.3 525.8L404.3 532.6L400.7 536.0L393.0 543.6L390.6 545.0L380.3 547.2L370.9 549.3L362.1 551.1L356.1 552.4L350.4 553.7L342.0 555.5L336.0 556.8L329.5 558.1L328.5 558.3L327.3 558.4L326.5 558.3L324.6 557.6L322.5 555.8L321.0 554.9L320.6 553.5L321.5 551.6L322.6 549.9L322.9 548.6L323.7 547.7L324.6 546.8L324.6 545.7L323.9 543.8L323.2 541.2L323.2 536.5L323.2 534.9L323.2 534.3L321.3 532.5L317.7 530.5L314.3 529.3L312.7 528.9L309.1 528.2L304.0 526.9L302.1 526.1L298.8 521.7L297.2 520.6L289.5 519.8L287.0 519.1L284.9 518.1L283.1 516.7L282.0 514.2L281.7 512.3L281.1 511.4L272.6 506.6L270.4 505.0L269.2 503.5L269.2 501.2L269.4 498.5L269.1 496.1L268.8 494.9L264.9 492.1L256.2 485.6L247.5 479.2L238.8 472.8L230.1 466.4L221.5 459.9L212.8 453.5L204.1 447.1L195.4 440.7L186.8 434.3L178.1 427.8L169.4 421.4L160.8 415.0L152.1 408.5L143.5 402.1L134.8 395.7L126.1 389.3L118.8 383.9L110.7 378.1L104.7 373.9L98.6 369.7L92.3 365.3L88.1 362.5L83.1 359.2L78.1 355.9L73.2 352.6L68.1 349.2L63.2 345.9L58.2 342.6L53.3 339.3L48.2 335.9L43.2 332.7L38.3 329.3L33.3 326.0L28.3 322.7L23.3 319.4L18.4 316.1L13.4 312.7L8.3 309.4L8.3 303.3L8.3 298.3L8.3 291.0L8.3 284.6L8.3 278.3L8.3 273.9L8.3 269.4L8.5 267.3L9.0 266.4L11.7 265.0L15.9 261.6L17.5 260.1L19.5 258.6L26.6 254.0L28.0 252.8L34.9 247.5L36.5 246.7L40.1 246.2L41.6 245.3L43.7 243.1L46.8 240.7L48.8 239.6L49.3 239.4L50.5 239.2L56.8 240.0L59.5 240.5L62.6 241.0L63.6 240.6L64.5 239.9L65.7 238.2L65.9 236.2L66.0 234.5L66.2 233.7L66.8 233.4L68.1 233.5L70.0 233.8L73.8 233.7L75.1 233.5L79.4 233.0L85.4 231.9L90.3 230.5L94.1 229.3L98.2 226.3L101.2 223.0L104.3 218.2L106.8 214.0L111.8 211.4L116.0 209.9L118.4 209.2L123.9 207.0L128.5 203.7L132.8 200.6L136.1 200.2L140.3 199.7L141.3 199.1L142.3 198.0L142.4 196.0L141.1 194.7L139.6 193.9L138.5 193.1L137.5 193.0L136.9 192.0L137.2 190.3L137.4 188.7L138.0 187.2L137.8 184.9L136.8 182.6L136.4 181.0L136.5 179.4L137.1 178.1L138.6 177.3L140.4 177.0L142.9 177.4L147.3 176.8L158.4 173.0L159.2 171.8L160.0 169.1L160.7 166.7L162.0 166.0L162.5 165.7L166.3 165.1L171.6 164.2L173.5 164.1L179.3 164.3L183.5 164.6L190.3 164.9L195.1 165.0L199.3 165.2L204.6 165.3L205.9 164.8L205.9 163.0L205.0 159.9L205.5 157.9L207.6 156.0L210.2 153.9L209.0 151.4L206.9 149.8L204.0 147.7L202.6 146.9L200.0 144.4L198.4 141.7L197.3 135.8L195.3 132.5L193.9 128.5L195.2 121.0L193.2 116.5L193.0 114.6L193.0 112.3L193.5 108.3L193.1 102.7L191.0 97.0L192.0 95.0L192.5 94.0L192.3 93.1L190.3 91.3L189.4 89.8L189.8 88.4L191.0 86.3L190.9 85.4L187.5 82.9L181.9 78.9L180.4 77.1L179.6 74.9L184.9 75.4L187.7 75.2L194.1 72.5L199.1 68.9L203.0 67.1L206.5 63.2L209.5 60.7L214.1 57.9L227.1 52.2L229.1 52.1L233.4 53.4L237.1 53.0L239.7 51.0L242.4 46.1L246.6 43.2L252.1 40.1L259.3 37.3L264.1 34.7L271.7 32.4L290.7 31.0L300.4 29.7L307.1 30.0L313.8 25.8L317.1 24.5L331.6 24.1L338.5 21.1L364.4 21.1L367.6 22.1L370.7 23.8L376.0 27.7L378.6 28.6L382.1 27.7L390.1 24.0L399.0 22.1L403.9 19.9L406.0 16.6L410.2 15.4L412.6 17.9L421.9 20.4L427.6 19.7L430.1 18.9L429.3 15.2L435.3 16.2L439.9 18.0L444.8 21.6L447.9 22.3L453.7 20.7L465.6 19.9Z";

// Inset: projection and geometry from the mockup
const K = 130;
const CX = 800;
const CY = 330;
const R = 214;
const px = (la: number, lo: number): [number, number] => [CX + (lo - 9.66) * 0.91 * K, CY - (la - 24.8) * K];
const DJANET = px(24.555, 9.485);

type Anchor = "start" | "middle" | "end";
type Box = [number, number, number, number]; // x1, y1, x2, y2

// Label positions tried in order, relative to the point (anchor, dx, dy of the baseline).
const CANDIDATES: [Anchor, number, number][] = [
  ["middle", 0, -24],
  ["start", 20, -12],
  ["end", 14, 42],
  ["start", -14, 42],
  ["middle", 0, 38],
  ["end", -20, 8],
  ["start", 20, 14],
  ["end", -20, -14],
];

export interface MapPoint {
  slug: string;
  title: string;
  duration: string;
  x: number;
  y: number;
}

export interface PlacedLabel {
  anchor: Anchor;
  x: number;
  y: number;
}

/** Project a trip's position into the inset, clamped to the inset's edge. */
export function projectPoint(lat: number, lng: number): [number, number] {
  const [x, y] = px(lat, lng);
  const dx = x - CX;
  const dy = y - CY;
  const d = Math.hypot(dx, dy);
  const max = R - 14;
  if (d <= max) return [x, y];
  return [CX + (dx / d) * max, CY + (dy / d) * max];
}

function labelBox(anchor: Anchor, x: number, y: number, text: string, size: number): Box {
  const w = text.length * size * 0.5 + 4;
  const x1 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
  return [x1, y - size * 0.8, x1 + w, y + size * 0.25];
}

const overlaps = (a: Box, b: Box) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const inside = (b: Box) =>
  [
    [b[0], b[1]],
    [b[2], b[1]],
    [b[0], b[3]],
    [b[2], b[3]],
  ].every(([x, y]) => Math.hypot(x - CX, y - CY) <= R - 4);

/**
 * Put each label where it fits: inside the inset, clear of other labels and points.
 * `size` is the font size of the labels in this drawing (22 on desktop, 34 on mobile).
 */
export function placeLabels(points: MapPoint[], size: number): PlacedLabel[] {
  const djanetLabel = labelBox("end", DJANET[0] - 16, DJANET[1] + 30, "Djanet", size);
  const taken: Box[] = [djanetLabel, [DJANET[0] - 8, DJANET[1] - 8, DJANET[0] + 8, DJANET[1] + 8]];
  for (const p of points) taken.push([p.x - 10, p.y - 10, p.x + 10, p.y + 10]);
  const placed: PlacedLabel[] = [];
  for (const p of points) {
    let choice: PlacedLabel | null = null;
    for (const [anchor, dx, dy] of CANDIDATES) {
      const x = p.x + dx;
      const y = p.y + dy;
      const box = labelBox(anchor, x, y, p.title, size);
      if (!inside(box)) continue;
      if (taken.some((t) => overlaps(t, box))) continue;
      choice = { anchor, x, y };
      taken.push(box);
      break;
    }
    // Nothing fits (many trips close together): fall back to below the point.
    placed.push(choice ?? { anchor: "middle", x: p.x, y: p.y + 38 });
  }
  return placed;
}

export function mapPoints(programs: Program[]): MapPoint[] {
  return programs
    .filter((p) => p.latitude !== null && p.longitude !== null && p.slug)
    .map((p) => {
      const [x, y] = projectPoint(p.latitude as number, p.longitude as number);
      return { slug: p.slug, title: p.title, duration: p.duration, x, y };
    });
}

function Inset({ points, labels }: { points: MapPoint[]; labels: PlacedLabel[] }) {
  const [dx, dy] = DJANET;
  return (
    <>
      <circle cx={CX} cy={CY} r={R} fill="#efe3d0" stroke="#8f3716" strokeWidth="1.300" />
      {points.map((p, i) => (
        <g key={p.slug}>
          <path
            d={`M${dx},${dy}L${p.x},${p.y}`}
            stroke="#2a1714"
            strokeWidth="1"
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
          <a href={`/voyages/${p.slug}`} aria-label={`${p.title}, ${p.duration}`}>
            <circle cx={p.x} cy={p.y} r="30" fill="transparent" />
            <circle className="pt" cx={p.x} cy={p.y} r="8" fill="#8f3716" />
            <text x={labels[i].x} y={labels[i].y} textAnchor={labels[i].anchor}>
              {p.title}
            </text>
          </a>
        </g>
      ))}
      <circle cx={dx} cy={dy} r="5" fill="#2a1714" />
      <text x={dx - 16} y={dy + 30} textAnchor="end">
        Djanet
      </text>
      <text className="sm" x={CX} y="570" textAnchor="middle">
        Positions approximatives
      </text>
    </>
  );
}

function Country({ departureCity }: { departureCity: string }) {
  return (
    <>
      <path d={DZ} fill="none" stroke="#2a1714" strokeWidth="1.3" strokeLinejoin="round" />
      <path
        d="M319.5 25.500Q520 150 489.700 391"
        fill="none"
        stroke="#8f3716"
        strokeWidth="1.600"
        strokeDasharray="2 7"
        strokeLinecap="round"
      />
      <circle cx="319.500" cy="25.500" r="5" fill="#8f3716" />
      <text x="306" y="62" textAnchor="end">
        {departureCity}
      </text>
      <text className="sm" x="372" y="200" textAnchor="middle">
        Environ 1 500 km
      </text>
      <circle cx="489.700" cy="391" r="16" fill="none" stroke="#8f3716" strokeWidth="1.300" />
      <circle cx="489.700" cy="391" r="4" fill="#8f3716" />
    </>
  );
}

export function TripMap({ programs, departureCity }: { programs: Program[]; departureCity: string }) {
  const points = mapPoints(programs);
  const from = /^[aeiouyhàâéèêîïôûAEIOUYHÀÂÉÈÊÎÏÔÛ]/.test(departureCity) ? `d’${departureCity}` : `de ${departureCity}`;
  const label = `Carte : vol ${from} à Djanet, puis les voyages autour`;
  return (
    <>
      <svg className="md" viewBox="0 0 1040 575" role="group" aria-label={label}>
        <Country departureCity={departureCity} />
        <path d="M484 376L740 124M495 406L740 536" stroke="#8f3716" strokeWidth=".8" />
        <Inset points={points} labels={placeLabels(points, 22)} />
      </svg>
      <svg className="mm" viewBox="0 0 570 1085" role="group" aria-label={label}>
        <Country departureCity={departureCity} />
        <path d="M478 402L80 790M499 402L497 790" stroke="#8f3716" strokeWidth="1" />
        <g transform="translate(-515 500)">
          <Inset points={points} labels={placeLabels(points, 34)} />
        </g>
      </svg>
    </>
  );
}
