(function(){
  var MENU = window.MENU || [], ORDER = window.ORDER || {};
  var $ = function(s,r){return (r||document).querySelector(s)};
  var fmt = function(n){return n.toLocaleString('vi-VN') + 'đ'};
  var esc = function(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML};
  function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}

  /* ---- tra cứu món ---- */
  var byId = {};
  MENU.forEach(function(c){c.items.forEach(function(it){byId[it.id]=it})});

  /* ---- giỏ hàng: { id: số lượng }, nhớ lại khi tải lại trang ---- */
  var cart = {};
  try { var saved = JSON.parse(lsGet('bo-cart') || '{}'); Object.keys(saved).forEach(function(k){ if(byId[k] && !byId[k].off && saved[k]>0) cart[k]=Math.min(99,saved[k]|0) }) } catch(e){}
  function persist(){ lsSet('bo-cart', JSON.stringify(cart)) }
  function count(){ return Object.keys(cart).reduce(function(a,k){return a+cart[k]},0) }
  function total(){ return Object.keys(cart).reduce(function(a,k){return a+cart[k]*byId[k].price},0) }
  function setQty(id,q){
    q = Math.max(0,Math.min(99,q));
    if(q) cart[id]=q; else delete cart[id];
    persist(); renderAct(id); renderBar(); if(cartDlg.open) renderCart();
    document.dispatchEvent(new CustomEvent('bo:cart',{detail:{cart:cart,total:total()}}));
  }

  var ordering = !!ORDER.enabled && !ORDER.url;
  if (ORDER.url) document.querySelectorAll('[data-order-link]').forEach(function(a){a.href=ORDER.url;a.target='_blank';a.rel='noopener'});
  else if (ordering) document.querySelectorAll('.top [data-order-link]').forEach(function(a){a.href='#thuc-don';a.removeAttribute('target')});
  if (ordering) document.body.classList.add('order-on');

  /* ---- thực đơn ---- */
  var tabs=$('#tabs'), grid=$('#grid'), q=$('#q'), cur=0;
  function actHtml(id){
    var n = cart[id]||0;
    return n ? '<div class="step"><button type="button" data-d="-1" aria-label="Bớt 1">−</button><b>'+n+'</b><button type="button" data-d="1" aria-label="Thêm 1">+</button></div>'
             : '<button class="btn sm add" type="button" data-d="1">Thêm vào giỏ</button>';
  }
  function renderAct(id){
    var el = grid.querySelector('.act[data-id="'+id+'"]'); if(el) el.innerHTML = actHtml(id);
  }
  function card(it){
    var img = it.img ? '<img src="'+it.img+'" alt="'+esc(it.name)+'" loading="lazy" width="420" height="420">' :
                       '<img src="assets/img/logo.png" alt="" loading="lazy">';
    return '<article class="item"><div class="ph'+(it.img?'':' empty')+'">'+img+'</div><div class="info"><h3>'+esc(it.name)+'</h3>'+
      '<div class="price">'+fmt(it.price)+'</div><div class="act" data-id="'+it.id+'">'+actHtml(it.id)+'</div></div></article>';
  }
  function show(){
    var term=(q.value||'').trim().toLowerCase(), html='', n=0;
    if(term){
      MENU.forEach(function(c){c.items.forEach(function(it){
        if(!it.off && it.name.toLowerCase().indexOf(term)>-1){html+=card(it);n++}
      })});
      tabs.querySelectorAll('.tab').forEach(function(t){t.setAttribute('aria-selected','false')});
    } else {
      MENU[cur].items.forEach(function(it){if(!it.off){html+=card(it);n++}});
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
      var b=e.target.closest('[data-d]'); if(!b) return;
      var id=b.closest('.act').dataset.id;
      setQty(id,(cart[id]||0)+(+b.dataset.d));
    });
  }

  /* ---- thanh giỏ hàng + hộp giỏ hàng ---- */
  var bar=$('#cartBar'), cartDlg=$('#cart'), lines=$('#cartLines');
  function renderBar(){
    var n=count();
    bar.hidden = !(ordering && n);
    document.body.classList.toggle('has-cart', ordering && n>0);
    $('#cbN').textContent=n; $('#cbT').textContent=fmt(total());
  }
  function renderCart(){
    var ids=Object.keys(cart);
    if(!ids.length){ lines.innerHTML='<p class="empty-cart">Giỏ hàng đang trống. Chọn món trong thực đơn nhé.</p>'; }
    else lines.innerHTML = ids.map(function(id){
      var it=byId[id];
      return '<div class="ln" data-id="'+id+'"><span class="nm">'+esc(it.name)+'</span><span class="pr">'+fmt(it.price*cart[id])+'</span>'+
        '<div class="step"><button type="button" data-d="-1" aria-label="Bớt 1 '+esc(it.name)+'">−</button><b>'+cart[id]+'</b><button type="button" data-d="1" aria-label="Thêm 1 '+esc(it.name)+'">+</button></div></div>';
    }).join('');
    $('#cartTotal').textContent=fmt(total());
    $('#cartSend').disabled = !ids.length;
  }
  $('#shipNote').textContent = ORDER.shipNote || '';
  bar.addEventListener('click',function(){renderCart();cartDlg.showModal()});
  $('#cartClose').addEventListener('click',function(){cartDlg.close()});
  cartDlg.addEventListener('click',function(e){if(e.target===cartDlg)cartDlg.close()});
  lines.addEventListener('click',function(e){
    var b=e.target.closest('[data-d]'); if(!b) return;
    var id=b.closest('.ln').dataset.id; setQty(id,(cart[id]||0)+(+b.dataset.d));
    if(!count()) cartDlg.close();
  });
  $('#cartClear').addEventListener('click',function(){Object.keys(cart).forEach(function(id){delete cart[id];renderAct(id)});persist();renderBar();cartDlg.close()});

  var how=function(){return (document.querySelector('input[name=how]:checked')||{}).value||'ship'};
  function syncHow(){ $('#fAddrBox').hidden = how()!=='ship' }
  document.querySelectorAll('input[name=how]').forEach(function(r){r.addEventListener('change',syncHow)});
  $('#fName').value = lsGet('bo-name')||''; $('#fPhone').value = lsGet('bo-phone')||''; $('#fAddr').value = lsGet('bo-addr')||'';
  syncHow();

  function buildText(){
    var L=['ĐƠN ĐẶT MÓN từ web bomilktea.com','Khách: '+$('#fName').value.trim(),'SĐT: '+$('#fPhone').value.trim(),
      'Hình thức: '+(how()==='ship'?'Giao tận nơi':'Tự đến lấy')];
    if(how()==='ship') L.push('Địa chỉ: '+$('#fAddr').value.trim());
    L.push('---');
    Object.keys(cart).forEach(function(id){var it=byId[id];L.push(cart[id]+' x '+it.name+' - '+fmt(it.price*cart[id]))});
    L.push('---','Tạm tính: '+fmt(total())+(how()==='ship'?' (chưa gồm phí ship)':''));
    var n=$('#fNote').value.trim(); if(n) L.push('Ghi chú: '+n);
    return L.join('\n');
  }
  function bad(m,ok){var e=$('#cartMsg');e.textContent=m;e.className='msg'+(ok?' ok':'');e.hidden=false}
  $('#cartForm').addEventListener('submit',function(e){
    e.preventDefault(); $('#cartMsg').hidden=true;
    if(!count()) return bad('Giỏ hàng đang trống.');
    if(!$('#fName').value.trim()) return bad('Nhập tên của bạn.');
    var ph=$('#fPhone').value.replace(/[\s.\-]/g,'');
    if(!/^(\+?84|0)\d{9,10}$/.test(ph)) return bad('Số điện thoại chưa đúng. Ví dụ 0342423258.');
    if(how()==='ship' && $('#fAddr').value.trim().length<5) return bad('Nhập địa chỉ nhận hàng.');
    lsSet('bo-name',$('#fName').value.trim()); lsSet('bo-phone',ph); lsSet('bo-addr',$('#fAddr').value.trim());
    var text=buildText(); $('#orderText').value=text; $('#fallback').hidden=false;
    var cp = (navigator.clipboard && navigator.clipboard.writeText) ? navigator.clipboard.writeText(text).then(function(){return true},function(){return false}) : Promise.resolve(false);
    // mở Zalo ngay trong lúc bấm nút để điện thoại không chặn cửa sổ mới
    window.open('https://zalo.me/'+(ORDER.zalo||'0342423258'),'_blank','noopener');
    cp.then(function(ok){ bad(ok ? 'Đã sao chép đơn. Zalo đang mở: hãy dán vào khung chat rồi bấm gửi.' : 'Chưa sao chép tự động được. Hãy chọn và sao chép đơn bên dưới, rồi dán vào Zalo.', ok) });
  });

  renderBar();

  /* ---- menu mobile ---- */
  var nav=$('#nav'), bg=$('#burger');
  bg.addEventListener('click',function(){var o=nav.classList.toggle('open');bg.setAttribute('aria-expanded',o)});
  nav.addEventListener('click',function(e){if(e.target.tagName==='A'){nav.classList.remove('open');bg.setAttribute('aria-expanded','false')}});

  /* ---- xem ảnh lớn ---- */
  var lb=$('#lb'), lbImg=$('#lbImg');
  document.addEventListener('click',function(e){
    var z=e.target.closest('[data-zoom]');
    if(z && lb.showModal){lbImg.src=z.dataset.zoom;$('#lbOpen').href=z.dataset.zoom;lbImg.alt=z.dataset.alt||'';lb.showModal();return}
    if(e.target===lb||e.target.closest('.x')&&lb.open)lb.close();
  });
})();
