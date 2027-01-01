/* 後台管理：商品新增、修改、上下架、刪除，訂單瀏覽，留言回覆，組員介紹 */
var data, FIELDS = ['pid', 'cid', 'name', 'subtitle', 'spec', 'price', 'stock', 'status', 'featured', 'description', 'brew', 'image', 'origin', 'altitude', 'variety', 'process', 'roast', 'flavor', 'notes', 'acid', 'sweet', 'bitter', 'body', 'aroma'];
function load() {
  return Api.get('admin/data').then(function (r) {
    data = r;
    $('#stats').html([['有效訂單金額', money(r.stats.revenue)], ['待出貨訂單', r.stats.pending], ['會員人數', r.stats.members], ['庫存 5 件以下', r.stats.low]].map(function (s) { return '<div>' + s[0] + '<b>' + s[1] + '</b></div>'; }).join(''));
    $('#plist').html(r.products.map(function (p) { return '<tr data-pid="' + p.pid + '"><td><img src="' + pic(p.image) + '" alt=""></td><td><b>' + esc(p.name) + '</b><br><span class="small muted">' + esc(p.catName) + '</span></td><td class="r num">' + money(p.price) + '</td><td class="r num ' + (p.stock <= 5 ? 'low' : '') + '">' + p.stock + '</td><td>' + (p.status === 1 ? '上架中' : '已下架') + '</td><td><div class="row"><button class="btn line sm edit">修改</button><button class="link del">刪除</button></div></td></tr>'; }).join(''));
    $('#olist').html(r.orders.length ? r.orders.map(function (o) { return '<details class="order"><summary><b>訂單 ' + o.oid + '</b><span class="muted">' + o.date + '，' + esc(o.username) + '</span>' + statusTag(o.status) + '<b class="num">' + money(o.total) + '</b></summary><div class="body">' + orderBody(o) + (o.status === '已取消' ? '' : '<label class="row">訂單狀態 <select class="ostatus" data-oid="' + o.oid + '" style="width:auto">' + ['待出貨', '已出貨', '已完成', '已取消'].map(function (s) { return '<option' + (s === o.status ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></label>') + '</div></details>'; }).join('') : '<p class="empty">還沒有訂單。</p>');
    $('#glist').html(r.messages.map(function (m) { return '<form class="msg" data-gid="' + m.gid + '"><b>' + esc(m.nickname) + '</b> <span class="muted small">' + m.date + '</span><p>' + esc(m.content) + '</p><textarea name="reply" maxlength="500" aria-label="回覆內容" placeholder="回覆這則留言" style="min-height:60px;margin:10px 0">' + esc(m.reply) + '</textarea><div class="row"><button class="btn sm">儲存回覆</button><button type="button" class="link gdel">刪除留言</button></div></form>'; }).join(''));
    $('#tlist').html(r.team.map(function (t) { var f = function (n, l, v) { return '<label class="field"><span>' + l + '</span><input type="text" name="' + n + '" value="' + esc(v) + '"></label>'; }; return '<form class="panel team"><input type="hidden" name="tid" value="' + t.tid + '"><div class="two">' + f('name', '姓名', t.name) + f('studentId', '學號', t.studentId) + f('role', '負責工作', t.role) + f('contribution', '貢獻度', t.contribution) + '</div><label class="field"><span>自我介紹</span><textarea name="intro" maxlength="2000">' + esc(t.intro) + '</textarea></label><label class="field"><span>製作心得</span><textarea name="reflection" maxlength="4000" style="min-height:180px">' + esc(t.reflection) + '</textarea></label><button class="btn">儲存</button></form>'; }).join(''));
    $('#admin').prop('hidden', false);
  }, function (e) { if (e.status === 401) toLogin(); else $('#denied').prop('hidden', false).find('h2').text(e.message); });
}
var $d = $('#pdialog'), $f = $('#pform');
function edit(p) {
  $f[0].reset(); $f.find('.error').text('');
  $('#cid').html(data.categories.map(function (c) { return '<option value="' + c.cid + '">' + esc(c.name) + '</option>'; }).join(''));
  FIELDS.forEach(function (k) { var v = p ? p[k] : { status: 1, featured: 0, stock: 10 }[k]; if (v != null) $f.find('[name=' + k + ']').val(v); else if (k === 'image' || k === 'pid') $f.find('[name=' + k + ']').val(''); });
  $('#ptitle').text(p ? '修改商品' : '新增商品'); preview(); $d[0].showModal();
}
function preview() { var v = $f.find('[name=image]').val(); $('#preview').attr('src', v ? pic(v) : pic('none.jpg')); }
function find(el) { var id = $(el).closest('tr').data('pid'); return data.products.filter(function (p) { return p.pid === id; })[0]; }
$('#new').on('click', function () { edit(); });
$('#plist').on('click', '.edit', function () { edit(find(this)); }).on('click', '.del', function () { var p = find(this); ask('刪除商品', '「' + p.name + '」會從商店移除，歷史訂單仍保留紀錄。', '刪除商品').then(function () { Api.post('admin/product_delete', { pid: p.pid }).then(function (r) { toast(r.message); load(); }, oops); }); });
$('#pclose').on('click', function () { $d[0].close(); });
$f.on('submit', function (e) { e.preventDefault(); Api.post('admin/product_save', $f.serialize()).then(function (r) { $d[0].close(); toast(r.message); load(); }, function (er) { $f.find('.error').text(er.message); }); });
// 圖片先在瀏覽器裁成 900x900 的 JPG 再上傳
$('#file').on('change', function () {
  var file = this.files[0]; if (!file) return;
  var img = new Image(), url = URL.createObjectURL(file), $btn = $f.find('button.btn:not(.line)').prop('disabled', true);
  img.onload = function () {
    var c = document.createElement('canvas'), s = Math.min(img.width, img.height); c.width = c.height = 900;
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 900, 900); URL.revokeObjectURL(url);
    Api.post('admin/image_upload', { data: c.toDataURL('image/jpeg', .85) }).then(function (r) { $f.find('[name=image]').val(r.file); preview(); toast(r.message); }, oops).always(function () { $btn.prop('disabled', false); });
  };
  img.onerror = function () { $btn.prop('disabled', false); toast('這個檔案不是圖片', true); };
  img.src = url;
});
$('#olist').on('change', '.ostatus', function () { var v = this.value, oid = $(this).data('oid'), go = function () { Api.post('admin/order_status', { oid: oid, status: v }).then(function (r) { toast(r.message); load(); }, oops); }; if (v === '已取消') { this.value = data.orders.filter(function (o) { return o.oid === oid; })[0].status; ask('取消訂單 ' + oid, '商品會回到庫存，取消後無法恢復。', '取消訂單').then(go); } else go(); });
$('#glist').on('submit', 'form', function (e) { e.preventDefault(); Api.post('admin/guestbook_save', { gid: $(this).data('gid'), reply: $(this).find('textarea').val() }).then(function (r) { toast(r.message); load(); }, oops); })
  .on('click', '.gdel', function () { var gid = $(this).closest('form').data('gid'); ask('刪除留言', '刪除後無法復原。', '刪除留言').then(function () { Api.post('admin/guestbook_save', { gid: gid, mode: 'delete' }).then(function (r) { toast(r.message); load(); }, oops); }); });
$('#tlist').on('submit', 'form', function (e) { e.preventDefault(); Api.post('admin/team_save', $(this).serialize()).then(function (r) { toast(r.message); }, oops); });
tabs('products'); load();
