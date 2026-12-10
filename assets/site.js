const BOUQUETS = [
  // Стартовые позиции владелицы (ответы от 7 дек. 2026). Названия временные.
  {
    id: "start-chrys-dianthus",
    img: "img/bouquets/photo-pending.jpg", // исходное фото владелицы не найдено на диске
    n: "Бело-розовый букет",
    tempName: true,
    d: "Хризантема — 5 шт., диантус — 6 шт.",
    price: 100,
    live: true
  },
  {
    id: "start-mix-200",
    img: "img/bouquets/photo-pending.jpg",
    n: "Сборный букет",
    tempName: true,
    d: "Альстромерия — 7 шт., хризантема шариковая — 3 шт., кустовая роза — 5 шт., леукадендрон — 2 шт., эвкалипт — 5 шт.",
    price: 200,
    live: true
  },
  {
    id: "start-alstro-130",
    img: "img/bouquets/photo-pending.jpg",
    n: "Букет из альстромерий",
    tempName: true,
    d: "Альстромерия — 15 шт.",
    price: 130,
    live: true
  },
  // Позиции из макета: оставлены в данных, скрыты при запуске (live: false).
  { id: "nezhnost-v-rozovom", img: "img/ig/dm_photo_1.jpg", n: "Нежность в розовом", d: "Пионовидные розы, гвоздики, хризантемы и эустома в розовой упаковке", price: 130, live: false },
  { id: "persikovoe-oblako", img: "img/ig/dm_photo_2.jpg", n: "Персиковое облако", d: "Белые хризантемы, персиковые гвоздики и альстромерии", price: 70, live: false },
  { id: "rozovyj-zefir", img: "img/ig/dm_photo_3.jpg", n: "Розовый зефир", d: "Розовые гвоздики и белые хризантемы", price: 65, live: false },
  { id: "belaya-svezhest", img: "img/ig/dm_photo_4.jpg", n: "Белая свежесть", d: "Белые хризантемы-помпоны и альстромерии", price: 90, live: false },
  { id: "klassika-strasti", img: "img/ig/dm_photo_5.jpg", n: "Классика страсти", d: "Красные розы в крафтовой упаковке", price: 100, live: false },
  { id: "utrennij-sad", img: "img/ig/dm_photo_6.jpg", n: "Утренний сад", d: "Белые хризантемы и розовые альстромерии", price: 100, live: false },
  { id: "francuzskij-shelk", img: "img/ig/dm_photo_7.jpg", n: "Французский шёлк", d: "Пудровые французские розы в крафте", price: 115, live: false },
  { id: "persikovyj-shepot", img: "img/ig/dm_photo_8.jpg", n: "Персиковый шёпот", d: "Пионовидные розы с эвкалиптом в кремовой упаковке", price: 70, live: false },
  { id: "vanilnyj-krem", img: "img/ig/dm_photo_9.jpg", n: "Ванильный крем", d: "Кремовые розы, гвоздики, хризантемы и эвкалипт", price: 80, live: false },
  { id: "rozovaya-mechta", img: "img/ig/dm_photo_10.jpg", n: "Розовая мечта", d: "Пионовидные розы, хризантемы и эвкалипт", price: 70, live: false }
];

function liveBouquets() {
  return BOUQUETS.filter((bouquet) => bouquet.live);
}


