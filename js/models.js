/* 울림랩 · 3D 모델 공용 (Three.js 기본 도형만 사용, 외부 모델 파일 없음)
   window.Ullim 에 모델·무대 함수를 올려 홈(scenes.js)과 상세페이지(viewer.js)가 같이 쓴다. */
(function () {
  'use strict';

  var THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  var threePromise = null;
  function loadThree() {
    if (!threePromise) threePromise = import(THREE_URL);
    return threePromise;
  }

  var C = { dark: 0x19191b, metal: 0x77777c, accent: 0xff5a1f };

  // ---------- 공용 재료 ----------
  function roundedProfile(T, r, h, rb, rt) {
    var pts = [new T.Vector2(0, 0)];
    var i, a, n = 8;
    for (i = 0; i <= n; i++) {
      a = -Math.PI / 2 + (i / n) * (Math.PI / 2);
      pts.push(new T.Vector2(r - rb + Math.cos(a) * rb, rb + Math.sin(a) * rb));
    }
    for (i = 0; i <= n; i++) {
      a = (i / n) * (Math.PI / 2);
      pts.push(new T.Vector2(r - rt + Math.cos(a) * rt, h - rt + Math.sin(a) * rt));
    }
    pts.push(new T.Vector2(0, h));
    return pts;
  }

  // 타공 그릴 텍스처. paint(bg, hole)로 색을 다시 칠할 수 있음
  // k: 해상도 배수, step: 구멍 간격(px), hr: 구멍 반지름(px)
  function grilleTexture(T, repeatX, k, step, hr) {
    k = k || 1; step = (step || 13) * k; hr = (hr || 3.4) * k;
    var cv = document.createElement('canvas');
    cv.width = 1536 * k; cv.height = 512 * k;
    var g = cv.getContext('2d');
    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = T.RepeatWrapping;
    tex.repeat.x = repeatX || 1;
    tex.anisotropy = 8;
    function paint(bg, hole) {
      g.fillStyle = bg;
      g.fillRect(0, 0, cv.width, cv.height);
      g.fillStyle = hole;
      var row = 0;
      for (var y = step / 2; y < cv.height; y += step * 0.87, row++) {
        for (var x = (row % 2 ? step / 2 : 0); x < cv.width + step; x += step) {
          g.beginPath(); g.arc(x, y, hr, 0, Math.PI * 2); g.fill();
        }
      }
      tex.needsUpdate = true;
    }
    return { tex: tex, paint: paint };
  }

  // 나뭇결은 가로(u)로 흐른다. 상자 옆면에서는 세로, 윗면에서는 좌우로 보인다
  function woodTexture(T) {
    var cv = document.createElement('canvas');
    cv.width = 1024; cv.height = 1024;
    var g = cv.getContext('2d'), i, x, y, a;
    g.fillStyle = '#5c4029';
    g.fillRect(0, 0, 1024, 1024);
    function line(y0, w, col, amp, ph) {
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath();
      for (x = -16; x <= 1040; x += 16) g.lineTo(x, y0 + Math.sin(x * 0.004 + ph) * amp + Math.sin(x * 0.011 + ph * 2) * amp * 0.35);
      g.stroke();
    }
    for (i = 0; i < 46; i++) { y = Math.random() * 1024; a = 0.05 + Math.random() * 0.12; line(y, 8 + Math.random() * 26, (i % 2 ? 'rgba(34,18,10,' : 'rgba(140,88,56,') + a + ')', 9, y * 0.006); }
    for (i = 0; i < 420; i++) { y = Math.random() * 1024; a = 0.12 + Math.random() * 0.3; line(y, 0.6 + Math.random() * 1.6, (Math.random() < 0.7 ? 'rgba(30,15,8,' : 'rgba(150,98,64,') + a + ')', 9, y * 0.006); }
    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping;
    tex.repeat.set(0.4, 0.6);
    tex.anisotropy = 8;
    return tex;
  }

  function shadowTexture(T) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    var g = cv.getContext('2d');
    var grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(0,0,0,0.75)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    return new T.CanvasTexture(cv);
  }

  function addShadow(T, root, size) {
    var sh = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map: shadowTexture(T), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = -0.005;
    root.add(sh);
    return sh;
  }

  function roundedRect(T, w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }

  // ---------- ULLIM ONE ----------
  var R = 1;              // 반지름 (지름 9.2cm 기준 1)
  var BASE_H = 0.32;
  var GRILLE_H = 2.1;
  var CAP_H = 0.6;

  // 색상별 값과 부품 위치 (2026-12-11 사진 기준. 사진마다 고리와 단자 덮개 위치가 다르다)
  // loop: 천 고리, port: 충전 단자 덮개 [각도, 높이]. 높이는 바닥이 0
  var ONE = {
    charcoal: { body: 0x313438, grille: '#313438', hole: '#030304', ring: 0xf04a12, pad: 0x2b2e32, loop: [1.1, 2.28], loopColor: 0x111112, port: [1.72, 0.5] },
    sand:     { body: 0xb9ad97, grille: '#b5a992', hole: '#2b2721', ring: 0xf04a12, pad: 0xb3a791, loop: [0.45, 2.86], loopColor: 0xa99d87, port: [1.72, 0.215] },
    orange:   { body: 0xdb430d, grille: '#d8420e', hole: '#2a0d04', ring: 0x1b1b1d, pad: 0x222224, loop: null, port: [1.72, 0.215] }
  };

  function buildOne(T, color) {
    var mBody = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0 });   // 무광 플라스틱
    var mPad = new T.MeshStandardMaterial({ roughness: 0.6 });
    var mLoop = new T.MeshStandardMaterial({ roughness: 1, side: T.DoubleSide });
    var mDark = new T.MeshStandardMaterial({ color: C.dark, roughness: 0.8 });
    var mMetal = new T.MeshStandardMaterial({ color: C.metal, roughness: 0.3, metalness: 0.85 });
    var mRing = new T.MeshStandardMaterial({ roughness: 0.5 });
    var gr = grilleTexture(T, 1, 2, 16, 5);   // 지름에 구멍 약 31개
    var mGrille = new T.MeshStandardMaterial({ map: gr.tex, bumpMap: gr.tex, bumpScale: 0.6, roughness: 0.7, metalness: 0.05 });

    var root = new T.Group();
    var p = {};

    p.base = new T.Mesh(new T.LatheGeometry(roundedProfile(T, R, BASE_H, 0.22, 0.015), 96), mBody);

    p.grille = new T.Group();
    var shell = new T.Mesh(new T.CylinderGeometry(R * 0.985, R * 0.985, GRILLE_H, 96, 1, true), mGrille);
    shell.position.y = GRILLE_H / 2;
    var core = new T.Mesh(new T.CylinderGeometry(R * 0.96, R * 0.96, GRILLE_H, 48), mDark);
    core.position.y = GRILLE_H / 2;
    p.grille.add(core, shell);

    p.cap = new T.Group();
    // 윗면: 얕게 파인 접시 → 납작한 링 → 안쪽 판과 전원 버튼
    var top = roundedProfile(T, R, CAP_H, 0.015, 0.24);
    top.pop();
    top.push(new T.Vector2(0.64, CAP_H), new T.Vector2(0.62, CAP_H - 0.025), new T.Vector2(0, CAP_H - 0.025));
    var capBody = new T.Mesh(new T.LatheGeometry(top, 96), mBody);
    var pad = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.02, 64), mPad);
    pad.position.y = CAP_H - 0.005;
    var ring = new T.Mesh(new T.TorusGeometry(0.46, 0.034, 16, 96), mRing);
    ring.rotation.x = Math.PI / 2; ring.scale.z = 0.7;
    ring.position.y = CAP_H + 0.012;
    var btn = new T.Mesh(new T.LatheGeometry(roundedProfile(T, 0.17, 0.03, 0.005, 0.012), 48), mPad);
    btn.position.y = CAP_H;
    p.cap.add(capBody, pad, ring, btn);

    // 천 고리: 옆으로 나온 납작한 띠 (그릴에 붙어 함께 움직인다)
    var loopShape = new T.CatmullRomCurve3([
      new T.Vector3(-0.06, 0.045, 0), new T.Vector3(0.1, 0.05, 0), new T.Vector3(0.19, 0, 0), new T.Vector3(0.1, -0.05, 0), new T.Vector3(-0.06, -0.045, 0)
    ]);
    var lp = loopShape.getPoints(24), lv = [], li = [];
    lp.forEach(function (q, i) {
      lv.push(q.x, q.y, -0.085, q.x, q.y, 0.085);
      if (i) { var a = (i - 1) * 2; li.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    var lg = new T.BufferGeometry();
    lg.setAttribute('position', new T.Float32BufferAttribute(lv, 3));
    lg.setIndex(li); lg.computeVertexNormals();
    var loop = new T.Mesh(lg, mLoop);
    // 충전 단자 덮개: 모서리가 둥근 판
    var port = new T.Mesh(new T.ExtrudeGeometry(roundedRect(T, 0.36, 0.2, 0.09), { depth: 0.06, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 12 }), mBody);
    p.grille.add(loop, port);

    p.driver = new T.Group();
    var dcone = new T.Mesh(new T.LatheGeometry([
      new T.Vector2(0.06, 0), new T.Vector2(0.2, 0.06), new T.Vector2(0.44, 0.2)
    ], 64), new T.MeshStandardMaterial({ color: 0x1c1c1f, roughness: 0.9, side: T.DoubleSide }));
    var dust = new T.Mesh(new T.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mDark);
    dust.position.y = 0.02;
    var surround = new T.Mesh(new T.TorusGeometry(0.47, 0.035, 12, 64), mDark);
    surround.rotation.x = Math.PI / 2; surround.position.y = 0.2;
    var magnet = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 0.2, 48), mMetal);
    magnet.position.y = -0.12;
    p.driver.add(dcone, dust, surround, magnet);

    function radiator() {
      var g = new T.Group();
      var plate = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.03, 64), mDark);
      var sur = new T.Mesh(new T.TorusGeometry(0.58, 0.03, 12, 64), mDark);
      sur.rotation.x = Math.PI / 2;
      var center = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.04, 48), mMetal);
      center.position.y = 0.01;
      g.add(plate, sur, center);
      return g;
    }
    p.rad1 = radiator();
    p.rad2 = radiator();

    root.add(p.base, p.grille, p.cap, p.driver, p.rad1, p.rad2);
    p.shadow = addShadow(T, root, 4);

    function setColor(name) {
      var f = ONE[name] || ONE.charcoal;
      mBody.color.setHex(f.body);
      mPad.color.setHex(f.pad);
      mRing.color.setHex(f.ring);
      gr.paint(f.grille, f.hole);
      loop.visible = !!f.loop;
      if (f.loop) {
        mLoop.color.setHex(f.loopColor);
        loop.position.set(Math.cos(f.loop[0]) * R * 0.97, f.loop[1] - BASE_H, Math.sin(f.loop[0]) * R * 0.97);
        loop.rotation.y = -f.loop[0];
      }
      port.position.set(Math.cos(f.port[0]) * (R - 0.065), f.port[1] - BASE_H, Math.sin(f.port[0]) * (R - 0.065));
      port.rotation.y = Math.PI / 2 - f.port[0];
    }
    setColor(color || 'charcoal');

    return { root: root, parts: p, setColor: setColor };
  }

  // 조립 상태(0) ↔ 분해 상태(1)의 각 부품 높이
  var POS = {
    base:   [0, -1.7],
    grille: [BASE_H, -1.38],
    rad2:   [0.9, 1.75],
    rad1:   [1.5, 2.55],
    driver: [2.05, 3.45],
    cap:    [BASE_H + GRILLE_H, 4.35]
  };

  function setExplode(parts, e) {
    Object.keys(POS).forEach(function (k) {
      parts[k].position.y = POS[k][0] + (POS[k][1] - POS[k][0]) * e;
    });
    parts.shadow.position.y = POS.base[0] + (POS.base[1] - POS.base[0]) * e - 0.005;
    var show = e > 0.02;   // 조립 상태에서는 안쪽 부품을 숨김
    parts.driver.visible = parts.rad1.visible = parts.rad2.visible = show;
  }

  // ---------- ULLIM HALO : 아래 스피커 + 검은 윗판 + 조명 ----------
  // n: 조명 모양 (2 = 구, 클수록 모서리가 둥근 상자에 가깝다. 사진마다 다르다)
  var HALO = {
    charcoal: { body: 0x2b2d30, grille: '#2b2d30', hole: '#030304', n: 2.6 },
    white:    { body: 0xbdbbb4, grille: '#bdbbb4', hole: '#1d1d1c', n: 2.1 }
  };

  // 초타원을 돌린 조명 갓
  function lampGeometry(T, rx, ry, n) {
    var pts = [], N = 56;
    for (var i = 0; i <= N; i++) {
      var a = -Math.PI / 2 + (i / N) * Math.PI, c = Math.max(Math.cos(a), 0), s = Math.sin(a);
      pts.push(new T.Vector2(rx * Math.pow(c, 2 / n), ry * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)));
    }
    return new T.LatheGeometry(pts, 72);
  }

  // 조명 색: 위는 밝고 아래로 갈수록 노란빛
  function lampTexture(T) {
    var cv = document.createElement('canvas');
    cv.width = 4; cv.height = 256;
    var g = cv.getContext('2d'), grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#f9dfc2'); grd.addColorStop(0.35, '#ffefdb'); grd.addColorStop(0.75, '#fbdcb3'); grd.addColorStop(1, '#e9b982');
    g.fillStyle = grd; g.fillRect(0, 0, 4, 256);
    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    return tex;
  }

  function buildHalo(T, color) {
    var mBody = new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0 });
    var mTop = new T.MeshStandardMaterial({ color: 0x1d1d1f, roughness: 0.55 });
    var mMark = new T.MeshStandardMaterial({ color: 0x3a3836, roughness: 0.7 });
    var mDark = new T.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.8 });
    var mLamp = new T.MeshBasicMaterial({ map: lampTexture(T), toneMapped: false });   // 스스로 빛나므로 조명에 안 물든다
    var r = 1.1, baseH = 0.23, grilleH = 1.182, rimH = 0.148;
    var gr = grilleTexture(T, 1, 2, 1536 / 72, 5.8);   // 둘레에 구멍 72개
    gr.tex.repeat.y = 0.5128;                    // 구멍 14줄이 위아래에서 잘리지 않는 높이
    gr.tex.offset.y = 1 - 0.5128;
    var mGrille = new T.MeshStandardMaterial({ map: gr.tex, bumpMap: gr.tex, bumpScale: 0.6, roughness: 0.65 });

    var root = new T.Group();
    var base = new T.Mesh(new T.LatheGeometry(roundedProfile(T, r, baseH, 0.13, 0.004), 96), mBody);
    var shell = new T.Mesh(new T.CylinderGeometry(r * 0.998, r * 0.998, grilleH, 96, 1, true), mGrille);
    shell.position.y = baseH + grilleH / 2;
    var rim = new T.Mesh(new T.LatheGeometry(roundedProfile(T, r, rimH, 0.004, 0.1), 96), mBody);
    rim.position.y = baseH + grilleH;
    var y = baseH + grilleH + rimH;
    var plate = new T.Mesh(new T.LatheGeometry(roundedProfile(T, r * 0.93, 0.07, 0.01, 0.03), 96), mTop);
    plate.position.y = y - 0.005;
    y += 0.065;
    var neck = new T.Mesh(new T.CylinderGeometry(0.56, 0.56, 0.07, 64), mDark);
    neck.position.y = y + 0.03;
    root.add(base, shell, rim, plate, neck);

    // 윗판 버튼 자리 3개
    [1.45, 1.72, 1.99].forEach(function (a) {
      var m = new T.Mesh(new T.TorusGeometry(0.07, 0.006, 8, 32), mMark);
      m.rotation.x = Math.PI / 2;
      m.position.set(Math.cos(a) * 0.82, y + 0.002, Math.sin(a) * 0.82);
      root.add(m);
    });
    // 충전 단자
    var usb = new T.Mesh(new T.CapsuleGeometry(0.028, 0.1, 6, 12), mDark);
    usb.rotation.set(0, Math.PI / 2 - 1.95, Math.PI / 2, 'YXZ');
    usb.position.set(Math.cos(1.95) * (r - 0.012), 0.145, Math.sin(1.95) * (r - 0.012));
    root.add(usb);

    var lamps = {};
    Object.keys(HALO).forEach(function (k) {
      var m = new T.Mesh(lampGeometry(T, 0.99, 0.91, HALO[k].n), mLamp);
      m.position.y = y + 0.93;
      lamps[k] = m; root.add(m);
    });
    var glow = new T.PointLight(0xffa860, 5, 5, 1.6);
    glow.position.set(0, y + 0.75, 0);
    root.add(glow);
    addShadow(T, root, 4.4);

    function setColor(name) {
      var k = HALO[name] ? name : 'charcoal', f = HALO[k];
      mBody.color.setHex(f.body);
      gr.paint(f.grille, f.hole);
      Object.keys(lamps).forEach(function (n) { lamps[n].visible = n === k; });
    }
    setColor(color || 'charcoal');
    return { root: root, setColor: setColor };
  }

  // ---------- ULLIM STUDIO : 북쉘프 한 쌍 ----------
  function weaveTexture(T) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    var g = cv.getContext('2d');
    g.fillStyle = '#3c3c3f'; g.fillRect(0, 0, 32, 32);
    g.fillStyle = '#1b1b1d'; g.fillRect(0, 0, 16, 16); g.fillRect(16, 16, 16, 16);
    var tex = new T.CanvasTexture(cv);
    tex.colorSpace = T.SRGBColorSpace;
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.repeat.set(70, 12);
    tex.anisotropy = 8;
    return tex;
  }

  function buildStudio(T, color) {
    var wood = woodTexture(T);
    var mCab = new T.MeshStandardMaterial({ roughness: 0.6 });
    var mFront = new T.MeshStandardMaterial({ color: 0x191b1f, roughness: 0.6 });
    var mRubber = new T.MeshStandardMaterial({ color: 0x141416, roughness: 0.5 });
    var mCone = new T.MeshStandardMaterial({ map: weaveTexture(T), roughness: 0.6, side: T.DoubleSide });
    var mFlange = new T.MeshStandardMaterial({ color: 0x26282c, roughness: 0.5, side: T.DoubleSide });
    var mEdge = new T.MeshStandardMaterial({ color: 0x8a857c, roughness: 0.35, metalness: 0.7 });
    var mLed = new T.MeshStandardMaterial({ color: C.accent, emissive: C.accent, emissiveIntensity: 1.2 });

    var W = 1.5, H = 2.4, D = 1.5, FT = 0.22;   // FT: 앞판 두께 (유닛이 앞판 안으로 들어간다)
    var WY = H * 0.385, TY = H * 0.785;

    function lathe(pts, mat) {
      var m = new T.Mesh(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), mat);
      m.rotation.x = Math.PI / 2;               // 축을 앞쪽(z)으로
      return m;
    }
    function ring(rad, tube, mat, flat) {
      var m = new T.Mesh(new T.TorusGeometry(rad, tube, 14, 72), mat);
      m.scale.z = flat || 1;
      return m;
    }

    function unit() {
      var g = new T.Group();
      var cab = new T.Mesh(new T.ExtrudeGeometry(roundedRect(T, W - 0.04, H - 0.04, 0.07), { depth: D - 0.04, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 8 }), mCab);
      cab.position.set(0, H / 2, -D / 2 - FT / 2 + 0.02);

      var sh = roundedRect(T, W - 0.05, H - 0.05, 0.065);
      [[WY - H / 2, 0.5], [TY - H / 2, 0.15]].forEach(function (h) {
        var hole = new T.Path();
        hole.absarc(0, h[0], h[1], 0, Math.PI * 2, true);
        sh.holes.push(hole);
      });
      var front = new T.Mesh(new T.ExtrudeGeometry(sh, { depth: FT - 0.025, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 4, curveSegments: 48 }), mFront);
      var z0 = D / 2 - FT / 2 + 0.005;          // 앞판 뒤쪽
      front.position.set(0, H / 2, z0);
      var zf = z0 + FT;                         // 앞판 앞면
      g.add(cab, front);

      // 우퍼
      var w = new T.Group();
      w.position.set(0, WY, zf);
      w.add(lathe([[0.475, -0.02], [0.475, 0.012], [0.49, 0.02], [0.59, 0.016], [0.6, -0.005]], mFlange));
      w.add(ring(0.435, 0.048, mRubber, 0.7));
      w.add(lathe([[0.1, -0.17], [0.2, -0.125], [0.4, -0.012]], mCone));
      var cap = new T.Mesh(new T.SphereGeometry(0.16, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), mRubber);
      cap.scale.y = 0.6; cap.rotation.x = Math.PI / 2; cap.position.z = -0.135;
      w.add(cap);
      for (var i = 0; i < 4; i++) {
        var a = Math.PI / 4 + i * Math.PI / 2;
        var sc = new T.Mesh(new T.CylinderGeometry(0.022, 0.022, 0.012, 20), mRubber);
        sc.rotation.x = Math.PI / 2;
        sc.position.set(Math.cos(a) * 0.54, Math.sin(a) * 0.54, 0.02);
        w.add(sc);
      }
      // 트위터
      var t = new T.Group();
      t.position.set(0, TY, zf);
      t.add(lathe([[0.1, -0.06], [0.15, 0.0], [0.165, 0.014], [0.185, 0.01], [0.19, -0.005]], mFlange));
      var te = ring(0.188, 0.005, mEdge); te.position.z = 0.006;
      var dome = new T.Mesh(new T.SphereGeometry(0.1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mRubber);
      dome.scale.y = 0.8; dome.rotation.x = Math.PI / 2; dome.position.z = -0.05;
      t.add(te, dome);

      var led = new T.Mesh(new T.SphereGeometry(0.022, 16, 8), mLed);
      led.position.set(W / 2 - 0.19, 0.17, zf);
      g.add(w, t, led);
      return g;
    }
    var root = new T.Group();
    var left = unit(), right = unit();
    left.position.set(-0.94, 0, 0); left.rotation.y = 0.02;
    right.position.set(0.94, 0, 0.1); right.rotation.y = -0.26;   // 사진처럼 오른쪽만 안으로 튼다
    root.add(left, right);
    addShadow(T, root, 4.8);

    function setColor(name) {
      if (name === 'black') { mCab.map = null; mCab.color.setHex(0x191b1f); }
      else { mCab.map = wood; mCab.color.setHex(0xffffff); }
      mCab.needsUpdate = true;
    }
    setColor(color || 'walnut');
    return { root: root, setColor: setColor };
  }

  // ---------- ULLIM BUDS : 케이스 + 이어폰 2개 ----------
  var BUDS = {
    charcoal: { body: 0x37393d, tip: 0x232528, line: 0x0c0c0d },
    sand:     { body: 0xc4b5a2, tip: 0x17181a, line: 0x5d5347 }
  };

  // 구를 세 방향으로 벌려 만든 둥근 상자 (c: 벌린 거리, r: 둥근 반지름)
  function softBox(T, c, r) {
    var geo = new T.SphereGeometry(1, 96, 64), p = geo.attributes.position, n = geo.attributes.normal;
    function off(v, k) { return Math.abs(v) < 1e-5 ? 0 : Math.sign(v) * k; }
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      p.setXYZ(i, off(x, c[0]) + x * r[0], off(y, c[1]) + y * r[1], off(z, c[2]) + z * r[2]);
      var nx = x / r[0], ny = y / r[1], nz = z / r[2], l = Math.hypot(nx, ny, nz);
      n.setXYZ(i, nx / l, ny / l, nz / l);
    }
    return geo;
  }

  function buildBuds(T, color) {
    var mBody = new T.MeshStandardMaterial({ roughness: 0.5 });
    var mTip = new T.MeshStandardMaterial({ roughness: 0.65 });
    var mLine = new T.MeshStandardMaterial({ roughness: 0.9 });
    var mHole = new T.MeshStandardMaterial({ color: 0x060607, roughness: 0.9 });
    var mLed = new T.MeshStandardMaterial({ color: C.accent, emissive: C.accent, emissiveIntensity: 1.2 });

    var root = new T.Group();
    var CX = 0.83, CZ = 0.36, CR = 0.47;        // 케이스 2.6 × 1.66 × 0.94
    var cs = new T.Group();
    var box = new T.Mesh(softBox(T, [CX, 0, CZ], [CR, CR, CR]), mBody);
    box.position.y = CR;
    var seamY = 0.5;
    var seam = new T.Mesh(softBox(T, [CX, 0, CZ], [CR + 0.003, 0.006, CR + 0.003]), mLine);
    seam.position.y = seamY;
    var notch = new T.Mesh(new T.CapsuleGeometry(0.018, 0.72, 6, 12), mLine);
    notch.rotation.z = Math.PI / 2;
    notch.position.set(0, seamY + 0.022, CZ + CR - 0.008);
    var led = new T.Mesh(new T.SphereGeometry(0.022, 16, 8), mLed);
    led.position.set(0, 0.34, CZ + CR * Math.sqrt(1 - Math.pow((0.34 - CR) / CR, 2)));
    cs.add(box, seam, notch, led);
    cs.position.set(-0.1, 0, -0.65);
    cs.rotation.y = -0.32;
    root.add(cs);

    // 이어폰: 바닥에 누운 모양. 귀에 들어가는 쪽이 앞(+z), 대는 옆(side 방향)
    function bud(side) {
      var g = new T.Group();
      var body = new T.Mesh(new T.SphereGeometry(0.36, 48, 32), mBody);
      body.scale.set(1, 0.92, 0.82);
      // 목에서 대 끝까지 한 번에 이어지는 모양
      var prof = [[0.27, 0], [0.2, 0.12], [0.13, 0.26], [0.105, 0.42], [0.1, 0.78], [0.085, 0.84], [0.05, 0.87], [0, 0.875]];
      var curve = new T.SplineCurve(prof.map(function (q) { return new T.Vector2(q[0], q[1]); }));
      var pts = curve.getPoints(40); pts.forEach(function (q) { q.x = Math.max(q.x, 0); });
      var stem = new T.Mesh(new T.LatheGeometry(pts, 40), mBody);
      stem.rotation.z = -side * (Math.PI / 2 + 0.2);      // 끝이 바닥에 닿게 조금 내린다
      stem.position.set(side * 0.16, 0, -0.02);
      // 노즐과 귀꼭지
      var nz = new T.Group();
      var neck = new T.Mesh(new T.CylinderGeometry(0.13, 0.2, 0.16, 40), mBody);
      neck.rotation.x = Math.PI / 2; neck.position.z = 0.02;
      var tip = new T.Mesh(new T.LatheGeometry([[0.06, 0.1], [0.065, 0.2], [0.1, 0.215], [0.145, 0.18], [0.185, 0.11], [0.2, 0.04], [0.19, 0], [0.12, -0.01]].reverse().map(function (q) { return new T.Vector2(q[0], q[1]); }), 48), mTip);
      tip.rotation.x = Math.PI / 2; tip.position.z = 0.06;
      var hole = new T.Mesh(new T.CircleGeometry(0.066, 32), mHole);
      hole.position.z = 0.2;
      nz.add(neck, tip, hole);
      nz.position.set(-side * 0.02, 0.05, 0.27);
      nz.rotation.set(-0.15, -side * 0.12, 0);
      // 센서 창
      var win = new T.Mesh(new T.SphereGeometry(1, 24, 16), mHole);
      win.scale.set(0.055, 0.035, 0.02);
      win.position.set(-side * 0.27, 0.08, 0.185);
      win.rotation.y = -side * 0.85;
      g.add(body, stem, nz, win);
      g.scale.setScalar(0.84);
      g.position.y = 0.28;
      return g;
    }
    var b1 = bud(-1), b2 = bud(1);
    b1.position.x = -0.95; b1.position.z = 0.95; b1.rotation.y = -0.95;
    b2.position.x = 0.72;  b2.position.z = 1.0;  b2.rotation.y = -0.1;
    root.add(b1, b2);
    addShadow(T, root, 4);

    function setColor(name) {
      var f = BUDS[name] || BUDS.charcoal;
      mBody.color.setHex(f.body);
      mTip.color.setHex(f.tip);
      mLine.color.setHex(f.line);
    }
    setColor(color || 'charcoal');
    return { root: root, setColor: setColor };
  }

  // ---------- 무대 (렌더러·카메라·조명) ----------
  function makeStage(T, canvas) {
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setClearColor(0x000000, 0);
    renderer.debug.checkShaderErrors = false;   // 오류 확인이 셰이더가 다 될 때까지 화면을 멈춘다

    var scene = new T.Scene();
    var camera = new T.PerspectiveCamera(28, 1, 0.1, 100);

    scene.add(new T.HemisphereLight(0xffffff, 0x202024, 0.9));
    var key = new T.DirectionalLight(0xfff4ea, 3.2); key.position.set(-4, 7, 5); scene.add(key);
    var rim = new T.DirectionalLight(0xffffff, 2.4); rim.position.set(5, 3, -5); scene.add(rim);
    var fill = new T.DirectionalLight(0xffffff, 0.9); fill.position.set(4, 1, 6); scene.add(fill);

    function resize() {
      var w = canvas.clientWidth, h = canvas.clientHeight;
      if (!w || !h) return false;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      return true;
    }
    return { renderer: renderer, scene: scene, camera: camera, resize: resize };
  }

  // 쉬는 틈에 이어 간다: 3D 준비를 나눠 스크롤이 멈추지 않게
  function idle() {
    return new Promise(function (ok) {
      if (window.requestIdleCallback) window.requestIdleCallback(function () { ok(); }, { timeout: 400 });
      else setTimeout(ok, 30);
    });
  }
  // 셰이더를 뒤에서 만든다. 다 되기 전에 그리면 화면 전체가 0.3~0.9초 멈춘다
  function prepare(st) {
    return idle().then(function () { return st.renderer.compileAsync(st.scene, st.camera); }).then(idle);
  }

  window.Ullim = {
    loadThree: loadThree,
    idle: idle,
    prepare: prepare,
    makeStage: makeStage,
    buildOne: buildOne,
    buildHalo: buildHalo,
    buildStudio: buildStudio,
    buildBuds: buildBuds,
    setExplode: setExplode,
    POS: POS,
    R: R, BASE_H: BASE_H, GRILLE_H: GRILLE_H, CAP_H: CAP_H
  };
})();
