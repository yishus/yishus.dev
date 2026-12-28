import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";

const OG_WIDTH = 1200;
const OG_HEIGHT = 630;

const fontPath = path.join(
  import.meta.dir,
  "fonts",
  "libre-baskerville-regular.ttf",
);
const fontData = fs.readFileSync(fontPath);

const PALETTES: Array<[string, string, string]> = [
  ["#ff7235", "#ffaa78", "#ff5a1f"], // warm peach / coral
  ["#4d88ff", "#9c7bff", "#6ec6ff"], // cobalt / periwinkle
  ["#47b881", "#95d5b2", "#2d9d78"], // sage / eucalyptus
  ["#e06d80", "#f4a792", "#c85570"], // dusty rose / terracotta
  ["#e8a838", "#f4d078", "#d9822b"], // warm ochre / amber
];

interface StrokePath {
  d: string;
  width: number;
  opacity: number;
}

const hashString = (seed: string): number => {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
};

const createRng = (seed: string) => {
  let h = hashString(seed);
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const pointsToSmoothPath = (
  pts: Array<[number, number]>,
  closed = false,
): string => {
  if (pts.length < 2) return "";
  const list = closed ? [...pts, pts[0]!] : pts;
  let d = `M ${list[0]![0].toFixed(1)} ${list[0]![1].toFixed(1)}`;

  for (let i = 0; i < list.length - 1; i++) {
    const p0 =
      i === 0
        ? closed
          ? pts[pts.length - 1]!
          : list[0]!
        : list[i - 1]!;
    const p1 = list[i]!;
    const p2 = list[i + 1]!;
    const p3 =
      i + 2 >= list.length
        ? closed
          ? pts[1]!
          : list[list.length - 1]!
        : list[i + 2]!;

    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return closed ? `${d} Z` : d;
};

// 1. Nested orbital Lissajous ribbons drifting organically outward
const buildOrbitalRibbon = (
  rng: () => number,
  cx: number,
  cy: number,
): StrokePath[] => {
  const paths: StrokePath[] = [];
  const numLoops = 9;
  const f1 = 2 + Math.floor(rng() * 2);
  const f2 = 3 + Math.floor(rng() * 2);
  const phaseBase = rng() * Math.PI;

  for (let l = 0; l < numLoops; l++) {
    const pts: Array<[number, number]> = [];
    const frac = l / (numLoops - 1);
    const scaleX = 50 + frac * 116;
    const scaleY = 62 + frac * 126;
    const rot = (frac - 0.5) * 0.78 + (rng() - 0.5) * 0.14;
    const cosR = Math.cos(rot);
    const sinR = Math.sin(rot);
    const warp = frac * 22;

    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const lx = Math.sin(a * f1 + phaseBase + frac * 0.5) * scaleX;
      const ly = Math.cos(a * f2 + frac * 0.4) * scaleY;
      const dx = Math.sin(a * 3 + l) * warp * 0.4;
      const dy = Math.cos(a * 2 + l * 1.3) * warp * 0.4;
      pts.push([cx + lx * cosR - ly * sinR + dx, cy + lx * sinR + ly * cosR + dy]);
    }
    paths.push({
      d: pointsToSmoothPath(pts, true),
      width: 1.1 + (1 - frac) * 0.45,
      opacity: 0.38 + (1 - frac) * 0.52,
    });
  }

  return paths;
};

// 2. Organic warped topographic contour rings
const buildContourRings = (
  rng: () => number,
  cx: number,
  cy: number,
): StrokePath[] => {
  const paths: StrokePath[] = [];
  const rings = 13;
  const p1 = rng() * Math.PI * 2;
  const p2 = rng() * Math.PI * 2;
  const p3 = rng() * Math.PI * 2;
  const driftAngle = rng() * Math.PI * 2;
  const k1 = 2 + Math.floor(rng() * 2);
  const k2 = 3 + Math.floor(rng() * 3);

  for (let rIdx = 0; rIdx < rings; rIdx++) {
    const frac = rIdx / (rings - 1);
    const baseR = 26 + frac * 158;
    const offX = Math.cos(driftAngle) * frac * 26;
    const offY = Math.sin(driftAngle) * frac * 22;
    const pts: Array<[number, number]> = [];
    const steps = 72;

    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wave =
        Math.sin(a * k1 + p1 + frac * 0.8) * (10 + frac * 22) +
        Math.cos(a * k2 + p2 - frac * 0.6) * (6 + frac * 14) +
        Math.sin(a * 5 + p3) * (2 + frac * 6);
      const rad = baseR + wave;
      pts.push([cx + offX + Math.cos(a) * rad, cy + offY + Math.sin(a) * rad * 1.08]);
    }

    paths.push({
      d: pointsToSmoothPath(pts, true),
      width: 1.05 + (1 - frac) * 0.45,
      opacity: 0.34 + (1 - frac) * 0.58,
    });
  }

  return paths;
};

