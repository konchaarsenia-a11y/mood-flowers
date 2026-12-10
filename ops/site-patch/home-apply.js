/* Mood Flowers · применяет window.MF_HOME (экспорт из ops/ → «Главная») и/или localStorage mf_ops_home к витрине.
   Подключить на index.html сразу после assets/site.js. Без данных ничего не меняет — остаётся текущая вёрстка.
   Правки из операционки в том же браузере подхватываются через localStorage (общей базы пока нет). */
(function(){
var H=window.MF_HOME;
try{var ls=JSON.parse(localStorage.getItem('mf_ops_home')||'null');if(ls)H=ls}catch(e){}
if(!H)return;

/* Стартовые позиции запуска. Если сохранённая витрина операционки состоит только из позиций макета,
   не подменяем три стартовых букета на главной. */
var LAUNCH_IDS=['start-chrys-dianthus','start-mix-200','start-alstro-130','hrizantema-diantus','sbornij-200','alstromeriya-15'];
function hasLaunch(list){
 if(!list||!list.length)return false;
 for(var i=0;i<list.length;i++){var it=list[i];var id=typeof it==='string'?it:(it&&it.id);if(LAUNCH_IDS.indexOf(id)>=0)return true}
 return false;
}
function e(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}

/* герой */
var hero=document.querySelector('.hero');
if(hero&&H.hero){
 var ey=hero.querySelector('.eyebrow');if(ey&&H.hero.eyebrow!=null)ey.textContent=H.hero.eyebrow;
 var h1=hero.querySelector('h1');if(h1&&H.hero.h)h1.textContent=H.hero.h;
 var p=hero.querySelector('p');if(p&&H.hero.t)p.textContent=H.hero.t;
 var img=hero.querySelector('.polaroid.main .ph img')||hero.querySelector('.ph img');if(img&&H.hero.img){img.src=H.hero.img;img.alt=H.hero.h||''}
 var acts=hero.querySelector('.hero-actions');
 if(acts&&H.hero.btns&&H.hero.btns.length){
  acts.innerHTML=H.hero.btns.filter(function(b){return b&&b.n}).map(function(b,i){
   return '<a class="btn'+(i?' ghost':'')+'" href="'+e(b.href||'#')+'">'+e(b.n)+'</a>'
  }).join('');
 }
}

/* каталог на главной: только выбранные букеты, в заданном порядке */
var grid=document.getElementById('grid');
if(grid&&grid.dataset.limit!=null&&H.featured){
 var cat=document.getElementById('catalog');
 if(cat){var t=cat.querySelector('.sec-t');if(t&&H.featured.title)t.textContent=H.featured.title;var s=cat.querySelector('.sec-s');if(s&&H.featured.sub)s.textContent=H.featured.sub}
 var items=H.featured.items;
 if((!items||!items.length)&&H.featured.ids){
  try{var kat=window.MF_KAT||[],ed={};try{ed=JSON.parse(localStorage.getItem('mf_ops_kat')||'{}')}catch(err){}
   items=H.featured.ids.map(function(id){var p=null;kat.forEach(function(x){if(x.id==id)p=x});if(!p)return null;var o={id:id,n:p.n,d:p.d,price:p.price,img:(p.ph||[])[0]||''},x=ed[id]||{};
    if(x.n)o.n=x.n;if(x.d)o.d=x.d;if(x.price!=null&&x.price!=='')o.price=+x.price;if(x.ph&&x.ph[0])o.img=x.ph[0];return o}).filter(Boolean)}catch(err){items=[]}
 }
 if(items&&items.length&&(hasLaunch(items)||hasLaunch(H.featured.ids))){
  grid.innerHTML=items.map(function(p){
   var order=p.n+' — '+p.price+' BYN',src=p.img||'';
   if(src&&!/^(data:|https?:|\/|img\/)/.test(src))src='img/'+src;
   return '<div class="card" data-p="'+e(p.price)+'"><div class="ph"><img loading="lazy" src="'+e(src)+'" alt="'+e(p.n)+'"></div><div class="b"><h3>'+e(p.n)+'</h3><div class="d">'+e(p.d||'')+'</div><div class="pr">'+e(p.price)+' BYN</div><button class="btn" type="button" data-order="'+e(order)+'">Заказать</button></div></div>';
  }).join('');
 }
}

/* свадьба / предзаказ / сезон */
var feat=document.querySelector('#wedding .feat');
if(feat&&H.feats){
 feat.innerHTML=H.feats.filter(function(c){return c.on!==false}).map(function(c){
  var src=c.img||'';if(src&&!/^(data:|https?:|\/|img\/)/.test(src))src='img/'+src;
  return '<div class="it"><div class="pola"><div class="ph"><img src="'+e(src)+'" alt=""></div><div class="cap">'+e(c.n)+'</div></div><div class="t"><p>'+e(c.t||'')+'</p><button class="btn" type="button" onclick="openOrder(\''+e(c.order||c.n)+'\')">'+e(c.btn||'Заказать')+'</button></div></div>';
 }).join('');
}

/* текст доставки на главной */
var del=document.querySelector('.deliv');
if(del&&H.delivery){
 var dt=del.querySelector('.sec-t, h1, h2');if(dt&&H.delivery.title)dt.textContent=H.delivery.title;
 var ds=del.querySelector('.sec-s');
 if(ds&&H.delivery.text&&!(/15 BYN/.test(H.delivery.text)&&/180 BYN/.test(H.delivery.text)))ds.textContent=H.delivery.text;
 var note=del.querySelector('.note');if(note&&H.delivery.pickup)note.textContent=H.delivery.pickup;
}
})();
