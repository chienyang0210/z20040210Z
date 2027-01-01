/* 重新顯示 Cookie 選擇 */
$('#reset').on('click', function () { setCookie('consent', '', 0); setCookie('recent', '', 0); $('.cookie').remove(); cookieBanner(); });