// 3. Parallel plotter hairlines swelling over a radial interference field
const buildWaveField = (
  rng: () => number,
  cx: number,
  cy: number,
): StrokePath[] => {
  const paths: StrokePath[] = [];
  const lines = 22;
  const width = 340;
  const height = 360;
  const tilt = (rng() - 0.5) * 0.25;
  const cosT = Math.cos(tilt);
  const sinT = Math.sin(tilt);
  const peakA = { x: (rng() - 0.5) * 70, y: (rng() - 0.5) * 60 };
  const peakB = { x: -peakA.x * 0.8 + 40, y: -peakA.y * 0.8 - 30 };

  for (let l = 0; l < lines; l++) {
    const frac = l / (lines - 1);
    const baseY = (frac - 0.5) * height;
    const pts: Array<[number, number]> = [];
    const steps = 48;

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const lx = (u - 0.5) * width;
      const d1 = Math.hypot(lx - peakA.x, baseY - peakA.y);
      const d2 = Math.hypot(lx - peakB.x, baseY - peakB.y);
      const env = Math.sin(u * Math.PI);
      const lift =
        (Math.exp(-(d1 * d1) / 8500) * 64 - Math.exp(-(d2 * d2) / 7200) * 42) *
        env;
      const ly = baseY - lift;
      const rx = lx * cosT - ly * sinT;
      const ry = lx * sinT + ly * cosT;
      pts.push([cx + rx, cy + ry]);
    }

    const edgeFade = 1 - Math.abs(frac - 0.5) * 1.1;
    paths.push({
      d: pointsToSmoothPath(pts),
      width: 1.25,
      opacity: Math.max(0.28, Math.min(0.92, edgeFade + 0.15)),
    });
  }

  return paths;
};

// 4. Nested rotating polygons creating delicate moiré twist
const buildTwistedFrames = (
  rng: () => number,
  cx: number,
  cy: number,
): StrokePath[] => {
  const paths: StrokePath[] = [];
  const sides = 4 + Math.floor(rng() * 3); // 4, 5, or 6 sides
  const frames = 16;
  const twistTotal = (0.9 + rng() * 0.8) * (rng() > 0.5 ? 1 : -1);
  const startAngle = rng() * Math.PI;

  for (let f = 0; f < frames; f++) {
    const frac = f / (frames - 1);
    const r = 24 + Math.pow(frac, 1.08) * 165;
    const angle = startAngle + frac * twistTotal;
    const verts: Array<[number, number]> = [];

    for (let v = 0; v < sides; v++) {
      const a = angle + (v / sides) * Math.PI * 2;
      const wobble = 1 + Math.sin(a * 2 + f * 0.4) * 0.04;
      verts.push([cx + Math.cos(a) * r * wobble, cy + Math.sin(a) * r * wobble]);
    }

    const d =
      verts
        .map((pt, idx) => `${idx === 0 ? "M" : "L"} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`)
        .join(" ") + " Z";

    paths.push({
      d,
      width: 1.05 + (1 - frac) * 0.4,
      opacity: 0.32 + (1 - frac) * 0.6,
    });
  }

  return paths;
};

// 5. Graceful dipole / vortex flow-field filaments curving around anchor
const buildDipoleFilaments = (
  rng: () => number,
  cx: number,
  cy: number,
): StrokePath[] => {
  const paths: StrokePath[] = [];
  const count = 16;
  const poleDist = 72 + rng() * 34;
  const baseRot = (rng() - 0.5) * 1.2;
  const cosR = Math.cos(baseRot);
  const sinR = Math.sin(baseRot);

  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const sign = i % 2 === 0 ? 1 : -1;
    const layer = Math.floor(i / 2) / (count / 2 - 1); // 0..1
    const spread = 38 + layer * 145;
    const pts: Array<[number, number]> = [];
    const steps = 40;

    for (let s = 0; s <= steps; s++) {
      const t = s / steps; // 0..1 from one pole to the other
      const theta = t * Math.PI;
      const lx = Math.cos(theta) * poleDist * (1 + layer * 0.65);
      const ly =
        sign *
        Math.pow(Math.sin(theta), 0.9) *
        spread *
        (1 + Math.sin(theta * 3 + i) * 0.08);
      pts.push([cx + lx * cosR - ly * sinR, cy + lx * sinR + ly * cosR]);
    }

    paths.push({
      d: pointsToSmoothPath(pts),
      width: 1.1 + (1 - layer) * 0.4,
      opacity: 0.36 + (1 - layer) * 0.56,
    });
  }

  return paths;
};

const DRAWING_BUILDERS = [
  buildOrbitalRibbon,
  buildContourRings,
  buildWaveField,
  buildTwistedFrames,
  buildDipoleFilaments,
];

