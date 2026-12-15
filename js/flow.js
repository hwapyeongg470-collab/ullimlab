/* 울림랩 · 화면이 이어지는 스크롤 연출 (design.md 25절)
   - GSAP + ScrollTrigger. html.flow일 때만 움직인다 (동작 줄이기·낮은 화면은 head의 스크립트가 켜지 않는다)
   - CSS의 기본 모습이 마지막 모습이다. GSAP을 못 받으면 html.flow를 떼고 그대로 보여 준다 */
(function () {
  'use strict';
  var root = document.documentElement;
  if (!root.classList.contains('flow')) return;
  if (!window.gsap || !window.ScrollTrigger) { root.classList.remove('flow'); return; }
  var gsap = window.gsap, ST = window.ScrollTrigger;
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var vh = function () { return window.innerHeight; };
  function topOf(el) { var y = 0; while (el) { y += el.offsetTop; el = el.offsetParent; } return y; }   // transform의 영향을 받지 않는 자리

  // 1. 다음 화면이 앞 화면을 덮으며 올라온다: 앞 화면은 천천히 따라가며 어두워진다
  var secs = $$('main > section');
  secs.forEach(function (sec, i) {
    if (i === secs.length - 1 || sec.hasAttribute('data-nolag')) return;   // data-nolag: 스펙(다음 칸과 한 장), 구매(버튼이 가려지지 않게)
    var start = function () { return Math.max(topOf(sec), topOf(sec) + sec.offsetHeight - vh()); };
    gsap.fromTo(i === 0 ? sec : Array.prototype.slice.call(sec.children), { y: 0, opacity: 1 }, {
      y: function () { return Math.min(sec.offsetHeight, vh()) * 0.28; }, opacity: 0.25, ease: 'none',
      scrollTrigger: { start: start, end: function () { return topOf(sec) + sec.offsetHeight; }, scrub: true, invalidateOnRefresh: true }
    });
  });

  // 2. 휠을 멈췄을 때 다음 화면이 거의 다 왔으면 자리를 맞춘다. 키보드·터치 스크롤은 건드리지 않는다
  var lastWheel = -1e4, stops = [];
  window.addEventListener('wheel', function (e) { if (!e.ctrlKey) lastWheel = performance.now(); }, { passive: true });
  ST.addEventListener('refresh', function () {
    stops = secs.map(topOf);
    if (nums) stops.push(topOf(nums) + nums.offsetHeight - vh());   // 숫자가 다 나온 자리
    $$('[data-track]').forEach(function (t) {
      var s = t.closest('section'), n = t.children.length - 1;
      for (var k = 1; k <= n; k++) stops.push(topOf(s) + (s.offsetHeight - vh()) * k / n);
    });
  });
  ST.create({
    start: 0, end: 'max',
    snap: {
      snapTo: function (p) {
        var max = ST.maxScroll(window), y = p * max;
        if (performance.now() - lastWheel > 900) return p;
        var near = stops.reduce(function (a, b) { return Math.abs(b - y) < Math.abs(a - y) ? b : a; }, 1e9);
        return Math.abs(near - y) < vh() * 0.2 ? Math.min(near / max, 1) : p;
      },
      directional: false, inertia: false, delay: 0.12, duration: { min: 0.25, max: 0.6 }, ease: 'power2.inOut'
    }
  });

  // 3. 숫자: 크게 다가왔다가 제자리에 선다
  var big = $('.nums .stat:first-child .stat__num');
  if (big) gsap.fromTo(big, { scale: 1.3 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.nums', start: 'top bottom', end: 'top top', scrub: 0.4 } });
  // 화면이 멈추고 나머지 숫자가 하나씩 나온다. 다 나오면 다음 화면으로 넘어간다
  var nums = $('.nums');
  if (nums) {
    var rest = $$('.stat:not(:first-child)', nums), box = $('.wrap', nums), from = [0.12, 0.46];
    rest.forEach(function (el) { el.classList.remove('reveal'); });
    var fit = function () { box.style.top = Math.min(0, vh() - box.offsetHeight) + 'px'; };   // 글자를 키워 화면보다 길면 아래 끝에서 멈춘다
    fit(); ST.addEventListener('refreshInit', fit);
    var ntl = gsap.timeline({ defaults: { ease: 'power1.out', duration: 0.26 }, scrollTrigger: {
      trigger: nums, start: 'top top', end: 'bottom bottom', scrub: 0.4,
      onUpdate: function (self) { rest.forEach(function (el, i) { if (self.progress > from[i]) $('.stat__num', el).dispatchEvent(new Event('ullim:count')); }); }
    } });
    ntl.set({}, {}, 1);
    rest.forEach(function (el, i) { ntl.fromTo(el, { opacity: 0, y: 48 }, { opacity: 1, y: 0 }, from[i]); });
  }

  // 4. 고민 → 답: 제품마다 다른 장면
  var sig = $('.sig');
  if (sig) {
    var kind = sig.getAttribute('data-sig');
    var tl = gsap.timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: sig, start: 'top top', end: 'bottom bottom', scrub: 0.5 } });
    tl.set({}, {}, 1);   // 전체 길이 1 = 멈춰 있는 구간
    if (kind === 'one') {        // 소리가 방 끝까지 퍼진다
      tl.fromTo('.ring', { scale: 0.12, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, stagger: 0.04, ease: 'power1.out' }, 0.3);
    } else if (kind === 'halo') { // 어두운 방에 조명이 켜진다
      tl.fromTo('.sig__art img', { opacity: 0.12 }, { opacity: 1, duration: 0.35 }, 0.42)
        .fromTo('.glow', { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.45 }, 0.42);
    } else if (kind === 'studio') { // 한 쌍이 양옆으로 벌어지고 케이블 하나가 잇는다
      tl.fromTo('.half--l', { x: 0 }, { x: function () { return gap() * -1; }, duration: 0.4, ease: 'power1.inOut' }, 0.3)
        .fromTo('.half--r', { x: 0 }, { x: function () { return gap(); }, duration: 0.4, ease: 'power1.inOut' }, 0.3)
        .fromTo('.cable', { scaleX: 0 }, { scaleX: 1, duration: 0.25 }, 0.65);
    } else if (kind === 'buds') { // 주변 소리가 가라앉는다
      wave(sig);
      tl.fromTo('.sig__art img', { opacity: 0.25 }, { opacity: 1, duration: 0.3 }, 0.5);
    }
  }
  function gap() { return parseFloat(getComputedStyle(sig).getPropertyValue('--gap')) / 100 * window.innerWidth; }

  function wave(sec) {
    var cv = $('canvas', sec), c = cv.getContext('2d'), on = false, w, h, amp = 1;
    var color = getComputedStyle(root).getPropertyValue('--text-sub').trim();
    function size() { var d = Math.min(window.devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0); }
    function draw(t) {
      var r = sec.getBoundingClientRect(), p = gsap.utils.clamp(0, 1, (-r.top / (r.height - vh()) - 0.3) / 0.45);
      amp += ((1 - p) * 0.98 + 0.02 - amp) * 0.12;
      c.clearRect(0, 0, w, h); c.fillStyle = color;
      for (var x = 4, i = 0; x < w; x += 9, i++) {
        var n = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;                         // 막대마다 다른 크기
        var s = (0.25 + 0.75 * n) * (0.6 + 0.4 * Math.sin(t * 0.004 * (0.6 + n) + i * 1.7));
        var b = Math.max(2, s * amp * h * 0.96);
        c.fillRect(x, (h - b) / 2, 2, b);
      }
    }
    size(); draw(0);
    window.addEventListener('resize', size);
    var tick = function (t) { draw(t * 1000); };
    new IntersectionObserver(function (en) {
      var v = en[0].isIntersecting; if (v === on) return; on = v;
      if (v) gsap.ticker.add(tick); else gsap.ticker.remove(tick);
    }).observe(sec);
  }

  // 5. 이렇게 씁니다: 아래로 내리면 옆으로 지나간다
  $$('[data-track]').forEach(function (track) {
    var sec = track.closest('section'), n = track.children.length - 1;
    var tl = gsap.timeline({ defaults: { ease: 'none', duration: 1 }, scrollTrigger: { trigger: sec, start: 'top top', end: 'bottom bottom', scrub: 0.5, invalidateOnRefresh: true } });
    tl.fromTo(track, { x: 0 }, { x: function () { return -n * window.innerWidth; } }, 0);
    $$('.pan__pic', track).forEach(function (pic, i) {   // 사진은 글자보다 조금 늦게 지나간다
      var k = function () { return !pic.classList.contains('pan__pic--place') ? 0.12 : pic.offsetWidth > window.innerWidth + 2 ? 0.06 : 0; };   // 화면을 채운 사진은 양옆 여유(6%)만큼만
      tl.fromTo(pic, { x: function () { return (0 - i) * window.innerWidth * k(); } }, { x: function () { return (n - i) * window.innerWidth * k(); } }, 0);
    });
  });

  // 6. 스펙: 밝은 종이가 좁은 폭으로 올라와 화면을 채운다
  $$('.paper--in').forEach(function (p) {
    gsap.fromTo(p, { clipPath: 'inset(0% 8% 0% 8%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'top 30%', scrub: true } });
  });

  // 7. 후기: 두 사람이 양쪽에서 말을 건넨다
  $$('.talk .review').forEach(function (r, i) {
    gsap.fromTo(r, { x: function () { return (i % 2 ? 1 : -1) * window.innerWidth * 0.07; } }, { x: 0, ease: 'power1.out', scrollTrigger: { trigger: r, start: 'top bottom', end: 'top 45%', scrub: 0.5, invalidateOnRefresh: true } });
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ST.refresh(); });
  document.addEventListener('toggle', function () { setTimeout(function () { ST.refresh(); }, 400); }, true);   // FAQ를 여닫으면 길이가 바뀐다
})();
