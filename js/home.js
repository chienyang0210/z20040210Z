/* 首頁：動態廣告輪播、海拔剖面圖、推薦商品 */
var ADS = [
  { pid: 1, img: 'banner-1.jpg', title: '海拔 1,250 公尺\n的白花香', text: '阿里山藝伎，水洗淺焙。茉莉、佛手柑與蜂蜜檸檬，放涼後更甜。', btn: '看看阿里山藝伎' },
  { pid: 11, img: 'banner-2.jpg', title: '一盒濾掛\n喝完一圈台灣', text: '六個產區各兩包，附風味卡。找出你最喜歡的那座山。', btn: '看看環島六味' },
  { pid: 16, img: 'banner-3.jpg', title: '水流穩了\n風味就穩了', text: '鶴嘴細口手沖壺，新手也能畫出漂亮的圈。', btn: '看看細流手沖壺' },
  { pid: 8, img: 'banner-4.jpg', title: '留給夜裡\n還醒著的人', text: '島嶼夜行深焙綜合，黑巧克力的苦甜，加牛奶也不會輸。', btn: '看看島嶼夜行' }
];
$('#slides').html(ADS.map(function (a, i) {
  return '<a class="slide' + (i ? '' : ' on') + '" href="html/product.html?pid=' + a.pid + '"><img src="images/site/' + a.img + '" alt=""><div class="copy"><div class="wrap"><h2>' + a.title + '</h2><p>' + a.text + '</p><span class="btn">' + a.btn + '</span></div></div></a>';
}).join(''));
$('#dots').prepend(ADS.map(function (a, i) { return '<button class="dot' + (i ? '' : ' on') + '" data-i="' + i + '" aria-label="第 ' + (i + 1) + ' 則廣告"></button>'; }).join(''));
var cur = 0, timer = null, paused = matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(i) { cur = (i + ADS.length) % ADS.length; $('.slide').removeClass('on').eq(cur).addClass('on'); $('.dot').removeClass('on').eq(cur).addClass('on'); }
function play() { clearInterval(timer); if (!paused) timer = setInterval(function () { show(cur + 1); }, 5500); $('#pause').text(paused ? '播放' : '暫停'); }
$('#dots').on('click', '.dot', function () { show($(this).data('i')); play(); });
$('#pause').on('click', function () { paused = !paused; play(); });
$('.hero').on('mouseenter', function () { clearInterval(timer); }).on('mouseleave', play);
play();

// 海拔剖面：每個產地依真實資料庫中的海拔畫在稜線上，點擊可看該產地的商品
var WEST_TO_EAST = ['台南東山', '屏東泰武', '雲林古坑', '嘉義阿里山', '南投國姓', '花蓮瑞穗'];
function drawAltitude(origins) {
  var list = origins.filter(function (o) { return o.high && o.name.indexOf('綜合') < 0; });
  list.sort(function (a, b) { return (WEST_TO_EAST.indexOf(a.name) + 99) % 99 - (WEST_TO_EAST.indexOf(b.name) + 99) % 99; });
  if (!list.length) return;
  var W = Math.max(320, $('#altitude').width()), H = W < 620 ? 300 : 380, step = W / list.length, top = 90, max = Math.max.apply(null, list.map(function (o) { return o.high; }));
  var y = function (m) { return H - 50 - (H - 50 - top) * m / max; };
  var pts = [[0, y(list[0].high * .55)]];
  list.forEach(function (o, i) {
    var x = step * (i + .5), h = o.high; pts.push([x, y(h)]);
    if (i < list.length - 1) { var n = list[i + 1].high, lo = Math.min(h, n); pts.push([x + step * .3, y(lo * .8)], [x + step * .45, y(lo * .86)], [x + step * .62, y(lo * .7)]); }
  });
  pts.push([W, y(list[list.length - 1].high * .35)]);
  var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('');
  var back = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + (p[1] + 46 + (i % 3) * 14).toFixed(1); }).join('');
  var short = function (n) { return n.length > 4 ? n.slice(2) : n.replace(/^(台南|屏東|雲林|南投|花蓮)/, ''); };
  $('#altitude').html('<svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="台灣咖啡產地海拔剖面圖"><defs><linearGradient id="mt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8546a"/><stop offset="1" stop-color="#85385a"/></linearGradient></defs>' +
    '<path d="' + d + 'V' + H + 'H0Z" fill="url(#mt)"/><path d="' + back + 'V' + H + 'H0Z" fill="#56294b"/><path d="M0 ' + (H - 34) + 'Q' + W * .25 + ' ' + (H - 54) + ' ' + W * .5 + ' ' + (H - 32) + 'T' + W + ' ' + (H - 30) + 'V' + H + 'H0Z" fill="#2a1710"/><path class="line" pathLength="1" d="' + d + '"/>' +
    list.map(function (o, i) { var x = step * (i + .5), yy = y(o.high); return '<a class="pin" href="html/products.html?origin=' + encodeURIComponent(o.name) + '" aria-label="' + esc(o.name) + '，海拔 ' + o.high + ' 公尺，' + o.count + ' 項商品"><rect x="' + (x - step / 2) + '" y="' + (yy - 70) + '" width="' + step + '" height="110" fill="transparent"/><circle cx="' + x + '" cy="' + yy + '" r="8"/><text x="' + x + '" y="' + (yy - 40) + '">' + esc(short(o.name)) + '</text><text class="m" x="' + x + '" y="' + (yy - 20) + '">' + o.high.toLocaleString('en-US') + ' m</text></a>'; }).join('') + '</svg>');
}
menuData.then(function (r) { drawAltitude(r.origins); var w = innerWidth; $(window).on('resize', function () { if (innerWidth !== w) { w = innerWidth; drawAltitude(r.origins); } }); });

$('#roasts').html([1, 2, 3, 4, 5].map(function (n) {
  return '<a href="html/products.html?roast=' + n + '"><img loading="lazy" src="images/products/roast-' + n + '.jpg" alt=""><span><b>' + ROASTS[n] + '</b>' + ['', '花香、果酸明亮', '果汁感、微甜', '酸甜苦均衡', '焦糖、堅果厚實', '黑巧克力、低酸'][n] + '</span></a>';
}).join(''));
Api.get('products', { featured: 1 }).then(function (r) { $('#featured').html(r.products.slice(0, 8).map(productCard).join('')); }, function (e) { $('#featured').html('<p class="empty">' + esc(e.message) + '</p>'); });

var recent = getCookie('consent') === 'all' ? getCookie('recent').split(',').filter(Boolean) : [];
if (recent.length) Api.get('products').then(function (r) {
  var seen = recent.map(function (id) { return r.products.filter(function (p) { return String(p.pid) === id; })[0]; }).filter(Boolean).slice(0, 4);
  if (seen.length) { $('#recent .grid').html(seen.map(productCard).join('')); $('#recent').prop('hidden', false); }
});
