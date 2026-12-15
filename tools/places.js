// 제품이미지/장소/<제품>_<장소>.(webp|png) → 제품이미지/webp/place_<이름>-960.webp, -1600.webp (원본은 바꾸지 않는다)
// 오른쪽 아래 생성 도구의 ✦ 표시는 반투명 흰색이라, 섞인 흰색만큼 되돌려 밑의 결을 살린다. 제품이미지를 쓰는 towebp.js와 같은 처리 목적.
// 실행: npm i sharp  후  node tools/places.js <프로젝트 폴더>
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const NAME = { 'one_원룸': 'one_room', 'one_호텔객실': 'one_hotel', 'halo_침실': 'halo_bedroom', 'halo_카페': 'halo_cafe', 'studio_거실': 'studio_living', 'studio_브랜드쇼룸': 'studio_shop', 'studio_책장': 'studio_shelf', 'buds_지하철': 'buds_subway', 'buds_사무실': 'buds_office', 'ullim_마포쇼룸': 'showroom' };
const REF = 'buds_지하철';              // 표시 밑이 고른 검은 코트라서 표시의 진하기를 재기에 좋다
const MX = 1224, MY = 636, R = 27;      // 1344×756 사진에서 표시의 가운데(화소 사이 1223.5, 635.5)와 반지름
const dir = path.join(process.argv[2], '제품이미지'), src = path.join(dir, '장소'), out = path.join(dir, 'webp');
const med = a => a.sort((x, y) => x - y)[a.length >> 1];
const load = f => sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
(async () => {
  const files = fs.readdirSync(src).filter(f => NAME[path.parse(f).name]);
  const ref = await load(path.join(src, files.find(f => f.startsWith(REF)))), W = ref.info.width, d = ref.data;
  const N = 2 * R + 1, raw = [], at = (x, y) => y * N + x;
  const ring = []; for (let y = -R - 8; y <= R + 8; y++) for (let x = -R - 8; x <= R + 8; x++) if (Math.abs(x) + Math.abs(y) > R + 6) for (let c = 0; c < 3; c++) (ring[c] = ring[c] || []).push(d[((MY + y) * W + MX + x) * 3 + c]);
  const bg = ring.map(med);
  for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { let s = 0; for (let c = 0; c < 3; c++) s += (d[((MY + y) * W + MX + x) * 3 + c] - bg[c]) / (255 - bg[c]); raw.push(s / 3); }
  // 표시는 여덟 방향으로 대칭: 평균을 내어 천의 결을 지운다
  const A = raw.map((_, i) => { const x = i % N - R, y = (i / N | 0) - R; let s = 0; const m = v => Math.max(-R, Math.min(R, -v - 1)); for (const [a, b] of [[x, y], [m(x), y], [x, m(y)], [m(x), m(y)], [y, x], [m(y), x], [y, m(x)], [m(y), m(x)]]) s += raw[at(a + R, b + R)]; return s / 8; });
  const top = med(A.filter(v => v > 0.2));
  const alpha = A.map(v => v < 0.035 ? 0 : v > top * 0.9 ? top : v);
  console.log('표시 진하기', top.toFixed(3));
  for (const f of files) {
    const { data, info } = await load(path.join(src, f));
    if (info.width !== 1344 || info.height !== 756) throw new Error(f + ': 1344×756이 아니면 표시 위치(MX, MY, R)를 다시 잰다');
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const a = alpha[at(x + R, y + R)]; if (a) for (let c = 0; c < 3; c++) { const i = ((MY + y) * W + MX + x) * 3 + c; data[i] = Math.max(0, Math.min(255, Math.round((data[i] - a * 255) / (1 - a)))); } }
    // 표시의 테두리 1~2화소는 압축으로 흐려져 있어, 양옆의 성한 화소로 메운다
    const edge = (x, y) => Math.abs(x) <= R && Math.abs(y) <= R && alpha[at(x + R, y + R)] !== 0 && [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].some(([a, b]) => !(Math.abs(x + a) <= R && Math.abs(y + b) <= R && alpha[at(x + a + R, y + b + R)] === top))
      || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => Math.abs(x + a) <= R && Math.abs(y + b) <= R && alpha[at(x + a + R, y + b + R)] !== 0 && !(Math.abs(x) <= R && Math.abs(y) <= R && alpha[at(x + R, y + R)] !== 0));
    const was = Buffer.from(data);
    for (let y = -R - 1; y <= R + 1; y++) for (let x = -R - 1; x <= R + 1; x++) if (edge(x, y)) {
      const sum = [0, 0, 0]; let w = 0;
      for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (!edge(x + a, y + b)) { const k = 1 / (a * a + b * b) ** 1.5; w += k; for (let c = 0; c < 3; c++) sum[c] += k * was[((MY + y + b) * W + MX + x + a) * 3 + c]; }
      for (let c = 0; c < 3; c++) data[((MY + y) * W + MX + x) * 3 + c] = Math.round(sum[c] / w);
    }
    const img = await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png().toBuffer();
    for (const w of [960, 1600]) await sharp(img).resize({ width: w, kernel: 'lanczos3' }).webp({ quality: 84, effort: 6, smartSubsample: true }).toFile(path.join(out, `place_${NAME[path.parse(f).name]}-${w}.webp`));
  }
})();
