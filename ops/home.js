/* Mood Flowers · ops · раздел «Главная»: герой, витрина на главной, блоки свадьбы/предзаказа, доставка.
   Хранение: localStorage mf_ops_home. Экспорт: home.js (window.MF_HOME) — его читает ops/site-patch/home-apply.js.
   Без бэкенда правки из этого браузера сразу подхватываются витриной (тот же origin / localStorage). */
(function(){
var O=window.OPS;if(!O)return;var $=O.$,esc=O.esc,LS=O.LS,K='mf_ops_home',KAT=O.KAT;
var DEF={
 hero:{eyebrow:'цветочная мастерская',h:'Букеты с настроением и доставкой по Минску',t:'Собираем авторские букеты из свежих цветов к любому поводу: день рождения, свидание, «просто так». Выберите букет, дату и время, остальное сделаем мы.',img:'img/ig/post3_osen.jpg',btns:[{n:'Выбрать букет',href:'catalog.html'},{n:'Свадьба и предзаказ',href:'#wedding'}]},
 featured:{title:'Каталог букетов',sub:'Актуальные букеты, цены указаны за готовую композицию',ids:['nezhnost-v-rozovom','persikovoe-oblako','rozovyj-zefir','belaya-svezhest']},
 feats:[
  {id:'wedding',n:'Свадебный сезон',t:'Букет невесты, бутоньерки и флористика для вашего дня.',img:'img/ig/post6_svadebny_sezon.jpg',btn:'Обсудить свадьбу',order:'Свадебная флористика (консультация)',on:true},
  {id:'bridal',n:'Букет невесты',t:'Белая эустома, зелень и мягкий свет — собираем букет и оформление под ваш день.',img:'img/ig/post5_svadba_reel.jpg',btn:'Обсудить букет',order:'Букет невесты (консультация)',on:true},
  {id:'season',n:'Ноты осени',t:'Сезонные композиции и корзины в тёплых осенних оттенках.',img:'img/ig/post4_noty_oseni.jpg',btn:'Заказать',order:'Осенняя композиция',on:true}
 ],
 delivery:{title:'Доставка',text:'Доставка 15 BYN в пределах МКАД. Осуществляется в удобное вам время. Бесплатная доставка при заказе на сумму от 180 BYN.',pickup:'Самовывоз: Ольшевского, 13 · ПН–СБ 9:00–21:00, ВС 10:00–21:00'}
};
function clone(x){return JSON.parse(JSON.stringify(x))}
function tx(r,s){var e=r&&r.querySelector(s);return e?e.textContent.trim():''}
function at(r,s,a){var e=r&&r.querySelector(s);return e?e.getAttribute(a)||'':''}
function parseSite(t){try{
 var d=new DOMParser().parseFromString(t,'text/html'),hero=d.querySelector('.hero');
 if(hero){if(tx(hero,'.eyebrow'))DEF.hero.eyebrow=tx(hero,'.eyebrow');if(tx(hero,'h1'))DEF.hero.h=tx(hero,'h1');if(tx(hero,'p'))DEF.hero.t=tx(hero,'p');var himg=at(hero,'.ph img','src');if(himg)DEF.hero.img=himg;
  var btns=[].map.call(hero.querySelectorAll('.hero-actions a'),function(a){return{n:a.textContent.trim(),href:a.getAttribute('href')||''}});if(btns.length)DEF.hero.btns=btns}
 var cat=d.getElementById('catalog');if(cat){if(tx(cat,'.sec-t'))DEF.featured.title=tx(cat,'.sec-t');if(tx(cat,'.sec-s'))DEF.featured.sub=tx(cat,'.sec-s')}
 var feats=[].map.call(d.querySelectorAll('#wedding .feat .it'),function(it,i){return{id:['wedding','preorder','season'][i]||('feat-'+i),n:tx(it,'h3'),t:tx(it,'p'),img:at(it,'.ph img','src'),btn:tx(it,'.btn')||'Заказать',order:(it.querySelector('[onclick]')||{getAttribute:function(){return ''}}).getAttribute('onclick'),on:true}});
 feats.forEach(function(f){var m=(f.order||'').match(/openOrder\('([^']*)'\)/);f.order=m?m[1]:(f.order||f.n)});
 if(feats.length)DEF.feats=feats;
 var del=d.querySelector('.deliv');if(del){if(tx(del,'.sec-t'))DEF.delivery.title=tx(del,'.sec-t');if(tx(del,'.sec-s'))DEF.delivery.text=tx(del,'.sec-s');if(tx(del,'.note'))DEF.delivery.pickup=tx(del,'.note')}
}catch(e){}}
function fix(d){d.hero=d.hero||clone(DEF.hero);d.featured=d.featured||clone(DEF.featured);d.feats=d.feats||clone(DEF.feats);d.delivery=d.delivery||clone(DEF.delivery);
 d.featured.ids=(d.featured.ids||[]).filter(function(id){return !!O.prod(id)});
 if(!d.featured.ids.length)d.featured.ids=DEF.featured.ids.slice();
 return d}
function get(){return fix(LS.get(K,null)||clone(DEF))}
var S=null;function st(){return S||(S=get())}
function save(){LS.set(K,S)}
function P(id){return O.prod(id)}
function th(u){return u?'style="background-image:url(\''+esc(O.img(u))+'\')"':''}
function itemsOf(ids){return (ids||[]).map(P).filter(Boolean)}
var pv='pc';

function render(){var s=st(),v=$('#h-body');if(!v)return;
 v.innerHTML='<div class="panel hwk"><div class="ptl"><h3>Превью главной</h3><span>Так блок будет выглядеть на сайте Mood Flowers</span></div>'
 +'<div class="pvbar"><span class="lbl2">Вид</span><div class="seg"><button data-pv="pc" class="'+(pv=='pc'?'on':'')+'">💻 ПК</button><button data-pv="ph" class="'+(pv=='ph'?'on':'')+'">📱 Телефон</button></div></div><div id="h-pv"></div></div>'
 +'<div class="panel"><div class="ptl"><h3>Герой</h3><span>Заголовок, текст и фото в шапке главной</span></div>'
 +'<div class="hfs"><label class="w2"><span>Надзаголовок</span><input data-hero="eyebrow" value="'+esc(s.hero.eyebrow||'')+'"></label>'
 +'<label class="w2"><span>Заголовок</span><input data-hero="h" value="'+esc(s.hero.h)+'"></label>'
 +'<label class="w2"><span>Текст</span><textarea data-hero="t" rows="3">'+esc(s.hero.t)+'</textarea></label>'
 +'<label class="w2"><span>Кнопка 1</span><input data-btn="0n" value="'+esc((s.hero.btns[0]||{}).n||'')+'"></label>'
 +'<label><span>Ссылка 1</span><input data-btn="0h" value="'+esc((s.hero.btns[0]||{}).href||'')+'"></label>'
 +'<label><span>Кнопка 2</span><input data-btn="1n" value="'+esc((s.hero.btns[1]||{}).n||'')+'"></label>'
 +'<label><span>Ссылка 2</span><input data-btn="1h" value="'+esc((s.hero.btns[1]||{}).href||'')+'"></label></div>'
 +'<div class="hphs" id="h-hph"></div></div>'
 +'<div class="panel"><div class="ptl"><h3>Букеты на главной</h3><span>Отметьте позиции и перетащите за ⋮⋮ — на сайте в блоке каталога будут только выбранные, в этом порядке.</span></div>'
 +'<div class="hfs"><label class="w2"><span>Заголовок блока</span><input data-ft="title" value="'+esc(s.featured.title)+'"></label>'
 +'<label class="w2"><span>Подзаголовок</span><input data-ft="sub" value="'+esc(s.featured.sub)+'"></label></div>'
 +'<ol class="hcl" id="h-fl"></ol></div>'
 +'<div class="panel"><div class="ptl"><h3>Свадьба, предзаказ, сезон</h3><span>Три карточки в нижней части главной. Переключатель скрывает блок на сайте.</span></div>'
 +'<ol class="hcl" id="h-xl"></ol></div>'
 +'<div class="panel"><div class="ptl"><h3>Доставка на главной</h3><span>15 BYN в пределах МКАД, бесплатно от 180 BYN, за МКАД по договорённости; самовывоз Ольшевского, 13.</span></div>'
 +'<div class="hfs"><label><span>Заголовок</span><input data-dl="title" value="'+esc(s.delivery.title)+'"></label>'
 +'<label class="w2"><span>Текст про доставку</span><textarea data-dl="text" rows="3">'+esc(s.delivery.text)+'</textarea></label>'
 +'<label class="w2"><span>Самовывоз и часы</span><input data-dl="pickup" value="'+esc(s.delivery.pickup)+'"></label></div></div>';
 drawHeroPh();drawFeat();drawFeats();drawPrev();bind()}

function drawHeroPh(){var s=st(),box=$('#h-hph');if(!box)return;
 box.innerHTML='<button type="button" class="on" '+th(s.hero.img)+' title="Текущее фото"></button><label class="hup">＋ Фото<input type="file" accept="image/*" id="h-hfile" hidden></label>'}

function drawFeat(){var s=st(),on={},ids=s.featured.ids||[];ids.forEach(function(id){on[id]=1});
 var L=ids.map(P).filter(Boolean).concat(KAT.map(function(x){return P(x.id)}).filter(function(p){return p&&!on[p.id]}));
 var el=$('#h-fl');if(!el)return;
 el.innerHTML=L.map(function(p){var chk=!!on[p.id];
  return '<li data-id="'+esc(p.id)+'" class="'+(chk?'':'off')+'">'+(chk?'<span class="hdg" aria-label="Перетащить">⋮⋮</span>':'<span class="hdg" style="visibility:hidden">⋮⋮</span>')
  +'<i '+th((p.ph||[])[0])+'></i><div class="hcn"><b>'+esc(p.n)+'</b><small>'+esc(p.price)+' BYN · '+esc(p.d||'')+'</small></div>'
  +'<label class="sw" title="Показывать на главной"><input type="checkbox" data-fid="'+esc(p.id)+'"'+(chk?' checked':'')+'><span></span></label></li>'}).join('')||'<li class="off"><div class="hcn"><b>В каталоге пока нет букетов</b></div></li>'}

function drawFeats(){var s=st(),el=$('#h-xl');if(!el)return;
 el.innerHTML=s.feats.map(function(c,i){return '<li data-x="'+i+'" class="'+(c.on?'':'off')+'"><span class="hdg" aria-label="Перетащить">⋮⋮</span><i '+th(c.img)+'></i><div class="hcn"><b>'+esc(c.n)+'</b><small>'+esc(c.t)+'</small></div>'
  +'<label class="sw" title="Показывать на главной"><input type="checkbox" data-xon="'+i+'"'+(c.on?' checked':'')+'><span></span></label><button class="btn ghost sm" type="button" data-xe="'+i+'">Изменить</button></li>'}).join('')}

function drawPrev(){var s=st(),el=$('#h-pv');if(!el)return;
 var cards=itemsOf(s.featured.ids).map(function(p){return '<div class="mh-card"><i '+th((p.ph||[])[0])+'></i><b>'+esc(p.n)+'</b><em>'+esc(p.price)+' BYN</em></div>'}).join('');
 var feats=s.feats.filter(function(c){return c.on}).map(function(c){return '<div class="mh-feat"><i '+th(c.img)+'></i><div class="t"><b>'+esc(c.n)+'</b><small>'+esc(c.t)+'</small></div></div>'}).join('');
 var btns=(s.hero.btns||[]).map(function(b,i){return b.n?'<span'+(i?' class="g"':'')+'>'+esc(b.n)+'</span>':''}).join('');
 el.innerHTML='<div class="mhv'+(pv=='ph'?' phn':'')+'"><div class="sbar"><i></i><i></i><i></i><span>mood-flowers · главная</span></div>'
  +'<div class="mh-hero"><div>'+(s.hero.eyebrow?'<div class="mh-eye">'+esc(s.hero.eyebrow)+'</div>':'')+'<h4>'+esc(s.hero.h)+'</h4><p>'+esc(s.hero.t)+'</p><div class="mh-acts">'+btns+'</div></div><div class="ph" '+th(s.hero.img)+'></div></div>'
  +'<div class="mh-sec"><h5>'+esc(s.featured.title)+'</h5><div class="sub">'+esc(s.featured.sub)+'</div><div class="mh-grid">'+cards+'</div></div>'
  +(feats?'<div class="mh-sec"><div class="mh-feats">'+feats+'</div></div>':'')
  +'<div class="mh-sec"><div class="mh-deliv"><h5>'+esc(s.delivery.title)+'</h5><div class="sub">'+esc(s.delivery.text)+'</div><div class="sub">'+esc(s.delivery.pickup)+'</div></div></div></div>'}

function orderFeat(){var s=st(),li=document.querySelectorAll('#h-fl li[data-id]');var ids=[];[].forEach.call(li,function(x){var id=x.dataset.id,on=x.querySelector('[data-fid]');if(on&&on.checked)ids.push(id)});s.featured.ids=ids}
function orderX(){var s=st(),li=document.querySelectorAll('#h-xl li[data-x]');if(li.length==s.feats.length)s.feats=[].map.call(li,function(x){return s.feats[+x.dataset.x]})}

function closeC(){var m=$('#h-modal');if(m)m.hidden=true}
function openFeat(i){var c=st().feats[i],m=$('#h-modal');if(!c||!m)return;m.hidden=false;
 $('#h-form').innerHTML='<form class="f hfs" data-fi="'+i+'"><h2>Карточка на главной</h2>'
  +'<label class="w2"><span>Название</span><input name="n" value="'+esc(c.n)+'"></label>'
  +'<label class="w2"><span>Текст</span><textarea name="t" rows="3">'+esc(c.t)+'</textarea></label>'
  +'<label><span>Кнопка</span><input name="btn" value="'+esc(c.btn||'')+'"></label>'
  +'<label><span>Текст заказа</span><input name="order" value="'+esc(c.order||'')+'"></label>'
  +'<div class="w2 hphs"><button type="button" class="on" '+th(c.img)+'></button><label class="hup">＋ Фото<input type="file" accept="image/*" id="h-xfile" hidden></label></div>'
  +'<div class="acts w2"><button type="button" class="btn ghost" data-close>Отмена</button><button class="btn">Сохранить</button></div></form>'}

function bind(){
 var v=$('#h-body');if(!v||v._mfBound)return;v._mfBound=1;
 v.addEventListener('click',function(e){
  var b=e.target.closest('[data-pv]');if(b){pv=b.dataset.pv;v.querySelectorAll('[data-pv]').forEach(function(x){x.classList.toggle('on',x==b)});drawPrev();return}
  var xe=e.target.closest('[data-xe]');if(xe){openFeat(+xe.dataset.xe);return}
 });
 v.addEventListener('input',function(e){var t=e.target,s=st();
  if(t.dataset.hero){s.hero[t.dataset.hero]=t.value;save();drawPrev();return}
  if(t.dataset.btn!=null){var k=t.dataset.btn,i=+k[0],f=k[1]=='n'?'n':'href';s.hero.btns=s.hero.btns||[{n:'',href:''},{n:'',href:''}];s.hero.btns[i]=s.hero.btns[i]||{n:'',href:''};s.hero.btns[i][f]=t.value;save();drawPrev();return}
  if(t.dataset.ft){s.featured[t.dataset.ft]=t.value;save();drawPrev();return}
  if(t.dataset.dl){s.delivery[t.dataset.dl]=t.value;save();drawPrev();return}
 });
 v.addEventListener('change',function(e){var t=e.target,s=st();
  if(t.dataset.fid){orderFeat();save();drawFeat();drawPrev();return}
  if(t.dataset.xon!=null){s.feats[+t.dataset.xon].on=t.checked;save();drawFeats();drawPrev();return}
  if(t.id=='h-hfile'&&t.files[0])O.shrink(t.files[0],function(u){s.hero.img=u;save();drawHeroPh();drawPrev();O.toast('Фото героя обновлено — не забудьте выгрузить, если нужна копия в репозитории')})
 });
 (function(){var dr=null,moved=false,sx=0,sy=0;
  v.addEventListener('pointerdown',function(e){var t=e.target.closest('#h-fl .hdg, #h-xl .hdg');if(!t||t.style.visibility=='hidden')return;var li=t.closest('li');if(!li)return;e.preventDefault();dr=li;sx=e.clientX;sy=e.clientY;moved=false;try{t.setPointerCapture(e.pointerId)}catch(err){}});
  v.addEventListener('pointermove',function(e){if(!dr)return;if(!moved&&Math.abs(e.clientX-sx)+Math.abs(e.clientY-sy)<6)return;moved=true;dr.classList.add('drag');
   var u=document.elementFromPoint(e.clientX,e.clientY),o=u&&u.closest((dr.parentNode.id=='h-fl'?'#h-fl':'#h-xl')+' li');if(!o||o==dr)return;var r=o.getBoundingClientRect(),after=e.clientY>r.top+r.height/2;o.parentNode.insertBefore(dr,after?o.nextSibling:o)});
  function end(){if(!dr)return;dr.classList.remove('drag');if(dr.parentNode.id=='h-fl')orderFeat();else orderX();dr=null;save();drawFeat();drawFeats();drawPrev()}
  v.addEventListener('pointerup',end);v.addEventListener('pointercancel',end)})();
}

var M=$('#h-modal');
if(M){M.addEventListener('click',function(e){if(e.target==M||e.target.closest('[data-close]'))closeC()});
 M.addEventListener('change',function(e){if(e.target.id=='h-xfile'&&e.target.files[0]){var f=$('#h-form form');if(!f)return;O.shrink(e.target.files[0],function(u){st().feats[+f.dataset.fi].img=u;save();openFeat(+f.dataset.fi);drawFeats();drawPrev()})}});
 M.addEventListener('submit',function(e){e.preventDefault();var f=e.target,c=st().feats[+f.dataset.fi];if(!c)return;c.n=f.n.value.trim()||c.n;c.t=f.t.value.trim();c.btn=f.btn.value.trim();c.order=f.order.value.trim();save();closeC();drawFeats();drawPrev();O.toast('Карточка сохранена')})}

function out(files){var s=st(),o=clone(s);
 function pack(u,name){if(/^data:/.test(u)){var nm='img/ops/'+name+'.jpg';files.push([nm,u]);return nm}return u}
 o.hero.img=pack(o.hero.img,'hero');
 o.featured.items=itemsOf(o.featured.ids).map(function(p){return{id:p.id,n:p.n,d:p.d,price:p.price,img:(p.ph||[])[0]||''}});
 o.feats.forEach(function(c,i){c.img=pack(c.img,'feat-'+(c.id||i))});
 return o}
function dlFiles(files){files.forEach(function(f,i){setTimeout(function(){fetch(f[1]).then(function(r){return r.blob()}).then(function(b){O.dl(f[0].split('/').pop(),b)})},400*(i+1))})}

$('#h-export').onclick=function(){var files=[],o=out(files);
 O.dl('home.js',new Blob(['/* Главная Mood Flowers: герой, витрина, блоки и доставка. Сгенерировано в ops/ → «Главная».\n   Положить рядом с витриной или подключить как ops/home-data.js; читает ops/site-patch/home-apply.js. */\nwindow.MF_HOME='+JSON.stringify(o,null,1)+';\n'],{type:'text/javascript'}));
 dlFiles(files);O.toast('home.js скачан'+(files.length?' + фото: '+files.length+' (в img/ops/)':''))};
$('#h-html').onclick=function(){var files=[],o=out(files),e=esc;
 var cards=(o.featured.items||[]).map(function(p){return '<div class="card" data-p="'+e(p.price)+'"><div class="ph"><img loading="lazy" src="'+e(p.img)+'" alt="'+e(p.n)+'"></div><div class="b"><h3>'+e(p.n)+'</h3><div class="d">'+e(p.d)+'</div><div class="pr">'+e(p.price)+' BYN</div><button class="btn" type="button" data-order="'+e(p.n+' — '+p.price+' BYN')+'">Заказать</button></div></div>'}).join('');
 var feats=o.feats.filter(function(c){return c.on}).map(function(c){return '<div class="it"><div class="ph"><img src="'+e(c.img)+'" alt=""></div><div class="t"><h3>'+e(c.n)+'</h3><p>'+e(c.t)+'</p><button class="btn" type="button" onclick="openOrder(\''+e(c.order||c.n)+'\')">'+e(c.btn||'Заказать')+'</button></div></div>'}).join('');
 var t='<!-- Вставка для index.html без скриптов. -->\n<!-- 1) .hero .eyebrow / h1 / p / .ph img / .hero-actions: -->\n<div class="eyebrow">'+e(o.hero.eyebrow||'')+'</div>\n<h1>'+e(o.hero.h)+'</h1>\n<p>'+e(o.hero.t)+'</p>\n<img src="'+e(o.hero.img)+'" alt="">\n'
  +(o.hero.btns||[]).map(function(b,i){return '<a class="btn'+(i?' ghost':'')+'" href="'+e(b.href)+'">'+e(b.n)+'</a>'}).join('\n')+'\n\n'
  +'<!-- 2) #catalog .sec-t / .sec-s и содержимое #grid: -->\n<h2 class="sec-t">'+e(o.featured.title)+'</h2>\n<p class="sec-s">'+e(o.featured.sub)+'</p>\n'+cards+'\n\n'
  +'<!-- 3) #wedding .feat: -->\n'+feats+'\n\n'
  +'<!-- 4) .deliv: -->\n<h2 class="sec-t">'+e(o.delivery.title)+'</h2>\n<p class="sec-s">'+e(o.delivery.text)+'</p>\n<p class="note">'+e(o.delivery.pickup)+'</p>\n';
 O.dl('home-snippet.html',new Blob([t],{type:'text/html'}));dlFiles(files);O.toast('HTML-вставка скачана')};
$('#h-reset').onclick=function(){if(!confirm('Сбросить главную к версии с сайта?'))return;localStorage.removeItem(K);S=null;render();O.toast('Сброшено')};

window.OPS_HOME={render:function(){render()},close:closeC};
fetch(O.BASE+'index.html').then(function(r){return r.ok?r.text():''}).then(function(t){if(t)parseSite(t);if(!localStorage.getItem(K))S=null;if(!$('#v-home').hidden)render()},function(){});
})();
