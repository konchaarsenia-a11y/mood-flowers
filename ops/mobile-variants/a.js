(function () {
  var V = window.MFV; if (!V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var main = $('#main'), title = $('#title'), sub = $('#subtitle'), sheet = $('#sheet');
  var fil = 'active', dfil = 'all', q = '';

  function counts() {
    var c = { all: V.orders.length, active: 0 };
    V.orders.forEach(function (o) { c[o.st] = (c[o.st] || 0) + 1; if (o.st != 'done' && o.st != 'cancel') c.active++; });
    return c;
  }
  function dateCounts() {
    var dc = { all: 0, today: 0, tomorrow: 0, pre: 0 }, tk = V.todayKey(), tm = V.dayKey(Date.now() + 864e5);
    V.orders.forEach(function (o) {
      if (o.st == 'cancel') return; dc.all++;
      var k = V.dayKey(o.when);
      if (k == tk) dc.today++; else if (k == tm) dc.tomorrow++; else if (o.when >= Date.now() + 864e5) dc.pre++;
    });
    return dc;
  }
  function pass(o) {
    if (fil == 'active' && (o.st == 'done' || o.st == 'cancel')) return false;
    if (fil != 'all' && fil != 'active' && o.st != fil) return false;
    var k = V.dayKey(o.when), tk = V.todayKey(), tm = V.dayKey(Date.now() + 864e5);
    if (dfil == 'today' && k != tk) return false;
    if (dfil == 'tomorrow' && k != tm) return false;
    if (dfil == 'pre' && o.when < Date.now() + 864e5) return false;
    if (q) {
      var s = (o.id + ' ' + o.name + ' ' + o.phone + ' ' + (o.recipName || '')).toLowerCase();
      if (s.indexOf(q) < 0) return false;
    }
    return true;
  }
  function card(o) {
    return '<button type="button" class="ocard" data-id="' + V.esc(o.id) + '">'
      + '<img class="ph" src="' + V.esc(V.photo(o)) + '" alt="">'
      + '<div class="meta"><div class="when"><b>' + V.esc((o.slot || '').split('–')[0] || '—') + '</b><em>' + V.esc(V.fmtD(o.when)) + '</em></div>'
      + '<div class="who">№' + V.esc(o.id) + ' · ' + V.esc(o.name) + '</div>'
      + '<div class="what">' + V.esc(V.zoneLbl(o)) + ' · ' + V.esc(V.itemsLbl(o)) + '</div>'
      + '<div class="foot">' + V.stBadge(o.st) + '<span class="sum">' + V.money(V.total(o)) + ' BYN</span></div></div></button>';
  }

  function viewOrders() {
    var c = counts(), dc = dateCounts();
    var todayN = V.orders.filter(function (o) { return V.dayKey(o.when) == V.todayKey() && o.st != 'cancel'; }).length;
    title.textContent = 'Заказы';
    sub.textContent = 'Сегодня к выдаче: ' + todayN + ' · новых: ' + (c.new || 0);
    var chips = [['active', 'Активные'], ['all', 'Все']].concat(V.ST).map(function (s) {
      return '<button type="button" class="chip' + (fil == s[0] ? ' on' : '') + '" data-f="' + s[0] + '" style="--c:var(--s-' + s[0] + ',var(--green))"><i></i>' + s[1] + ' <b>' + (c[s[0]] || 0) + '</b></button>';
    }).join('');
    var dates = [['all', 'Все даты'], ['today', 'Сегодня'], ['tomorrow', 'Завтра'], ['pre', 'Предзаказы']].map(function (s) {
      return '<button type="button" class="chip' + (dfil == s[0] ? ' on' : '') + '" data-df="' + s[0] + '">' + s[1] + ' <b>' + (dc[s[0]] || 0) + '</b></button>';
    }).join('');
    var L = V.orders.filter(pass).sort(function (a, b) { return a.when - b.when; });
    main.innerHTML = '<div class="chips" id="f1">' + chips + '</div><div class="chips" id="f2">' + dates + '</div>'
      + '<input class="search" id="oq" type="search" placeholder="Поиск: номер, имя, телефон" value="' + V.esc(q) + '">'
      + '<div class="ocards">' + (L.map(card).join('') || '<div class="empty">Нет заказов</div>') + '</div>';
  }

  function viewCatalog() {
    title.textContent = 'Каталог'; sub.textContent = 'Букеты витрины · цены за готовую композицию';
    main.innerHTML = '<div class="cgrid">' + V.KAT.map(function (p) {
      return '<div class="ccard"><img class="ph" src="' + V.esc(V.img((p.ph || [])[0] || '')) + '" alt=""><div class="bd"><h3>' + V.esc(p.n) + '</h3><div class="pr">' + V.money(p.price) + ' BYN</div></div></div>';
    }).join('') + '</div>';
  }

  function viewStock() {
    title.textContent = 'Склад'; sub.textContent = 'Готовые букеты, демо-остатки';
    var demo = { 'nezhnost-v-rozovom': 8, 'persikovoe-oblako': 10, 'rozovyj-zefir': 9, 'belaya-svezhest': 8, 'klassika-strasti': 7, 'utrennij-sad': 8, 'francuzskij-shelk': 6, 'persikovyj-shepot': 9, 'vanilnyj-krem': 8, 'rozovaya-mechta': 9 };
    main.innerHTML = V.KAT.map(function (p) {
      var q = demo[p.id] != null ? demo[p.id] : 0, low = q <= 2;
      return '<div class="srow"><img src="' + V.esc(V.img((p.ph || [])[0] || '')) + '" alt=""><div><b>' + V.esc(p.n) + '</b><div class="sub" style="margin:0">мин. 2 шт.</div></div><div class="q' + (low ? ' low' : '') + '">' + q + '</div></div>';
    }).join('');
  }

  function viewStats() {
    title.textContent = 'Статистика'; sub.textContent = 'По заказам в этом браузере, без отменённых в выручке';
    var ok = V.orders.filter(function (o) { return o.st != 'cancel'; });
    var rev = ok.reduce(function (a, o) { return a + V.total(o); }, 0);
    var avg = ok.length ? rev / ok.length : 0;
    var cx = V.orders.length ? (V.orders.length - ok.length) / V.orders.length : 0;
    main.innerHTML = '<div class="kpis">'
      + '<div class="kpi"><h3>Выручка</h3><div class="v">' + V.money(Math.round(rev)) + ' <small>BYN</small></div></div>'
      + '<div class="kpi"><h3>Заказы</h3><div class="v">' + V.orders.length + '</div></div>'
      + '<div class="kpi"><h3>Средний чек</h3><div class="v">' + V.money(Math.round(avg)) + '</div></div>'
      + '<div class="kpi"><h3>Отменено</h3><div class="v">' + Math.round(cx * 100) + '%</div></div></div>'
      + '<p class="empty" style="padding-top:18px">Полные графики и себестоимость — в полной операционке.</p>'
      + '<p><a class="btn ghost wide" href="../index.html#stats">Открыть полную статистику</a></p>';
  }

  function viewMore() {
    title.textContent = 'Ещё'; sub.textContent = 'Настройки и полная версия';
    main.innerHTML = '<div class="mlist">'
      + '<a href="../index.html#home">Редактор витрины (Главная)<span>→</span></a>'
      + '<a href="../index.html">Полная операционка<span>→</span></a>'
      + '<a href="index.html">Все мобильные варианты<span>→</span></a>'
      + '</div><div class="blk" style="margin-top:18px"><h3>Самовывоз и часы</h3><p>Ольшевского, 13<br>ПН–СБ 9:00–21:00, ВС 10:00–21:00<br>Доставка 15 BYN в пределах МКАД, бесплатно от 180 BYN, за МКАД по договорённости.</p></div>'
      + '<p class="empty">Данные: ' + (V.source == 'localStorage' ? 'из этого браузера' : 'демо-набор') + '</p>';
  }

  function tab() { return (location.hash.replace('#', '') || 'orders').split('/')[0]; }

  function render() {
    var t = tab();
    if (t.indexOf('order') == 0 && t.indexOf('order/') == 0) t = 'orders';
    document.querySelectorAll('#tabbar a').forEach(function (a) { a.classList.toggle('on', a.dataset.t == t); });
    if (t == 'catalog') viewCatalog();
    else if (t == 'stock') viewStock();
    else if (t == 'stats') viewStats();
    else if (t == 'more') viewMore();
    else viewOrders();
  }

  main.addEventListener('click', function (e) {
    var f = e.target.closest('[data-f]'); if (f) { fil = f.dataset.f; render(); return; }
    var d = e.target.closest('[data-df]'); if (d) { dfil = d.dataset.df; render(); return; }
    var c = e.target.closest('.ocard'); if (c) V.openSheet(sheet, c.dataset.id);
  });
  main.addEventListener('input', function (e) { if (e.target.id == 'oq') { q = e.target.value.toLowerCase().trim(); render(); var el = $('#oq'); if (el) { el.focus(); el.selectionStart = el.selectionEnd = el.value.length; } } });
  V.bindSheet(sheet, null, function () { if (tab() == 'orders' || !location.hash) viewOrders(); });
  window.addEventListener('hashchange', function () { sheet.hidden = true; render(); });
  render();
})();
