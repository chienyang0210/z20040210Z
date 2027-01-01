/* 購物車與結帳（cart.html、checkout.html 共用金額明細） */
function summary(r, button) {
  return '<h2>金額明細</h2><dl><dt>商品小計</dt><dd>' + money(r.subtotal) + '</dd>' + (r.tierDiscount ? '<dt class="off">' + esc(r.tier.name) + ' ' + zhe(r.tier.percent) + '</dt><dd class="off">−' + money(r.tierDiscount) + '</dd>' : '') +
    (r.firstDiscount ? '<dt class="off">首購折抵</dt><dd class="off">−' + money(r.firstDiscount) + '</dd>' : '') + '<dt>運費</dt><dd>' + (r.shipping ? money(r.shipping) : '免運') + '</dd><dt class="total">應付金額</dt><dd class="total" id="total">' + money(r.total) + '</dd></dl>' +
    (r.shipping ? '<p class="small muted">再買 ' + money(1000 - r.subtotal) + ' 就免運費。</p>' : '') + (r.isFirst && r.subtotal < 500 ? '<p class="small muted">首購滿 NT$500 折 NT$100。</p>' : '') + button;
}
function needLogin(e) { if (e.status === 401) toLogin(); else oops(e); }
if ($('#cart').length) {
  var load = function () {
    Api.get('cart').then(function (r) {
      setCart(r.count);
      if (!r.items.length) { $('#cart').removeClass('split').html('<div class="empty"><h2>購物車還是空的</h2><p>從一包濾掛開始，也很好。</p><a class="btn" href="products.html">去逛商品</a></div>'); return; }
      var bad = r.items.some(function (i) { return i.status !== 1 || i.stock < i.qty; });
      $('#cart').html('<div>' + r.items.map(function (i) {
        var warn = i.status !== 1 ? '已下架，請移除' : i.stock < i.qty ? '庫存只剩 ' + i.stock + ' 件' : '';
        return '<div class="cart-row" data-pid="' + i.pid + '"><img src="' + pic(i.image) + '" alt=""><div><a href="product.html?pid=' + i.pid + '">' + esc(i.name) + '</a><div class="small muted">' + esc(i.spec) + '，單價 ' + money(i.price) + '</div>' + (warn ? '<div class="low small">' + warn + '</div>' : '') + '</div><span class="qty"><button data-d="-1" aria-label="減少">−</button><input type="number" min="1" max="' + Math.min(99, Math.max(1, i.stock)) + '" value="' + i.qty + '" aria-label="數量"><button data-d="1" aria-label="增加">＋</button></span><span class="t num">' + money(i.price * i.qty) + '</span><button class="link small del">移除</button></div>';
      }).join('') + '<p style="margin-top:18px"><a href="products.html">繼續選購</a></p></div><aside class="panel sum">' + summary(r, bad ? '<p class="error">請先調整標示的商品</p>' : '<a class="btn" href="checkout.html">前往結帳</a>') + '</aside>');
    }, needLogin);
  };
  var save = function (pid, qty) { Api.post('cart_save', { mode: 'set', pid: pid, qty: qty }).then(load, function (e) { oops(e); load(); }); };
  $('#cart').on('change', '.qty input', function () { save($(this).closest('.cart-row').data('pid'), Math.max(1, parseInt(this.value, 10) || 1)); })
    .on('click', '.del', function () { save($(this).closest('.cart-row').data('pid'), 0); });
  load();
}
if ($('#checkout').length) {
  var quoted;
  var refresh = function (fill) {
    return Api.get('cart').then(function (r) {
      if (!r.items.length) { location.href = 'cart.html'; return; }
      quoted = r;
      if (fill) { $('[name=receiver]').val(r.member.name); $('[name=tel]').val(r.member.tel); $('[name=addr]').val(r.member.addr); }
      $('#sum').html('<ul style="list-style:none;padding:0;margin:0 0 18px">' + r.items.map(function (i) { return '<li class="row" style="flex-wrap:nowrap;margin-bottom:8px"><img src="' + pic(i.image) + '" alt="" style="width:48px;border-radius:6px"><span>' + esc(i.name) + ' × ' + i.qty + '</span><span class="num" style="margin-left:auto">' + money(i.price * i.qty) + '</span></li>'; }).join('') + '</ul>' + summary(r, '<button class="btn" form="cform" id="submit">送出訂單</button>'));
      $('#checkout').prop('hidden', false);
    }, needLogin);
  };
  refresh(true);
  $('#cform').on('submit', function (e) {
    e.preventDefault(); $('#submit').prop('disabled', true).text('處理中…'); $('.error').text('');
    Api.post('checkout', $(this).serialize() + '&total=' + quoted.total).then(function (r) {
      setCart(0);
      $('#checkout').removeClass('split').html('<div class="empty"><h2>訂單成立，謝謝你</h2><p>訂單編號 <b id="oid">' + r.oid + '</b>，應付金額 <b>' + money(r.total) + '</b>。<br>可以在會員中心查看訂單狀態。</p><div class="row" style="justify-content:center"><a class="btn" href="member.html?tab=orders">查看訂單</a><a class="btn line" href="products.html">繼續選購</a></div></div>');
      scrollTo(0, 0);
    }, function (er) { refresh(false).always(function () { $('.error').text(er.message); }); });
  });
}
