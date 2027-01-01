/* 會員中心：基本資料、歷史訂單、評論紀錄、帳號安全 */
function load() {
  return Api.get('member').then(function (r) {
    var m = r.member, t = r.tier;
    $('#tier').html('<div><h2>' + esc(m.name) + '，' + t.name + '</h2><span>' + (t.percent ? '全站 ' + zhe(t.percent) : '累積消費滿 NT$3,000 升級享 95 折') + '，' + m.joined + ' 加入</span></div><div class="prog"><div class="bar"><i style="width:' + (t.next ? Math.min(100, t.spent / t.next * 100) : 100) + '%"></i></div><span class="small">累積消費 ' + money(t.spent) + (t.next ? '，再 ' + money(t.next - t.spent) + ' 升級' : '，已是最高等級') + '</span></div>');
    $('#username').text(m.username);
    ['name', 'tel', 'addr', 'email', 'birth', 'gender'].forEach(function (k) { $('#profile [name=' + k + ']').val(m[k] || (k === 'gender' ? '不透露' : '')); });
    $('#tab-orders').html(r.orders.length ? r.orders.map(function (o, i) { return '<details class="order"' + (i ? '' : ' open') + '><summary><b>訂單 ' + o.oid + '</b><span class="muted">' + o.date + '</span>' + statusTag(o.status) + '<b class="num">' + money(o.total) + '</b></summary><div class="body">' + orderBody(o) + (o.status === '待出貨' ? '<button class="btn line sm cancel" data-oid="' + o.oid + '">取消訂單</button>' : '') + '</div></details>'; }).join('') : '<div class="empty"><h2>還沒有訂單</h2><a class="btn" href="products.html">去逛商品</a></div>');
    $('#tab-reviews').html(r.reviews.length ? r.reviews.map(function (x) { return '<div class="review row" style="flex-wrap:nowrap;align-items:flex-start"><img src="' + pic(x.image) + '" alt="" style="width:72px;border-radius:8px"><div>' + (x.status === 1 ? '<a href="product.html?pid=' + x.pid + '#reviews"><b>' + esc(x.name) + '</b></a>' : '<b>' + esc(x.name) + '</b>（已下架）') + '<br>' + stars(x.rating) + ' <span class="muted small">' + x.date + '</span><p>' + esc(x.content) + '</p></div></div>'; }).join('') : '<div class="empty"><h2>還沒有評論</h2><p>收到商品後，到商品頁分享你的喝法。</p></div>');
    $('#member').prop('hidden', false);
  }, function (e) { if (e.status === 401) toLogin(); else oops(e); });
}
function send(form, api, done) {
  $(form).on('submit', function (e) { e.preventDefault(); var $e = $(form).find('.error').text(''); Api.post(api, $(form).serialize()).then(function (r) { toast(r.message); done(r); }, function (er) { $e.text(er.message); }); });
}
send('#profile', 'member_update', function () { load(); $('.who').first().text($('#profile [name=name]').val()); });
send('#pw', 'password_change', function () { $('#pw')[0].reset(); });
$('#del').on('submit', function (e) {
  e.preventDefault(); var $f = $(this);
  ask('刪除帳號', '會員資料、購物車與評論都會清除，無法復原。', '刪除帳號').then(function () { Api.post('member_delete', $f.serialize()).then(function () { location.href = ROOT + 'index.html'; }, function (er) { $f.find('.error').text(er.message); }); });
});
$('#tab-orders').on('click', '.cancel', function () { var oid = $(this).data('oid'); ask('取消訂單 ' + oid, '取消後商品會回到庫存，這筆訂單無法恢復。', '取消訂單').then(function () { Api.post('order_cancel', { oid: oid }).then(function (r) { toast(r.message); load(); }, function (e) { oops(e); load(); }); }); });
tabs('profile'); load();
