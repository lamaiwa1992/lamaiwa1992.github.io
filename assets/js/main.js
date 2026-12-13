(function(){
  var MENU = window.MENU || [], ORDER = window.ORDER || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var fmt = function(n){return n.toLocaleString('vi-VN') + 'đ'};
  var esc = function(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML};

  /* nút "Gọi món": có link riêng thì dùng, chưa có thì mở Zalo */
  if (ORDER.url) document.querySelectorAll('[data-order-link]').forEach(function(a){a.href=ORDER.url;a.target='_blank';a.rel='noopener'});
  if (ORDER.enabled) document.body.classList.add('order-on');

  /* thực đơn */
  var tabs=$('#tabs'), grid=$('#grid'), q=$('#q'), cur=0;
  function card(it,catName){
    var img = it.img ? '<img src="'+it.img+'" alt="'+esc(it.name)+'" loading="lazy" width="420" height="420">' :
                       '<img src="assets/img/logo.png" alt="" loading="lazy">';
    return '<article class="item"><div class="ph'+(it.img?'':' empty')+'">'+img+'</div><div class="info"><h3>'+esc(it.name)+'</h3>'+
      '<div class="price">'+fmt(it.price)+'</div>'+
      '<button class="btn sm add" type="button" data-id="'+it.id+'">Thêm</button></div></article>';
  }
  function show(){
    var term=(q.value||'').trim().toLowerCase(), html='', n=0;
    if(term){
      MENU.forEach(function(c){c.items.forEach(function(it){
        if(!it.off && it.name.toLowerCase().indexOf(term)>-1){html+=card(it,c.name);n++}
      })});
      tabs.querySelectorAll('.tab').forEach(function(t){t.setAttribute('aria-selected','false')});
    } else {
      MENU[cur].items.forEach(function(it){if(!it.off){html+=card(it,MENU[cur].name);n++}});
      tabs.querySelectorAll('.tab').forEach(function(t,i){t.setAttribute('aria-selected',i===cur)});
    }
    grid.innerHTML = n ? html : '<p class="none">Không tìm thấy món “'+esc(q.value)+'”. Thử gõ từ khác nhé.</p>';
  }
  if(MENU.length){
    tabs.innerHTML = MENU.map(function(c,i){return '<button class="tab" role="tab" type="button" data-i="'+i+'">'+esc(c.name)+'</button>'}).join('');
    tabs.addEventListener('click',function(e){var b=e.target.closest('.tab');if(!b)return;cur=+b.dataset.i;q.value='';show()});
    q.addEventListener('input',show);
    show();
    grid.addEventListener('click',function(e){
      var b=e.target.closest('.add');if(!b)return;
      var id=+b.dataset.id;
      MENU.forEach(function(c){c.items.forEach(function(it){
        if(it.id===id) document.dispatchEvent(new CustomEvent('bo:add',{detail:{item:it,category:c.name}}));
      })});
    });
  }

  /* menu mobile */
  var nav=$('#nav'), bg=$('#burger');
  bg.addEventListener('click',function(){var o=nav.classList.toggle('open');bg.setAttribute('aria-expanded',o)});
  nav.addEventListener('click',function(e){if(e.target.tagName==='A'){nav.classList.remove('open');bg.setAttribute('aria-expanded','false')}});

  /* xem ảnh lớn */
  var lb=$('#lb'), lbImg=$('#lbImg');
  document.addEventListener('click',function(e){
    var z=e.target.closest('[data-zoom]');
    if(z && lb.showModal){lbImg.src=z.dataset.zoom;lbImg.alt=z.dataset.alt||'';lb.showModal();return}
    if(e.target===lb||e.target.closest('.x'))lb.close();
  });
})();
