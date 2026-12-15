// 로고/*.png(불투명 배경 + 오른쪽 아래 생성 도구 ✦ 표시) → 로고/web/*.png (투명 배경, 여백 없이 잘라냄)
// 원본은 바꾸지 않는다. 실행: node tools/logo.js <프로젝트 폴더>
const sharp = require('sharp'); const fs = require('fs'); const path = require('path');
const dir = path.join(process.argv[2], '로고'); const out = path.join(dir, 'web');
fs.mkdirSync(out, { recursive: true });

// 배경색을 투명으로 바꾼다(color-to-alpha). 글자·심볼 가장자리의 부드러운 경계는 반투명으로 남는다.
async function cut(file, name, { pad = 0, square = false, size } = {}) {
  const { data, info } = await sharp(path.join(dir, file)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const inMark = (x, y) => x > W * 0.82 && y > H * 0.78;          // ✦ 표시 자리
  // 배경색: 테두리 픽셀의 중앙값
  const ring = [[], [], []];
  for (let x = 0; x < W; x += 3) for (const y of [2, H - 3]) if (!inMark(x, y)) for (let c = 0; c < 3; c++) ring[c].push(data[(y * W + x) * 3 + c]);
  const bg = ring.map(a => a.sort((p, q) => p - q)[a.length >> 1]);
  const rgba = Buffer.alloc(W * H * 4);
  let x0 = W, y0 = H, x1 = 0, y1 = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 3, o = (y * W + x) * 4;
    let a = 0;
    for (let c = 0; c < 3; c++) { const v = data[i + c], b = bg[c]; a = Math.max(a, v > b ? (v - b) / (255 - b) : (b - v) / b); }
    a = a < 0.1 || inMark(x, y) ? 0 : Math.min(1, (a - 0.1) / 0.9);   // 배경 얼룩(10% 미만)은 지움
    if (a > 0) {
      for (let c = 0; c < 3; c++) rgba[o + c] = Math.max(0, Math.min(255, Math.round((data[i + c] - bg[c]) / a + bg[c])));
      rgba[o + 3] = Math.round(a * 255);
      if (a > 0.5) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    }
  }
  let w = x1 - x0 + 1 + pad * 2, h = y1 - y0 + 1 + pad * 2, l = x0 - pad, t = y0 - pad;
  if (square) { const s = Math.max(w, h); l -= (s - w) >> 1; t -= (s - h) >> 1; w = h = s; }
  let img = sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).extract({ left: l, top: t, width: w, height: h });
  if (size) img = sharp(await img.png().toBuffer()).resize(size, size);
  await img.png({ compressionLevel: 9 }).toFile(path.join(out, name));
  console.log(name, w + 'x' + h, 'bg', bg.join(','), 'ratio', (w / h).toFixed(3));
}
(async () => {
  await cut('ullimlab_logo_horizontal_dark.png', 'logo_dark.png', { pad: 2 });
  await cut('ullimlab_logo_horizontal_light.png', 'logo_light.png', { pad: 2 });
  await cut('ullimlab_symbol.png', 'symbol.png', { pad: 56, square: true, size: 256 });
})();