function esc(value) {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function cardHTML(bouquet) {
  const order = bouquet.n + " — " + bouquet.price + " BYN";
  return '<div class="card" data-p="' + bouquet.price + '" data-id="' + esc(bouquet.id || "") + '">' +
    '<div class="ph"><img loading="lazy" src="' + esc(bouquet.img) + '" alt="' + esc(bouquet.n) + '"></div>' +
    '<div class="b"><h3>' + esc(bouquet.n) + '</h3><div class="d">' + esc(bouquet.d || "") + '</div>' +
    '<div class="pr">' + bouquet.price + ' BYN</div>' +
    '<button class="btn" type="button" data-order="' + esc(order) + '">Заказать</button></div></div>';
}

function stylizePolaroidCards(root) {
  (root || document).querySelectorAll(".card").forEach((card) => {
    if (card.dataset.pola) return;
    const ph = card.querySelector(".ph");
    const body = card.querySelector(".b");
    const btn = card.querySelector(".btn");
    if (!ph || !body) return;
    const sheet = document.createElement("div");
    sheet.className = "pola-sheet";
    card.insertBefore(sheet, card.firstChild);
    sheet.appendChild(ph);
    sheet.appendChild(body);
    if (btn) card.appendChild(btn);
    card.dataset.pola = "1";
  });
}

function renderCards(list, root) {
  root.innerHTML = list.map(cardHTML).join("");
  stylizePolaroidCards(root);
}

let currentFilter = "all";
let currentSort = "";

function matchesFilter(price, filter) {
  if (filter === "lo") return price < 100;
  if (filter === "mid") return price >= 100 && price <= 150;
  if (filter === "hi") return price > 150;
  return true;
}

function catalogList() {
  let list = liveBouquets().map((bouquet, index) => ({ bouquet, index }));
  list = list.filter((item) => matchesFilter(item.bouquet.price, currentFilter));
  if (currentSort === "asc") list.sort((a, b) => a.bouquet.price - b.bouquet.price || a.index - b.index);
  if (currentSort === "desc") list.sort((a, b) => b.bouquet.price - a.bouquet.price || a.index - b.index);
  return list.map((item) => item.bouquet);
}

function initCatalog() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  const filters = document.getElementById("f");
  if (!filters) {
    const limit = +(grid.dataset.limit || 3);
    renderCards(liveBouquets().slice(0, limit), grid);
    return;
  }
  const empty = document.getElementById("empty");
  const sortBox = document.getElementById("sort");
  const paint = () => {
    const list = catalogList();
    renderCards(list, grid);
    if (empty) empty.style.display = list.length ? "none" : "block";
  };
  filters.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button || !button.dataset.f) return;
    currentFilter = button.dataset.f;
    filters.querySelectorAll("button").forEach((item) => item.classList.toggle("on", item === button));
    paint();
  });
  if (sortBox) {
    sortBox.addEventListener("click", (event) => {
      const button = event.target.closest("button");
      if (!button || !button.dataset.s) return;
      currentSort = currentSort === button.dataset.s ? "" : button.dataset.s;
      sortBox.querySelectorAll("button").forEach((item) => item.classList.toggle("on", item.dataset.s === currentSort));
      paint();
    });
  }
  paint();
}

function closeNav() {
  const nav = document.getElementById("site-nav");
  const toggle = document.querySelector(".nav-toggle");
  if (!nav) return;
  nav.classList.remove("open");
  if (toggle) toggle.setAttribute("aria-expanded", "false");
}

function initNav() {
  const nav = document.getElementById("site-nav");
  const toggle = document.querySelector(".nav-toggle");
  if (!nav || !toggle) return;
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNav));
  document.addEventListener("click", (event) => {
    if (!nav.classList.contains("open")) return;
    if (event.target.closest("#site-nav") || event.target.closest(".nav-toggle")) return;
    closeNav();
  });
}

const orderModal = document.getElementById("m");
const orderForm = document.getElementById("form");
const orderOk = document.getElementById("ok");

function calc() {
  if (!orderForm) return;
  const pickup = orderForm.dl.value === "p";
  const price = +((document.getElementById("bq").value.match(/(\d+) BYN/) || [])[1] || 0);
  ["addr", "zone"].forEach((id) => {
    document.getElementById(id).style.display = pickup ? "none" : "";
  });
  document.getElementById("pick").style.display = pickup ? "" : "none";
  const delivery = pickup
    ? "самовывоз, бесплатно"
    : orderForm.zone.value === "out"
      ? "за МКАД — Яндекс Доставка или свой курьер, стоимость по согласованию"
      : "20 BYN";
  const total = price && !pickup && orderForm.zone.value === "in"
    ? "<br>Итого: <b>" + (price + 20) + " BYN</b>"
    : "";
  document.getElementById("sum").innerHTML = (price ? "Букет: <b>" + price + " BYN</b><br>" : "") + "Доставка: <b>" + delivery + "</b>" + total;
}

function openOrder(name) {
  if (!orderModal || !orderForm) return;
  closeNav();
  orderForm.reset();
  orderForm.style.display = "";
  orderOk.style.display = "none";
  document.getElementById("bq").value = name || "";
  document.getElementById("dt").min = new Date().toISOString().slice(0, 10);
  calc();
  orderModal.classList.add("open");
}

function closeOrder() {
  if (orderModal) orderModal.classList.remove("open");
}

if (orderModal && orderForm) {
  orderModal.addEventListener("click", (event) => {
    if (event.target === orderModal) closeOrder();
  });
  orderForm.addEventListener("change", calc);
  orderForm.addEventListener("input", calc);
  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    orderForm.style.display = "none";
    orderOk.style.display = "block";
  });
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-order]");
  if (!button) return;
  openOrder(button.getAttribute("data-order"));
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  closeNav();
  closeOrder();
});

initNav();
initCatalog();

const homeGrid = document.getElementById("grid");
if (homeGrid) {
  stylizePolaroidCards(homeGrid);
  new MutationObserver(() => stylizePolaroidCards(homeGrid)).observe(homeGrid, { childList: true, subtree: true });
}
