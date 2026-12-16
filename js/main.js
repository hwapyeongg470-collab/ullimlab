/* 울림랩 · 공통 동작: 헤더, 메뉴, 안내창, 나타남 */
(function () {
  'use strict';

  // 헤더: 스크롤하면 배경을 깐다
  var header = document.getElementById('header');
  function onScroll() {
    if (header) header.classList.toggle('is-scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 모바일 메뉴
  var menu = document.getElementById('menu');
  var openBtn = document.querySelector('[data-menu-open]');
  // 메뉴가 열린 동안 뒤 페이지(헤더·본문·푸터)는 키보드가 닿지 않게 한다
  var behind = [header, document.querySelector('main'), document.querySelector('footer'), document.querySelector('.skip'), document.querySelector('.buybar')];
  function setMenu(open) {
    if (!menu) return;
    behind.forEach(function (el) { if (el) el.inert = open; });
    menu.classList.toggle('is-open', open);
    menu.setAttribute('aria-hidden', String(!open));
    if (openBtn) openBtn.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      var first = menu.querySelector('a, button');
      if (first) first.focus();
    } else if (openBtn) {
      openBtn.focus();
    }
  }
  if (openBtn) openBtn.addEventListener('click', function () { setMenu(true); });
  document.querySelectorAll('[data-menu-close]').forEach(function (b) {
    b.addEventListener('click', function () { setMenu(false); });
  });
  if (menu) menu.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () { setMenu(false); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu && menu.classList.contains('is-open')) setMenu(false);
  });

  // 구매 버튼은 안내창, 예약·문의 버튼은 입력 창(js/booking.js)을 연다
  var notice = document.getElementById('notice');
  var noticeSub = document.getElementById('notice-sub');
  document.querySelectorAll('[data-notice]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (menu && menu.classList.contains('is-open')) setMenu(false);
      var kind = b.getAttribute('data-notice');
      if (kind !== 'buy' && window.ullimBooking) { window.ullimBooking(kind); return; }
      // 구매 버튼만 "실제 결제는 진행되지 않습니다." 줄을 함께 보여 줌
      if (noticeSub) noticeSub.hidden = kind !== 'buy';
      if (notice && typeof notice.showModal === 'function') notice.showModal();
      else window.alert('포트폴리오용 가상 브랜드입니다.');
    });
  });
  if (notice) {
    notice.querySelectorAll('[data-notice-close]').forEach(function (b) {
      b.addEventListener('click', function () { notice.close(); });
    });
    // 바깥을 누르면 닫기: closedby="any"를 모르는 브라우저에서만 직접 닫는다
    if (!('closedBy' in HTMLDialogElement.prototype)) notice.addEventListener('click', function (e) { if (e.target === notice) notice.close(); });
  }

  // 상세페이지 색상 버튼: 사진(Hero·뷰어·구매)과 3D 색을 함께 바꿈
  var product = document.body.getAttribute('data-product');
  var swatchBtns = document.querySelectorAll('.swatch[data-color]');
  if (product && swatchBtns.length) {
    var productName = (document.querySelector('.p-hero__name') || {}).textContent || '';
    // 지금 사진을 위에 겹쳐 두고 걷어 낸다: 어두워지지 않고 다음 색으로 넘어간다. 빠르게 눌러도 차례로 겹친다
    function fadeOver(im) {
      var cs = getComputedStyle(im);
      if (!im.animate || Number(cs.opacity) < 0.5 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var old = im.cloneNode();
      old.removeAttribute('data-color-img'); old.removeAttribute('data-want'); old.removeAttribute('loading');
      old.alt = ''; old.setAttribute('aria-hidden', 'true');
      old.style.animation = 'none';
      if (cs.position === 'static') { old.style.position = 'absolute'; old.style.inset = '0'; }
      im.after(old);
      old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, easing: 'ease' }).onfinish = function () { old.remove(); };
    }
    // 색상 버튼이 가까워지면 다른 색 사진을 미리 받는다 (데이터 절약은 제외)
    var ahead = [];
    function preloadColors() {
      if (ahead.length || (navigator.connection && navigator.connection.saveData)) return;
      var im = document.querySelector('.buy__media img[data-color-img]') || document.querySelector('img[data-color-img]');
      var seen = {}; seen[document.body.getAttribute('data-color')] = true;
      swatchBtns.forEach(function (b) {
        var c = b.getAttribute('data-color');
        if (seen[c]) return; seen[c] = true;
        var base = '../제품이미지/webp/ullim_' + product + '_' + c, pic = new Image();
        pic.sizes = im.sizes; pic.srcset = base + '-960.webp 960w, ' + base + '-1600.webp 1600w';
        ahead.push(pic);
      });
    }
    if ('IntersectionObserver' in window) {
      var aheadIO = new IntersectionObserver(function (en) {
        if (en.some(function (x) { return x.isIntersecting; })) { aheadIO.disconnect(); preloadColors(); }
      }, { rootMargin: '50% 0px' });
      swatchBtns.forEach(function (b) { aheadIO.observe(b); });
    }
    swatchBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var color = btn.getAttribute('data-color');
        var name = btn.getAttribute('data-name');
        if (document.body.getAttribute('data-color') === color) return;
        document.body.setAttribute('data-color', color);
        swatchBtns.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b.getAttribute('data-color') === color));
        });
        document.querySelectorAll('[data-color-name]').forEach(function (el) { el.textContent = name; });
        // 새 사진을 먼저 읽어 두고 바꾼다: 빈 화면이 깜빡이지 않게
        var base = '../제품이미지/webp/ullim_' + product + '_' + color;
        var set = base + '-960.webp 960w, ' + base + '-1600.webp 1600w';
        document.querySelectorAll('img[data-color-img]').forEach(function (im) {
          im.setAttribute('data-want', color);
          var next = new Image();
          next.sizes = im.sizes; next.srcset = set; next.src = base + '-1600.webp';
          var ready = next.decode ? next.decode() : Promise.resolve();
          ready.catch(function () {}).then(function () {
            if (im.getAttribute('data-want') !== color) return; // 그 사이 다른 색을 눌렀음
            fadeOver(im);
            im.srcset = set; im.src = base + '-1600.webp';
            im.alt = productName + ' ' + name;
          });
        });
        window.dispatchEvent(new CustomEvent('ullim:color', { detail: color }));
      });
    });
  }

  // 상세 "구조": 사진 위 점에서 오른쪽 라벨까지 선을 긋는다 (1000px 이상)
  var annos = document.querySelectorAll('[data-anno]');
  function drawAnno() {
    annos.forEach(function (fig) {
      if (fig.classList.contains('is-zoom')) return;   // 확대 중에는 선이 없다. 돌아올 때 다시 긋는다
      var svg = fig.querySelector('.anno__lines');
      if (!svg || getComputedStyle(svg).display === 'none') return;
      var f = fig.getBoundingClientRect();
      var pts = fig.querySelectorAll('.anno__pt');
      var heads = fig.querySelectorAll('.anno__list h3');
      var out = '';
      pts.forEach(function (pt, i) {
        var h = heads[i]; if (!h) return;
        var a = pt.getBoundingClientRect(), b = h.getBoundingClientRect();
        var x1 = a.left + a.width / 2 - f.left, y1 = a.top + a.height / 2 - f.top;
        var x3 = b.left - 16 - f.left, y3 = b.top + b.height / 2 - f.top, x2 = x3 - 48;
        var len = Math.abs(x2 - x1) + Math.abs(y3 - y1) + Math.abs(x3 - x2);
        out += '<polyline style="--len:' + len.toFixed(0) + ';--i:' + i + '" points="' + [x1, y1, x2, y3, x3, y3].map(function (n) { return n.toFixed(1); }).join(' ') + '"/>';
      });
      svg.setAttribute('viewBox', '0 0 ' + f.width.toFixed(1) + ' ' + f.height.toFixed(1));
      svg.innerHTML = out;
    });
  }
  if (annos.length) {
    drawAnno();
    window.addEventListener('resize', drawAnno);
    window.addEventListener('load', drawAnno);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawAnno);
  }

  // 구조 번호를 누르면 그 부분으로 다가간다. 같은 것을 다시 누르거나 전체 보기·사진·Esc로 돌아온다 (design.md 26절)
  annos.forEach(function (fig) {
    var btns = Array.prototype.slice.call(fig.querySelectorAll('.anno__btn'));
    var media = fig.querySelector('.anno__media'), all = fig.querySelector('[data-zoom-all]'), hint = fig.querySelector('[data-zoom-hint]');
    var now = null, timer = 0;
    function pick(btn) {
      now = btn === now ? null : btn;
      var z = now ? Number(now.getAttribute('data-z')) || 1 : 1, zoomed = z > 1;
      // 사진 좌표(%) → 화면 좌표: 사진은 기준점 50% 58%에서 1.08배로 놓여 있다 (css .anno__img img)
      var x = zoomed ? 50 + (Number(now.getAttribute('data-fx')) - 50) * 1.08 : 50;
      var y = zoomed ? 58 + (Number(now.getAttribute('data-fy')) - 58) * 1.08 : 50;
      media.style.setProperty('--z', z);
      media.style.setProperty('--tx', (50 - x * z).toFixed(2) + '%');
      media.style.setProperty('--ty', (50 - y * z).toFixed(2) + '%');
      fig.classList.add('is-used');
      fig.classList.toggle('is-picked', !!now);
      fig.classList.toggle('is-zoom', zoomed);
      fig.classList.toggle('is-dim', !!now && now.hasAttribute('data-dim'));
      btns.forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === now));
        b.closest('li').classList.toggle('is-on', b === now);
      });
      fig.querySelectorAll('.anno__pt').forEach(function (p) { p.classList.toggle('is-on', !!now && p.getAttribute('data-pick') === now.getAttribute('data-pick')); });
      all.hidden = !zoomed; hint.hidden = zoomed;
      clearTimeout(timer);
      if (!zoomed) timer = setTimeout(drawAnno, 650);
    }
    function back() { if (!now) return; var b = now; pick(b); if (document.activeElement === document.body || document.activeElement === all) b.focus({ preventScroll: true }); }
    btns.forEach(function (b) { b.addEventListener('click', function () { pick(b); }); });
    fig.querySelector('.anno__media').addEventListener('click', function (e) {
      var p = e.target.closest('.anno__pt');
      if (p) pick(btns.filter(function (b) { return b.getAttribute('data-pick') === p.getAttribute('data-pick'); })[0]);
      else if (fig.classList.contains('is-zoom')) pick(now);
    });
    all.addEventListener('click', back);
    fig.addEventListener('keydown', function (e) { if (e.key === 'Escape' && now) { e.stopPropagation(); back(); } });
  });

  // ---------- 스크롤 연출 (design.md 14절) ----------
  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canIO = 'IntersectionObserver' in window;

  // M1. 제목이 줄 단위로 아래에서 밀려 올라온다
  //  - 글꼴을 다 받은 뒤 실제 줄바꿈을 재서 줄마다 감싼다
  //  - 끝나면 원래 HTML로 되돌린다 (창 크기가 바뀌어도 줄바꿈이 맞도록)
  var LINE_SEL = '.hero__title, .p-hero__title, .cta__title';   // 첫 제목과 마지막 문구에만. 섹션 제목은 .section-head.reveal의 페이드
  function splitLines(el) {
    var original = el.innerHTML;
    var tmp = el.cloneNode(true);
    tmp.querySelectorAll('br').forEach(function (b) { b.replaceWith(' '); });
    var fullText = tmp.textContent.replace(/\s+/g, ' ').trim();
    var tokens = [];
    Array.prototype.slice.call(el.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (part) {
          if (!part) return;
          if (/^\s+$/.test(part)) { tokens.push(document.createTextNode(' ')); return; }
          var w = document.createElement('span'); w.className = 'w'; w.textContent = part; tokens.push(w);
        });
      } else if (node.nodeName === 'BR') {
        tokens.push(node.cloneNode());
      } else {
        var c = node.cloneNode(true); c.classList.add('w'); tokens.push(c);
      }
    });
    el.textContent = '';
    tokens.forEach(function (t) { el.appendChild(t); });
    var lines = [], top = null;
    tokens.forEach(function (t) {
      if (t.nodeType !== 1 || t.nodeName === 'BR') { if (lines.length && t.nodeType === 3) lines[lines.length - 1].push(t); return; }
      var y = t.offsetTop;
      if (top === null || Math.abs(y - top) > 4) { lines.push([]); top = y; }
      lines[lines.length - 1].push(t);
    });
    el.textContent = '';
    lines.forEach(function (ln, i) {
      var outer = document.createElement('span'); outer.className = 'line';
      var inner = document.createElement('span'); inner.className = 'line__in';
      inner.style.transitionDelay = (i * 110) + 'ms';
      while (ln.length && ln[ln.length - 1].nodeType === 3) ln.pop();   // 줄 끝 공백 제거
      ln.forEach(function (t) { inner.appendChild(t); });
      outer.appendChild(inner); el.appendChild(outer);
    });
    el.classList.add('is-split');
    // 줄로 나눈 동안 화면 낭독기가 띄어쓰기 없이 읽지 않게 원래 문장을 이름으로 준다
    var hadLabel = el.hasAttribute('aria-label');
    if (!hadLabel) el.setAttribute('aria-label', fullText);
    el._restore = function () { el.innerHTML = original; el.classList.remove('is-split', 'is-lines'); if (!hadLabel) el.removeAttribute('aria-label'); };
    el._lineCount = lines.length;
  }
  function playLines(el) {
    if (!el.classList.contains('is-split')) return;
    el.classList.add('is-lines');
    setTimeout(el._restore, 1100 + el._lineCount * 110 + 100);
  }
  if (!reducedMotion && canIO) {
    var lineEls = Array.prototype.slice.call(document.querySelectorAll(LINE_SEL));
    lineEls.forEach(function (el) {
      // 제목을 감싼 .reveal(올라오며 나타남)은 줄 연출과 겹치므로 끈다
      var r = el.classList.contains('reveal') ? el : el.closest('.section-head.reveal');
      if (r) r.classList.remove('reveal');
      el.classList.add('lines-wait', 'is-seen');
    });
    var lineIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { lineIO.unobserve(en.target); playLines(en.target); }
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    lineEls.forEach(function (el) {
      var done = false;
      var start = function (late) {
        if (done) return; done = true;
        el.classList.remove('lines-wait');
        if (late) return;   // 글꼴이 늦으면 효과 없이 바로 보여 준다
        try { splitLines(el); } catch (e) { return; }
        requestAnimationFrame(function () { lineIO.observe(el); });
      };
      // 이 제목에 쓰는 글자의 글꼴만 기다린다 (페이지 전체 글꼴을 기다리면 늦다)
      var cs = getComputedStyle(el);
      if (document.fonts && document.fonts.load) {
        document.fonts.load(cs.fontWeight + ' ' + cs.fontSize + ' Newsreader, Hahmlet', el.textContent).then(function () { start(false); }, function () { start(true); });
      }
      setTimeout(function () { start(true); }, 1200);
    });
  }

  // M2. 사진이 가장자리부터 열리며 살짝 축소, 데스크톱에서는 내릴수록 천천히 움직임(시차)
  var unveils = Array.prototype.slice.call(document.querySelectorAll('[data-unveil]'));
  if (!reducedMotion && canIO && unveils.length) {
    var desk = window.matchMedia('(min-width: 769px)');
    var live = [];
    var uIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = live.indexOf(en.target);
        if (en.isIntersecting && i < 0) live.push(en.target);
        if (!en.isIntersecting && i >= 0) live.splice(i, 1);
      });
      queueU();
    }, { rootMargin: '10% 0px 10% 0px' });
    var uTick = false;
    var updateU = function () {
      uTick = false;
      var vh = window.innerHeight;
      live.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var p = Math.min(Math.max((vh - r.top) / (vh * 0.85), 0), 1);
        var e = 1 - Math.pow(1 - p, 3);
        el.style.setProperty('--u-c', (10 * (1 - e)).toFixed(2) + '%');
        el.style.setProperty('--u-s', (1 + 0.16 * (1 - e)).toFixed(3));
        el.style.setProperty('--u-y', desk.matches ? ((r.top + r.height / 2 - vh / 2) * -0.05).toFixed(1) + 'px' : '0px');
      });
    };
    var queueU = function () { if (!uTick) { uTick = true; requestAnimationFrame(updateU); } };
    unveils.forEach(function (el) {
      el.classList.add('is-unveil');
      el.style.setProperty('--u-c', '10%'); el.style.setProperty('--u-s', '1.16');
      uIO.observe(el);
    });
    window.addEventListener('scroll', queueU, { passive: true });
    window.addEventListener('resize', queueU);
  }

  // M3. 숫자가 0에서 올라간다 (연도는 제외). 화면 낭독기는 처음부터 최종 값을 읽는다
  var nums = Array.prototype.slice.call(document.querySelectorAll('.stat__num'));
  if (!reducedMotion && canIO && nums.length) {
    var counters = [];
    nums.forEach(function (el) {
      var text = el.firstChild && el.firstChild.nodeType === 3 ? el.firstChild.textContent : '';
      var unit = el.querySelector('.stat__unit');
      var m = text.match(/^\s*([\d,]+(?:\.\d+)?)\s*$/);
      if (!m || (unit && unit.textContent.trim() === '년') || /^\d$/.test(m[1])) return;   // 한 자리 숫자는 세지 않는다
      var raw = m[1], to = parseFloat(raw.replace(/,/g, '')), dec = (raw.split('.')[1] || '').length, comma = raw.indexOf(',') >= 0;
      var sr = document.createElement('span'); sr.className = 'sr-only'; sr.textContent = raw;
      var vis = document.createElement('span'); vis.setAttribute('aria-hidden', 'true');
      el.replaceChild(vis, el.firstChild); el.insertBefore(sr, vis);
      var fmt = function (v) {
        var s2 = v.toFixed(dec);
        return comma ? Number(s2).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : s2;
      };
      vis.textContent = fmt(0);
      counters.push({ el: el, vis: vis, to: to, fmt: fmt, final: raw });
    });
    var cIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        cIO.unobserve(en.target);
        var c = counters.filter(function (x) { return x.el === en.target; })[0];
        var list = en.target.closest('.stats'), order = list ? Array.prototype.indexOf.call(list.querySelectorAll('.stat__num'), en.target) : 0;
        var t0 = performance.now() + Math.max(order, 0) * 120, dur = 1600;
        var step = function (t) {
          var p = Math.min(Math.max((t - t0) / dur, 0), 1), e = 1 - Math.pow(1 - p, 4);
          c.vis.textContent = p >= 1 ? c.final : c.fmt(c.to * e);
          if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) {
      // 상세 "숫자"의 둘째·셋째는 화면이 멈춘 뒤 나타난다: 나타날 때(js/flow.js가 알린다) 센다
      var later = c.el.closest('.nums .stat:not(:first-child)');
      if (!later) { cIO.observe(c.el); return; }
      c.el.addEventListener('ullim:count', function () { cIO.observe(c.el); }, { once: true });
      window.addEventListener('load', function () { if (!document.documentElement.classList.contains('flow')) cIO.observe(c.el); });
    });
  }


  // ---------- 상세페이지 흐름 (design.md 15절) ----------
  var isDetail = !!document.querySelector('.p-hero');

  // 순서 번호(--i): 구조 점·라벨
  document.querySelectorAll('.anno__pt, .anno__list li').forEach(function (el) {
    el.style.setProperty('--i', Array.prototype.indexOf.call(el.parentNode.children, el));
  });
  // M5. 고민 문장: 내리는 만큼 단어가 하나씩 밝아진다
  var fillEl = document.querySelector('[data-fill]');
  var answerEl = document.querySelector('[data-answer]');
  var sigEl = document.querySelector('.sig');
  var fillWords = [];
  if (fillEl && !reducedMotion) {
    var parts = [];
    Array.prototype.slice.call(fillEl.childNodes).forEach(function (node) {
      if (node.nodeType === 3) {
        node.textContent.split(/(\s+)/).forEach(function (t) {
          if (!t) return;
          if (/^\s+$/.test(t)) { parts.push(document.createTextNode(t)); return; }
          var w = document.createElement('span'); w.className = 'fw'; w.textContent = t; parts.push(w); fillWords.push(w);
        });
      } else { parts.push(node); }
    });
    fillEl.textContent = '';
    parts.forEach(function (n) { fillEl.appendChild(n); });
    fillEl.classList.add('is-fill');
    if (answerEl) answerEl.classList.add('is-wait');
  }

  // 구매 바: Hero를 지나면 나타나고, 구매 섹션에 닿으면 숨는다
  var buybar = document.querySelector('[data-buybar]');
  var heroEl = document.querySelector('.p-hero');
  var buySec = document.getElementById('buy');
  var heroImg = document.querySelector('.p-hero__stage img');
  var deskMQ = window.matchMedia('(min-width: 769px)');

  var dTick = false;
  function detailFrame() {
    dTick = false;
    var vh = window.innerHeight;
    if (buybar && heroEl && buySec) {
      var on = heroEl.getBoundingClientRect().bottom < vh * 0.2 && buySec.getBoundingClientRect().top > vh * 0.85;
      if (on !== buybar.classList.contains('is-on')) buybar.classList.toggle('is-on', on);
    }
    if (fillWords.length) {
      var r = fillEl.getBoundingClientRect();
      var p = (vh * 0.85 - r.top) / (vh * 0.45);
      if (sigEl && document.documentElement.classList.contains('flow')) {   // 멈춰 있는 화면: 글자 자리가 아니라 구간으로 잰다
        var s = sigEl.getBoundingClientRect();
        p = (vh * 0.5 - s.top) / (vh * 0.5 + (s.height - vh) * 0.42);
      }
      p = Math.min(1, Math.max(0, p));
      var lit = Math.round(p * fillWords.length);
      fillWords.forEach(function (w, i) { w.classList.toggle('is-lit', i < lit); });
      if (p >= 1 && answerEl) answerEl.classList.remove('is-wait');   // 고민을 다 읽으면 답. 한 번만
    }
    // Hero 사진: 내리면 1.15배에서 1배로 천천히 물러난다 (데스크톱)
    if (heroImg && !reducedMotion && deskMQ.matches) {
      var y = Math.min(window.scrollY, vh);
      heroImg.style.setProperty('--hz', (1.15 - 0.1 * (y / vh)).toFixed(4));
      heroImg.style.setProperty('--hy', (y * 0.12).toFixed(1) + 'px');
    }
  }
  if (isDetail) {
    window.addEventListener('scroll', function () { if (!dTick) { dTick = true; requestAnimationFrame(detailFrame); } }, { passive: true });
    window.addEventListener('resize', detailFrame);
    detailFrame();
  }

  // 홈 공간: 화면 가운데에 온 공간을 밝히고, 그곳에 놓인 제품 사진으로 바꾼다
  var story = document.querySelector('[data-cases]');
  if (story && canIO) {
    var rows = Array.prototype.slice.call(story.querySelectorAll('.cases li'));
    var pics = story.querySelectorAll('.cases__pic');
    var rowIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var at = rows.indexOf(en.target);
        rows.forEach(function (li, i) { li.classList.toggle('is-on', i === at); });
        pics.forEach(function (el, i) { el.classList.toggle('is-on', i === at); });
      });
    }, { rootMargin: '-50% 0px -50% 0px' });
    rows.forEach(function (li) { rowIO.observe(li); });
  }

  // 홈 Hero: 내리면 사진이 글자보다 천천히 올라간다 (상세 첫 화면과 같은 움직임, 데스크톱)
  var heroStage = document.querySelector('.hero__stage');
  if (heroStage && !reducedMotion && deskMQ.matches) {
    var hTick = false;
    window.addEventListener('scroll', function () {
      if (hTick || window.scrollY > window.innerHeight * 1.2) return;
      hTick = true;
      requestAnimationFrame(function () {
        hTick = false;
        heroStage.style.transform = window.scrollY > 0 ? 'translateY(' + (Math.min(window.scrollY, window.innerHeight) * 0.12).toFixed(1) + 'px)' : '';
      });
    }, { passive: true });
  }

  // 홈 Hero 영상: 한 번만 재생하고 사진으로 바꾼다.
  // 못 받거나 늦거나(3초) 동작 줄이기·데이터 절약을 켰으면 처음부터 사진만 보여 준다
  (function () {
    var video = document.querySelector('[data-hero-video]');
    var hero = document.getElementById('hero');
    if (!video || !hero) return;
    var conn = navigator.connection;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || (conn && (conn.saveData || /2g|3g/.test(conn.effectiveType || ''))) || window.scrollY > window.innerHeight * 0.5) { hero.classList.remove('is-waiting'); return; }

    var START = 1.35;         // 빛이 스피커에 닿기 직전 (앞부분은 변화가 없다)
    var settled = false, url = '', stop = window.AbortController ? new AbortController() : null;
    hero.classList.add('is-waiting');

    function still() {        // 사진으로 마무리
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (stop) stop.abort();   // 늦으면 받던 영상도 멈춘다
      hero.classList.add('is-done');
      hero.classList.remove('is-waiting');
      setTimeout(function () {   // 사진이 다 나타난 뒤 영상을 치운다
        video.pause();
        hero.classList.remove('is-playing');
        video.removeAttribute('src');
        video.load();
        if (url) URL.revokeObjectURL(url);
      }, 800);
    }
    var timer = setTimeout(still, 3000);

    video.muted = true;
    video.addEventListener('ended', still);
    video.addEventListener('error', still);
    // 통째로 받아 재생한다: 중간부터 재생을 지원하지 않는 서버에서도 START로 건너뛸 수 있다
    fetch(video.getAttribute('data-hero-video'), stop ? { signal: stop.signal } : undefined).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(function (blob) {
      if (settled) return;
      url = URL.createObjectURL(blob);
      video.addEventListener('loadedmetadata', function () { video.currentTime = START; }, { once: true });
      video.addEventListener('seeked', function () {
        if (settled) return;
        clearTimeout(timer);
        timer = setTimeout(still, 8000);   // 재생이 멈춰 버린 경우
        video.play().then(function () {
          if (!settled) { hero.classList.add('is-playing'); hero.classList.remove('is-waiting'); }
        }).catch(still);
      }, { once: true });
      video.src = url;
    }).catch(still);
  })();

  // 페이지 전환: 홈에서 누른 제품 사진이 상세 첫 화면으로 이어진다 (지원하지 않는 브라우저는 평소처럼 이동)
  (function () {
    if (!('onpageswap' in window)) return;
    var NAME = 'product-photo', stage = document.querySelector('.p-hero__stage'), lastHref = '';
    function inView(el) { var r = el.getBoundingClientRect(); return r.bottom > 60 && r.top < window.innerHeight - 60; }
    function cardFor(href) {   // 주소가 가리키는 제품의 홈 카드 사진
      var path; try { path = new URL(href, location.href).pathname; } catch (e) { return null; }
      var a = Array.prototype.filter.call(document.querySelectorAll('.product a'), function (x) { return x.pathname === path; })[0];
      return a && a.querySelector('.product__media');
    }
    function mark(el, vt) {
      if (!el || !vt || !inView(el)) return;
      el.style.viewTransitionName = NAME;
      var clear = function () { el.style.viewTransitionName = ''; };
      vt.finished.then(clear, clear);
    }
    document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('a[href]'); if (a) lastHref = a.href; });
    window.addEventListener('pageswap', function (e) {
      var to = (e.activation && e.activation.entry && e.activation.entry.url) || lastHref;
      mark(stage || cardFor(to), e.viewTransition);
    });
    window.addEventListener('pagereveal', function (e) {
      var act = window.navigation && window.navigation.activation, from = act && act.from && act.from.url;
      if (!stage && from) mark(cardFor(from), e.viewTransition);   // 상세로 들어올 때는 head의 스크립트가 맡는다
    });
  })();

  // 나타남: 한 번만
  var items = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
