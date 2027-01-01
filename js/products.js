/* 商品列表：類別、產地、烘焙度、風味篩選，關鍵字搜尋與排序 */
var KEYS = ['cat', 'origin', 'roast', 'flavor', 'sort', 'q'];
function group(title, name, options) {
  return '<fieldset><legend>' + title + '</legend>' + [['', '全部']].concat(options).map(function (o) {
    return '<label><input type="radio" name="' + name + '" value="' + esc(o[0]) + '"' + (param(name) === String(o[0]) ? ' checked' : '') + '>' + esc(o[1]) + '</label>';
  }).join('') + '</fieldset>';
}
var seq = 0;
function load(push) {
  var f = {};
  ['cat', 'origin', 'roast', 'flavor'].forEach(function (k) { f[k] = $('[name=' + k + ']:checked').val() || ''; });
  f.sort = $('#sort').val(); f.q = $.trim($('#q').val());
  KEYS.forEach(function (k) { if (!f[k]) delete f[k]; });
  if (push) history.replaceState(null, '', 'products.html' + ($.isEmptyObject(f) ? '' : '?' + $.param(f)));
  var mine = ++seq;
  Api.get('products', f).then(function (r) {
    if (mine !== seq) return;
    $('#count').text((f.q ? '「' + f.q + '」' : '') + '共 ' + r.products.length + ' 項商品');
    $('#list').toggleClass('grid', r.products.length > 0).html(r.products.length ? r.products.map(productCard).join('') : '<div class="empty"><h2>找不到符合的商品</h2><p>試試別的關鍵字，或清除篩選條件。</p><button class="btn line clear">清除條件</button></div>');
  }, function (e) { $('#list').html('<p class="empty">' + esc(e.message) + '</p>'); });
}
menuData.then(function (r) {
  $('#filters').html(group('類別', 'cat', r.categories.map(function (c) { return [c.code, c.name]; })) + group('產地', 'origin', r.origins.map(function (o) { return [o.name, o.name]; })) +
    group('烘焙度', 'roast', [1, 2, 3, 4, 5].map(function (n) { return [n, ROASTS[n]]; })) + group('風味', 'flavor', ['花香', '果酸', '蜜糖', '堅果可可'].map(function (x) { return [x, x]; })) + '<button class="btn line sm clear" type="button">清除條件</button>');
  $('#q').val(param('q')); $('#sort').val(param('sort'));
  if ($('#sort').val() === null) $('#sort').val('');
  if (innerWidth <= 980) $('.filters details').prop('open', false);
  load();
}, function (e) { $('#list').html('<p class="empty">' + esc(e.message) + '</p>'); });
$('#filters').on('change', 'input', function () { load(true); });
$('#sort').on('change', function () { load(true); });
$('#search').on('submit', function (e) { e.preventDefault(); load(true); });
$(document).on('click', '.clear', function () { $('#filters [value=""]').prop('checked', true); $('#q').val(''); $('#sort').val(''); load(true); });
