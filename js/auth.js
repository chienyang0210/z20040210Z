/* 登入與註冊 */
function goNext() {
  var next = param('next');
  // 只允許回到本站頁面，避免被導向外部網站
  if (!/^[a-z_]+\.html(\?[\w=&%.+\-]*)?$/.test(next) || /^(login|register)/.test(next)) next = 'index.html';
  location.href = next.indexOf('index.html') === 0 ? ROOT + next : next;
}
function afterLogin() {
  var p = JSON.parse(sessionStorage.getItem('pendingAdd') || 'null');
  sessionStorage.removeItem('pendingAdd');
  if (p) Api.post('cart_save', { mode: 'add', pid: p.pid, qty: p.qty }).always(goNext); else goNext();
}
$('.swap').attr('href', function (i, h) { return h + location.search; });
$('#login, #register').on('submit', function (e) {
  e.preventDefault(); var $f = $(this), $b = $f.find('button.btn').prop('disabled', true), name = this.id;
  $f.find('.error').text('');
  if (name === 'register' && $f.find('[name=password]').val() !== $('#again').val()) { $f.find('.error').text('兩次輸入的密碼不一樣'); $b.prop('disabled', false); return; }
  Api.post(name, $f.serialize()).then(afterLogin, function (er) { $f.find('.error').text(er.message); $b.prop('disabled', false); });
});
