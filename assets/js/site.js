/* Карпатський двір: the page's own features, on top of the kit (system.js checks and sends the forms).
   - the booking form: a month calendar for the stay, the unit from ?unit=, a live price estimate, the guests
     checked against the unit;
   - the bath form: the earliest day (tomorrow), the session's price, its guests checked;
   - photographs that open larger in a dialog (figure[data-zoom], .tile__media[data-zoom]).
   Every price here is the demo's assumed price; nothing is booked or paid on this page. */

const UAH = n => new Intl.NumberFormat('uk-UA').format(Math.round(n)) + '\u00a0₴';
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); };
const MONTHS = ['січень', 'лютий', 'березень', 'квітень', 'травень', 'червень', 'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'];
const MONTHS_GEN = ['січня', 'лютого', 'березня', 'квітня', 'травня', 'червня', 'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня'];
const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const nightsWord = n => (n % 10 === 1 && n % 100 !== 11) ? 'ніч' : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? 'ночі' : 'ночей';
const guestsWord = n => (n % 10 === 1 && n % 100 !== 11) ? 'гостя' : 'гостей';

/* A custom rule on a field the kit checks: the kit shows the field's written reason, so the reason is swapped
   with the rule's own while the rule fails and put back when it passes. */
function rule(el, message) {
  const err = document.getElementById((el.getAttribute('aria-describedby') || '').split(/\s+/)[0] || '');
  if (err && !('own' in err.dataset)) err.dataset.own = err.textContent.trim();
  el.setCustomValidity(message || '');
  if (err) {
    err.dataset.text = message || err.dataset.own;
    if (el.getAttribute('aria-invalid') === 'true') {
      if (message) { err.textContent = message; err.hidden = false; }
      else if (el.checkValidity()) { el.removeAttribute('aria-invalid'); err.hidden = true; }
    }
  }
}

/* ------------------------------------------------------------------ the stay calendar */
function calendar(root, inEl, outEl, onChange) {
  const first = today();
  let view = new Date(first.getFullYear(), first.getMonth(), 1);
  let focusDay = first;
  root.innerHTML = `
    <div class="cal__head">
      <button class="cal__nav" type="button" data-step="-1" aria-label="Попередній місяць"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg></button>
      <p class="cal__title" aria-live="polite"></p>
      <button class="cal__nav" type="button" data-step="1" aria-label="Наступний місяць"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>
    </div>
    <div class="cal__grid" role="grid" aria-label="Дати проживання"></div>
    <p class="cal__hint"></p>`;
  const grid = root.querySelector('.cal__grid');
  const title = root.querySelector('.cal__title');
  const hint = root.querySelector('.cal__hint');

  const range = () => [parse(inEl.value), parse(outEl.value)];
  function render(keepFocus) {
    const [a, b] = range();
    title.textContent = `${MONTHS[view.getMonth()]} ${view.getFullYear()}`;
    root.querySelector('[data-step="-1"]').disabled = view <= new Date(first.getFullYear(), first.getMonth(), 1);
    const lead = (view.getDay() + 6) % 7;
    const count = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
    let html = '<div class="cal__row" role="row">' + DAYS.map((d, i) => `<span class="cal__dow${i > 3 && i < 6 ? ' is-high' : ''}" role="columnheader">${d}</span>`).join('') + '</div><div class="cal__row" role="row">';
    for (let i = 0; i < lead; i++) html += '<span class="cal__pad" role="gridcell"></span>';
    for (let d = 1; d <= count; d++) {
      const day = new Date(view.getFullYear(), view.getMonth(), d);
      const dow = (day.getDay() + 6) % 7;
      const past = day < first;
      const cls = ['cal__day'];
      if (dow === 4 || dow === 5) cls.push('is-high');
      if (a && +day === +a) cls.push('is-in');
      if (b && +day === +b) cls.push('is-out');
      if (a && b && day > a && day < b) cls.push('is-mid');
      const sel = (a && +day === +a) || (b && +day === +b);
      const label = `${d} ${MONTHS_GEN[view.getMonth()]}${a && +day === +a ? ', заїзд' : ''}${b && +day === +b ? ', виїзд' : ''}`;
      html += `<span role="gridcell"><button type="button" class="${cls.join(' ')}" data-day="${iso(day)}" tabindex="${+day === +focusDay ? 0 : -1}" aria-label="${label}"${sel ? ' aria-pressed="true"' : ''}${past ? ' disabled' : ''}>${d}</button></span>`;
      if ((lead + d) % 7 === 0 && d < count) html += '</div><div class="cal__row" role="row">';
    }
    grid.innerHTML = html + '</div>';
    if (![...grid.querySelectorAll('[tabindex="0"]')].length) {
      const firstOn = grid.querySelector('.cal__day:not([disabled])');
      if (firstOn) firstOn.tabIndex = 0;
    }
    hint.textContent = !a ? 'Оберіть день заїзду.' : !b ? 'Тепер оберіть день виїзду.' : `${MONTHS_GEN[a.getMonth()] === MONTHS_GEN[b.getMonth()] ? a.getDate() : a.getDate() + ' ' + MONTHS_GEN[a.getMonth()]}–${b.getDate()} ${MONTHS_GEN[b.getMonth()]}: ${Math.round((b - a) / 864e5)} ${nightsWord(Math.round((b - a) / 864e5))}.`;
    if (keepFocus) { const f = grid.querySelector(`[data-day="${iso(focusDay)}"]`); if (f && !f.disabled) f.focus(); }
  }
  function pick(day) {
    const [a, b] = range();
    if (!a || b || day <= a) { inEl.value = iso(day); outEl.value = ''; }
    else outEl.value = iso(day);
    focusDay = day;
    render(true);
    onChange();
  }
  root.addEventListener('click', e => {
    const nav = e.target.closest('.cal__nav');
    if (nav) { view = new Date(view.getFullYear(), view.getMonth() + +nav.dataset.step, 1); focusDay = view < first ? first : view; render(); return; }
    const btn = e.target.closest('.cal__day');
    if (btn && !btn.disabled) pick(parse(btn.dataset.day));
  });
  grid.addEventListener('keydown', e => {
    const btn = e.target.closest('.cal__day'); if (!btn) return;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -((parse(btn.dataset.day).getDay() + 6) % 7), End: 6 - ((parse(btn.dataset.day).getDay() + 6) % 7) }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    let next = addDays(parse(btn.dataset.day), step);
    if (next < first) next = first;
    focusDay = next;
    if (next.getMonth() !== view.getMonth() || next.getFullYear() !== view.getFullYear()) view = new Date(next.getFullYear(), next.getMonth(), 1);
    render(true);
  });
  const sync = () => { const a = parse(inEl.value); if (a) { view = new Date(a.getFullYear(), a.getMonth(), 1); focusDay = a; } render(); };
  inEl.addEventListener('change', sync); outEl.addEventListener('change', () => render());
  render();
}

