/* 訂單明細的共用顯示（會員中心與後台） */
function orderBody(o) {
  return '<ul>' + o.items.map(function (i) { return '<li><img src="' + pic(i.image) + '" alt=""><span>' + esc(i.name) + ' × ' + i.qty + '</span><span class="num">' + money(i.price * i.qty) + '</span></li>'; }).join('') + '</ul>' +
    '<p class="small muted" style="margin:10px 0">小計 ' + money(o.subtotal) + (o.tierDiscount ? '，會員折扣 −' + money(o.tierDiscount) : '') + (o.firstDiscount ? '，首購折抵 −' + money(o.firstDiscount) : '') + '，運費 ' + money(o.shipping) + '<br>' +
    esc(o.payMethod) + '，寄給 ' + esc(o.receiver) + ' ' + esc(o.tel) + '，' + esc(o.addr) + (o.note ? '<br>備註：' + esc(o.note) : '') + '</p>';
}
function statusTag(s) { return '<span class="status s' + esc(s) + '">' + esc(s) + '</span>'; }
function tabs(def) {
  var open = function (t) { if (!$('[data-tab="' + t + '"]').length) t = def; $('.tabs button').removeClass('on').attr('aria-selected', false); $('[data-tab="' + t + '"]').addClass('on').attr('aria-selected', true); $('.tab').prop('hidden', true); $('#tab-' + t).prop('hidden', false); };
  $('.tabs').on('click', 'button', function () { open($(this).data('tab')); history.replaceState(null, '', '?tab=' + $(this).data('tab')); });
  open(param('tab') || def);
}
