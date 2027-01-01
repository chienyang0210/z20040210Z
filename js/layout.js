/* 每一頁共用：頁首選單、頁尾、訪客計數器、Cookie 告知、提示訊息、商品卡。由 AI（Claude）協助撰寫 */
var ROASTS = ['', '淺焙', '淺中焙', '中焙', '中深焙', '深焙'];
var ROAST_COLORS = ['', '#b98250', '#94602f', '#6f4122', '#4c2a18', '#2e1a12'];

// 所有來自資料庫或使用者的文字，放進 HTML 前都要先經過 esc（防止惡意程式碼被執行）
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function money(n) { return 'NT$' + Number(n).toLocaleString('en-US'); }
function zhe(percentOff) { return String(100 - percentOff).replace(/0$/, '') + ' 折'; }
function param(name) { return new URLSearchParams(location.search).get(name) || ''; }
function page(file) { return file === 'index.html' ? ROOT + 'index.html' : (ROOT ? '' : 'html/') + file; }
function pic(file) { return ROOT + 'images/products/' + encodeURIComponent(file || 'none.jpg'); }
function stars(n) { n = Math.round(n || 0); return '<span class="stars" role="img" aria-label="' + n + ' 顆星">' + '★★★★★'.slice(0, n) + '<i>' + '★★★★★'.slice(n) + '</i></span>'; }
function roast(n) {
  if (!n) return '';
  var h = '<span class="roast" style="--c:' + ROAST_COLORS[n] + '" title="' + ROASTS[n] + '">';
  for (var i = 1; i <= 5; i++) h += '<i class="' + (i <= n ? 'f' : '') + '"></i>';
  return h + '</span> ' + ROASTS[n];
}
var toastTimer;
function toast(msg, bad) {
  var t = $('#toast').text(msg).toggleClass('bad', !!bad).addClass('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { t.removeClass('show'); }, 3200);
}
function oops(e) { toast(e.message, true); }
function ask(title, text, yes) {
  var d = $.Deferred();
  var $d = $('<dialog><h3></h3><p style="margin-top:10px"></p><div class="row end"><button class="btn line sm" value="no">返回</button><button class="btn sm" value="yes"></button></div></dialog>');
  $d.find('h3').text(title); $d.find('p').text(text); $d.find('[value=yes]').text(yes);
  $d.on('click', 'button', function () { $d[0].close(this.value); });
  $d.on('close', function () { if ($d[0].returnValue === 'yes') d.resolve(); $d.remove(); });
  $('body').append($d); $d[0].showModal();
  return d.promise();
}
function toLogin() { location.href = page('login.html') + '?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); }

function productCard(p) {
  var url = page('product.html') + '?pid=' + p.pid, sold = p.stock < 1;
  return '<article class="card"><a class="pic" href="' + url + '"><img loading="lazy" src="' + pic(p.image) + '" alt="' + esc(p.name) + '"></a>' +
    (sold ? '<span class="tag">已售完</span>' : p.stock <= 5 ? '<span class="tag">只剩 ' + p.stock + ' 件</span>' : '') +
    '<h3><a href="' + url + '">' + esc(p.name) + '</a></h3><p class="meta">' + esc(p.notes || p.subtitle) + '<br>' +
    (p.roast ? roast(p.roast) : esc(p.spec)) + (p.reviews ? '<br>' + stars(p.rating) + ' ' + p.rating + '（' + p.reviews + '）' : '') + '</p>' +
    '<div class="foot"><span class="price">' + money(p.price) + '</span><button class="btn line sm add" data-pid="' + p.pid + '"' + (sold ? ' disabled' : '') + '>' + (sold ? '補貨中' : '加入購物車') + '</button></div></article>';
}

// 加入購物車：未登入時先記住商品，登入後自動加入
function addToCart(pid, qty, $img) {
  return Api.post('cart_save', { mode: 'add', pid: pid, qty: qty }).then(function (r) {
    toast(r.message); flyToCart($img); setCart(r.cartCount); return r;
  }, function (e) {
    if (e.status === 401) { sessionStorage.setItem('pendingAdd', JSON.stringify({ pid: pid, qty: qty })); toLogin(); }
    else oops(e);
    return $.Deferred().reject(e);
  });
}
function setCart(n) { $('.badge').text(n).prop('hidden', !n).removeClass('bump'); if (n) setTimeout(function () { $('.badge').addClass('bump'); }, 20); }
function flyToCart($img) {
  if (!$img || !$img.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var a = $img[0].getBoundingClientRect(), b = $('.cart-link')[0].getBoundingClientRect();
  var $f = $('<img class="fly" alt="">').attr('src', $img[0].src).css({ left: a.left, top: a.top, width: a.width, height: a.height }).appendTo('body');
  setTimeout(function () { $f.css({ left: b.left + 8, top: b.top + 8, width: 20, height: 20, opacity: .3 }); }, 30);
  setTimeout(function () { $f.remove(); }, 760);
}

// Cookie：只有使用者同意「全部」時，才記錄最近看過的商品
function getCookie(name) { var m = document.cookie.match('(?:^|; )' + name + '=([^;]*)'); return m ? decodeURIComponent(m[1]) : ''; }
function setCookie(name, value, days) { document.cookie = name + '=' + encodeURIComponent(value) + '; path=/; max-age=' + days * 86400 + '; SameSite=Lax'; }
function cookieBanner() {
  if (getCookie('consent')) return;
  $('body').append('<section class="cookie" aria-label="Cookie 使用告知"><b>這個網站使用 Cookie</b><p>登入、購物車與訪客計數需要必要 Cookie。你也可以同意我們記住最近看過的商品。詳情請看<a href="' + page('privacy.html') + '">隱私權政策</a>。</p><div class="row"><button class="btn sm" data-c="all">全部同意</button><button class="btn line sm" data-c="necessary">只用必要的</button></div></section>');
  $('.cookie button').on('click', function () {
    setCookie('consent', $(this).data('c'), 180);
    if ($(this).data('c') !== 'all') setCookie('recent', '', 0);
    $('.cookie').remove();
  });
}

var ICON = {
  logo: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="23" fill="#e2a33a"/><path d="M2 31L14 18l6 6 9-12 17 20A23 23 0 0 1 2 31z" fill="#a3282a"/><path d="M4 36c8-6 13 1 20-3s13-3 21 1A23 23 0 0 1 4 36z" fill="#fbf1e0"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>',
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2.5l2.3 11h10L20.500 7.500H6.500"/><circle cx="9" cy="19.500" r="1.300"/><circle cx="17" cy="19.500" r="1.300"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/></svg>'
};
function searchForm() { return '<form class="head-search" role="search" action="' + page('products.html') + '"><input type="text" name="q" maxlength="50" placeholder="搜尋商品、產地" aria-label="搜尋商品"><button class="icon-btn" aria-label="搜尋">' + ICON.search + '</button></form>'; }

$('#site-header').addClass('site-header').html('<div class="wrap"><button class="icon-btn menu-btn" aria-label="開啟選單" aria-expanded="false">' + ICON.menu + '</button>' +
  '<a class="brand" href="' + page('index.html') + '">' + ICON.logo + '島嶼豆行</a><nav class="nav" aria-label="主選單">' +
  '<div><a data-nav="products.html" href="' + page('products.html') + '">商品 ▾</a><div class="sub"><div id="menu-cats"><b>類別</b></div><div id="menu-origins"><b>產地</b></div></div></div>' +
  '<div><a data-nav="board.html" href="' + page('board.html') + '">留言板</a></div><div><a data-nav="about.html" href="' + page('about.html') + '">組員介紹</a></div><div id="nav-admin" hidden><a data-nav="admin.html" href="' + page('admin.html') + '">後台管理</a></div></nav>' +
  searchForm() + '<div class="head-tools"><span id="who"></span><a class="icon-btn cart-link" href="' + page('cart.html') + '" aria-label="購物車">' + ICON.cart + '<span class="badge" hidden></span></a></div></div>');
$('[data-nav="' + location.pathname.split('/').pop() + '"]').addClass('on').attr('aria-current', 'page');

$('#site-footer').addClass('site-footer').html('<div class="wrap"><div class="cols"><div><b>島嶼豆行</b>把台灣山裡的咖啡，帶到你的杯子裡。</div><div><b>購物</b><a href="' + page('products.html') + '">全部商品</a><a href="' + page('cart.html') + '">購物車</a><a href="' + page('member.html') + '">會員中心</a></div>' +
  '<div><b>認識我們</b><a href="' + page('about.html') + '">組員介紹與心得</a><a href="' + page('board.html') + '">留言板</a><a href="' + page('privacy.html') + '">隱私權政策</a></div><div><b>訪客人數</b><div class="counter" id="counter"></div><span class="small" id="today"></span></div></div>' +
  '<p class="note">本站為課程期末專題，商品、價格與評論皆為示範內容，不會實際收款或出貨。網站程式與插圖由 AI（Claude）協助製作。</p></div>');
$('body').append('<div id="toast" class="toast" role="status" aria-live="polite"></div>');

$('.menu-btn').on('click', function () { var open = $('.nav').toggleClass('open').hasClass('open'); $(this).attr('aria-expanded', open); });
$(document).on('click', '.add', function () { addToCart($(this).data('pid'), 1, $(this).closest('.card').find('img')).always(function () {}); });
$(document).on('click', '.qty button', function () { var $i = $(this).siblings('input'); $i.val(Math.max(1, Math.min(+$i.attr('max') || 99, (+$i.val() || 1) + (+$(this).data('d'))))).trigger('change'); });

// me：目前登入者，各頁可用 me.then(...) 取得
var me = Api.get('me').then(function (r) {
  setCart(r.cartCount);
  if (r.member) {
    $('#who').html('<a class="who" href="' + page('member.html') + '"></a><button class="link small" style="color:inherit" id="logout">登出</button>').find('a').text(r.member.name);
    $('#nav-admin').prop('hidden', r.member.role !== 1);
  } else $('#who').html('<a class="who" href="' + page('login.html') + '">登入</a><a class="who reg" href="' + page('register.html') + '">註冊</a>');
  return r;
});
me.fail(oops);
$(document).on('click', '#logout', function () { Api.post('logout').then(function () { location.href = page('index.html'); }, oops); });
var menuData = Api.get('categories').then(function (r) {
  $('#menu-cats').append(r.categories.map(function (c) { return '<a href="' + page('products.html') + '?cat=' + encodeURIComponent(c.code) + '">' + esc(c.name) + '</a>'; }).join(''));
  $('#menu-origins').append(r.origins.map(function (o) { return '<a href="' + page('products.html') + '?origin=' + encodeURIComponent(o.name) + '">' + esc(o.name) + '</a>'; }).join(''));
  return r;
});
me.always(function () {
  Api.get('visit').then(function (r) {
    $('#counter').html(('00000' + r.total).slice(-Math.max(6, String(r.total).length)).split('').map(function (d) { return '<i>' + d + '</i>'; }).join('')).attr('aria-label', '累計 ' + r.total + ' 人');
    $('#today').text('今日 ' + r.today + ' 人');
  });
});
cookieBanner();
