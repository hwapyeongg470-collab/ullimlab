/* 울림랩 · 상세페이지 360도 뷰어 (3D는 이 자리 한 곳에만)
   - 뷰어가 화면에 들어올 때 Three.js를 불러온다
   - 끌어서 돌린다(관성 포함). 처음 보일 때 최대 1/4바퀴(4.5초 이하)만 혼자 돌고 멈춘다(WCAG 2.2.2: 5초 넘게 저절로 움직이지 않음)
   - 끌기 대신 누를 수 있는 좌우 회전 버튼 [data-rotate] (WCAG 2.5.7)
   - 키보드: 캔버스에 초점을 두고 ← → 로 돌린다
   - 색상 버튼(main.js)이 보내는 'ullim:color' 이벤트로 재질 색을 바꾼다 */
(function () {
  'use strict';

  if (!window.Ullim) return;
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var U = window.Ullim;

  var box = document.querySelector('[data-viewer]');
  if (!box) return;
  var canvas = box.querySelector('canvas');
  var product = document.body.getAttribute('data-product');

  // 제품별 크기(가로 w, 세로 h), 바라볼 높이 y, 내려다보는 정도 el
  // from → rest: 처음 보일 때 from에서 돌기 시작해 사진과 비슷한 각도 rest에서 멈춘다
  var FRAME = {
    one:    { w: 2.2, h: 3.1, y: 1.5,  el: 0.28, from: -0.6, rest: 0.97, build: 'buildOne' },
    halo:   { w: 2.4, h: 3.2, y: 1.6,  el: 0.34, from: -0.6, rest: 0.5,  build: 'buildHalo' },
    studio: { w: 3.9, h: 2.6, y: 1.15, el: 0.3,  from: 0.7,  rest: -0.22, build: 'buildStudio' },
    buds:   { w: 3.3, h: 1.7, y: 0.35, el: 0.5,  from: 0.9,  rest: 0,    build: 'buildBuds' }
  };
  var fr = FRAME[product];
  if (!fr) return;

  function init(T) {
    var st = U.makeStage(T, canvas);
    return U.idle().then(function () { return setup(T, st); });
  }

  function setup(T, st) {
    var model = U[fr.build](T, document.body.getAttribute('data-color'));
    if (model.parts) U.setExplode(model.parts, 0);
    st.scene.add(model.root);

    var rot = reduced ? fr.rest : fr.from, vel = 0, dragging = false, pid = null, lastX = 0, lastT = 0, idle = 0;   // vel: 초당 라디안
    var autoDir = fr.rest > fr.from ? 1 : -1;
    var autoLeft = reduced ? 0 : Math.abs(fr.rest - fr.from); // 저절로 도는 남은 각도(최대 1/4바퀴, 약 4.5초 < 5초). 사용자가 손대면 0
    var visible = false, raf = 0, last = performance.now();

    function layout() {
      if (!st.resize()) return;
      var half = Math.tan((st.camera.fov * Math.PI / 180) / 2);
      var dist = Math.max(fr.h / (2 * half), fr.w / (2 * half * st.camera.aspect) * (st.camera.aspect < 1 ? 0.86 : 1)) * 1.45;   // 세로 화면은 가로를 더 채운다
      dist *= 1.038 / Math.hypot(1, fr.el);   // 더 내려다봐도 거리는 같게
      st.camera.position.set(0, fr.y + dist * fr.el, dist);
      st.camera.lookAt(0, fr.y, 0);
    }

    function frame(now) {
      raf = 0;
      var realDt = (now - last) / 1000;              // 저절로 도는 시간은 실제 시간으로 잰다(느린 기기에서도 4.5초)
      var dt = Math.min(realDt, 0.05);
      last = now;
      if (!dragging) {
        rot += vel * dt;
        vel *= Math.exp(-5 * dt);   // 화면 주사율과 상관없이 같은 속도로 멈춘다
        idle += dt;
        if (autoLeft > 0 && idle > 1.5 && Math.abs(vel) < 0.12) {
          var step = Math.min(realDt * 0.35, autoLeft);
          rot += step * autoDir; autoLeft -= step;
        }
      }
      model.root.rotation.y = rot;
      st.renderer.render(st.scene, st.camera);
      if (visible && (dragging || Math.abs(vel) > 0.03 || autoLeft > 0)) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    canvas.addEventListener('pointerdown', function (e) {
      if (dragging) return;                    // 두 번째 손가락은 무시
      dragging = true; pid = e.pointerId; lastX = e.clientX; lastT = e.timeStamp; vel = 0; idle = 0; autoLeft = 0;
      canvas.setPointerCapture(e.pointerId);
      kick();
    });
    canvas.addEventListener('pointermove', function (e) {
      if (!dragging || e.pointerId !== pid) return;
      var turn = (e.clientX - lastX) * 0.012, sec = Math.max((e.timeStamp - lastT) / 1000, 0.004);
      lastX = e.clientX; lastT = e.timeStamp;
      rot += turn;
      vel = Math.min(Math.max(vel * 0.3 + turn / sec * 0.7, -9), 9);
      kick();
    });
    function release(e) {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false; idle = 0;
      if (reduced || e.timeStamp - lastT > 80) vel = 0;   // 멈춘 뒤 놓으면 그 자리에 선다
      kick();
    }
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    canvas.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        vel = (e.key === 'ArrowLeft' ? -1 : 1) * 3.7;
        idle = 0; autoLeft = 0;
        kick();
      }
    });

    window.addEventListener('ullim:color', function (e) {
      model.setColor(e.detail);
      kick();
      if (reduced) st.renderer.render(st.scene, st.camera);
    });

    layout();
    model.root.rotation.y = rot;
    return U.prepare(st).then(show);

    function show() {
    st.renderer.render(st.scene, st.camera);
    box.classList.add('is-3d');
    var rotBar = document.querySelector('[data-rotate]');
    if (rotBar) {
      rotBar.hidden = false;
      rotBar.querySelectorAll('[data-rotate-dir]').forEach(function (b) {
        b.addEventListener('click', function () {
          vel = Number(b.getAttribute('data-rotate-dir')) * 3.7;   // ← → 키와 같은 한 번 돌림 (약 45도)
          idle = 0; autoLeft = 0;
          kick();
        });
      });
    }
    window.addEventListener('resize', function () { layout(); kick(); });
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible) kick();
    }).observe(box);
    }
  }

  var io = new IntersectionObserver(function (en) {
    if (!en[0].isIntersecting) return;
    io.disconnect();
    U.loadThree().then(function (T) {
      return init(T);
    }).catch(function (err) {
      console.warn('3D를 띄우지 못해 정지 이미지를 유지합니다.', err);
    });
  }, { rootMargin: '700px 0px' });
  io.observe(box);
})();
