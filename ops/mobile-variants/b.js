(function () {
  var V = window.MFV; if (!V) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var board = $('#board'), chips = $('#chips'), sheet = $('#sheet'), hint = $('#hint');
  var cur = 'new';

  function colOrders(st) {
    return V.orders.filter(function (o) { return o.st == st; }).sort(function (a, b) { return a.when - b.when; });
  }
  function card(o) {
    return '<button type="button" class="ocard" data-id="' + V.esc(o.id) + '">'
      + '<img class="ph" src="' + V.esc(V.photo(o)) + '" alt="">'
      + '<div class="meta"><div class="when"><b>' + V.esc((o.slot || '').split('–')[0] || '—') + '</b><em>' + V.esc(V.fmtD(o.when)) + '</em></div>'
      + '<div class="who">№' + V.esc(o.id) + ' · ' + V.esc(o.name) + '</div>'
      + '<div class="what">' + V.esc(V.zoneLbl(o)) + ' · ' + V.esc(V.itemsLbl(o)) + '</div>'
      + '<div class="foot">' + V.stBadge(o.st) + '<span class="sum">' + V.money(V.total(o)) + ' BYN</span></div></div></button>';
  }
  function render() {
    chips.innerHTML = V.ST.map(function (s) {
      var n = colOrders(s[0]).length;
      return '<button type="button" class="chip' + (cur == s[0] ? ' on' : '') + '" data-st="' + s[0] + '" style="--c:var(--s-' + s[0] + ')"><i></i>' + s[1] + ' <b>' + n + '</b></button>';
    }).join('');
    board.innerHTML = V.ST.map(function (s) {
      var L = colOrders(s[0]);
      return '<section class="col" data-col="' + s[0] + '"><div class="count">' + V.esc(s[1]) + ' · ' + L.length + '</div><div class="ocards">'
        + (L.map(card).join('') || '<div class="empty">В этом статусе заказов нет</div>') + '</div></section>';
    }).join('');
    scrollToCur(false);
  }
  function scrollToCur(smooth) {
    var col = board.querySelector('[data-col="' + cur + '"]');
    if (col) col.scrollIntoView({ inline: 'start', block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }
  function setCur(st, smooth) {
    if (!st || st == cur) { cur = st || cur; render(); return; }
    cur = st; render();
  }
  function syncFromScroll() {
    var x = board.scrollLeft, w = board.clientWidth || 1, i = Math.round(x / w);
    i = Math.max(0, Math.min(V.ST.length - 1, i));
    var st = V.ST[i][0];
    if (st != cur) {
      cur = st;
      chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c.dataset.st == cur); });
    }
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-st]'); if (!b) return;
    cur = b.dataset.st; chips.querySelectorAll('.chip').forEach(function (c) { c.classList.toggle('on', c == b); });
    var col = board.querySelector('[data-col="' + cur + '"]');
    if (col) col.scrollIntoView({ inline: 'start', block: 'nearest', behavior: 'smooth' });
  });
  board.addEventListener('scroll', function () { syncFromScroll(); }, { passive: true });
  board.addEventListener('click', function (e) {
    var c = e.target.closest('.ocard'); if (c) V.openSheet(sheet, c.dataset.id);
  });
  V.bindSheet(sheet, null, render);


  render();
})();
