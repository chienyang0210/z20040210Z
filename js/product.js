/* 單一商品頁：圖片、規格、風味、評論與評分 */
var pid = param('pid'), current;
function load() {
  return Api.get('product', { pid: pid }).then(function (r) { current = r; render(r); }, function (e) { $('#product').html('<div class="empty"><h2>' + esc(e.message) + '</h2><a class="btn" href="products.html">回商品列表</a></div>'); $('#reviews, #related').remove(); });
}
function render(r) {
  var p = r.product, pics = [p.image, p.image2].filter(Boolean), spec = [['規格', p.spec], ['產地', p.origin], ['海拔', p.altitude && p.altitude + ' 公尺'], ['品種', p.variety], ['處理法', p.process], ['烘焙度', p.roast && roast(p.roast), 1], ['風味', p.notes], [p.roast ? '沖煮建議' : '使用建議', p.brew]];
  document.title = p.name + '｜島嶼豆行';
  $('#product').html('<div class="detail"><div class="gallery"><img id="main" src="' + pic(pics[0]) + '" alt="' + esc(p.name) + '">' + (pics.length > 1 ? '<div class="thumbs">' + pics.map(function (x, i) { return '<button class="' + (i ? '' : 'on') + '" data-src="' + pic(x) + '" aria-label="第 ' + (i + 1) + ' 張圖片"><img src="' + pic(x) + '" alt=""></button>'; }).join('') + '</div>' : '') + '</div><div>' +
    '<p class="crumb"><a href="products.html">全部商品</a> / <a href="products.html?cat=' + esc(p.cat) + '">' + esc(p.catName) + '</a></p><h1>' + esc(p.name) + '</h1><p class="muted">' + esc(p.subtitle) + '</p>' +
    (p.rating ? '<p><a href="#reviews" style="text-decoration:none">' + stars(p.rating) + ' ' + p.rating + '（' + r.reviews.length + ' 則評論）</a></p>' : '') + '<p class="price">' + money(p.price) + '</p>' +
    '<p id="stock" class="' + (p.stock <= 5 ? 'low' : 'muted') + '">' + (p.stock ? '庫存 ' + p.stock + ' 件' : '已售完，補貨中') + '</p>' +
    (p.stock ? '<div class="buy"><span class="qty"><button data-d="-1" aria-label="減少">−</button><input id="qty" type="number" min="1" max="' + Math.min(99, p.stock) + '" value="1" aria-label="數量"><button data-d="1" aria-label="增加">＋</button></span><button class="btn line" id="add">加入購物車</button><button class="btn" id="buy">立即訂購</button></div>' : '') +
    '<p style="white-space:pre-line">' + esc(p.description) + '</p>' +
    (p.acid ? '<div class="taste">' + [['酸', p.acid], ['甜', p.sweet], ['苦', p.bitter], ['醇厚', p.body], ['香氣', p.aroma]].map(function (t) { return '<div>' + t[0] + '<span role="img" aria-label="' + t[1] + ' / 5"><i style="width:' + t[1] * 20 + '%"></i></span></div>'; }).join('') + '</div>' : '') +
    '<dl class="spec">' + spec.filter(function (s) { return s[1]; }).map(function (s) { return '<dt>' + s[0] + '</dt><dd>' + (s[2] ? s[1] : esc(s[1])) + '</dd>'; }).join('') + '</dl></div></div>');
  renderReviews(r);
  $('#related .grid').html(r.related.map(productCard).join(''));
  if (getCookie('consent') === 'all') setCookie('recent', [String(p.pid)].concat(getCookie('recent').split(',').filter(function (x) { return x && x !== String(p.pid); })).slice(0, 8).join(','), 30);
}
function renderReviews(r) {
  var n = r.reviews.length, mine = r.reviews.filter(function (x) { return x.mine; })[0], form;
  if (!r.loggedIn) form = '<p><a href="#" id="rlogin">登入</a>後，買過這項商品的會員可以留下評論。</p>';
  else if (!r.canReview) form = '<p class="muted">買過這項商品後，就能在這裡留下評論與評分。</p>';
  else form = '<form id="rform" class="panel" style="margin-bottom:12px"><h3>' + (mine ? '修改你的評論' : '寫下你的評論') + '</h3><fieldset class="rate" aria-label="評分">' + [5, 4, 3, 2, 1].map(function (i) { return '<input type="radio" name="rating" id="r' + i + '" value="' + i + '"' + (mine && mine.rating === i ? ' checked' : '') + '><label for="r' + i + '" title="' + i + ' 顆星" aria-label="' + i + ' 顆星">★</label>'; }).join('') + '</fieldset><textarea name="content" maxlength="500" aria-label="評論內容" placeholder="風味如何？怎麼沖的？">' + esc(mine ? mine.content : '') + '</textarea><p class="error" role="alert"></p><button class="btn">' + (mine ? '更新評論' : '送出評論') + '</button></form>';
  var bars = [5, 4, 3, 2, 1].map(function (s) { var c = r.reviews.filter(function (x) { return x.rating === s; }).length; return '<div>' + s + ' 星<span><i style="width:' + (n ? c / n * 100 : 0) + '%"></i></span>' + c + '</div>'; }).join('');
  $('#reviews .reviews').html('<div><div class="score">' + (r.product.rating || '–') + '</div><p>' + stars(r.product.rating) + ' ' + n + ' 則評論</p><div class="bars">' + bars + '</div></div><div>' + form + (n ? r.reviews.map(function (x) { return '<div class="review">' + stars(x.rating) + ' <b>' + esc(x.name) + '</b> <span class="muted small">' + x.date + '</span>' + (x.mine ? ' <button class="link small rdel" data-rid="' + x.rid + '">刪除</button>' : '') + '<p>' + esc(x.content) + '</p></div>'; }).join('') : '<p class="muted">還沒有評論。</p>') + '</div>');
}
$('#product').on('click', '.thumbs button', function () { $('.thumbs button').removeClass('on'); $(this).addClass('on'); $('#main').attr('src', $(this).data('src')); })
  .on('click', '#add', function () { addToCart(pid, $('#qty').val(), $('#main')); })
  .on('click', '#buy', function () { addToCart(pid, $('#qty').val()).then(function () { location.href = 'cart.html'; }); });
$('#reviews').on('submit', '#rform', function (e) {
  e.preventDefault(); var $f = $(this);
  if (!$f.find('[name=rating]:checked').length) { $f.find('.error').text('請點選星星評分'); return; }
  Api.post('review_save', $f.serialize() + '&pid=' + encodeURIComponent(pid)).then(function (r) { toast(r.message); load(); }, function (er) { $f.find('.error').text(er.message); });
}).on('click', '.rdel', function () { var rid = $(this).data('rid'); ask('刪除評論', '刪除後無法復原。', '刪除評論').then(function () { Api.post('review_delete', { rid: rid }).then(function (r) { toast(r.message); load(); }, oops); }); })
  .on('click', '#rlogin', function (e) { e.preventDefault(); toLogin(); });
load();
