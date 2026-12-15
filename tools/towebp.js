// 제품이미지/*.png → 제품이미지/webp/*-960.webp, *-1600.webp
// 사진 배경(스튜디오 회색)을 사이트 배경 #121214로 내려, 페이지에서 회색 원판이 보이지 않게 한다. 원본 PNG는 바꾸지 않는다.
// 실행: npm i sharp  후  node tools/towebp.js <프로젝트 폴더>
const sharp = require('sharp');
const PAGE = [0x12, 0x12, 0x14];
function solve(A, b) { // 정규방정식 (작은 행렬)
  const n = A[0].length, M = Array.from({ length: n }, () => Array(n + 1).fill(0));
  for (let r = 0; r < A.length; r++) for (let i = 0; i < n; i++) { for (let j = 0; j < n; j++) M[i][j] += A[r][i] * A[r][j]; M[i][n] += A[r][i] * b[r]; }
  for (let i = 0; i < n; i++) { let p = i; for (let k = i + 1; k < n; k++) if (Math.abs(M[k][i]) > Math.abs(M[p][i])) p = k; [M[i], M[p]] = [M[p], M[i]];
    for (let k = 0; k < n; k++) if (k !== i) { const f = M[k][i] / M[i][i]; for (let j = i; j <= n; j++) M[k][j] -= f * M[i][j]; } }
  return M.map((r, i) => r[n] / r[i]);
}
async function darken(src, T = 34, TU = 12) { // src: 파일 경로 또는 버퍼 // T: 어두운 쪽(그림자), TU: 밝은 쪽(제품)
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, L = i => (data[i] * 0.2126 + data[i + 1] * 0.7152 + data[i + 2] * 0.0722);
  const rows = [], vals = [], feat = (x, y) => { const u = x / W - 0.5, v = y / H; return [1, v, v * v, u * u]; };
  for (let y = 0; y < H; y += 6) for (let x = 0; x < W; x += 6) {
    const u = x / W, v = y / H;
    const ring = v < 0.08 || u < 0.07 || u > 0.93 || (v > 0.92 && (u < 0.25 || u > 0.75));
    if (ring) { rows.push(feat(x, y)); vals.push(L((y * W + x) * 3)); }
  }
  const k = solve(rows, vals), out = Buffer.alloc(data.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, f = feat(x, y), bg = k[0] * f[0] + k[1] * f[1] + k[2] * f[2] + k[3] * f[3];
    const diff = L(i) - bg, d = Math.abs(diff), w = Math.min(1, Math.max(0, d / (diff > 0 ? TU : T))), s = w * w * (3 - 2 * w); // 0=배경, 1=제품
    for (let c = 0; c < 3; c++) {
      const v = data[i + c], asBg = PAGE[c] + (v - bg) * 0.55; // 배경 결은 조금 남긴다
      out[i + c] = Math.max(0, Math.min(255, Math.round(asBg * (1 - s) + v * s)));
    }
  }
  return sharp(out, { raw: { width: W, height: H, channels: 3 } });
}
// 2026-12-11 사진: 오른쪽 아래(1008~1055, 720~767)에 생성 도구의 ✦ 표시가 있다.
// 1) 그 칸을 바로 왼쪽 배경으로 덮는다(MARK, 가장자리는 섞음). 잘라내면 제품이 화면에 꽉 차서 사이트에서 잘린다.
// 2) 제품 색을 지키려고 배경을 따로 어둡게 하지 않는다(darken은 검은 제품까지 눌렀음).
//    대신 타원으로 가장자리를 #121214로 녹여, 회색 배경이 위에서 비추는 조명처럼 보이게 한다.
const MARK = { x: 996, y: 708, w: 72, h: 72, from: -80 };   // from: 가져올 칸의 가로 이동(px)
const sm = t => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
async function cleanPhoto(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height, d = Buffer.from(data);
  for (let y = MARK.y; y < MARK.y + MARK.h; y++) for (let x = MARK.x; x < MARK.x + MARK.w; x++) {
    const e = Math.min(x - MARK.x, y - MARK.y, MARK.x + MARK.w - 1 - x, MARK.y + MARK.h - 1 - y) / 10, k = sm(e);
    const i = (y * W + x) * 3, j = (y * W + x + MARK.from) * 3;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(data[j + c] * k + data[i + c] * (1 - k));
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - W / 2) / (W / 2), dy = (y - H * 0.48) / (H / 2), r = Math.sqrt(dx * dx + dy * dy);
    const a = sm((1.02 - r) / 0.34) * sm(Math.min(x, y, W - 1 - x, H - 1 - y) / 24);   // 가운데(r<0.68)는 그대로
    const i = (y * W + x) * 3;
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(d[i + c] * a + PAGE[c] * (1 - a));
  }
  return sharp(d, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}
const fs = require('fs'); const path = require('path');
const dir = process.argv[2]; const src = path.join(dir, '제품이미지'); const out = path.join(src, 'webp');
fs.mkdirSync(out, { recursive: true });
(async () => {
  let n = 0, size = 0;
  for (const f of fs.readdirSync(src).filter(f => /^ullim_.*\.png$/.test(f) && f !== 'ullim_lineup.png')) {
    const buf = await cleanPhoto(path.join(src, f));
    for (const w of [960, 1600]) {
      const o = path.join(out, f.replace('.png', `-${w}.webp`));
      await sharp(buf).resize({ width: w, kernel: 'lanczos3' }).webp({ quality: 88, effort: 6, smartSubsample: true }).toFile(o);
      n++; size += fs.statSync(o).size;
    }
  }
  console.log(n, 'files', (size / 1048576).toFixed(2) + 'MB');
})();
