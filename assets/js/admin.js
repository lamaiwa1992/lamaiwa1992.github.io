/* Trang quản lý thực đơn: sửa file assets/data/menu.js và ảnh món trực tiếp trên GitHub.
   Cần "mã truy cập" (fine-grained token) của chủ quán. Mã chỉ nằm trong trình duyệt của chủ quán. */
(function () {
  'use strict';
  var REPO = 'lamaiwa1992/lamaiwa1992.github.io', BRANCH = 'main';
  var MENU_PATH = 'assets/data/menu.js', IMG_DIR = 'assets/img/menu/';
  var API = 'https://api.github.com';

  var $ = function (s) { return document.querySelector(s); };
  function lsGet(s, k) { try { return window[s].getItem(k); } catch (e) { return null; } }
  function lsSet(s, k, v) { try { window[s].setItem(k, v); } catch (e) { /* bỏ qua */ } }
  function lsDel(s, k) { try { window[s].removeItem(k); } catch (e) { /* bỏ qua */ } }
  function h(tag, props) {
    var e = document.createElement(tag), kids = Array.prototype.slice.call(arguments, 2), k;
    for (k in (props || {})) {
      var v = props[k];
      if (k === 'class') e.className = v;
      else if (k === 'value') e.value = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    kids = kids.reduce(function (a, b) { return a.concat(b); }, []);
    kids.forEach(function (c) { if (c != null && c !== false) e.appendChild(c.nodeType ? c : document.createTextNode(String(c))); });
    return e;
  }
  function say(sel, text, ok) { var e = $(sel); e.hidden = !text; e.textContent = text || ''; e.className = 'msg' + (ok ? ' ok' : ''); }

  var token = '', menuSha = '', cats = [], removed = [], dirty = false, saving = false;

  /* ---------- GitHub ---------- */
  function gh(path, opts) {
    opts = opts || {};
    opts.headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
    if (opts.body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(opts.body); }
    return fetch(API + path, opts).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) { var e = new Error(j.message || 'Lỗi GitHub'); e.status = r.status; throw e; }
        return j;
      });
    });
  }
  function b64utf8(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
    return btoa(bin);
  }
  function fromB64utf8(b64) {
    var bin = atob(b64.replace(/\s/g, '')), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }
  function blobToB64(blob) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(String(fr.result).split(',')[1]); };
      fr.onerror = function () { rej(new Error('Không đọc được ảnh.')); };
      fr.readAsDataURL(blob);
    });
  }
  var enc = function (p) { return p.split('/').map(encodeURIComponent).join('/'); };

  /* ---------- Đọc / ghi menu.js ---------- */
  function parseMenu(code) {
    var w = {};
    new Function('window', code)(w);
    if (!Array.isArray(w.MENU)) throw new Error('File menu.js không đúng dạng.');
    return w.MENU.map(function (c) {
      return { key: String(c.key), name: String(c.name), sizes: c.sizes || null, items: (c.items || []).map(function (it) {
        return { id: +it.id, name: String(it.name), price: +it.price, price2: it.price2 ? +it.price2 : 0, unit: it.unit || '', img: it.img || '', off: !!it.off };
      }) };
    });
  }
  function serialize() {
    var out = '/* ===== THỰC ĐƠN BƠ MILK TEA =====\n   Sửa giá / tên món / thêm món bằng trang quản lý: bomilktea.com/admin.html\n   (hoặc sửa tay file này).\n   - price: giá bằng đồng (20000 = 20.000đ)\n   - img: đường dẫn ảnh. Món chưa có ảnh để img: "" (web tự dùng logo).\n   - off: true = ẩn món (hết hàng).\n*/\nwindow.MENU = [\n';
    cats.forEach(function (c) {
      if (!c.items.length) return;
      out += '  { key: ' + JSON.stringify(c.key) + ', name: ' + JSON.stringify(c.name) + (c.sizes ? ', sizes: ' + JSON.stringify(c.sizes) : '') + ', items: [\n';
      c.items.forEach(function (it) {
        out += '    { id: ' + it.id + ', name: ' + JSON.stringify(it.name) + ', price: ' + it.price + (it.price2 ? ', price2: ' + it.price2 : '') + (it.unit ? ', unit: ' + JSON.stringify(it.unit) : '') + ', img: ' + JSON.stringify(it.img || '') + (it.off ? ', off: true' : '') + ' },\n';
      });
      out += '  ]},\n';
    });
    return out + '];\n';
  }

  /* ---------- Đăng nhập ---------- */
  function showLogin(msg) {
    $('#loginView').hidden = false; $('#editView').hidden = true; $('#saveBar').hidden = true; $('#logout').hidden = true;
    say('#loginMsg', msg || '');
  }
  function load() {
    say('#loginMsg', 'Đang kết nối…', true);
    return gh('/repos/' + REPO).then(function (r) {
      if (!r.permissions || !r.permissions.push) throw Object.assign(new Error('Mã này chưa có quyền sửa trang web. Cần quyền Contents: Read and write.'), { status: 403 });
      return gh('/repos/' + REPO + '/contents/' + enc(MENU_PATH) + '?ref=' + BRANCH);
    }).then(function (f) {
      menuSha = f.sha; cats = parseMenu(fromB64utf8(f.content)); removed = []; dirty = false;
      $('#loginView').hidden = true; $('#editView').hidden = false; $('#saveBar').hidden = false; $('#logout').hidden = false;
      render(); fillCats(); markDirty(false);
    }).catch(function (e) {
      if (e.status === 401) { forget(); showLogin('Mã truy cập sai hoặc đã hết hạn. Tạo mã mới theo hướng dẫn bên dưới.'); }
      else if (e.status === 403 || e.status === 404) showLogin(e.status === 404 ? 'Mã này không thấy trang web của quán. Kiểm tra lại mục Repository access.' : e.message);
      else showLogin('Không kết nối được. Kiểm tra mạng rồi thử lại. (' + e.message + ')');
    });
  }
  function forget() { token = ''; lsDel('localStorage', 'bo-admin'); lsDel('sessionStorage', 'bo-admin'); }
  $('#loginForm').addEventListener('submit', function (e) {
    e.preventDefault();
    token = $('#tok').value.trim();
    if (!/^[\w\-]{20,}$/.test(token)) { say('#loginMsg', 'Mã truy cập chưa đúng. Sao chép lại toàn bộ dòng github_pat_…'); return; }
    if ($('#remember').checked) { lsSet('localStorage', 'bo-admin', token); lsDel('sessionStorage', 'bo-admin'); }
    else { lsSet('sessionStorage', 'bo-admin', token); lsDel('localStorage', 'bo-admin'); }
    $('#tok').value = '';
    load();
  });
  $('#logout').addEventListener('click', function () {
    if (dirty && !confirm('Còn thay đổi chưa lưu. Thoát và bỏ các thay đổi này?')) return;
    dirty = false; forget(); showLogin('');
  });

  /* ---------- Giao diện sửa ---------- */
  function markDirty(d) {
    dirty = d; $('#saveBtn').disabled = !d || saving;
    if (!saving) $('#log').textContent = d ? 'Có thay đổi chưa lưu' : 'Chưa có thay đổi';
  }
  window.addEventListener('beforeunload', function (e) { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  function fillCats() {
    var sel = $('#aCat'), cur = sel.value;
    sel.replaceChildren.apply(sel, cats.map(function (c) { return h('option', { value: c.key }, c.name); }).concat([h('option', { value: '__new' }, '+ Nhóm mới…')]));
    if (cur && Array.prototype.some.call(sel.options, function (o) { return o.value === cur; })) sel.value = cur;
    $('#aNewCatBox').hidden = sel.value !== '__new';
  }
  $('#aCat').addEventListener('change', function () { $('#aNewCatBox').hidden = this.value !== '__new'; });

  function resize(file) {
    return createImageBitmap(file, { imageOrientation: 'from-image' }).then(function (bm) {
      var s = Math.min(1, 600 / Math.max(bm.width, bm.height)), w = Math.round(bm.width * s), hh = Math.round(bm.height * s);
      var cv = document.createElement('canvas'); cv.width = w; cv.height = hh;
      var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, hh); cx.drawImage(bm, 0, 0, w, hh);
      return new Promise(function (res, rej) { cv.toBlob(function (b) { b ? res(b) : rej(new Error('Không xử lý được ảnh.')); }, 'image/jpeg', 0.78); });
    });
  }
  function setImage(it, file) {
    return resize(file).then(function (blob) {
      if (it._url) URL.revokeObjectURL(it._url);
      if (it.img && !it._blob && it.img.indexOf(IMG_DIR) === 0) it._old = it.img;
      it._blob = blob; it._url = URL.createObjectURL(blob); markDirty(true);
    });
  }
  function nextId() { var m = 0; cats.forEach(function (c) { c.items.forEach(function (i) { if (i.id > m) m = i.id; }); }); return m + 1; }

  $('#addForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#aName').value.trim(), price = Math.round(Number($('#aPrice').value));
    if (!name || !(price >= 0)) return;
    var cat;
    if ($('#aCat').value === '__new') {
      var cn = $('#aNewCat').value.trim(); if (!cn) { alert('Nhập tên nhóm mới.'); return; }
      cat = cats.filter(function (c) { return c.name.toLowerCase() === cn.toLowerCase(); })[0];
      if (!cat) { cat = { key: 'c' + Date.now().toString(36), name: cn, items: [] }; cats.push(cat); }
    } else cat = cats.filter(function (c) { return c.key === $('#aCat').value; })[0];
    var p2 = Math.round(Number($('#aPrice2').value)) || 0;
    var it = { id: nextId(), name: name, price: price, price2: p2 > 0 ? p2 : 0, unit: '', img: '', off: false };
    cat.items.push(it);
    var f = $('#aImg').files[0];
    var done = function () { $('#addForm').reset(); render(); fillCats(); markDirty(true); };
    if (f) setImage(it, f).then(done, function (er) { alert(er.message); done(); }); else done();
  });

  function render() {
    var box = $('#menuEdit');
    box.replaceChildren.apply(box, cats.map(function (c) {
      if (!c.items.length) return document.createComment('');
      var title = h('input', { type: 'text', value: c.name, maxlength: 30, 'aria-label': 'Tên nhóm', oninput: function () { c.name = this.value.trim() || c.name; markDirty(true); }, onchange: fillCats });
      return h('section', { class: 'grp' }, h('h3', null, title), c.items.map(function (it) { return row(c, it); }));
    }));
  }
  function row(c, it) {
    var picker = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: function () {
      var f = this.files[0]; if (!f) return;
      setImage(it, f).then(function () { setThumb(); }, function (er) { alert(er.message); });
    } });
    var img = h('img', { alt: '' });
    var thumb = h('button', { type: 'button', class: 'thumb', 'aria-label': 'Đổi ảnh ' + it.name, onclick: function () { picker.click(); } }, img, h('span', null, 'Đổi ảnh'));
    function setThumb() { img.src = it._url || it.img || 'assets/img/logo.png'; }
    setThumb();
    var r = h('div', { class: 'row' + (it.off ? ' off' : '') });
    var name = h('input', { type: 'text', value: it.name, maxlength: 60, 'aria-label': 'Tên món', oninput: function () { it.name = this.value; markDirty(true); } });
    var price = h('input', { type: 'number', value: String(it.price), inputmode: 'numeric', min: 0, step: 1000, 'aria-label': 'Giá', oninput: function () { var p = Math.round(Number(this.value)); if (p >= 0) { it.price = p; markDirty(true); } } });
    var hide = h('button', { type: 'button', class: 'sm', onclick: function () { it.off = !it.off; this.textContent = it.off ? 'Hiện' : 'Ẩn'; r.classList.toggle('off', it.off); markDirty(true); } }, it.off ? 'Hiện' : 'Ẩn');
    var del = h('button', { type: 'button', class: 'sm del', onclick: function () {
      if (!confirm('Xoá món "' + it.name + '" khỏi thực đơn?')) return;
      if (it._old) removed.push(it._old); else if (it.img && it.img.indexOf(IMG_DIR) === 0) removed.push(it.img);
      c.items.splice(c.items.indexOf(it), 1); render(); markDirty(true);
    } }, 'Xoá');
    var price2 = h('input', { type: 'number', value: it.price2 ? String(it.price2) : '', inputmode: 'numeric', min: 0, step: 1000, placeholder: 'Giá cỡ lớn', 'aria-label': 'Giá cỡ lớn (để trống nếu món chỉ có một giá)', oninput: function () { var p = Math.round(Number(this.value)); it.price2 = p > 0 ? p : 0; markDirty(true); } });
    var sz = c.sizes || ['M', 'L'];
    price.placeholder = 'Giá cỡ ' + sz[0]; price2.placeholder = 'Giá cỡ ' + sz[1];
    r.append(thumb, picker, h('div', { class: 'nm' }, name), h('div', { class: 'pr' }, price, price2), h('div', { class: 'acts' }, hide, del));
    return r;
  }

  /* ---------- Lưu lên GitHub ---------- */
  function log(t) { $('#log').textContent = t; }
  $('#saveBtn').addEventListener('click', function () {
    if (saving) return;
    var bad = [];
    cats.forEach(function (c) { c.items.forEach(function (i) { if (!i.name.trim()) bad.push(i); }); });
    if (bad.length) { alert('Có món chưa có tên. Điền tên hoặc xoá món đó.'); return; }
    saving = true; $('#saveBtn').disabled = true;
    var pending = [], olds = removed.slice();
    cats.forEach(function (c) { c.items.forEach(function (i) { if (i._blob) pending.push(i); }); });
    var step = Promise.resolve(), n = 0;
    pending.forEach(function (it) {
      step = step.then(function () {
        n++; log('Đang tải ảnh ' + n + '/' + pending.length + '…');
        var path = IMG_DIR + 'm' + it.id + '-' + Date.now().toString(36) + '.jpg';
        return blobToB64(it._blob).then(function (b64) {
          return gh('/repos/' + REPO + '/contents/' + enc(path), { method: 'PUT', body: { message: 'Cập nhật ảnh món: ' + it.name, content: b64, branch: BRANCH } });
        }).then(function () { it._newPath = path; });
      });
    });
    step.then(function () {
      log('Đang lưu thực đơn…');
      var snapshot = cats.map(function (c) { return { key: c.key, name: c.name, items: c.items.map(function (i) { return Object.assign({}, i, { img: i._newPath || i.img }); }) }; });
      var keep = cats; cats = snapshot; var text = serialize(); cats = keep;
      return gh('/repos/' + REPO + '/contents/' + enc(MENU_PATH), { method: 'PUT', body: { message: 'Cập nhật thực đơn (trang quản lý)', content: b64utf8(text), sha: menuSha, branch: BRANCH } });
    }).then(function (r) {
      menuSha = r.content.sha;
      cats.forEach(function (c) { c.items.forEach(function (i) {
        if (i._newPath) { if (i._old) olds.push(i._old); i.img = i._newPath; i._newPath = null; i._blob = null; if (i._url) URL.revokeObjectURL(i._url); i._url = null; i._old = null; }
      }); });
      removed = [];
      var used = {}; cats.forEach(function (c) { c.items.forEach(function (i) { used[i.img] = 1; }); });
      var clean = Promise.resolve();
      olds.filter(function (p, i) { return !used[p] && olds.indexOf(p) === i; }).forEach(function (p) {
        clean = clean.then(function () {
          return gh('/repos/' + REPO + '/contents/' + enc(p) + '?ref=' + BRANCH).then(function (f) {
            return gh('/repos/' + REPO + '/contents/' + enc(p), { method: 'DELETE', body: { message: 'Xoá ảnh không dùng nữa', sha: f.sha, branch: BRANCH } });
          }).catch(function () { /* ảnh thừa không ảnh hưởng, bỏ qua */ });
        });
      });
      return clean;
    }).then(function () {
      saving = false; render(); markDirty(false);
      log('Đã lưu. Trang web sẽ cập nhật sau khoảng 1-2 phút.');
    }).catch(function (e) {
      saving = false; $('#saveBtn').disabled = !dirty;
      if (e.status === 409 || e.status === 422) log('Thực đơn trên web vừa được đổi ở nơi khác. Tải lại trang này rồi sửa lại.');
      else if (e.status === 401 || e.status === 403) log('Mã truy cập không còn quyền sửa. Thoát và đăng nhập lại.');
      else log('Chưa lưu được: ' + e.message + '. Thử lại sau ít phút.');
    });
  });

  /* ---------- Khởi động ---------- */
  token = lsGet('localStorage', 'bo-admin') || lsGet('sessionStorage', 'bo-admin') || '';
  if (token) load(); else showLogin('');
})();
