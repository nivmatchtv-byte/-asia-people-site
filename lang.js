/* Языки сайта: меню выбора языка + автоматический язык при первом визите.
   RU/EN/VI переключаются прямо на странице, остальные языки живут по своим адресам (/ko/, /zh/, …). */
(function () {
  var BASE = '/nivmatchtv-byte/-asia-people-site/langs3-preview', IDX = 'index.html';
  var ALL = [['ru', 'Русский', 'RU'], ['en', 'English', 'EN'], ['vi', 'Tiếng Việt', 'VI'], ['ko', '한국어', '한국어'], ['zh', '简体中文', '简中'], ['zh-tw', '繁體中文', '繁中'], ['ja', '日本語', '日本語'], ['th', 'ไทย', 'ไทย'], ['hi', 'हिन्दी', 'हिन्दी'], ['id', 'Bahasa Indonesia', 'ID'], ['ms', 'Bahasa Melayu', 'MS'], ['kk', 'Қазақша', 'KZ'], ['fr', 'Français', 'FR'], ['de', 'Deutsch', 'DE'], ['es', 'Español', 'ES'], ['ar', 'العربية', 'عربي']];
  var IN = { ru: 1, en: 1, vi: 1 }, h = document.documentElement;
  var path = h.getAttribute('data-path') || '/', own = h.getAttribute('data-sl') || '';
  function known(l) { return ALL.some(function (a) { return a[0] === l; }); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function url(l) { return BASE + (IN[l] ? '' : '/' + l) + path + IDX; }
  function tail() { var k = location.hash.slice(1); return k && !known(k) ? location.hash : ''; }
  function detect() {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
    for (var i = 0; i < ls.length; i++) {
      var l = String(ls[i]).toLowerCase(), b = l.split('-')[0];
      if (b === 'zh') return /tw|hk|mo|hant/.test(l) ? 'zh-tw' : 'zh';
      if (b === 'in') return 'id';
      if (b === 'be') return 'ru';
      if (known(b)) return b;
    }
    return 'en';
  }
  if (own) { put('ap-lang', own); put('ap-lang-set', '1'); }
  else {
    var k = location.hash.slice(1), want = known(k) ? k : null;
    if (!want && !/bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent)) {
      want = get('ap-lang');
      /* раньше «ru» сохранялся сам, без выбора гостя — такой язык определяем заново */
      if (!known(want) || (want === 'ru' && !get('ap-lang-set'))) want = detect();
    }
    if (want) {
      put('ap-lang', want); put('ap-lang-set', '1');
      if (!IN[want]) location.replace(url(want) + tail());
    }
  }
  window.APL = { menu: function () {
    var box = document.querySelector('.lsw'); if (!box) return;
    box.innerHTML = '<button type="button" class="lsw-b" aria-haspopup="true" aria-expanded="false" aria-label="Language"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg><span></span></button><div class="lsw-m" hidden>' +
      ALL.map(function (a) {
        var on = a[0] === own;
        return !own && IN[a[0]] ? '<button type="button" data-lang="' + a[0] + '" lang="' + a[0] + '">' + a[1] + '</button>'
          : '<a href="' + url(a[0]) + (IN[a[0]] ? '#' + a[0] : '') + '" data-go="' + a[0] + '" lang="' + a[0] + '"' + (on ? ' aria-pressed="true"' : '') + '>' + a[1] + '</a>';
      }).join('') + '</div>';
    var b = box.querySelector('.lsw-b'), m = box.querySelector('.lsw-m'), t = b.querySelector('span');
    function show(o) { m.hidden = !o; b.setAttribute('aria-expanded', String(o)); }
    function label() { var c = own || get('ap-lang') || 'ru', p = m.querySelector('[data-lang][aria-pressed="true"]'); if (p) c = p.dataset.lang; ALL.forEach(function (a) { if (a[0] === c) t.textContent = a[2]; }); }
    b.addEventListener('click', function () { show(m.hidden); });
    document.addEventListener('click', function (e) { if (!box.contains(e.target)) show(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(false); });
    m.addEventListener('click', function (e) {
      var a = e.target.closest('[data-go]');
      if (a) { e.preventDefault(); var l = a.dataset.go; put('ap-lang', l); if (l === own) { show(false); return; } location.href = url(l) + tail(); }
      else if (e.target.closest('[data-lang]')) { setTimeout(label, 0); show(false); }
    });
    label(); document.addEventListener('DOMContentLoaded', label);
  } };
})();
