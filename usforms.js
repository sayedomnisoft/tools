/* Printable US forms: sums, blank/example, paper size, currency. Everything stays in the visitor's browser. */
(function(){
  var f=document.querySelector('.uf'); if(!f) return;
  var $=function(s){return document.querySelector(s)}, all=function(s,r){return [].slice.call((r||f).querySelectorAll(s))};
  var cur='$', key='uf:'+location.pathname, page=document.createElement('style'); document.head.appendChild(page);
  function num(v){var x=parseFloat(String(v).replace(/[^0-9.\-]/g,''));return isFinite(x)?x:0}
  function money(x){return (x<0?'-':'')+cur+Math.abs(x).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,',')}
  function calc(){
    var sub=0,any=false;
    all('table').forEach(function(t){var k=t.getAttribute('data-kind'),tot=0;
      all('tbody tr',t).forEach(function(r){var a=r.querySelector('[data-a]'),b=r.querySelector('[data-b]'),c=r.querySelector('td.c'); if(!c) return;
        var has=a&&b&&a.value!==''&&b.value!=='';
        if(k==='stock'){var o=r.querySelector('[data-o]');var u=o&&o.value!==''&&a.value!==''&&num(a.value)<=num(o.value);var g=r.querySelector('.ord');if(g){g.textContent=u?'Order':'';}}
        var v=has?num(a.value)*num(b.value):0; c.textContent=has?(k==='hours'?String(Math.round(v*100)/100):money(v)):''; if(has){tot+=v;any=true}});
      if(k!=='hours') sub+=tot; var h=f.querySelector('[data-hours]'); if(k==='hours'&&h) h.textContent=tot?String(Math.round(tot*100)/100):'';});
    var run=sub;
    all('.uf-sum [data-k]').forEach(function(d){var k=d.getAttribute('data-k'),i=d.querySelector('input'),b=d.querySelector('b'),show=true,v=0;
      if(k==='sub'){v=sub}
      else if(k==='add'){run+=num(i.value);return}
      else if(k==='minus'){run-=num(i.value);if(i.value!=='')any=true;return}
      else if(k==='mul'){var j=d.querySelectorAll('input');v=num(j[0].value)*num(j[1].value);run+=v;if(v)any=true;show=v!==0}
      else if(k==='pct'){v=run*num(i.value)/100;run+=v;show=i.value!==''}
      else if(k==='total'){v=run}
      if(b) b.textContent=(any&&show)?money(Math.round(v*100)/100):'';
      if(k==='pct'||k==='total') run=Math.round(run*100)/100;});
  }
  function inputs(){return all('input,textarea')}
  function set(ex){inputs().forEach(function(i){var x=i.getAttribute('data-x');if(i.type==='checkbox')i.checked=!!(ex&&x);else i.value=ex&&x?x:''});calc()}
  function save(){try{localStorage.setItem(key,JSON.stringify(inputs().map(function(i){return i.type==='checkbox'?i.checked:i.value})))}catch(e){}}
  function paper(p){page.textContent='@page{size:'+(p==='a4'?'A4':'letter')+';margin:12mm}'}
  f.addEventListener('input',function(){calc();save()}); f.addEventListener('change',function(){calc();save()});
  all('.uf-add').forEach(function(b){b.addEventListener('click',function(){var t=b.parentNode.querySelector('tbody'),r=t.rows[t.rows.length-1].cloneNode(true);[].forEach.call(r.querySelectorAll('input'),function(i){i.value='';i.removeAttribute('data-x')});[].forEach.call(r.querySelectorAll('td.c,.ord'),function(c){c.textContent=''});t.appendChild(r);calc()})});
  $('#ufPrint').addEventListener('click',function(){window.print()});
  $('#ufBlank').addEventListener('click',function(){set(false);save()});
  $('#ufEx').addEventListener('click',function(){set(true);try{localStorage.removeItem(key)}catch(e){}});
  $('#ufPaper').addEventListener('change',function(){paper(this.value)});
  $('#ufCur').addEventListener('change',function(){cur=this.value;calc()});
  paper('letter');
  var q=new URLSearchParams(location.search); if(q.get('blank')){set(false);var T=f.querySelectorAll('table'),L=T[T.length-1];for(var z=0;z<(+q.get('rows')||0);z++)L.querySelector('tbody').appendChild(L.rows[L.rows.length-1].cloneNode(true));paper(q.get('paper')||'letter');return}
  try{var s=JSON.parse(localStorage.getItem(key)||'null'),n=inputs();if(s&&s.length===n.length)s.forEach(function(v,k){if(n[k].type==='checkbox')n[k].checked=v;else n[k].value=v})}catch(e){}
  calc();
})();
