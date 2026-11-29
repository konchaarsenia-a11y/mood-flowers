(function () {
  var V = window.MFV; if (!V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var main = $('#main'), sub = $('#subtitle'), sheet = $('#sheet'), dayOff = 0;

  function dayStart(off) { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + off); return d.getTime(); }
  function inDay(o, off) { var a = dayStart(off); return o.when >= a && o.when < a + 864e5 && o.st != 'cancel'; }
  function slotOf(o) { return V.SLOTS.indexOf(o.slot) >= 0 ? o.slot : V.slotAt(new Date(o.when).getHours()); }

  function bigBtns(o) {
    var all = V.nextActions(o.st);
    var prim = all.filter(function (a) { return a[0] != 'cancel'; });
    var html = prim.map(function (a) {
      return '<button type="button" class="btn' + (prim.length == 1 ? ' wide' : '') + '" data-quick="' + o.id + '" data-st="' + a[0] + '">' + V.esc(a[1]) + '</button>';
    }).join('');
    html += '<a class="btn ghost call" href="' + V.esc(V.telHref(o.phone)) + '">Позвонить</a>';
    if (all.some(function (a) { return a[0] == 'cancel'; }))
      html += '<button type="button" class="btn ghost wide" data-quick="' + o.id + '" data-st="cancel">Отменить</button>';
    return '<div class="btns">' + html + '</div>';
  }

  function render() {
    document.querySelectorAll('#dayseg [data-day]').forEach(function (b) { b.classList.toggle('on', +b.dataset.day == dayOff); });
    var L = V.orders.filter(function (o) { return inDay(o, dayOff); }).sort(function (a, b) { return a.when - b.when; });
    var label = dayOff == 0 ? 'Сегодня' : dayOff == 1 ? 'Завтра' : 'Вчера';
    var ready = L.filter(function (o) { return o.st == 'ready'; }).length;
    var work = L.filter(function (o) { return o.st == 'work' || o.st == 'new'; }).length;
    sub.textContent = L.length + ' заказов · собрать: ' + work + ' · готовы: ' + ready;
    if (!L.length) { main.innerHTML = '<div class="empty">На этот день заказов нет</div>'; return; }
    var html = '';
    V.SLOTS.forEach(function (slot) {
      var g = L.filter(function (o) { return slotOf(o) == slot; });
      if (!g.length) return;
      html += '<section class="slot"><h2>' + V.esc(slot) + '<small>' + g.length + '</small></h2>';
      g.forEach(function (o) {
        html += '<article class="tcard" data-id="' + V.esc(o.id) + '"><div class="hd"><img src="' + V.esc(V.photo(o)) + '" alt="">'
          + '<div><div class="who">№' + V.esc(o.id) + ' · ' + V.esc(o.name) + '</div>'
          + '<div class="what">' + V.esc(V.zoneLbl(o)) + '<br>' + V.esc(V.itemsLbl(o)) + ' · ' + V.money(V.total(o)) + ' BYN</div>'
          + V.stBadge(o.st) + '</div></div>' + bigBtns(o) + '</article>';
      });
      html += '</section>';
    });
    main.innerHTML = html || '<div class="empty">На этот день заказов нет</div>';
  }

  $('#dayseg').addEventListener('click', function (e) {
    var b = e.target.closest('[data-day]'); if (!b) return; dayOff = +b.dataset.day; render();
  });
  main.addEventListener('click', function (e) {
    var q = e.target.closest('[data-quick]');
    if (q) { e.preventDefault(); V.setStatus(q.dataset.quick, q.dataset.st); render(); return; }
    var card = e.target.closest('.tcard');
    if (card && !e.target.closest('a,button')) V.openSheet(sheet, card.dataset.id);
  });
  V.bindSheet(sheet, null, render);
  render();
})();
