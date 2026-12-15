// 링크 미리보기 그림(1200×630 JPG)을 장소 사진으로 만든다.
// 사용: node tools/og.js <프로젝트 폴더>  (sharp 필요)
const sharp = require('sharp'), fs = require('fs'), path = require('path');
const dir = path.join(process.argv[2], '제품이미지');
const FROM = { home: 'showroom', one: 'one_room', halo: 'halo_bedroom', studio: 'studio_shelf', buds: 'buds_office' };
(async () => {
  fs.mkdirSync(path.join(dir, 'og'), { recursive: true });
  for (const [name, src] of Object.entries(FROM)) {
    const out = path.join(dir, 'og', name + '.jpg');
    const i = await sharp(path.join(dir, 'webp', 'place_' + src + '-1600.webp')).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 86, mozjpeg: true }).toFile(out);
    console.log(name, i.width, i.height, i.size);
  }
})();
