/* 울림랩 · 청음 예약, 납품 문의 입력 창 (design.md 31절)
   - 홈과 상세페이지가 같이 쓴다. js/main.js가 [data-notice] 버튼에서 window.ullimBooking(종류)를 부른다
   - 입력값은 저장하거나 보내지 않는다. 창을 닫으면 지운다
   - 문구를 바꾸면 copy_v2.md도 고치고 python tools/fonts.py를 실행한다 */
(function () {
  'use strict';
  if (!window.HTMLDialogElement || !HTMLDialogElement.prototype.showModal) return;   // 못 여는 브라우저는 기존 안내를 쓴다

  var PRODUCTS = [['one', 'ULLIM ONE'], ['halo', 'ULLIM HALO'], ['studio', 'ULLIM STUDIO'], ['buds', 'ULLIM BUDS']];
  var TIMES = ['11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00'];
  var NAME = { id: 'name', label: '이름', type: 'text', empty: '이름이 비어 있습니다.' };
  var PHONE = { id: 'phone', label: '연락처', type: 'tel', empty: '연락처가 비어 있습니다.' };
  var FORMS = {
    book: { title: '쇼룸 청음 예약하기', send: '예약하기', fields: [
      { id: 'product', label: '듣고 싶은 제품', type: 'checkbox', options: PRODUCTS, empty: '제품을 고르지 않았습니다.' },
      { id: 'date', label: '날짜', type: 'date', half: true, empty: '날짜가 비어 있습니다.', low: '내일 이후 날짜를 고릅니다.' },
      { id: 'time', label: '시간', ex: true, type: 'select', half: true, options: TIMES.map(function (t) { return [t, t]; }), empty: '시간을 고르지 않았습니다.' },
      NAME, PHONE
    ] },
    supply: { title: '납품 문의하기', send: '문의하기', fields: [
      { id: 'place', label: '공간 종류', type: 'radio', options: [['카페', '카페'], ['호텔', '호텔'], ['매장', '매장'], ['기타', '기타']], empty: '공간 종류를 고르지 않았습니다.' },
      { id: 'size', label: '평수', type: 'number', unit: '평', empty: '평수가 비어 있습니다.', low: '1평 이상을 적습니다.' },
      NAME, PHONE,
      { id: 'memo', label: '요청 내용', type: 'textarea', optional: true }
    ] }
  };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]); });
    [].concat(kids || []).forEach(function (c) { n.append(c); });
    return n;
  }
  function isoDay(add) {   // 사용자의 날짜 기준
    var d = new Date(); d.setDate(d.getDate() + add);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  var dlg, body, kind;
  function build() {
    var x = el('button', { class: 'notice__close', type: 'button', 'aria-label': '닫기' });
    x.innerHTML = '<svg class="icon"><use href="#i-close"/></svg>';
    x.addEventListener('click', function () { dlg.close(); });
    body = el('div', { class: 'booking__body' });
    // Esc와 닫기 버튼으로만 닫는다: 바깥을 잘못 눌러 입력이 사라지지 않게
    dlg = el('dialog', { class: 'notice booking', closedby: 'closerequest', 'aria-labelledby': 'booking-title' }, [x, body]);
    dlg.addEventListener('close', function () { body.replaceChildren(); });
    document.body.append(dlg);
  }

  function fieldEl(f) {
    var id = 'bk-' + f.id, errId = id + '-err', err = el('p', { class: 'field__err', id: errId, hidden: true });
    var label = [f.label], group = f.type === 'checkbox' || f.type === 'radio', box;
    if (f.ex) label.push(' ', el('span', { class: 'ex' }, '(예시)'));
    if (f.optional) label.push(' ', el('span', { class: 'ex' }, '(선택)'));
    if (group) {
      var picks = f.options.map(function (o, i) {
        return el('label', { class: 'pick' }, [el('input', { type: f.type, name: f.id, value: o[0], id: id + '-' + i, 'aria-describedby': errId }), el('span', {}, o[1])]);
      });
      box = el('fieldset', { class: 'field' }, [el('legend', {}, label), el('div', { class: 'picks' }, picks), err]);
    } else {
      var input;
      if (f.type === 'select') input = el('select', {}, [el('option', { value: '' }, '고르기')].concat(f.options.map(function (o) { return el('option', { value: o[0] }, o[1]); })));
      else if (f.type === 'textarea') input = el('textarea', { rows: 3 });
      else input = el('input', { type: f.type, min: f.type === 'date' ? isoDay(1) : f.type === 'number' ? 1 : null, inputmode: f.type === 'number' ? 'numeric' : null });
      input.id = id; input.name = f.id;
      input.setAttribute('aria-describedby', errId);
      if (!f.optional) input.setAttribute('aria-required', 'true');
      box = el('div', { class: 'field' + (f.half ? ' field--half' : '') }, [el('label', { for: id }, label), input, err]);
    }
    box.addEventListener('input', function () { setError(box, ''); });
    return box;
  }
  function setError(box, msg) {
    var err = box.querySelector('.field__err');
    err.textContent = msg; err.hidden = !msg;
    box.classList.toggle('is-wrong', !!msg);
    box.querySelectorAll('input, select, textarea').forEach(function (i) { if (msg) i.setAttribute('aria-invalid', 'true'); else i.removeAttribute('aria-invalid'); });
  }

  function read(f, form) {
    if (f.type === 'checkbox' || f.type === 'radio') {
      return f.options.filter(function (o, i) { return form.querySelector('#bk-' + f.id + '-' + i).checked; }).map(function (o) { return o[1]; }).join(', ');
    }
    return form.querySelector('#bk-' + f.id).value.trim();
  }
  function problem(f, v) {
    if (!v) return f.optional ? '' : f.empty;
    if (f.type === 'date' && v < isoDay(1)) return f.low;
    if (f.type === 'number' && !(Number(v) >= 1)) return f.low;
    return '';
  }
  function show(f, v) {
    if (f.type === 'date') return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'full' }).format(new Date(v + 'T00:00'));
    return v + (f.unit || '');
  }

  function showForm() {
    var conf = FORMS[kind], boxes = conf.fields.map(fieldEl);
    var form = el('form', { class: 'booking__form', novalidate: true, autocomplete: 'off' }, boxes.concat(el('button', { class: 'btn btn--primary', type: 'submit' }, conf.send)));
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var values = conf.fields.map(function (f) { return read(f, form); }), first = null;
      conf.fields.forEach(function (f, i) {
        var msg = problem(f, values[i]);
        setError(boxes[i], msg);
        if (msg && !first) first = boxes[i];
      });
      if (first) { first.querySelector('input, select, textarea').focus(); first.scrollIntoView({ block: 'nearest' }); return; }
      showResult(conf, values);
    });
    body.replaceChildren(el('h2', { class: 'booking__title', id: 'booking-title' }, conf.title), form);
    var here = document.body.getAttribute('data-product');
    PRODUCTS.forEach(function (p, i) { var c = form.querySelector('#bk-product-' + i); if (c && p[0] === here) c.checked = true; });
  }
  function showResult(conf, values) {
    var rows = [];
    conf.fields.forEach(function (f, i) { if (values[i]) rows.push(el('div', {}, [el('dt', {}, f.label), el('dd', {}, show(f, values[i]))])); });
    var title = el('h2', { class: 'booking__title', id: 'booking-title', tabindex: '-1' }, '입력한 내용입니다.');
    var done = el('button', { class: 'btn btn--ghost', type: 'button' }, '닫기');
    done.addEventListener('click', function () { dlg.close(); });
    body.replaceChildren(title, el('dl', { class: 'booking__sum' }, rows), el('p', { class: 'booking__fake' }, '포트폴리오용 예시라 실제로 접수되지 않습니다.'), done);
    dlg.scrollTop = 0;
    title.focus();
  }

  window.ullimBooking = function (k) {
    if (!dlg) build();
    kind = FORMS[k] ? k : 'book';
    showForm();
    dlg.showModal();
    dlg.scrollTop = 0;
  };
})();
