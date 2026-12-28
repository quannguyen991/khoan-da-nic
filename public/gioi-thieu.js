/* Chuyển động của trang /gioi-thieu. Phải là tệp riêng: máy chủ thật chặn script viết thẳng trong trang. */
(function(){
  var d=document.documentElement;
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('khong-dong');return;}
  d.classList.add('dong');
  var io=new IntersectionObserver(function(ds){ds.forEach(function(e){if(e.isIntersecting){e.target.classList.add('hien');io.unobserve(e.target);}});},{rootMargin:'0px 0px -10% 0px',threshold:0.12});
  document.querySelectorAll('[data-hien]').forEach(function(el){io.observe(el);});
  var tien=document.querySelector('.tien-do span'),ghim=document.querySelector('[data-ghim]'),dem=document.querySelector('[data-dem]'),
      viec=document.querySelector('[data-viec]'),moc=document.querySelector('[data-moc]'),cho=false;
  function kep(x){return x<0?0:x>1?1:x;}
  function tienTrinh(el){var r=el.getBoundingClientRect(),h=innerHeight;return kep((h*0.85-r.top)/(r.height+h*0.35));}
  function ve(){
    cho=false;var h=innerHeight,dai=d.scrollHeight-h;
    if(tien)tien.style.transform='scaleX('+(dai>0?kep(scrollY/dai):0)+')';
    if(ghim){var r=ghim.getBoundingClientRect(),p=r.height>h?kep(-r.top/(r.height-h)):tienTrinh(ghim),
      buoc=ghim.querySelectorAll('[data-buoc]'),n=Math.ceil(p*(buoc.length+0.6));
      buoc.forEach(function(el,i){el.classList.toggle('bat',i<n);});}
    if(dem){var b=dem.querySelector('.so-dem b');if(b){var s=60-Math.round(tienTrinh(dem)*60);b.textContent=(s<10?'0':'')+s;}}
    if(viec){var li=viec.querySelectorAll('li'),k=Math.ceil(tienTrinh(viec)*1.5*li.length);li.forEach(function(el,i){el.classList.toggle('tich',i<k);});}
    if(moc){var q=kep(tienTrinh(moc)*1.6),m=moc.querySelectorAll('li');moc.style.setProperty('--p',q);m.forEach(function(el,i){el.classList.toggle('sang',q>=i/(m.length-1)-0.001);});}
  }
  addEventListener('scroll',function(){if(!cho){cho=true;requestAnimationFrame(ve);}},{passive:true});
  addEventListener('resize',ve);ve();
})();