/* ------------------------------------------------------------------ the booking form */
const UNITS = {
  yalytsia: { name: 'Номер «Ялиця»', cap: 2, wk: 2400, we: 2900 },
  smereka: { name: 'Номер «Смерека»', cap: 3, wk: 3200, we: 3800 },
  buk: { name: 'Номер «Бук»', cap: 4, wk: 3600, we: 4200, pets: true },
  kupol: { name: 'Глемпінг-купол', cap: 2, wk: 3300, we: 3900 },
  hoverla: { name: 'Котедж «Говерла»', cap: 4, wk: 5600, we: 6400, pets: true },
  gorgany: { name: 'Котедж «Ґорґани»', cap: 6, wk: 7900, we: 8900, pets: true },
  tsilkom: { name: 'Садиба цілком', cap: 30 },
};

function booking(form) {
  const $ = s => form.querySelector(s);
  const inEl = $('#f-in'), outEl = $('#f-out'), unitEl = $('#f-unit'), guestsEl = $('#f-guests'), est = $('[data-estimate]');
  const t0 = iso(today());
  inEl.min = t0; outEl.min = iso(addDays(today(), 1));

  const asked = new URLSearchParams(location.search).get('unit');
  if (asked && UNITS[asked]) unitEl.value = asked;

  function validate() {
    const a = parse(inEl.value), b = parse(outEl.value), u = UNITS[unitEl.value], g = +guestsEl.value;
    rule(inEl, a && a < today() ? 'Заїзд не може бути в минулому.' : '');
    rule(outEl, a && b && b <= a ? 'Виїзд має бути хоча б на день пізніше за заїзд.' : '');
    rule(guestsEl, u && g > u.cap ? `${u.name}: до ${u.cap} ${guestsWord(u.cap)}. Оберіть більше житло або напишіть нам, порадимо два поруч.` : '');
  }

  function estimate() {
    validate();
    const a = parse(inEl.value), b = parse(outEl.value), u = UNITS[unitEl.value];
    const extras = [...form.querySelectorAll('input[name="extra"]:checked')].map(x => ({ name: x.dataset.label, price: +x.dataset.price }));
    if (!u) { est.innerHTML = '<p class="estimate__note">Оберіть житло, і тут з’явиться сума. Не знаєте, що обрати? Залиште «Порадьте нам», порадимо, коли передзвонимо.</p>'; return; }
    if (!u.wk) { est.innerHTML = '<p class="estimate__note">Ціну за садибу цілком рахуємо під дати й кількість гостей, коли передзвонимо.</p>'; return; }
    if (!a || !b || b <= a) { est.innerHTML = `<p class="estimate__note">${u.name}: ${UAH(u.wk)} за ніч з неділі по четвер, ${UAH(u.we)} у пʼятницю й суботу. Оберіть дати, і порахуємо суму.</p>`; return; }
    let wk = 0, we = 0;
    for (let d = a; d < b; d = addDays(d, 1)) { const dow = d.getDay(); (dow === 5 || dow === 6) ? we++ : wk++; }
    const nights = wk + we;
    const stay = wk * u.wk + we * u.we;
    const extra = extras.reduce((s, x) => s + x.price, 0);
    const total = stay + extra;
    const lines = [];
    if (wk) lines.push([`${wk} ${nightsWord(wk)} × ${UAH(u.wk)}`, UAH(wk * u.wk)]);
    if (we) lines.push([`${we} ${nightsWord(we)} пт–сб × ${UAH(u.we)}`, UAH(we * u.we)]);
    extras.forEach(x => lines.push([x.name, UAH(x.price)]));
    est.innerHTML = `
      <p class="t-label">${u.name}, ${nights} ${nightsWord(nights)}</p>
      <ul class="rows">${lines.map(([n, v]) => `<li><span class="rows__name">${n}</span><span class="rows__value">${v}</span></li>`).join('')}</ul>
      <p class="estimate__total"><span>Разом зі сніданками</span><strong>${UAH(total)}</strong></p>
      <p class="estimate__note">Передоплата 30% після підтвердження: ${UAH(total * 0.3)}. Сума орієнтовна, точну назвемо, коли передзвонимо.</p>`;
  }

  form.addEventListener('submit', validate, true);   // before the kit checks the fields
  form.addEventListener('input', estimate);
  form.addEventListener('change', estimate);
  calendar(form.querySelector('[data-cal]'), inEl, outEl, () => {
    [inEl, outEl].forEach(el => el.dispatchEvent(new Event('input', { bubbles: true })));
  });
  estimate();
}

