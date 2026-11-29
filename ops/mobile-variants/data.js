/* Общие демо-данные мобильных макетов операционки Mood Flowers.
   Если в этом браузере уже есть mf_ops_orders_v4 / каталог — берём их.
   Пути к фото — от ops/mobile-variants/. */
(function (w) {
  var ST = [['new', 'Новый'], ['work', 'В работе'], ['ready', 'Готов'], ['done', 'Выдан'], ['cancel', 'Отменён']];
  var SN = {}; ST.forEach(function (s) { SN[s[0]] = s[1]; });
  var SLOTS = ['09:00–12:00', '12:00–15:00', '15:00–18:00', '18:00–21:00'];
  function slotAt(h) { return h < 12 ? SLOTS[0] : h < 15 ? SLOTS[1] : h < 18 ? SLOTS[2] : SLOTS[3]; }
  function day(o, h, m) {
    var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + o); d.setHours(h, m || 0);
    return d.getTime();
  }
  function money(x) { return String(Math.round(+x * 100) / 100).replace('.', ','); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function img(u) {
    if (!u) return '';
    if (/^(data:|https?:|\/\/)/.test(u)) return u;
    if (u.indexOf('../') === 0) return u;
    if (u.indexOf('img/') === 0) return '../../' + u;
    return '../../img/' + u;
  }
  function ls(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }

  var KAT = (w.MF_KAT || []).slice();
  var KMAP = {};
  KAT.forEach(function (p) { KMAP[p.id] = p; });

  function prod(id) {
    var p = KMAP[id];
    if (p) return p;
    return { id: id, n: id, price: 0, ph: [], d: '' };
  }
  function line(it) {
    var p = prod(it.id), q = it.q || 1, unit = +p.price || 0;
    return { p: p, q: q, unit: unit, sum: unit * q };
  }
  function goods(o) { return (o.items || []).reduce(function (a, it) { return a + line(it).sum; }, 0); }
  function total(o) { return goods(o) + (o.pack || 0) + (o.env || 0) + (o.dlv || 0); }
  function zoneLbl(o) {
    return o.mode == 'self' ? 'Самовывоз · Ольшевского, 13' : o.zone == 'out' ? 'За МКАД' : o.anon ? 'Анонимно · МКАД' : 'Доставка в пределах МКАД';
  }
  function itemsLbl(o) {
    return (o.items || []).map(function (it) { return prod(it.id).n + (it.q > 1 ? ' ×' + it.q : ''); }).join(', ');
  }
  function photo(o) {
    var it = (o.items || [])[0];
    return it ? img((prod(it.id).ph || [])[0] || '') : '';
  }
  function dayKey(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function todayKey() { return dayKey(Date.now()); }
  function fmtD(t) {
    var d = new Date(t), t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var df = Math.round((new Date(d).setHours(0, 0, 0, 0) - t0) / 864e5);
    return df == 0 ? 'Сегодня' : df == 1 ? 'Завтра' : df == -1 ? 'Вчера' : d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  }
  function telHref(p) { return 'tel:' + String(p || '').replace(/[^\d+]/g, ''); }

  function fallbackKat() {
    return [
      ['nezhnost-v-rozovom', 'dm_photo_1', 'Нежность в розовом', 'Пионовидные розы, гвоздики, хризантемы и эустома', 130],
      ['persikovoe-oblako', 'dm_photo_2', 'Персиковое облако', 'Белые хризантемы, персиковые гвоздики и альстромерии', 70],
      ['rozovyj-zefir', 'dm_photo_3', 'Розовый зефир', 'Розовые гвоздики и белые хризантемы', 65],
      ['belaya-svezhest', 'dm_photo_4', 'Белая свежесть', 'Белые хризантемы-помпоны и альстромерии', 90],
      ['klassika-strasti', 'dm_photo_5', 'Классика страсти', 'Красные розы в крафтовой упаковке', 100],
      ['utrennij-sad', 'dm_photo_6', 'Утренний сад', 'Белые хризантемы и розовые альстромерии', 100],
      ['francuzskij-shelk', 'dm_photo_7', 'Французский шёлк', 'Пудровые французские розы в крафте', 115],
      ['persikovyj-shepot', 'dm_photo_8', 'Персиковый шёпот', 'Пионовидные розы с эвкалиптом', 70],
      ['vanilnyj-krem', 'dm_photo_9', 'Ванильный крем', 'Кремовые розы, гвоздики, хризантемы и эвкалипт', 80],
      ['rozovaya-mechta', 'dm_photo_10', 'Розовая мечта', 'Пионовидные розы, хризантемы и эвкалипт', 70]
    ].map(function (x) { return { id: x[0], n: x[2], d: x[3], price: x[4], ph: ['img/ig/' + x[1] + '.jpg'], live: true, c: 'Букеты' }; });
  }

  function fallbackOrders() {
    var n = Date.now(), H = 3600e3, P = 'Минск, Ольшевского, 13';
    var L = [
      { id: '1051', st: 'new', at: n - 0.2 * H, name: 'Виктория Савчук', phone: '+375 29 188-22-40', mode: 'self', recipName: '', recipPhone: '', addr: P, zone: 'pickup', anon: false, when: day(0, 10), slot: slotAt(10), items: [{ id: 'rozovyj-zefir', q: 1 }], pack: 0, env: 0, dlv: 0, card: '', pay: 'cash', note: 'Самовывоз утром' },
      { id: '1050', st: 'work', at: n - 1.2 * H, name: 'Павел Крук', phone: '+375 33 701-55-19', mode: 'dlv', recipName: 'Елена Крук', recipPhone: '+375 33 701-55-19', addr: 'Минск, ул. Якуба Коласа 37, кв. 4', zone: 'minsk', anon: false, when: day(0, 13), slot: slotAt(13), items: [{ id: 'utrennij-sad', q: 1 }], pack: 0, env: 0, dlv: 15, card: 'Люблю тебя', pay: 'card', note: '' },
      { id: '1049', st: 'ready', at: n - 3 * H, name: 'Дарья Новик', phone: '+375 44 220-18-73', mode: 'dlv', recipName: 'Дарья Новик', recipPhone: '+375 44 220-18-73', addr: 'Минск, пр-т Независимости 12', zone: 'minsk', anon: false, when: day(0, 19), slot: slotAt(19), items: [{ id: 'francuzskij-shelk', q: 1 }], pack: 0, env: 0, dlv: 15, card: '', pay: 'erip', note: 'Домофон 12К' },
      { id: '1048', st: 'new', at: n - 0.4 * H, name: 'Алина Ковалёва', phone: '+375 29 611-24-08', mode: 'dlv', recipName: 'Мария Ковалёва', recipPhone: '+375 29 611-24-08', addr: 'Минск, ул. Сурганова 47, кв. 12', zone: 'minsk', anon: false, when: day(0, 15), slot: slotAt(15), items: [{ id: 'nezhnost-v-rozovom', q: 1 }], pack: 0, env: 0, dlv: 15, card: 'С днём рождения, мама!', pay: 'card', note: 'Позвонить получателю за 30 минут' },
      { id: '1047', st: 'work', at: n - 2 * H, name: 'Дмитрий Лис', phone: '+375 33 302-77-15', mode: 'self', recipName: '', recipPhone: '', addr: P, zone: 'pickup', anon: false, when: day(0, 13), slot: slotAt(13), items: [{ id: 'francuzskij-shelk', q: 1 }], pack: 0, env: 0, dlv: 0, card: '', pay: 'cash', note: 'Самовывоз, Ольшевского, 13' },
      { id: '1046', st: 'ready', at: n - 5 * H, name: 'Ольга Мирончик', phone: '+375 44 785-90-31', mode: 'dlv', recipName: 'Ольга Мирончик', recipPhone: '+375 44 785-90-31', addr: 'Минск, пр-т Победителей 84', zone: 'minsk', anon: false, when: day(0, 12), slot: slotAt(12), items: [{ id: 'klassika-strasti', q: 1 }], pack: 0, env: 0, dlv: 15, card: 'Спасибо за проект!', pay: 'erip', note: 'Ресепшен' },
      { id: '1045', st: 'ready', at: n - 7 * H, name: 'Сергей Ткач', phone: '+375 29 144-03-62', mode: 'dlv', recipName: 'Анна', recipPhone: '+375 29 100-00-01', addr: 'Минск, ул. Притыцкого 29, кв. 88', zone: 'minsk', anon: true, when: day(0, 11), slot: slotAt(11), items: [{ id: 'nezhnost-v-rozovom', q: 1 }, { id: 'vanilnyj-krem', q: 1 }], pack: 0, env: 0, dlv: 0, card: 'Выходи за меня', pay: 'card', note: 'Сюрприз — не звонить заранее' },
      { id: '1044', st: 'new', at: n - 0.1 * H, name: 'Мария Жук', phone: '+375 25 909-11-47', mode: 'self', recipName: '', recipPhone: '', addr: P, zone: 'pickup', anon: false, when: day(1, 10), slot: slotAt(10), items: [{ id: 'rozovyj-zefir', q: 1 }], pack: 0, env: 0, dlv: 0, card: '', pay: 'qr', note: 'Оплата при получении' },
      { id: '1043', st: 'work', at: n - 20 * H, name: 'Екатерина Бондарь', phone: '+375 29 250-66-80', mode: 'dlv', recipName: 'Екатерина', recipPhone: '+375 29 250-66-80', addr: 'д. Ратомка (за МКАД)', zone: 'out', anon: false, when: day(1, 9), slot: slotAt(9), items: [{ id: 'persikovoe-oblako', q: 1 }], pack: 0, env: 0, dlv: 0, card: '', pay: 'card', note: 'За МКАД — доставку согласуем' },
      { id: '1042', st: 'done', at: n - 26 * H, name: 'Иван Петрович', phone: '+375 33 671-45-19', mode: 'self', recipName: '', recipPhone: '', addr: P, zone: 'pickup', anon: false, when: day(-1, 18), slot: slotAt(18), items: [{ id: 'utrennij-sad', q: 1 }], pack: 0, env: 0, dlv: 0, card: '', pay: 'cash', note: '' },
      { id: '1041', st: 'cancel', at: n - 30 * H, name: 'Наталья Скорик', phone: '+375 44 512-38-02', mode: 'dlv', recipName: 'Наталья', recipPhone: '+375 44 512-38-02', addr: 'Минск, ул. Немига 3', zone: 'minsk', anon: false, when: day(-1, 16), slot: slotAt(16), items: [{ id: 'belaya-svezhest', q: 1 }], pack: 0, env: 0, dlv: 15, card: '', pay: 'card', note: 'Клиент перенёс на другую дату' },
      { id: '1040', st: 'done', at: n - 48 * H, name: 'Анна Гордей', phone: '+375 29 380-14-55', mode: 'dlv', recipName: 'Анна Гордей', recipPhone: '+375 29 380-14-55', addr: 'Минск, ул. Ленина 8', zone: 'minsk', anon: false, when: day(-2, 14), slot: slotAt(14), items: [{ id: 'rozovaya-mechta', q: 1 }], pack: 0, env: 0, dlv: 15, card: '', pay: 'erip', note: '' }
    ];
    L.forEach(function (o) {
      o.hist = [{ st: 'new', t: o.at }];
      if (o.st != 'new') o.hist.push({ st: o.st, t: Math.min(Date.now(), o.at + H) });
    });
    return L;
  }

  if (!KAT.length) {
    KAT = fallbackKat();
    KAT.forEach(function (p) { KMAP[p.id] = p; });
  }

  var stored = ls('mf_ops_orders_v4', null);
  var fromLs = Array.isArray(stored) && stored.length;
  var orders = fromLs ? stored : fallbackOrders();
  var source = fromLs ? 'localStorage' : 'demo';

  function save() {
    if (fromLs) {
      try { localStorage.setItem('mf_ops_orders_v4', JSON.stringify(orders)); } catch (e) {}
    }
  }
  function setStatus(id, st) {
    var o = orders.filter(function (x) { return x.id == id; })[0];
    if (!o || o.st == st) return o;
    o.st = st; o.hist = o.hist || []; o.hist.push({ st: st, t: Date.now() });
    save();
    return o;
  }

  w.MFV = {
    ST: ST, SN: SN, SLOTS: SLOTS, KAT: KAT, orders: orders, source: source,
    prod: prod, line: line, goods: goods, total: total, zoneLbl: zoneLbl, itemsLbl: itemsLbl,
    photo: photo, dayKey: dayKey, todayKey: todayKey, fmtD: fmtD, money: money, esc: esc, img: img,
    telHref: telHref, setStatus: setStatus, slotAt: slotAt, day: day
  };
})(window);

(function (w) {
  var V = w.MFV; if (!V) return;
  V.stBadge = function (st) {
    return '<span class="st" style="--c:var(--s-' + st + ')"><i></i>' + V.esc(V.SN[st] || st) + '</span>';
  };
  V.nextActions = function (st) {
    if (st == 'new') return [['work', 'В работу'], ['cancel', 'Отменить']];
    if (st == 'work') return [['ready', 'Готов'], ['cancel', 'Отменить']];
    if (st == 'ready') return [['done', 'Выдан'], ['work', 'Вернуть']];
    if (st == 'done') return [['ready', 'Снять выдачу']];
    if (st == 'cancel') return [['new', 'Вернуть в новые']];
    return [];
  };
  V.renderSheet = function (o, onClose, onStatus) {
    if (!o) return '';
    var e = V.esc, items = (o.items || []).map(function (it) {
      var l = V.line(it);
      return '<div class="it"><img src="' + e(V.img((l.p.ph || [])[0] || '')) + '" alt=""><div><b>' + e(l.p.n) + '</b><small>' + l.q + ' шт. × ' + V.money(l.unit) + ' BYN</small></div><div>' + V.money(l.sum) + '</div></div>';
    }).join('');
    var extras = '';
    if (o.dlv || o.mode == 'dlv') extras += '<div class="tot"><span>Доставка</span><span>' + (o.zone == 'out' && !o.dlv ? 'по согласованию' : V.money(o.dlv || 0)) + '</span></div>';
    var phone = o.phone || '', rphone = o.recipPhone || '';
    var acts = V.nextActions(o.st).map(function (a) {
      var cls = a[0] == 'cancel' ? 'btn ghost' : 'btn wide';
      return '<button type="button" class="' + cls + '" data-setst="' + a[0] + '">' + e(a[1]) + '</button>';
    }).join('');
    var stbtns = V.ST.map(function (s) {
      return '<button type="button" data-setst="' + s[0] + '" class="' + (o.st == s[0] ? 'on' : '') + '" style="--c:var(--s-' + s[0] + ')">' + e(s[1]) + '</button>';
    }).join('');
    return '<div class="nav"><button type="button" class="btn ghost" data-close style="min-width:auto">← К списку</button></div>'
      + '<h2>Заказ №' + e(o.id) + '</h2><p class="sub">' + e(V.fmtD(o.when)) + ', ' + e(o.slot || '') + ' · ' + V.stBadge(o.st) + '</p>'
      + '<div class="blk"><h3>Получение</h3><div><b>' + e(V.zoneLbl(o)) + '</b><div class="sub" style="margin:4px 0 0">' + e(o.addr || '') + (o.anon ? ' · анонимно' : '') + '</div></div></div>'
      + '<div class="blk"><h3>Клиент</h3><div class="actions row"><a class="icon-btn call" href="' + e(V.telHref(phone)) + '" aria-label="Позвонить"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6.5 3.5h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3A16 16 0 0 1 6.5 3.5z"/></svg></a>'
      + '<div><b>' + e(o.name) + '</b><div>' + e(phone) + '</div>' + (o.mode == 'dlv' && (o.recipName || rphone) ? '<div style="margin-top:6px">Получатель: ' + e(o.recipName || '—') + (rphone ? ' · ' + e(rphone) : '') + '</div>' : '') + '</div></div></div>'
      + '<div class="blk"><h3>Состав</h3>' + items + extras + '<div class="tot big"><span>Итого</span><span>' + V.money(V.total(o)) + ' BYN</span></div></div>'
      + ((o.card || o.note) ? '<div class="blk"><h3>Пожелания</h3>' + (o.card ? '<div class="note-box">Открытка: «' + e(o.card) + '»</div>' : '') + (o.note ? '<div class="note-box">' + e(o.note) + '</div>' : '') + '</div>' : '')
      + '<div class="blk"><h3>Быстрый статус</h3><div class="actions">' + acts + '</div></div>'
      + '<div class="blk"><h3>Все статусы</h3><div class="stgrid">' + stbtns + '</div></div>';
  };
  V.bindSheet = function (el, getId, redraw) {
    el.addEventListener('click', function (e) {
      if (e.target.closest('[data-close]')) { el.hidden = true; if (redraw) redraw(); return; }
      var b = e.target.closest('[data-setst]'); if (!b) return;
      var id = el.dataset.id; V.setStatus(id, b.dataset.setst);
      var o = V.orders.filter(function (x) { return x.id == id; })[0];
      el.dataset.id = id; el.innerHTML = V.renderSheet(o); if (redraw) redraw();
    });
  };
  V.openSheet = function (el, id) {
    var o = V.orders.filter(function (x) { return x.id == id; })[0]; if (!o) return;
    el.dataset.id = id; el.innerHTML = V.renderSheet(o); el.hidden = false; el.scrollTop = 0;
  };
})(window);
