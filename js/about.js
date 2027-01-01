/* 組員介紹與心得：靜態版的內容在 js/demo-data.js 的 team */
Api.get('team').then(function (r) {
  var todo = function (label) { return '<p class="todo">待填：' + label + '</p>'; };
  $('#team').html(r.team.map(function (t) {
    return '<article class="member-card"><div class="avatar" aria-hidden="true">' + esc(t.name.charAt(0)) + '</div><div class="prose"><h2 style="margin-top:0">' + esc(t.name) + '</h2><p class="muted">' + (t.studentId ? '學號 ' + esc(t.studentId) + '，' : '') + esc(t.role) + (t.contribution ? '，貢獻度 ' + esc(t.contribution) : '') + '</p><h3>自我介紹</h3>' + (t.intro ? '<p>' + esc(t.intro) + '</p>' : todo('自我介紹')) + '<h3>製作心得</h3>' + (t.reflection ? '<p>' + esc(t.reflection) + '</p>' : todo('製作心得')) + '</div></article>';
  }).join(''));
}, oops);
