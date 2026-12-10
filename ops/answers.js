/* Mood Flowers · ops · доработки по ответам владелицы (7 дек. 2026):
   1) быстрая ручная форма заказа с источником (Сайт / Instagram Direct / Телефон / Другое);
   3) окно курьера — доставки на день, «позвонить», «Доставлено»;
   4) шаблон уведомления в Telegram-бот + превью (токен и chat_id — плейсхолдеры);
   6) отчёты: популярные букеты (в ops.js) + источники заказов;
   7) база клиентов с историей заказов и важными датами, напоминание «скоро дата».
   Хранение: localStorage mf_ops_clients_v1 (даты клиентов), mf_ops_tg_v1 (плейсхолдеры бота). Общей базы нет. */
(function () {
  var O = window.OPS;
  if (!O) return;
  var $ = O.$, esc = O.esc, LS = O.LS, money = O.money;
  var orders = O.orders;
  var SRC = O.SRC || [['site', 'Сайт'], ['direct', 'Instagram Direct'], ['phone', 'Телефон'], ['other', 'Другое']];
  var SRCN = O.SRCN || {};
  var SLOTS = O.SLOTS;
  var DLV = O.DLV || 20, MIN_ORDER = O.MIN_ORDER || 50, MIN_PREPAY = 50, SOON_DAYS = 14;
  var DAY = 864e5;

  function digits(p) { return String(p || '').replace(/\D/g, ''); }
  function telHref(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoDate(t) { var d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseIso(s) { var p = String(s || '').split('-'); return p.length < 3 ? null : new Date(+p[0], +p[1] - 1, +p[2], 12).getTime(); }
  function slotStart(slot) { var m = String(slot || '').match(/(\d{1,2}):(\d{2})/); return m ? (+m[1]) * 60 + (+m[2]) : 9999; }
  function itemsText(o) {
    var L = (o.items || []).map(function (it) {
      var p = O.prod(it.id);
      var n = p ? p.n : it.id;
      if (p && p.d && p.c != 'Допы') n += ' (' + p.d + ')';
      return n + (it.q > 1 ? ' × ' + it.q : '');
    });
    if (o.sostav) L.push(o.sostav);
    return L.join('; ') || '—';
  }
  function shortItems(o) {
    var L = (o.items || []).map(function (it) { var p = O.prod(it.id); return (p ? p.n : it.id) + (it.q > 1 ? ' ×' + it.q : ''); });
    if (o.sostav) L.push(o.sostav);
    return L.join(', ');
  }
  function srcName(o) { return SRCN[o.source] || (o.source ? o.source : 'не указан'); }
  function nextId() {
    var mx = 1000;
    orders.forEach(function (o) { var n = parseInt(o.id, 10); if (isFinite(n) && n > mx) mx = n; });
    return String(mx + 1);
  }

  /* ---------- Telegram: шаблон ---------- */
  var TG_TEMPLATE = [
    '🌸 Новый заказ №{номер}',
    'Источник: {источник}',
    '',
    'Состав: {состав}',
    'Адрес: {адрес}',
    'Время: {дата}, {интервал}',
    'Сумма: {сумма} BYN',
    'Предоплата: {предоплата}',
    'Открытка: {открытка}   ← строка только если открытка есть',
    '',
    'Телефон получателя: {телефон получателя}',
    'Телефон отправителя: {телефон отправителя}',
    '⚑ Срочно / Анонимно   ← только если отмечено'
  ].join('\n');
  function tgText(o) {
    var L = ['🌸 Новый заказ №' + o.id, 'Источник: ' + srcName(o), ''];
    L.push('Состав: ' + itemsText(o));
    L.push('Адрес: ' + (o.mode == 'self' ? 'Самовывоз · ' + (o.addr || 'Ольшевского, 13') : (o.addr || '—')));
    L.push('Время: ' + new Date(o.when).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) + (o.slot && o.slot != '—' ? ', ' + o.slot : ''));
    L.push('Сумма: ' + money(O.total(o)) + ' BYN');
    L.push('Предоплата: ' + (o.prepay ? money(o.prepay) + ' BYN' : 'нет'));
    if (o.card) L.push('Открытка: «' + o.card + '»');
    L.push('');
    L.push('Телефон получателя: ' + (o.recipPhone || (o.mode == 'self' ? o.phone : '') || '—'));
    L.push('Телефон отправителя: ' + (o.phone || '—'));
    var fl = [];
    if (o.urgent) fl.push('⚑ Срочно');
    if (o.anon) fl.push('Анонимно');
    if (fl.length) L.push(fl.join(' · '));
    return L.join('\n');
  }

  /* ---------- Форма нового заказа ---------- */
  var F = null;
  function catalogForForm() {
    /* только актуальные позиции (live); скрытые позиции старого макета не предлагаем */
    return O.KAT.map(function (x) { return O.prod(x.id); }).filter(function (p) { return p.live !== false; });
  }
  function openForm() {
    var today = isoDate(Date.now());
    F = { source: 'direct', mode: 'dlv', qty: {}, date: today, slot: SLOTS[2] || SLOTS[0], sumTouched: false, dlvTouched: false };
    var m = $('#of-modal');
    m.hidden = false;
    drawForm();
  }
  function closeForm() { $('#of-modal').hidden = true; F = null; }
  function calcGoods() {
    var s = 0;
    catalogForForm().forEach(function (p) { s += (F.qty[p.id] || 0) * (+p.price || 0); });
    return s;
  }
  function drawForm() {
    var kat = catalogForForm();
    var h = '<form class="f of" id="of" novalidate><h2 id="of-title">Новый заказ</h2><p class="lead">Для заказов из Direct и по телефону. После сохранения покажем превью уведомления в Telegram.</p>';
    h += '<fieldset><legend>Источник</legend><div class="segm four" id="of-src">' + SRC.map(function (s) {
      return '<button type="button" data-src="' + s[0] + '" class="' + (F.source == s[0] ? 'on' : '') + '">' + esc(s[1]) + '</button>';
    }).join('') + '</div></fieldset>';
    h += '<fieldset><legend>Получение</legend><div class="segm" id="of-mode"><button type="button" data-mode="dlv" class="on">Доставка</button><button type="button" data-mode="self">Самовывоз</button></div></fieldset>';
    h += '<fieldset><legend>Состав</legend><div class="picks">' + kat.map(function (p) {
      var q = F.qty[p.id] || 0;
      var pr = p.priceNote ? p.priceNote : money(p.price) + ' BYN';
      return '<div class="pick-it' + (q ? ' on' : '') + '" data-pick="' + esc(p.id) + '"><div><b>' + esc(p.n) + '</b><small>' + esc(pr) + (p.d && p.c != 'Допы' ? ' · ' + esc(p.d) : '') + '</small></div>' +
        '<div class="qty"><button type="button" data-dq="-1" aria-label="Меньше">−</button><span>' + q + '</span><button type="button" data-dq="1" aria-label="Больше">＋</button></div></div>';
    }).join('') + '</div>' +
      '<label class="lb" for="of-sostav">Состав текстом <small style="text-transform:none;letter-spacing:0">(если букет не из каталога)</small></label>' +
      '<textarea id="of-sostav" placeholder="Например: розы 11 шт., эвкалипт"></textarea></fieldset>';
    h += '<label class="lb" for="of-addr" id="of-addr-lb">Адрес доставки</label><input type="text" id="of-addr" placeholder="Минск, ул. …, дом, кв.">';
    h += '<div class="two"><div><label class="lb" for="of-date">Дата</label><input type="date" id="of-date" value="' + F.date + '"></div>' +
      '<div><label class="lb" for="of-slot">Время (интервал 2 часа)</label><select id="of-slot">' + SLOTS.map(function (s) {
        return '<option' + (s == F.slot ? ' selected' : '') + '>' + esc(s) + '</option>';
      }).join('') + '</select></div></div>';
    h += '<div class="two"><div><label class="lb" for="of-dlv">Доставка, BYN</label><input type="number" inputmode="decimal" min="0" step="1" id="of-dlv" value="' + DLV + '"></div>' +
      '<div><label class="lb" for="of-sum">Сумма, BYN</label><input type="number" inputmode="decimal" min="0" step="1" id="of-sum"></div></div>' +
      '<div class="hint2" id="of-sum-hint">Сумма = состав + доставка. Можно поправить вручную. Минимум заказа ' + MIN_ORDER + ' BYN.</div>';
    h += '<label class="lb" for="of-prepay">Предоплата, BYN</label><input type="number" inputmode="decimal" min="0" step="1" id="of-prepay" placeholder="минимум ' + MIN_PREPAY + '">' +
      '<div class="hint2">Предоплата обязательна, минимум ' + MIN_PREPAY + ' BYN.</div>';
    h += '<label class="lb" for="of-card">Текст открытки <small style="text-transform:none;letter-spacing:0">(необязательно)</small></label><textarea id="of-card" placeholder="Например: С днём рождения!"></textarea>';
    h += '<div class="two stack"><div><label class="lb" for="of-rphone">Телефон получателя</label><input type="tel" id="of-rphone" placeholder="+375 __ ___-__-__"></div>' +
      '<div><label class="lb" for="of-phone">Телефон заказчика</label><input type="tel" id="of-phone" placeholder="+375 __ ___-__-__"></div></div>';
    h += '<div class="two stack"><div><label class="lb" for="of-rname">Имя получателя</label><input type="text" id="of-rname"></div>' +
      '<div><label class="lb" for="of-name">Имя заказчика</label><input type="text" id="of-name"></div></div>';
    h += '<fieldset><legend>Отметки</legend><div class="checks"><label class="check"><input type="checkbox" id="of-anon"> Анонимно</label><label class="check"><input type="checkbox" id="of-urgent"> Срочно</label></div></fieldset>';
    h += '<label class="lb" for="of-note">Комментарий</label><textarea id="of-note" placeholder="Необязательно"></textarea>';
    h += '<div class="err" id="of-err"></div>';
    h += '<div class="acts"><button type="button" class="btn ghost" data-ofclose>Отмена</button><button type="submit" class="btn">Сохранить заказ</button></div></form>';
    $('#of-form').innerHTML = h;
    recalcSum();
  }
  function recalcSum() {
    var dlvI = $('#of-dlv'), sumI = $('#of-sum');
    if (!dlvI || !sumI) return;
    var dlv = F.mode == 'self' ? 0 : O.num(dlvI.value);
    if (!F.sumTouched) sumI.value = String(Math.round((calcGoods() + dlv) * 100) / 100);
  }
  function formErr(msg) { var e = $('#of-err'); e.textContent = msg; e.classList.add('on'); e.scrollIntoView({ block: 'nearest' }); }

  $('#of-modal').addEventListener('click', function (e) {
    if (e.target.closest('[data-ofclose]') || e.target.id == 'of-modal') { closeForm(); return; }
    if (!F) return;
    var sb = e.target.closest('[data-src]');
    if (sb) { F.source = sb.dataset.src; $('#of-src').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b == sb); }); return; }
    var mb = e.target.closest('[data-mode]');
    if (mb) {
      F.mode = mb.dataset.mode;
      $('#of-mode').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b == mb); });
      var self = F.mode == 'self';
      $('#of-addr-lb').textContent = self ? 'Адрес самовывоза' : 'Адрес доставки';
      if (self && !$('#of-addr').value) $('#of-addr').value = 'Минск, Ольшевского, 13';
      if (!self && $('#of-addr').value == 'Минск, Ольшевского, 13') $('#of-addr').value = '';
      $('#of-dlv').disabled = self;
      recalcSum();
      return;
    }
    var qb = e.target.closest('[data-dq]');
    if (qb) {
      var row = qb.closest('[data-pick]'), id = row.dataset.pick;
      F.qty[id] = Math.max(0, (F.qty[id] || 0) + (+qb.dataset.dq));
      row.querySelector('.qty span').textContent = F.qty[id];
      row.classList.toggle('on', F.qty[id] > 0);
      recalcSum();
    }
  });
  $('#of-modal').addEventListener('input', function (e) {
    if (!F) return;
    if (e.target.id == 'of-sum') F.sumTouched = true;
    if (e.target.id == 'of-dlv') { F.dlvTouched = true; recalcSum(); }
  });
  $('#of-modal').addEventListener('submit', function (e) {
    if (e.target.id != 'of') return;
    e.preventDefault();
    saveForm();
  });
  function v(id) { var el = $(id); return el ? String(el.value || '').trim() : ''; }
  function saveForm() {
    var items = [];
    Object.keys(F.qty).forEach(function (id) { if (F.qty[id] > 0) items.push({ id: id, q: F.qty[id] }); });
    var sostav = v('#of-sostav');
    var addr = v('#of-addr');
    var date = v('#of-date');
    var slot = v('#of-slot');
    var sum = O.num(v('#of-sum'));
    var prepay = O.num(v('#of-prepay'));
    var phone = v('#of-phone'), rphone = v('#of-rphone');
    if (!items.length && !sostav) return formErr('Укажите состав: выберите букет из каталога или впишите состав текстом.');
    if (F.mode == 'dlv' && !addr) return formErr('Укажите адрес доставки.');
    if (!date) return formErr('Укажите дату.');
    if (!sum) return formErr('Укажите сумму заказа.');
    if (sum < MIN_ORDER) return formErr('Сумма ' + money(sum) + ' BYN меньше минимального заказа ' + MIN_ORDER + ' BYN.');
    if (!v('#of-prepay')) return formErr('Укажите предоплату — минимум ' + MIN_PREPAY + ' BYN.');
    if (prepay < MIN_PREPAY) return formErr('Предоплата ' + money(prepay) + ' BYN меньше минимума ' + MIN_PREPAY + ' BYN.');
    if (prepay > sum) return formErr('Предоплата больше суммы заказа.');
    if (!phone && !rphone) return formErr('Укажите телефон заказчика или получателя.');
    var d = new Date(parseIso(date));
    var st0 = slotStart(slot);
    if (st0 < 9999) d.setHours(Math.floor(st0 / 60), st0 % 60, 0, 0);
    var dlv = F.mode == 'self' ? 0 : O.num(v('#of-dlv'));
    var now = Date.now();
    var o = {
      id: nextId(), st: 'new', at: now,
      source: F.source,
      name: v('#of-name') || 'Заказчик',
      phone: phone,
      mode: F.mode,
      recipName: v('#of-rname'),
      recipPhone: rphone,
      addr: addr || (F.mode == 'self' ? 'Минск, Ольшевского, 13' : ''),
      zone: F.mode == 'self' ? 'pickup' : 'minsk',
      anon: $('#of-anon').checked,
      urgent: $('#of-urgent').checked,
      when: d.getTime(), slot: slot,
      items: items, sostav: sostav,
      pack: 0, env: 0, dlv: dlv,
      sumManual: sum, prepay: prepay,
      card: v('#of-card'), pay: '', note: v('#of-note'),
      hist: [{ st: 'new', t: now }]
    };
    orders.push(o);
    O.saveO();
    closeForm();
    O.renderOrders();
    showTgPreview(o);
  }

  /* превью уведомления после сохранения */
  function showTgPreview(o) {
    var m = $('#of-modal');
    m.hidden = false;
    $('#of-form').innerHTML = '<div class="of"><h2>Заказ №' + esc(o.id) + ' сохранён</h2><p class="lead">Так уведомление о новом заказе уйдёт в Telegram-бот. Бот пока не подключён — это превью.</p>' +
      '<div class="tg"><div class="bot">Telegram-бот · превью</div><div class="bubble">' + esc(tgText(o)) + '</div></div>' +
      '<div class="acts pv-acts"><button type="button" class="btn ghost" data-copy="' + esc(o.id) + '">Скопировать текст</button><a class="btn ghost" href="#notify/' + esc(o.id) + '" data-ofclose>Настройки бота</a><button type="button" class="btn wide" data-ofclose>Готово</button></div></div>';
  }
  $('#of-modal').addEventListener('click', function (e) {
    var c = e.target.closest('[data-copy]');
    if (!c) return;
    var o = orders.filter(function (x) { return x.id == c.dataset.copy; })[0];
    if (o) copy(tgText(o));
  });
  function copy(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { O.toast('Текст скопирован'); }, function () { O.toast('Не удалось скопировать'); });
    else O.toast('Копирование недоступно');
  }

  var newBtn = $('#o-new');
  if (newBtn) newBtn.onclick = openForm;

  /* ---------- Карточка заказа: источник, предоплата, флаги, уведомление ---------- */
  function decorateCard(o, c) {
    if (!o || !c) return;
    var h = '<div class="xblk"><h3>Детали заказа</h3><div class="flags" style="margin-bottom:6px">' +
      '<span class="flag src">' + esc(srcName(o)) + '</span>' +
      (o.urgent ? '<span class="flag urgent">Срочно</span>' : '') +
      (o.anon ? '<span class="flag anon">Анонимно</span>' : '') + '</div>' +
      (o.sostav ? '<div class="kv"><span>Состав текстом</span><b>' + esc(o.sostav) + '</b></div>' : '') +
      '<div class="kv"><span>Предоплата</span><b>' + (o.prepay ? money(o.prepay) + ' BYN' : 'не указана') + '</b></div>' +
      (o.prepay ? '<div class="kv"><span>Остаток к оплате</span><b>' + money(Math.max(0, O.total(o) - o.prepay)) + ' BYN</b></div>' : '') +
      '<button type="button" class="btn ghost tg-mini" data-tgpv="' + esc(o.id) + '">Превью уведомления в Telegram</button></div>';
    var hist = c.querySelector('.hist');
    var blk = hist ? hist.closest('.blk') : null;
    if (blk) blk.insertAdjacentHTML('beforebegin', h); else c.insertAdjacentHTML('beforeend', h);
    var meta = c.querySelector('.meta');
    if (meta && (!o.pay)) meta.innerHTML = meta.innerHTML.replace(/ · $/, '');
  }
  $('#o-card').addEventListener('click', function (e) {
    var b = e.target.closest('[data-tgpv]');
    if (!b) return;
    var o = orders.filter(function (x) { return x.id == b.dataset.tgpv; })[0];
    if (o) showTgPreview(o);
  });
  /* список: метки срочно/источник — добавляем после отрисовки */
  function decorateList() {
    $('#o-list').querySelectorAll('.row[data-id]').forEach(function (r) {
      var o = orders.filter(function (x) { return x.id == r.dataset.id; })[0];
      if (!o) return;
      var mid = r.children[1];
      if (!mid || mid.querySelector('.flags')) return;
      var f = '<div class="flags"><span class="flag src">' + esc(srcName(o)) + '</span>' + (o.urgent ? '<span class="flag urgent">Срочно</span>' : '') + (o.anon ? '<span class="flag anon">Анонимно</span>' : '') + '</div>';
      mid.insertAdjacentHTML('beforeend', f);
      if (o.sostav) { var w = mid.querySelector('.what'); if (w && !(o.items || []).length) w.textContent = o.sostav; }
    });
  }
  var _ro = O.renderOrders;
  O.renderOrders = function () { _ro(); decorateList(); };

  /* ---------- Курьер ---------- */
  var crDay = isoDate(Date.now());
  function renderCourier() {
    var t = parseIso(crDay);
    var key = O.dayKey(t);
    var L = orders.filter(function (o) { return o.mode == 'dlv' && o.st != 'cancel' && O.dayKey(o.when) == key; });
    L.sort(function (a, b) { return (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0) || slotStart(a.slot) - slotStart(b.slot); });
    var today = isoDate(Date.now()), tom = isoDate(Date.now() + DAY);
    var done = L.filter(function (o) { return o.st == 'done'; }).length;
    var h = '<div class="daybar"><div class="segm">' +
      '<button type="button" data-cd="' + today + '" class="' + (crDay == today ? 'on' : '') + '">Сегодня</button>' +
      '<button type="button" data-cd="' + tom + '" class="' + (crDay == tom ? 'on' : '') + '">Завтра</button></div>' +
      '<input type="date" id="cr-date" value="' + crDay + '" aria-label="Дата доставок"></div>';
    h += '<p class="sub">Доставок: ' + L.length + ' · доставлено: ' + done + '</p>';
    if (!L.length) h += '<div class="card"><div class="empty">На этот день доставок нет</div></div>';
    var groups = {};
    L.forEach(function (o) { var s = o.slot && o.slot != '—' ? o.slot : 'Без интервала'; (groups[s] = groups[s] || []).push(o); });
    Object.keys(groups).sort(function (a, b) { return slotStart(a) - slotStart(b); }).forEach(function (s) {
      h += '<div class="slot-h">' + esc(s) + '<small>' + groups[s].length + ' дост.</small></div>';
      groups[s].forEach(function (o) {
        var rp = o.recipPhone || o.phone;
        var isDone = o.st == 'done';
        h += '<div class="dlv' + (isDone ? ' done' : '') + '"><div class="top1"><span class="num">№' + esc(o.id) + (o.recipName ? ' · ' + esc(o.recipName) : '') + '</span>' + O.stb(o.st) + '</div>' +
          '<div class="addr">' + esc(o.addr || '—') + '</div>' +
          '<div class="tm">' + esc(o.slot || '') + '</div>' +
          '<div class="flags">' + (o.urgent ? '<span class="flag urgent">Срочно</span>' : '') + (o.anon ? '<span class="flag anon">Анонимно</span>' : '') + '<span class="flag">' + esc(shortItems(o)) + '</span></div>' +
          '<div class="rphone">Получатель: ' + esc(rp || 'нет номера') + '</div>' +
          (o.card ? '<div class="note">Открытка: «' + esc(o.card) + '»</div>' : '') +
          '<div class="acts">' +
          (rp ? '<a class="btn ghost" href="' + esc(telHref(rp)) + '">☎ Позвонить</a>' : '<span class="btn ghost" aria-disabled="true">Нет телефона</span>') +
          '<button type="button" class="btn ' + (isDone ? 'is-done' : 'done-btn') + '" data-delivered="' + esc(o.id) + '">' + (isDone ? '✓ Доставлено' : 'Доставлено') + '</button>' +
          '</div></div>';
      });
    });
    $('#cr-body').innerHTML = h;
  }
  $('#v-courier').addEventListener('click', function (e) {
    var d = e.target.closest('[data-cd]');
    if (d) { crDay = d.dataset.cd; renderCourier(); return; }
    var b = e.target.closest('[data-delivered]');
    if (!b) return;
    var o = orders.filter(function (x) { return x.id == b.dataset.delivered; })[0];
    if (!o) return;
    if (o.st == 'done') { o.st = 'ready'; o.hist.push({ st: 'ready', t: Date.now() }); O.toast('Отметка «Доставлено» снята'); }
    else { o.st = 'done'; o.hist.push({ st: 'done', t: Date.now() }); O.toast('Заказ №' + o.id + ': доставлено'); }
    O.saveO();
    renderCourier();
  });
  $('#v-courier').addEventListener('change', function (e) {
    if (e.target.id == 'cr-date' && e.target.value) { crDay = e.target.value; renderCourier(); }
  });

  /* ---------- Клиенты ---------- */
  var CL_KEY = 'mf_ops_clients_v1';
  function clDB() { return LS.get(CL_KEY, {}); }
  function saveCL(db) { LS.set(CL_KEY, db); }
  function clientKey(o) {
    var d = digits(o.phone) || digits(o.recipPhone);
    var nm = String(o.name || '').trim().toLowerCase();
    /* демо-история: у всех один номер-заглушка 000-00-00 — различаем по имени */
    if (d && !/0{5,}$/.test(d)) return d;
    return (d ? d + ':' : 'n:') + (nm || 'без имени');
  }
  function buildClients() {
    var db = clDB(), map = {};
    orders.forEach(function (o) {
      var k = clientKey(o);
      var c = map[k] || (map[k] = { key: k, name: '', phone: '', orders: [] });
      c.orders.push(o);
      if (!c.phone && (o.phone || o.recipPhone)) c.phone = o.phone || o.recipPhone;
      if ((!c.name || c.name == 'Заказчик') && o.name) c.name = o.name;
    });
    Object.keys(db).forEach(function (k) {
      if (!map[k]) map[k] = { key: k, name: db[k].name || '', phone: db[k].phone || '', orders: [] };
      if (db[k].name) map[k].name = db[k].name;
    });
    return Object.keys(map).map(function (k) {
      var c = map[k];
      c.orders.sort(function (a, b) { return b.when - a.when; });
      c.dates = (db[k] && db[k].dates) || [];
      c.spent = c.orders.filter(function (o) { return o.st != 'cancel'; }).reduce(function (a, o) { return a + O.total(o); }, 0);
      return c;
    }).sort(function (a, b) { return b.orders.length - a.orders.length || String(a.name).localeCompare(String(b.name), 'ru'); });
  }
  function daysUntil(md) {
    var p = String(md || '').split('-');
    if (p.length < 2) return null;
    var now = new Date(); now.setHours(0, 0, 0, 0);
    var y = now.getFullYear();
    var d = new Date(y, +p[0] - 1, +p[1]);
    if (d < now) d = new Date(y + 1, +p[0] - 1, +p[1]);
    return Math.round((d - now) / DAY);
  }
  function mdLabel(md) {
    var p = String(md || '').split('-');
    return new Date(2024, +p[0] - 1, +p[1]).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }
  function untilLabel(n) { return n == 0 ? 'сегодня' : n == 1 ? 'завтра' : 'через ' + n + ' дн.'; }
  function seedDates() {
    var db = clDB();
    if (db._seeded) return;
    var cls = buildClients().filter(function (c) { return digits(c.phone) && c.name && c.name != 'Заказчик'; });
    var offs = [3, 9, 40];
    var labels = ['День рождения', 'Годовщина', 'День рождения'];
    var seen = {};
    var i = 0;
    cls.forEach(function (c) {
      if (i >= offs.length || seen[c.name]) return;
      seen[c.name] = 1;
      var d = new Date(Date.now() + offs[i] * DAY);
      db[c.key] = db[c.key] || {};
      db[c.key].dates = [{ id: 'd' + i, label: labels[i], md: pad(d.getMonth() + 1) + '-' + pad(d.getDate()) }];
      i++;
    });
    db._seeded = 1;
    saveCL(db);
  }
  var clSel = null, clQ = '';
  function renderClients() {
    seedDates();
    var body = $('#cl-body');
    var cls = buildClients();
    if (clSel) {
      var c = cls.filter(function (x) { return x.key == clSel; })[0];
      if (c) { body.innerHTML = clientCard(c); return; }
      clSel = null;
    }
    var soon = [];
    cls.forEach(function (c) {
      c.dates.forEach(function (dt) { var n = daysUntil(dt.md); if (n != null && n <= SOON_DAYS) soon.push({ c: c, dt: dt, n: n }); });
    });
    soon.sort(function (a, b) { return a.n - b.n; });
    var h = '';
    if (soon.length) {
      h += '<div class="soon"><h3>Скоро дата</h3><ul>' + soon.map(function (s) {
        return '<li><button type="button" class="lnk" data-cl="' + esc(s.c.key) + '" style="border:0;background:none;padding:0;cursor:pointer;text-align:left;min-height:32px"><b>' + esc(s.c.name || s.c.phone) + '</b> · ' + esc(s.dt.label) + ', ' + mdLabel(s.dt.md) + '</button><span class="when">' + untilLabel(s.n) + '</span></li>';
      }).join('') + '</ul></div>';
    }
    h += '<div class="tools"><input id="cl-q" type="search" placeholder="Поиск: имя, телефон" value="' + esc(clQ) + '"></div>';
    var q = clQ.toLowerCase().trim();
    var L = cls.filter(function (c) { return !q || (c.name + ' ' + c.phone).toLowerCase().indexOf(q) >= 0 || digits(c.phone).indexOf(digits(q)) >= 0 && digits(q); });
    h += '<div class="cl-list">' + (L.length ? L.map(function (c) {
      var s = c.dates.map(function (dt) { return { dt: dt, n: daysUntil(dt.md) }; }).filter(function (x) { return x.n != null && x.n <= SOON_DAYS; })[0];
      var last = c.orders[0];
      return '<button type="button" class="cl" data-cl="' + esc(c.key) + '"><div><b>' + esc(c.name || 'Без имени') + '</b><small>' + esc(phoneLbl(c.phone) || 'телефон не указан') + (last ? ' · последний заказ ' + O.fmtD(last.when).toLowerCase() : '') + '</small>' +
        (s ? '<span class="soon-tag">скоро дата: ' + esc(s.dt.label) + ' ' + untilLabel(s.n) + '</span>' : '') + '</div><div class="cnt">' + c.orders.length + ' зак.</div></button>';
    }).join('') : '<div class="card"><div class="empty">Клиентов нет</div></div>') + '</div>';
    body.innerHTML = h;
  }
  function phoneLbl(p) { return !p || /0{5,}$/.test(digits(p)) ? '' : p; }
  function clientCard(c) {
    var h = '<button type="button" class="btn ghost sm back2" data-clback>← К списку</button><div class="cl-card"><h2>' + esc(c.name || 'Без имени') + '</h2>' +
      '<div class="cont">' + (phoneLbl(c.phone) ? '<a href="' + esc(telHref(c.phone)) + '">☎ ' + esc(c.phone) + '</a>' : '<span class="hint2">телефон не указан (демо)</span>') + '</div>' +
      '<div class="kv"><span>Заказов</span><b>' + c.orders.length + '</b></div><div class="kv"><span>Сумма заказов</span><b>' + money(Math.round(c.spent)) + ' BYN</b></div>';
    h += '<div class="xblk"><h3>Важные даты</h3><div class="cl-dates">' + (c.dates.length ? c.dates.map(function (dt) {
      var n = daysUntil(dt.md);
      return '<div class="date-row"><span><b>' + esc(dt.label) + '</b> · ' + mdLabel(dt.md) + (n != null && n <= SOON_DAYS ? ' <span class="soon-tag">скоро · ' + untilLabel(n) + '</span>' : '') + '</span><button type="button" data-dtdel="' + esc(dt.id) + '" aria-label="Удалить дату">×</button></div>';
    }).join('') : '<div class="hint2">Дат пока нет</div>') + '</div>' +
      '<div class="date-add"><select id="dt-label"><option>День рождения</option><option>Годовщина</option><option>Другая дата</option></select><input type="date" id="dt-date" aria-label="Дата"><button type="button" class="btn" data-dtadd>Добавить</button></div></div>';
    h += '<div class="xblk"><h3>История заказов</h3><div class="hist-o">' + (c.orders.length ? c.orders.map(function (o) {
      var dd = new Date(o.when);
      return '<a href="#order/' + esc(o.id) + '"><span class="hd">' + pad(dd.getDate()) + '.' + pad(dd.getMonth() + 1) + '.' + String(dd.getFullYear()).slice(2) + '</span><span class="hm"><b>№' + esc(o.id) + '</b> · ' + esc(shortItems(o) || '—') + '<small>' + esc(srcName(o)) + ' · ' + esc(O.SN[o.st] || o.st) + '</small></span><span class="hs">' + money(O.total(o)) + ' BYN</span></a>';
    }).join('') : '<div class="hint2">Заказов нет</div>') + '</div></div></div>';
    return h;
  }
  $('#v-clients').addEventListener('click', function (e) {
    if (e.target.closest('[data-clback]')) { clSel = null; renderClients(); return; }
    var c = e.target.closest('[data-cl]');
    if (c) { clSel = c.dataset.cl; renderClients(); window.scrollTo(0, 0); return; }
    if (e.target.closest('[data-dtadd]')) {
      var d = $('#dt-date').value;
      if (!d) { O.toast('Выберите дату'); return; }
      var p = d.split('-');
      var db = clDB();
      db[clSel] = db[clSel] || {};
      db[clSel].dates = db[clSel].dates || [];
      db[clSel].dates.push({ id: O.uid('d'), label: $('#dt-label').value, md: p[1] + '-' + p[2] });
      saveCL(db);
      renderClients();
      return;
    }
    var del = e.target.closest('[data-dtdel]');
    if (del) {
      var db2 = clDB();
      if (db2[clSel]) db2[clSel].dates = (db2[clSel].dates || []).filter(function (x) { return x.id != del.dataset.dtdel; });
      saveCL(db2);
      renderClients();
    }
  });
  $('#v-clients').addEventListener('input', function (e) {
    if (e.target.id == 'cl-q') { clQ = e.target.value; var pos = e.target.selectionStart; renderClients(); var q = $('#cl-q'); if (q) { q.focus(); try { q.setSelectionRange(pos, pos); } catch (x) {} } }
  });

  /* ---------- Уведомления ---------- */
  var TG_KEY = 'mf_ops_tg_v1';
  var ntSel = null;
  function renderNotify(h) {
    var id = h && h.indexOf('notify/') == 0 ? h.slice(7) : ntSel;
    var sorted = orders.slice().sort(function (a, b) { return b.at - a.at; });
    var o = sorted.filter(function (x) { return x.id == id; })[0] || sorted[0];
    ntSel = o ? o.id : null;
    var cfg = LS.get(TG_KEY, {});
    var html = '<div class="nt-grid"><div class="nt-panel"><h3>Превью уведомления</h3>' +
      '<label for="nt-order">Заказ</label><select id="nt-order">' + sorted.slice(0, 40).map(function (x) {
        return '<option value="' + esc(x.id) + '"' + (o && x.id == o.id ? ' selected' : '') + '>№' + esc(x.id) + ' · ' + esc(x.name || '') + ' · ' + esc(srcName(x)) + '</option>';
      }).join('') + '</select>' +
      '<div class="tg" style="margin-top:12px"><div class="bot">Telegram-бот · превью</div><div class="bubble">' + (o ? esc(tgText(o)) : 'Нет заказов') + '</div></div>' +
      '<div style="margin-top:10px"><button type="button" class="btn ghost" id="nt-copy">Скопировать текст</button></div>' +
      '<div class="tpl">' + esc(TG_TEMPLATE) + '</div></div>' +
      '<div class="nt-panel"><h3>Подключение бота</h3><p class="sub">Реального бота пока нет. Поля — плейсхолдеры, отправка не выполняется. Данные хранятся только в этом браузере.</p>' +
      '<label for="nt-token">Токен бота</label><input id="nt-token" type="text" placeholder="<BOT_TOKEN>" value="' + esc(cfg.token || '') + '" autocomplete="off">' +
      '<label for="nt-chat">chat_id</label><input id="nt-chat" type="text" placeholder="<CHAT_ID>" value="' + esc(cfg.chat || '') + '" autocomplete="off">' +
      '<div class="hint2" style="margin-top:8px">Статус: не подключён (плейсхолдер). Клиенту о смене статуса не сообщаем.</div>' +
      '<div style="margin-top:12px"><button type="button" class="btn" id="nt-save">Сохранить</button></div></div></div>';
    $('#nt-body').innerHTML = html;
  }
  $('#v-notify').addEventListener('change', function (e) {
    if (e.target.id == 'nt-order') { ntSel = e.target.value; renderNotify(); }
  });
  $('#v-notify').addEventListener('click', function (e) {
    if (e.target.id == 'nt-copy') {
      var o = orders.filter(function (x) { return x.id == ntSel; })[0];
      if (o) copy(tgText(o));
    }
    if (e.target.id == 'nt-save') {
      LS.set(TG_KEY, { token: $('#nt-token').value.trim(), chat: $('#nt-chat').value.trim() });
      O.toast('Сохранено локально. Бот не подключён');
    }
  });

  /* ---------- Отчёты: источники ---------- */
  function afterStats() {
    var body = $('#s-body');
    if (!body || body.querySelector('.src-panel')) return;
    var per = +LS.get('mf_ops_per', 7) || 7;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var a = t0.getTime() - (per - 1) * DAY, b = t0.getTime() + DAY;
    var L = orders.filter(function (o) { return o.at >= a && o.at < b && o.st != 'cancel'; });
    var cnt = {};
    SRC.forEach(function (s) { cnt[s[0]] = 0; });
    L.forEach(function (o) { var k = o.source || 'other'; cnt[k] = (cnt[k] || 0) + 1; });
    var mx = Math.max.apply(null, Object.keys(cnt).map(function (k) { return cnt[k]; }).concat([1]));
    var html = '<div class="panel wide src-panel"><h3>Источники заказов <small>без отменённых</small></h3>' + SRC.map(function (s) {
      var c = cnt[s[0]] || 0;
      return '<div class="src-row"><span>' + esc(s[1]) + '</span><i><b style="width:' + (c / mx) * 100 + '%"></b></i><em>' + c + ' · ' + (L.length ? Math.round(c / L.length * 100) : 0) + '%</em></div>';
    }).join('') + (L.length ? '' : '<div class="k">Нет заказов за период</div>') + '</div>';
    var grid = body.querySelector('.sgrid');
    /* отчёты владелицы — первыми: популярные букеты, затем источники */
    var top = null;
    body.querySelectorAll('.panel h3').forEach(function (h3) { if (!top && h3.textContent.indexOf('Популярные букеты') == 0) top = h3.closest('.panel'); });
    var kpis = body.querySelector('.kpis');
    if (top && grid) {
      grid.insertBefore(top, grid.firstChild);
      top.insertAdjacentHTML('afterend', html);
      /* сводка (выручка, заказы…) — после двух нужных отчётов */
      if (kpis) grid.parentNode.insertBefore(kpis, grid.nextSibling);
    } else if (grid) grid.insertAdjacentHTML('afterbegin', html); else body.insertAdjacentHTML('beforeend', html);
  }

  function renderMore() {
    document.querySelectorAll('.tabs a').forEach(function (a) { if (a.dataset.t == 'more') a.classList.add('on'); });
  }

  window.OPS_EXT = {
    render: function (t) {
      var h = location.hash.replace('#', '');
      if (t == 'courier') renderCourier();
      else if (t == 'clients') renderClients();
      else if (t == 'notify') renderNotify(h);
      else if (t == 'more') renderMore();
    },
    afterStats: afterStats,
    decorateCard: decorateCard,
    tgText: tgText
  };
  /* мобильная вкладка «Ещё» активна и для уведомлений/главной */
  window.addEventListener('hashchange', function () {
    var h = location.hash.replace('#', '');
    if (/^(notify|home)/.test(h)) document.querySelectorAll('.tabs a[data-t="more"]').forEach(function (a) { a.classList.add('on'); });
  });
  var h0 = location.hash.replace('#', '');
  if (/^(courier|clients|notify|more)/.test(h0)) window.OPS_EXT.render(h0.split('/')[0]);
  if (/^stats/.test(h0)) afterStats();
  decorateList();
})();
