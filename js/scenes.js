/* 울림랩 · 3D 장면 (Three.js)
   - 홈 Inside: 스크롤하면 ULLIM ONE이 위아래로 분해된다
   - 외부 모델 파일 없이 Three.js 기본 도형만 쓴다
   - 화면에 보일 때 불러온다. 못 띄우면 정지 이미지 */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!window.Ullim) return;

  // 모델·무대는 js/models.js (상세페이지와 공용)
  var U = window.Ullim;
  var loadThree = U.loadThree, makeStage = U.makeStage, buildOne = U.buildOne, setExplode = U.setExplode;
  var R = U.R, GRILLE_H = U.GRILLE_H, CAP_H = U.CAP_H;

  function whenVisible(el, margin, cb) {
    var io = new IntersectionObserver(function (en) {
      if (en[0].isIntersecting) { io.disconnect(); cb(); }
    }, { rootMargin: margin });
    io.observe(el);
  }

  function trackVisible(el, cb) {
    new IntersectionObserver(function (en) { cb(en[0].isIntersecting); }).observe(el);
  }

  // 반사용 방도 셰이더를 뒤에서 먼저 만든다. 실제로 그릴 때와 같은 조건(half float, 톤 매핑 없음)이어야 다시 만들지 않는다
  function prepareRoom(T, st, room) {
    var r = st.renderer, tone = r.toneMapping;
    var rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType, format: T.RGBAFormat, colorSpace: T.LinearSRGBColorSpace, generateMipmaps: false, depthBuffer: false });
    r.toneMapping = T.NoToneMapping;
    r.setRenderTarget(rt);
    var done;
    try { done = r.compileAsync(room, new T.PerspectiveCamera(90, 1, 0.1, 100)); }
    finally { r.setRenderTarget(null); r.toneMapping = tone; }
    return done.then(function () { rt.dispose(); return U.idle(); });
  }

  // A. 스튜디오 조명 (design.md 16절): 주변 반사 + 뒤쪽 윤곽 빛
  function applyStudio(T, st, room) {
    var pm = new T.PMREMGenerator(st.renderer);
    st.scene.environment = pm.fromScene(room, 0.04).texture;
    st.scene.environmentIntensity = 0.5;   // 무광이라 반사는 약하게
    pm.dispose();
    st.scene.traverse(function (o) {
      if (o.isHemisphereLight) o.intensity = 0.25;
      if (o.isDirectionalLight && o.position.z < 0) o.intensity = 3.4;   // 뒤쪽 윤곽 빛
    });
    st.renderer.toneMappingExposure = 1.05;
  }

  // ---------- Inside (분해) ----------
  function initInside(T, canvas, fx) {
    var section = document.getElementById('inside');
    var track = section.querySelector('.inside__desktop');
    var st = makeStage(T, canvas);
    var one = buildOne(T);
    st.scene.add(one.root);

    var tags = {};
    section.querySelectorAll('[data-tag]').forEach(function (el) {
      tags[el.getAttribute('data-tag')] = {
        el: el,
        line: el.querySelector('.tag__line')
      };
    });
    // 태그가 가리킬 부품과 그 부품의 반지름
    var anchors = {
      ring:     { part: 'cap', r: 0.46, y: CAP_H + 0.03 },
      driver:   { part: 'driver', r: 0.5, y: 0.2 },
      radiator: { part: 'rad1', r: 0.6, y: 0 },
      body:     { part: 'grille', r: R, y: GRILLE_H * 0.5 }
    };
    var v = new T.Vector3();

    function smooth(a, b, x) { var t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); }

    var visible = false, raf = 0, w = 0, h = 0, titleB = 0;
    var title = section.querySelector('.inside__title');

    function layout() {
      if (!st.resize()) return;
      w = canvas.clientWidth; h = canvas.clientHeight;
      titleB = title.getBoundingClientRect().bottom - canvas.getBoundingClientRect().top;
    }

    function progress() {
      var r = track.getBoundingClientRect();
      var span = r.height - window.innerHeight;
      return span > 0 ? Math.min(Math.max(-r.top / span, 0), 1) : 0;
    }

    // 부품이 빠져나오는 순서대로 라벨을 켠다 (분해 정도 e)
    var showAt = { ring: 0.3, driver: 0.48, radiator: 0.68, body: 0.88 };
    var shown = -1, last = 0;

    function render(now) {
      raf = 0;
      // 스크롤 위치를 바로 따라가지 않고 짧게 뒤따른다: 휠이 한 칸씩 끊겨도 부드럽다
      var goal = progress(), dt = Math.min(((now || 0) - last) / 1000, 0.05);
      last = now || 0;
      if (shown < 0 || reduced || !visible) shown = goal;
      else { shown += (goal - shown) * (1 - Math.exp(-10 * Math.max(dt, 0.008))); if (Math.abs(goal - shown) < 0.0005) shown = goal; }
      var t = shown;
      var e = reduced ? 1 : smooth(0.05, 0.85, t);
      setExplode(one.parts, e);
      one.root.rotation.y = -0.7 + t * 0.9;

      var a = st.camera.aspect, wide = a > 1.2;
      var phone = w < 700, cx, lookY, dist;
      if (wide) {
        cx = Math.min(1.4, (a - 1) * 1.6);
        lookY = 1.5 + 0.45 * e;
        dist = 11 + 5.5 * e;
      } else {   // 세로 화면: 제목 아래 남은 자리에 맞춘다. 휴대폰에서는 분해되는 만큼 왼쪽으로 비켜 라벨 자리를 낸다
        var top = titleB + 36, room = h - top - 48;
        var hi = one.parts.cap.position.y + CAP_H, lo = one.parts.base.position.y, span = hi - lo + 0.5;
        var ppu = Math.min(room / span, w * 0.29);
        lookY = (hi + lo) / 2 + (top + room / 2 - h / 2) / ppu;
        dist = h / (2 * Math.tan(st.camera.fov * Math.PI / 360) * ppu);
        cx = phone ? (R + 0.1 - (w / 2 - 16) / ppu) * e : 0;
      }
      one.root.position.x = cx;
      st.camera.position.set(0, lookY + 1.6, dist);
      st.camera.lookAt(0, lookY, 0);
      st.camera.updateMatrixWorld();
      st.renderer.render(st.scene, st.camera);

      // 부품 태그 위치 (원통이라 회전과 상관없이 오른쪽 끝이 같음)
      var colX = 0;
      var pts = {};
      Object.keys(anchors).forEach(function (k) {
        var an = anchors[k];
        v.set(cx + an.r, one.parts[an.part].position.y + an.y, 0).project(st.camera);
        pts[k] = { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h };
        colX = Math.max(colX, pts[k].x);
      });
      colX = phone ? Math.min(colX + 16, w - 170) : Math.min(colX + Math.max(48, w * 0.06), w - 300);
      Object.keys(tags).forEach(function (k) {
        var p = pts[k], tg = tags[k];
        if (!p) return;
        tg.el.style.transform = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px) translateY(-50%)';
        tg.line.style.width = Math.max(colX - p.x, 16).toFixed(1) + 'px';
        tg.el.classList.toggle('is-on', e >= showAt[k]);
      });
      if (shown !== goal) kick();
    }
    function kick() { if (!raf) raf = requestAnimationFrame(render); }

    layout();
    var room = fx && new fx.Room();
    // 반사 지도 → 모델 셰이더 → 첫 장면. 그동안은 사진이 보인다
    return (room ? prepareRoom(T, st, room).then(function () { applyStudio(T, st, room); }) : U.idle())
      .then(function () { return U.prepare(st); })
      .then(show);

    function show() {
    render();
    section.classList.add('is-3d');
    window.addEventListener('resize', function () { layout(); kick(); });
    window.addEventListener('scroll', function () { if (visible) kick(); }, { passive: true });
    trackVisible(track, function (vis) { visible = vis; if (vis) kick(); });
    }
  }

  function start(canvas, init) {
    loadThree().then(function (T) {
      try { init(T, canvas); } catch (err) { console.warn('3D를 띄우지 못해 정지 이미지를 유지합니다.', err); }
    }).catch(function (err) {
      console.warn('Three.js를 불러오지 못해 정지 이미지를 유지합니다.', err);
    });
  }

  var inside = document.querySelector('[data-scene="inside"]');
  var ADDONS = 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/';
  // 반사 모듈을 함께 불러온다. 못 받으면 기본 조명으로 띄운다
  function withFx(init) {
    return function (T, canvas) {
      import(ADDONS + 'environments/RoomEnvironment.js')
        .then(function (m) { return { Room: m.RoomEnvironment }; }, function () { return null; })
        .then(function (fx) {
          return U.idle().then(function () { return init(T, canvas, fx); });
        }).catch(function (err) { console.warn('3D를 띄우지 못해 정지 이미지를 유지합니다.', err); });
    };
  }
  if (inside) whenVisible(document.getElementById('inside'), '700px 0px', function () { start(inside, withFx(initInside)); });
})();
