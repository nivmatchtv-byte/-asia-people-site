/* Валюты сайта: цены заданы в донгах и пересчитываются по свежему курсу.
   Валюта по умолчанию идёт за языком (корейский → воны); гость может выбрать другую.
   Если курс не загрузился, показываем донги. */
(function () {
  /* код: [знак, знак впереди?, округление] */
  var C = { VND: ['₫', 0, 1], USD: ['$', 1, 1], EUR: ['€', 0, 1], GBP: ['£', 1, 1], AUD: ['A$', 1, 1], RUB: ['₽', 0, 10], KZT: ['₸', 0, 100], KRW: ['₩', 1, 100], CNY: ['¥', 1, 1], TWD: ['NT$', 1, 10], JPY: ['¥', 1, 10], THB: ['฿', 1, 10], INR: ['₹', 1, 10], IDR: ['Rp', 1, 1000], MYR: ['RM', 1, 1], AED: ['AED', 1, 1] };
  var BY = { ru: 'RUB', en: 'USD', vi: 'VND', ko: 'KRW', zh: 'CNY', 'zh-tw': 'TWD', ja: 'JPY', th: 'THB', hi: 'INR', id: 'IDR', ms: 'MYR', kk: 'KZT', fr: 'EUR', de: 'EUR', es: 'EUR', ar: 'AED' };
  /* [оплата в донгах, цены примерные] */
  var NOTE = {
    ru: ['Оплата в донгах.', 'Цены в других валютах примерные, по текущему курсу.'],
    en: ['Payment in Vietnamese dong.', 'Prices in other currencies are approximate, at the current rate.'],
    vi: ['Thanh toán bằng đồng Việt Nam.', 'Giá bằng ngoại tệ là giá tham khảo theo tỷ giá hiện tại.'],
    ko: ['결제는 베트남 동으로 진행됩니다.', '다른 통화 가격은 현재 환율 기준의 대략적인 금액입니다.'],
    zh: ['以越南盾付款。', '其他货币价格按当前汇率估算，仅供参考。'],
    'zh-tw': ['以越南盾付款。', '其他貨幣價格依目前匯率估算，僅供參考。'],
    ja: ['お支払いはベトナムドンです。', '他の通貨の価格は、現在の為替による目安です。'],
    th: ['ชำระเป็นเงินดองเวียดนาม', 'ราคาในสกุลเงินอื่นเป็นราคาโดยประมาณตามอัตราแลกเปลี่ยนปัจจุบัน'],
    hi: ['भुगतान वियतनामी डोंग में होता है।', 'अन्य मुद्राओं की कीमतें मौजूदा दर पर अनुमानित हैं।'],
    id: ['Pembayaran dalam dong Vietnam.', 'Harga dalam mata uang lain adalah perkiraan menurut kurs saat ini.'],
    ms: ['Bayaran dalam dong Vietnam.', 'Harga dalam mata wang lain adalah anggaran mengikut kadar semasa.'],
    kk: ['Төлем вьетнам донгымен.', 'Басқа валютадағы бағалар ағымдағы бағам бойынша шамамен берілген.'],
    fr: ['Paiement en dongs vietnamiens.', 'Les prix dans d’autres devises sont approximatifs, au taux actuel.'],
    de: ['Zahlung in vietnamesischen Dong.', 'Preise in anderen Währungen sind Richtwerte zum aktuellen Kurs.'],
    es: ['Pago en dongs vietnamitas.', 'Los precios en otras monedas son aproximados, al cambio actual.'],
    ar: ['الدفع بالدونغ الفيتنامي.', 'الأسعار بالعملات الأخرى تقريبية بحسب سعر الصرف الحالي.']
  };
  var h = document.documentElement, rate = null, subs = [], nodes = null, ranges = [], busy = false;
  var bot = /bot|crawl|spider|slurp|lighthouse/i.test(navigator.userAgent);
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lang() { var l = h.getAttribute('data-sl') || h.lang; return BY[l] ? l : 'ru'; }
  /* выбор гостя действует, пока он не сменит язык */
  function want() { var p = (get('ap-cur-pick') || '').split(':'); return p[0] === lang() && C[p[1]] ? p[1] : (bot ? 'VND' : BY[lang()]); }
  function code() { var w = want(); return w === 'VND' || (rate && rate[w]) ? w : 'VND'; }
  function grp(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0'); }
  function iso(s) { return h.dir === 'rtl' ? '\u2066' + s + '\u2069' : s; }
  function put2(c, s) { var d = C[c]; return iso(d[1] ? d[0] + (d[0].length > 1 && !/\$$/.test(d[0]) ? '\u00a0' : '') + s : s + '\u00a0' + d[0]); }
  function val(n, c) { var r = C[c][2]; return grp(c === 'VND' ? n : Math.round(n * rate[c] / r) * r); }
  function money(n) { var c = code(); return put2(c, val(n, c)); }
  function use(d) { rate = d; }
  try { var sv = JSON.parse(get('ap-rates2') || 'null'); if (sv && Date.now() - sv.t < 432e5) use(sv.r); } catch (e) {}
  if (!rate) try {
    fetch('https://open.er-api.com/v6/latest/USD').then(function (r) { return r.json(); }).then(function (d) {
      var v = d && d.rates && d.rates.VND; if (!(v > 0)) return;
      var o = {}; Object.keys(C).forEach(function (k) { if (d.rates[k] > 0) o[k] = d.rates[k] / v; });
      use(o); put('ap-rates2', JSON.stringify({ t: Date.now(), r: o })); refresh();
    }).catch(function () {});
  } catch (e) {}

  /* цены внутри текста страниц коллекций */
  var RE = /(\d{1,3}(?:[ \u00a0.,]\d{3})+|\b0)[ \u00a0]?(?:₫|VND)/g;
  function scan() {
    nodes = []; var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var p = n.parentNode;
      if (!p || p.closest('script,style,.csw,[data-view],.drawer,[data-pr],.cur-note')) continue;
      RE.lastIndex = 0; if (RE.test(n.nodeValue)) nodes.push([n, n.nodeValue]);
    }
    document.querySelectorAll('[data-pr]').forEach(function (e) {
      var t = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), x; while ((x = t.nextNode())) if (x.nodeValue.trim()) ranges.push([x, x.nodeValue, e.getAttribute('data-pr').split('-')]);
    });
  }
  function texts() {
    if (!nodes) scan();
    var c = code();
    nodes.forEach(function (a) { a[0].nodeValue = c === 'VND' ? a[1] : a[1].replace(RE, function (m, d) { return money(+d.replace(/\D/g, '')); }); });
    ranges.forEach(function (a) { a[0].nodeValue = c === 'VND' ? a[1] : put2(c, val(+a[2][0], c) + '–' + val(+a[2][1], c)); });
    var f = document.querySelector('html[data-l] footer .wrap');
    if (f && (nodes.length || ranges.length)) {
      var q = f.querySelector('.cur-note'); if (!q) { q = document.createElement('p'); q.className = 'cur-note'; f.appendChild(q); }
      q.hidden = c === 'VND'; q.textContent = NOTE[lang()].join(' ');
    }
  }
  function label() {
    var b = document.querySelector('.csw'); if (!b || !b.firstChild) return; var c = code();
    b.querySelector('.lsw-b span').textContent = c;
    b.querySelectorAll('[data-cur]').forEach(function (x) { x.setAttribute('aria-pressed', String(x.dataset.cur === c)); });
  }
  function refresh() { if (document.readyState === 'loading') return; label(); texts(); subs.forEach(function (f) { f(); }); }
  window.APC = {
    money: money, code: code, grp: grp,
    vnd: function (n) { return put2('VND', grp(n)); },
    note: function () { return NOTE[lang()][1]; },
    on: function (f) { subs.push(f); },
    menu: function () {
      var box = document.querySelector('.csw'); if (!box) return;
      box.innerHTML = '<button type="button" class="lsw-b" aria-haspopup="true" aria-expanded="false" aria-label="Currency"><span></span></button><div class="lsw-m" hidden>' +
        Object.keys(C).map(function (c) { return '<button type="button" data-cur="' + c + '" dir="ltr"><i>' + (c === 'AED' ? 'د.إ' : C[c][0]) + '</i>' + c + '</button>'; }).join('') + '</div>';
      var b = box.querySelector('.lsw-b'), m = box.querySelector('.lsw-m');
      function show(o) { m.hidden = !o; b.setAttribute('aria-expanded', String(o)); }
      b.addEventListener('click', function () { show(m.hidden); });
      document.addEventListener('click', function (e) { if (!box.contains(e.target)) show(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape') show(false); });
      m.addEventListener('click', function (e) {
        var x = e.target.closest('[data-cur]'); if (!x) return;
        put('ap-cur-pick', lang() + ':' + x.dataset.cur); show(false); refresh();
      });
      label();
    }
  };
  document.addEventListener('DOMContentLoaded', function () {
    refresh();
    new MutationObserver(refresh).observe(h, { attributes: true, attributeFilter: ['lang'] });
  });
})();
