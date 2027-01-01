/* 留言板：最新留言在最上方 */
function load() {
  return Api.get('guestbook').then(function (r) {
    $('#messages').html(r.messages.length ? r.messages.map(function (m) { return '<article class="msg"><b>' + esc(m.nickname) + '</b> <span class="muted small">' + (m.isMember ? '會員，' : '') + m.date + '</span><p>' + esc(m.content) + '</p>' + (m.reply ? '<div class="reply"><b>店長回覆</b><br>' + esc(m.reply) + '</div>' : '') + '</article>'; }).join('') : '<p class="empty">還沒有留言，來當第一個。</p>');
  }, oops);
}
me.then(function (r) { if (r.member && !$('[name=nickname]').val()) $('[name=nickname]').val(r.member.name); });
$('#board-form').on('submit', function (e) {
  e.preventDefault(); var $f = $(this), $b = $f.find('button').prop('disabled', true); $f.find('.error').text('');
  Api.post('guestbook_add', $f.serialize()).then(function (r) { toast(r.message); $f.find('textarea').val(''); load(); }, function (er) { $f.find('.error').text(er.message); }).always(function () { $b.prop('disabled', false); });
});
load();
