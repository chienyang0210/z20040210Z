/* GitHub 靜態版的資料層：取代完整版的 js/api.js（完整版由這個檔案呼叫 JSP 與 MySQL）。
   GitHub Pages 只能放靜態檔案，所以改由瀏覽器處理：示範資料來自 js/demo-data.js，操作結果存在這台瀏覽器的 localStorage。
   Api.get / Api.post 的名稱、參數與回傳格式和完整版相同，其他頁面的程式不需要修改。
   AI 輔助說明：本檔由 AI（Claude）撰寫。使用套件：jQuery 3.7.1（MIT 授權，https://jquery.com） */
var ROOT = document.documentElement.getAttribute('data-root') || '';
var Api = (function () {
  var KEY = 'island-coffee-demo', memory = null;

  // ---- 讀寫示範資料 ----
  function seed() { var d = JSON.parse(JSON.stringify(DEMO_DATA)); d.cart = []; d.images = {}; d.visits = {}; d.login = null; return d; }
  function read() {
    if (memory) return JSON.parse(memory);
    try { var d = JSON.parse(localStorage.getItem(KEY)); if (d && d.version === DEMO_DATA.version) return d; } catch (e) { /* 無法讀取時改用原始示範資料 */ }
    return seed();
  }
  function write(d) {
    var s = JSON.stringify(d);
    if (memory) { memory = s; return; }
    try { localStorage.setItem(KEY, s); }
    catch (e) {
      if (e.name === 'QuotaExceededError' && localStorage.length) fail(507, '瀏覽器的儲存空間已滿，請到頁尾還原示範資料');
      memory = s;
    }
  }

  // ---- 共用函式 ----
  function fail(status, message) { throw { status: status, message: message }; }
  function two(n) { return ('0' + n).slice(-2); }
  function now() { var t = new Date(); return t.getFullYear() + '-' + two(t.getMonth() + 1) + '-' + two(t.getDate()) + ' ' + two(t.getHours()) + ':' + two(t.getMinutes()) + ':' + two(t.getSeconds()); }
  function pick(o, keys) { var r = {}; keys.split(',').forEach(function (k) { r[k] = o[k] === undefined ? null : o[k]; }); return r; }
  function by(list, key, value) { return list.filter(function (x) { return x[key] === value; }); }
  function nextId(list, key) { return list.reduce(function (m, x) { return Math.max(m, x[key]); }, 0) + 1; }
  function sum(list, f) { return list.reduce(function (n, x) { return n + f(x); }, 0); }
  function desc(key, key2) { return function (a, b) { return a[key] < b[key] ? 1 : a[key] > b[key] ? -1 : key2 ? b[key2] - a[key2] : 0; }; }

  // ---- 輸入檢查（規則與後端相同）----
  function text(v, label, max, required) {
    v = $.trim(v == null ? '' : String(v));
    if (required && !v) fail(400, '請填寫' + label);
    if (v.length > max) fail(400, label + '請勿超過 ' + max + ' 個字');
    return v;
  }
  function whole(v, label, min, max) {
    v = $.trim(v == null ? '' : String(v));
    if (!/^[+-]?\d+$/.test(v)) fail(400, label + '必須是整數');
    if (+v < min || +v > max) fail(400, label + '必須介於 ' + min + ' 到 ' + max + ' 之間');
    return +v;
  }
  function tel(v, required) { v = text(v, '電話', 20, required); if (v && !/^[0-9+()#\- ]{8,20}$/.test(v)) fail(400, '電話格式不正確，例如 0912-345-678'); return v; }
  function email(v) { v = text(v, '電子信箱', 100, true); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) fail(400, '電子信箱格式不正確'); return v; }
  function gender(v) { return v === '男' || v === '女' ? v : '不透露'; }
  function birth(v) { v = $.trim(v || ''); if (!v) return null; if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || v < '1900' || v > now().slice(0, 10)) fail(400, '生日日期不正確'); return v; }
  function newPassword(v) { if (!v || v.length < 8 || v.length > 64 || !/[A-Za-z]/.test(v) || !/[0-9]/.test(v)) fail(400, '密碼需為 8 到 64 個字，並同時包含英文字母與數字'); return v; }

  // ---- 密碼：自行註冊的帳號只存加鹽雜湊值；示範帳號沒有密碼 ----
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function newSalt() { return hex(crypto.getRandomValues(new Uint8Array(16))); }
  function hash(password, salt) {
    if (!window.crypto || !crypto.subtle) fail(500, '這個瀏覽器不支援密碼加密，請改用示範會員登入');
    var enc = new TextEncoder();
    return crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits'])
      .then(function (k) { return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 60000 }, k, 256); }).then(hex);
  }
  function checkPassword(m, password, status, message) {
    return Promise.resolve(m && m.password && password ? hash(password, m.salt) : null).then(function (h) { if (!h || h !== m.password) fail(status, message); });
  }
  function noDemo(m) { if (!m.password) fail(400, '示範帳號沒有密碼，請先註冊新帳號再試這項功能'); }

  // ---- 身分、等級與金額試算 ----
  function user(d) { return by(d.members, 'mid', d.login)[0] || null; }
  function needLogin(d) { return user(d) || fail(401, '請先登入會員'); }
  function needAdmin(d) { if (needLogin(d).role !== 1) fail(403, '這個功能只開放給管理員'); }
  function validOrders(d, mid) { return d.orders.filter(function (o) { return o.mid === mid && o.status !== '已取消'; }); }
  function tier(d, mid) {
    var spent = sum(validOrders(d, mid), function (o) { return o.total; });
    if (spent >= 8000) return { name: '深焙會員', level: 3, percent: 10, spent: spent, next: null };
    if (spent >= 3000) return { name: '中焙會員', level: 2, percent: 5, spent: spent, next: 8000 };
    return { name: '青豆會員', level: 1, percent: 0, spent: spent, next: 3000 };
  }
  function cartOf(d, mid) { return by(d.cart, 'mid', mid).sort(function (a, b) { return a.pid - b.pid; }); }
  function cartCount(d, mid) { return sum(cartOf(d, mid), function (x) { return x.qty; }); }
  function quote(d, mid) {
    var items = cartOf(d, mid).map(function (x) { var it = pick(by(d.products, 'pid', x.pid)[0], 'pid,name,spec,image,price,stock,status'); it.qty = x.qty; return it; });
    var subtotal = sum(items, function (i) { return i.price * i.qty; }), t = tier(d, mid), first = !validOrders(d, mid).length;
    var tierOff = Math.floor(subtotal * t.percent / 100), firstOff = first && subtotal >= 500 ? 100 : 0, shipping = !subtotal || subtotal >= 1000 ? 0 : 80;
    return { ok: true, items: items, count: cartCount(d, mid), tier: t, isFirst: first, subtotal: subtotal, tierDiscount: tierOff, firstDiscount: firstOff, shipping: shipping, total: subtotal - tierOff - firstOff + shipping };
  }

  // ---- 商品、訂單 ----
  function category(d, p) { return by(d.categories, 'cid', p.cid)[0]; }
  function onSale(d) { return by(d.products, 'status', 1); }
  function product(d, p) {
    var r = $.extend({}, p), c = category(d, p), rs = by(d.reviews, 'pid', p.pid);
    r.cat = c.code; r.catName = c.name; r.reviews = rs.length;
    r.rating = rs.length ? Math.round(sum(rs, function (x) { return x.rating; }) / rs.length * 10) / 10 : null;
    return r;
  }
  function order(o) { var r = $.extend({}, o); r.date = o.created_at.slice(0, 16); return r; }
  function bought(d, mid, pid) { return validOrders(d, mid).some(function (o) { return by(o.items, 'pid', pid).length; }); }
  function restock(d, o) { o.items.forEach(function (i) { var p = by(d.products, 'pid', i.pid)[0]; if (p) p.stock += i.qty; }); }
  function removeCart(d, mid, pid) { d.cart = d.cart.filter(function (x) { return !((mid === null || x.mid === mid) && (pid === null || x.pid === pid)); }); }

  var GET = {
    me: function (d) { var m = user(d); return { member: m && pick(m, 'mid,username,name,role'), cartCount: m ? cartCount(d, m.mid) : 0 }; },
    categories: function (d) {
      var origins = {};
      onSale(d).forEach(function (p) { if (!p.origin) return; var o = origins[p.origin] = origins[p.origin] || { name: p.origin, low: null, high: null, count: 0 }; o.count++; if (p.altitude) { o.low = o.low ? Math.min(o.low, p.altitude) : p.altitude; o.high = Math.max(o.high || 0, p.altitude); } });
      return { categories: d.categories.map(function (c) { return $.extend({ count: by(onSale(d), 'cid', c.cid).length }, c); }), origins: Object.keys(origins).map(function (k) { return origins[k]; }).sort(desc('high')) };
    },
    // 訪客計數：靜態網頁沒有伺服器可以累計，只計算這台瀏覽器的造訪次數，同一次瀏覽只計一次
    visit: function (d) {
      var day = now().slice(0, 10), counted;
      try { counted = sessionStorage.getItem(KEY + '-counted'); sessionStorage.setItem(KEY + '-counted', '1'); } catch (e) { /* 不支援時每次都計算 */ }
      if (!counted || !d.visits[day]) { d.visits[day] = (d.visits[day] || 0) + 1; write(d); }
      return { total: sum(Object.keys(d.visits), function (k) { return d.visits[k]; }), today: d.visits[day] };
    },
    products: function (d, f) {
      var words = text(f.q, '搜尋文字', 50).toLowerCase().split(/\s+/).filter(Boolean), list = onSale(d).map(function (p) { return product(d, p); });
      ['cat', 'origin', 'roast', 'flavor', 'featured'].forEach(function (k) { var v = $.trim(f[k] || ''); if (v) list = list.filter(function (p) { return String(p[k]) === v; }); });
      list = list.filter(function (p) { var t = [p.name, p.subtitle, p.origin, p.variety, p.process, p.flavor, p.notes, p.description, p.catName].filter(Boolean).join(' ').toLowerCase(); return words.every(function (w) { return t.indexOf(w) >= 0; }); });
      list.sort({
        price_asc: function (a, b) { return a.price - b.price; }, price_desc: function (a, b) { return b.price - a.price; },
        rating: function (a, b) { return b.rating - a.rating || b.reviews - a.reviews; }, 'new': desc('created_at', 'pid')
      }[f.sort] || function (a, b) { return a.cid - b.cid || a.pid - b.pid; });
      return { products: list };
    },
    product: function (d, f) {
      var pid = whole(f.pid, '商品編號', 1, 2147483647), raw = by(onSale(d), 'pid', pid)[0], m = user(d);
      if (!raw) fail(404, '找不到這項商品，可能已經下架');
      var p = product(d, raw), score = function (x) { return (x.origin === p.origin ? 2 : 0) + (x.cid === p.cid ? 1 : 0); };
      var reviews = by(d.reviews, 'pid', pid).sort(desc('created_at', 'rid')).map(function (r) { return { rid: r.rid, rating: r.rating, content: r.content, date: r.created_at.slice(0, 10), name: by(d.members, 'mid', r.mid)[0].name, mine: !!m && r.mid === m.mid }; });
      var related = onSale(d).filter(function (x) { return x.pid !== pid; }).sort(function (a, b) { return score(b) - score(a) || a.pid - b.pid; }).slice(0, 4).map(function (x) { return product(d, x); });
      return { product: p, reviews: reviews, loggedIn: !!m, canReview: !!m && bought(d, m.mid, pid), related: related };
    },
    cart: function (d) { var m = needLogin(d), r = quote(d, m.mid); r.member = pick(m, 'name,tel,addr'); return r; },
    member: function (d) {
      var m = needLogin(d), info = pick(m, 'username,name,tel,addr,email,gender,birth,role'); info.joined = m.created_at.slice(0, 10);
      return { member: info, tier: tier(d, m.mid), orders: by(d.orders, 'mid', m.mid).sort(desc('oid')).map(order), reviews: by(d.reviews, 'mid', m.mid).sort(desc('created_at', 'rid')).map(function (r) { var p = by(d.products, 'pid', r.pid)[0]; return { rid: r.rid, pid: r.pid, name: p.name, image: p.image, status: p.status, rating: r.rating, content: r.content, date: r.created_at.slice(0, 10) }; }) };
    },
    guestbook: function (d) { return { messages: d.guestbook.sort(desc('created_at', 'gid')).map(function (g) { return { gid: g.gid, nickname: g.nickname, content: g.content, reply: g.reply, isMember: g.mid !== null, date: g.created_at.slice(0, 16) }; }) }; },
    team: function (d) { return { team: d.team }; },
    'admin/data': function (d) {
      needAdmin(d);
      return {
        stats: { revenue: sum(d.orders.filter(function (o) { return o.status !== '已取消'; }), function (o) { return o.total; }), pending: by(d.orders, 'status', '待出貨').length, members: by(d.members, 'role', 0).length, low: onSale(d).filter(function (p) { return p.stock <= 5; }).length },
        categories: d.categories, products: d.products.filter(function (p) { return p.status !== 2; }).map(function (p) { return product(d, p); }).sort(desc('pid')),
        orders: d.orders.map(function (o) { var r = order(o); r.username = by(d.members, 'mid', o.mid)[0].username; return r; }).sort(desc('oid')),
        messages: d.guestbook.map(function (g) { return { gid: g.gid, nickname: g.nickname, content: g.content, reply: g.reply, date: g.created_at.slice(0, 16) }; }).sort(desc('gid')), team: d.team
      };
    }
  };

  var POST = {
    login: function (d, f) {
      // 示範帳號：由登入頁的按鈕直接進入，不需要也沒有密碼
      if (f.demo) { var demo = by(d.members, 'role', f.demo === 'admin' ? 1 : 0)[0]; d.login = demo.mid; return { message: '歡迎回來，' + demo.name, role: demo.role }; }
      var name = text(f.username, '帳號', 100, true).toLowerCase(), m = d.members.filter(function (x) { return x.username.toLowerCase() === name; })[0];
      return checkPassword(m, f.password, 401, '帳號或密碼不正確。靜態版只能登入在這台瀏覽器註冊的帳號，或使用下方的示範帳號').then(function () { d.login = m.mid; return { message: '歡迎回來，' + m.name, role: m.role }; });
    },
    logout: function (d) { d.login = null; return { message: '已登出' }; },
    register: function (d, f) {
      var name = text(f.username, '帳號', 20, true);
      if (!/^[A-Za-z0-9_]{4,20}$/.test(name)) fail(400, '帳號需為 4 到 20 個英文字母、數字或底線');
      var password = newPassword(f.password), m = { mid: nextId(d.members, 'mid'), username: name, name: text(f.name, '姓名', 50, true), email: email(f.email), tel: tel(f.tel), addr: text(f.addr, '地址', 200), gender: gender(f.gender), birth: birth(f.birth), role: 0, created_at: now(), salt: newSalt() };
      if (f.agree !== '1') fail(400, '請先閱讀並同意個人資料蒐集告知事項');
      if (d.members.some(function (x) { return x.username.toLowerCase() === name.toLowerCase(); })) fail(409, '這個帳號已經有人使用，請換一個');
      return Promise.resolve(hash(password, m.salt)).then(function (h) { m.password = h; d.members.push(m); d.login = m.mid; return { message: '註冊完成，歡迎加入島嶼豆行' }; });
    },
    member_update: function (d, f) {
      $.extend(needLogin(d), { name: text(f.name, '姓名', 50, true), tel: tel(f.tel), addr: text(f.addr, '地址', 200), email: email(f.email), gender: gender(f.gender), birth: birth(f.birth) });
      return { message: '會員資料已更新' };
    },
    password_change: function (d, f) {
      var m = needLogin(d); noDemo(m);
      return checkPassword(m, f.old, 400, '目前的密碼不正確').then(function () { newPassword(f.password); m.salt = newSalt(); return hash(f.password, m.salt); }).then(function (h) { m.password = h; return { message: '密碼已更新' }; });
    },
    member_delete: function (d, f) {
      var m = needLogin(d); noDemo(m);
      return checkPassword(m, f.password, 400, '密碼不正確').then(function () {
        if (d.orders.some(function (o) { return o.mid === m.mid && (o.status === '待出貨' || o.status === '已出貨'); })) fail(400, '還有訂單未完成，完成或取消後才能刪除帳號');
        removeCart(d, m.mid, null); d.reviews = d.reviews.filter(function (r) { return r.mid !== m.mid; });
        by(d.guestbook, 'mid', m.mid).forEach(function (g) { g.nickname = '已刪除的會員'; g.mid = null; });
        by(d.orders, 'mid', m.mid).forEach(function (o) { $.extend(o, { receiver: '已刪除', tel: '', addr: '', note: null }); });
        $.extend(m, { username: 'deleted_' + m.mid, password: null, salt: null, name: '已刪除的會員', tel: null, addr: null, email: '', gender: null, birth: null });
        d.login = null; return { message: '帳號與個人資料已刪除' };
      });
    },
    cart_save: function (d, f) {
      var m = needLogin(d), pid = whole(f.pid, '商品編號', 1, 2147483647), qty = whole(f.qty, '數量', 0, 99), add = f.mode === 'add';
      if (!add && !qty) removeCart(d, m.mid, pid);
      else {
        if (!qty) fail(400, '數量至少為 1');
        var p = by(onSale(d), 'pid', pid)[0], had = by(cartOf(d, m.mid), 'pid', pid)[0], want = add && had ? had.qty + qty : qty;
        if (!p) fail(404, '這項商品已經下架');
        if (!p.stock) fail(409, '「' + p.name + '」目前已售完');
        if (want > p.stock) fail(409, '「' + p.name + '」庫存只剩 ' + p.stock + ' 件' + (had ? '，購物車已有 ' + had.qty + ' 件' : ''));
        if (had) had.qty = want; else d.cart.push({ mid: m.mid, pid: pid, qty: want });
      }
      return { message: add ? '已加入購物車' : '購物車已更新', cartCount: cartCount(d, m.mid) };
    },
    checkout: function (d, f) {
      var m = needLogin(d), o = { oid: nextId(d.orders, 'oid'), mid: m.mid, receiver: text(f.receiver, '收件人', 50, true), tel: tel(f.tel, true), addr: text(f.addr, '收件地址', 200, true), note: text(f.note, '備註', 200), payMethod: f.pay, status: '待出貨', created_at: now() };
      if (['貨到付款', 'ATM 轉帳', '超商取貨付款'].indexOf(f.pay) < 0) fail(400, '請選擇付款方式');
      var q = quote(d, m.mid);
      if (!q.items.length) fail(400, '購物車是空的');
      if (f.total != null && String(f.total) !== String(q.total)) fail(409, '商品價格或優惠已變動，請確認新的金額後再送出');
      q.items.forEach(function (i) { var p = by(d.products, 'pid', i.pid)[0]; if (p.status !== 1 || p.stock < i.qty) fail(409, '「' + i.name + '」庫存不足或已下架，請回購物車調整數量'); p.stock -= i.qty; });
      $.extend(o, pick(q, 'subtotal,tierDiscount,firstDiscount,shipping,total')); o.items = q.items.map(function (i) { return pick(i, 'pid,name,image,price,qty'); });
      d.orders.push(o); removeCart(d, m.mid, null);
      return { oid: o.oid, total: o.total, message: '訂單已成立' };
    },
    order_cancel: function (d, f) {
      var m = needLogin(d), o = by(by(d.orders, 'mid', m.mid), 'oid', whole(f.oid, '訂單編號', 1, 2147483647))[0];
      if (!o || o.status !== '待出貨') fail(409, '這筆訂單已經出貨或取消，無法再取消');
      o.status = '已取消'; restock(d, o); return { message: '訂單已取消' };
    },
    review_save: function (d, f) {
      var m = needLogin(d), pid = whole(f.pid, '商品編號', 1, 2147483647), v = { rating: whole(f.rating, '評分', 1, 5), content: text(f.content, '評論內容', 500, true), created_at: now() };
      if (!bought(d, m.mid, pid)) fail(403, '購買過這項商品的會員才能評論');
      var mine = by(by(d.reviews, 'pid', pid), 'mid', m.mid)[0];
      if (mine) $.extend(mine, v); else d.reviews.push($.extend({ rid: nextId(d.reviews, 'rid'), pid: pid, mid: m.mid }, v));
      return { message: '評論已送出，謝謝你的分享' };
    },
    review_delete: function (d, f) {
      var m = needLogin(d), rid = whole(f.rid, '評論編號', 1, 2147483647), r = by(d.reviews, 'rid', rid)[0];
      if (!r || r.mid !== m.mid) fail(404, '找不到這則評論');
      d.reviews.splice(d.reviews.indexOf(r), 1); return { message: '評論已刪除' };
    },
    guestbook_add: function (d, f) {
      d.guestbook.push({ gid: nextId(d.guestbook, 'gid'), mid: d.login, nickname: text(f.nickname, '暱稱', 30, true), content: text(f.content, '留言內容', 500, true), reply: null, created_at: now() });
      return { message: '留言已發表' };
    },
    'admin/product_save': function (d, f) {
      needAdmin(d);
      var v = { cid: whole(f.cid, '類別', 1, 2147483647), name: text(f.name, '商品名稱', 100, true), subtitle: text(f.subtitle, '一句話介紹', 150), spec: text(f.spec, '規格', 50), price: whole(f.price, '售價', 1, 1000000), stock: whole(f.stock, '庫存', 0, 100000), description: text(f.description, '商品說明', 2000), brew: text(f.brew, '使用建議', 200), image: text(f.image, '圖片', 100) || null, featured: f.featured === '1' ? 1 : 0, status: f.status === '0' ? 0 : 1 };
      if (!by(d.categories, 'cid', v.cid).length) fail(400, '請選擇商品類別');
      [['origin', '產地', 50], ['variety', '品種', 80], ['process', '處理法', 50], ['flavor', '風味類型', 20], ['notes', '風味描述', 150]].forEach(function (t) { v[t[0]] = text(f[t[0]], t[1], t[2]) || null; });
      [['altitude', '海拔', 4000], ['roast', '烘焙度', 5], ['acid', '酸', 5], ['sweet', '甜', 5], ['bitter', '苦', 5], ['body', '醇厚', 5], ['aroma', '香氣', 5]].forEach(function (n) { v[n[0]] = $.trim(f[n[0]] || '') ? whole(f[n[0]], n[1], 1, n[2]) : null; });
      if (!$.trim(f.pid || '')) { v.pid = nextId(d.products, 'pid'); v.image2 = null; v.created_at = now(); d.products.push(v); return { pid: v.pid, message: '商品已新增' }; }
      var p = by(d.products, 'pid', whole(f.pid, '商品編號', 1, 2147483647))[0];
      if (!p || p.status === 2) fail(404, '找不到這項商品');
      $.extend(p, v); return { pid: p.pid, message: '商品已更新' };
    },
    'admin/product_delete': function (d, f) {
      needAdmin(d); var p = by(d.products, 'pid', whole(f.pid, '商品編號', 1, 2147483647))[0];
      if (!p || p.status === 2) fail(404, '找不到這項商品');
      p.status = 2; removeCart(d, null, p.pid); return { message: '商品已刪除' };
    },
    'admin/image_upload': function (d, f) {
      needAdmin(d); if (!/^data:image\/jpeg;base64,/.test(f.data || '')) fail(400, '只接受圖片檔');
      var file = 'upload-' + Date.now() + '.jpg'; d.images[file] = f.data; return { file: file, message: '圖片已加入（只存在這台瀏覽器）' };
    },
    'admin/order_status': function (d, f) {
      needAdmin(d); var o = by(d.orders, 'oid', whole(f.oid, '訂單編號', 1, 2147483647))[0];
      if (['待出貨', '已出貨', '已完成', '已取消'].indexOf(f.status) < 0) fail(400, '訂單狀態不正確');
      if (!o || o.status === '已取消') fail(409, '已取消的訂單不能再修改');
      o.status = f.status; if (f.status === '已取消') restock(d, o); return { message: '訂單 ' + o.oid + ' 已改為' + f.status };
    },
    'admin/guestbook_save': function (d, f) {
      needAdmin(d); var g = by(d.guestbook, 'gid', whole(f.gid, '留言編號', 1, 2147483647))[0];
      if (g && f.mode === 'delete') d.guestbook.splice(d.guestbook.indexOf(g), 1); else if (g) g.reply = text(f.reply, '回覆內容', 500) || null;
      return { message: '留言已更新' };
    },
    'admin/team_save': function (d, f) {
      needAdmin(d); var t = by(d.team, 'tid', whole(f.tid, '編號', 1, 2147483647))[0];
      if (t) $.extend(t, { name: text(f.name, '姓名', 50, true), studentId: text(f.studentId, '學號', 20), role: text(f.role, '負責工作', 200), contribution: text(f.contribution, '貢獻度', 10), intro: text(f.intro, '自我介紹', 2000), reflection: text(f.reflection, '心得', 4000) });
      return { message: '已儲存在這台瀏覽器' };
    }
  };

  // 表單可能以 serialize() 字串或物件傳入，統一轉成物件
  function fields(data) {
    if (typeof data !== 'string') return data || {};
    var r = {}; new URLSearchParams(data).forEach(function (v, k) { r[k] = v; }); return r;
  }
  function call(table, name, data, save) {
    var done = $.Deferred(), d;
    $.ready.then(function () {
      Promise.resolve().then(function () { d = read(); return (table[name] || function () { fail(404, '靜態版沒有這項功能'); })(d, fields(data)); })
        .then(function (r) { if (save) write(d); done.resolve($.extend({ ok: true }, r)); })
        .catch(function (e) { if (!e.status) console.error(e); done.reject({ ok: false, status: e.status || 500, message: e.status ? e.message : '系統發生錯誤，請稍後再試' }); });
    });
    return done.promise();
  }

  // ---- 靜態版才有的畫面：示範帳號按鈕、頁尾說明、後台上傳圖片的預覽 ----
  $(function () {
    var original = window.pic;
    window.pic = function (file) { return /^upload-/.test(file || '') && read().images[file] || original(file); };
    $('#login').append('<div style="margin-top:20px;padding-top:18px;border-top:1px solid var(--line)"><p class="small muted">靜態展示版提供免密碼的示範帳號：</p><div class="row"><button type="button" class="btn line sm" data-demo="member">示範會員</button><button type="button" class="btn line sm" data-demo="admin">示範店長（後台）</button></div></div>');
    $('#login').on('click', '[data-demo]', function () { Api.post('login', { demo: $(this).data('demo') }).then(afterLogin, oops); });
    $('#site-footer .wrap').append('<p class="small">這是 GitHub 靜態展示版：資料為示範內容，會員、訂單、評論與訪客人數只存在這台瀏覽器，不會傳到伺服器。<button type="button" class="link small" style="color:inherit" id="demo-reset">還原示範資料</button></p>');
    $('#demo-reset').on('click', function () { ask('還原示範資料', '這台瀏覽器上註冊的會員、訂單、評論與留言都會清除。', '還原').then(function () { memory = null; try { localStorage.removeItem(KEY); } catch (e) { /* 無資料可清除 */ } location.href = ROOT + 'index.html'; }); });
  });

  return {
    get: function (name, data) { return call(GET, name, data, false); },
    post: function (name, data) { return call(POST, name, data, true); }
  };
})();