const makeSoftGrainyBlobBg = async (
  seed: string,
  palette: [string, string, string],
): Promise<Buffer> => {
  const rng = createRng(`${seed}-blob`);

  const blobs = [
    {
      cx: 910 + Math.round((rng() - 0.5) * 60),
      cy: 265 + Math.round((rng() - 0.5) * 70),
      rx: 215 + Math.round(rng() * 45),
      ry: 165 + Math.round(rng() * 35),
      color: palette[0],
      opacity: 0.46,
      rot: Math.round((rng() - 0.5) * 50),
    },
    {
      cx: 855 + Math.round((rng() - 0.5) * 70),
      cy: 390 + Math.round((rng() - 0.5) * 60),
      rx: 175 + Math.round(rng() * 40),
      ry: 140 + Math.round(rng() * 35),
      color: palette[1],
      opacity: 0.4,
      rot: Math.round((rng() - 0.5) * 50),
    },
    {
      cx: 1015 + Math.round((rng() - 0.5) * 60),
      cy: 365 + Math.round((rng() - 0.5) * 90),
      rx: 165 + Math.round(rng() * 40),
      ry: 150 + Math.round(rng() * 35),
      color: palette[2],
      opacity: 0.35,
      rot: Math.round((rng() - 0.5) * 50),
    },
  ];

  const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="${OG_WIDTH}" height="${OG_HEIGHT}" viewBox="0 0 ${OG_WIDTH} ${OG_HEIGHT}">
    <rect width="${OG_WIDTH}" height="${OG_HEIGHT}" fill="#f5f4f0" />
    ${blobs
      .map(
        (b) =>
          `<ellipse cx="${b.cx}" cy="${b.cy}" rx="${b.rx}" ry="${b.ry}" fill="${b.color}" fill-opacity="${b.opacity}" transform="rotate(${b.rot} ${b.cx} ${b.cy})" />`,
      )
      .join("")}
  </svg>`;

  const blurred = await sharp(Buffer.from(svgStr)).blur(60).png().toBuffer();

  // Subtle uniform analog film grain
  const grain = Buffer.alloc(OG_WIDTH * OG_HEIGHT * 4);
  for (let i = 0; i < OG_WIDTH * OG_HEIGHT; i++) {
    const v = Math.floor(((rng() + rng()) / 2) * 255);
    const idx = i * 4;
    grain[idx] = v;
    grain[idx + 1] = v;
    grain[idx + 2] = v;
    grain[idx + 3] = 17;
  }
  const grainPng = await sharp(grain, {
    raw: { width: OG_WIDTH, height: OG_HEIGHT, channels: 4 },
  })
    .png()
    .toBuffer();

  return sharp(blurred)
    .composite([{ input: grainPng, blend: "overlay" }])
    .png()
    .toBuffer();
};

export const generateOGImage = async (
  title: string,
  filename: string,
  outputPath: string,
): Promise<void> => {
  const rng = createRng(`${filename}-art`);

  const palette = PALETTES[Math.floor(rng() * PALETTES.length)]!;
  const builder =
    DRAWING_BUILDERS[Math.floor(rng() * DRAWING_BUILDERS.length)]!;
  const paths = builder(rng, 910, 315);

  const fontSize =
    title.length > 40 ? "42px" : title.length > 24 ? "48px" : "56px";

  const [bgBuffer, overlaySvg] = await Promise.all([
    makeSoftGrainyBlobBg(filename, palette),
    satori(
      <div
        style={{
          width: `${OG_WIDTH}px`,
          height: `${OG_HEIGHT}px`,
          display: "flex",
          position: "relative",
          fontFamily: "Libre Baskerville",
        }}
      >
        <svg
          width={OG_WIDTH}
          height={OG_HEIGHT}
          viewBox={`0 0 ${OG_WIDTH} ${OG_HEIGHT}`}
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          {paths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              fill="none"
              stroke="#141312"
              strokeWidth={p.width}
              strokeOpacity={p.opacity}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>

        <div
          style={{
            width: "660px",
            height: `${OG_HEIGHT}px`,
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "flex-start",
            padding: "80px 36px 80px 104px",
          }}
        >
          <h1
            style={{
              fontFamily: "Libre Baskerville",
              fontWeight: 400,
              fontSize,
              lineHeight: 1.2,
              letterSpacing: "-0.02em",
              color: "#141312",
              margin: 0,
            }}
          >
            {title}
          </h1>
        </div>
      </div>,
      {
        width: OG_WIDTH,
        height: OG_HEIGHT,
        fonts: [
          {
            name: "Libre Baskerville",
            data: fontData,
            weight: 400,
            style: "normal",
          },
        ],
      },
    ),
  ]);

  const overlayPng = await sharp(Buffer.from(overlaySvg)).png().toBuffer();

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  await sharp(bgBuffer)
    .composite([{ input: overlayPng }])
    .png({ compressionLevel: 9 })
    .toFile(outputPath);
};