/* ------------------------------------------------------------------ the bath form */
function bath(form) {
  const dateEl = form.querySelector('#b-date'), whatEl = form.querySelector('#b-what'), peopleEl = form.querySelector('#b-people'), est = form.querySelector('[data-estimate]');
  const tomorrow = iso(addDays(today(), 1));
  dateEl.min = tomorrow;
  function update() {
    const opt = whatEl.selectedOptions[0];
    const cap = +opt.dataset.cap, price = +opt.dataset.price, g = +peopleEl.value;
    const d = parse(dateEl.value);
    rule(dateEl, d && iso(d) < tomorrow ? 'Найближчий запис на завтра: чан треба розпалити заздалегідь.' : '');
    rule(peopleEl, g > cap ? `У цьому сеансі до ${cap} ${guestsWord(cap)}. Оберіть сеанс на більше гостей.` : '');
    est.innerHTML = `<p class="estimate__total"><span>${opt.textContent.split(',')[0]}, ${opt.dataset.hours}</span><strong>${UAH(price)}</strong></p><p class="estimate__note">Оплата на місці. Віники, рушники й чай уже в ціні.</p>`;
  }
  form.addEventListener('submit', update, true);
  form.addEventListener('input', update);
  form.addEventListener('change', update);
  update();
}

/* ------------------------------------------------------------------ photographs, larger */
function zoom() {
  const frames = [...document.querySelectorAll('[data-zoom]')].filter(f => f.querySelector('img'));
  if (!frames.length) return;
  const dlg = document.createElement('dialog');
  dlg.className = 'zoom';
  dlg.setAttribute('aria-label', 'Фото');
  dlg.innerHTML = `
    <img class="zoom__img" alt="">
    <button class="zoom__btn zoom__close" type="button" aria-label="Закрити"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5l7 7M9.5 2.5l-7 7"/></svg></button>
    <button class="zoom__btn zoom__prev" type="button" aria-label="Попереднє фото"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M7.5 2.5 4 6l3.5 3.5"/></svg></button>
    <button class="zoom__btn zoom__next" type="button" aria-label="Наступне фото"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M4.5 2.5 8 6l-3.5 3.5"/></svg></button>
    <p class="zoom__count" aria-live="polite"></p>`;
  document.body.append(dlg);
  const big = dlg.querySelector('.zoom__img'), count = dlg.querySelector('.zoom__count');
  let at = 0, opener = null;
  const many = frames.length > 1;
  dlg.querySelectorAll('.zoom__prev, .zoom__next').forEach(b => { b.hidden = !many; });
  const show = i => {
    at = (i + frames.length) % frames.length;
    const img = frames[at].querySelector('img');
    big.src = img.src;   // the full file, not the small one the frame chose big.alt = img.alt;
    count.textContent = many ? `${at + 1} з ${frames.length}` : '';
  };
  frames.forEach((f, i) => {
    const img = f.querySelector('img');
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'zoom__open';
    btn.setAttribute('aria-label', `Збільшити фото: ${img.alt}`);
    f.append(btn);   // laid over the photograph, which stays the frame's own child (the kit sizes it there)
    btn.addEventListener('click', () => { opener = btn; show(i); dlg.showModal(); });
  });
  dlg.querySelector('.zoom__close').addEventListener('click', () => dlg.close());
  dlg.querySelector('.zoom__prev').addEventListener('click', () => show(at - 1));
  dlg.querySelector('.zoom__next').addEventListener('click', () => show(at + 1));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', e => {
    if (!many) return;
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
  });
  dlg.addEventListener('close', () => { big.removeAttribute('src'); if (opener) setTimeout(() => opener.focus(), 0); });
}

const run = (name, fn) => { try { fn(); } catch (e) { console.warn('site.js:', name, e); } };
run('booking', () => document.querySelectorAll('form[data-book]').forEach(booking));
run('bath', () => document.querySelectorAll('form[data-bath]').forEach(bath));
run('zoom', zoom);
