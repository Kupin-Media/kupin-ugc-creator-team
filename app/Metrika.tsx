import { METRIKA_ID } from "./site";

/**
 * Счётчик Яндекс.Метрики.
 *
 * Вставляется обычным инлайновым <script>, а не клиентским компонентом:
 * сайт публикуется статическим снимком, и счётчик должен отработать даже
 * если гидратация React по какой-то причине не случится.
 *
 * Здесь же — цели на клики по кнопкам оплаты. Метрика с trackLinks
 * покажет внешние переходы в отдельном отчёте, но целями удобнее:
 * они считаются как конверсии и видны в отчёте по источникам.
 */

const counter = `
(function(m,e,t,r,i,k,a){
  m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
  m[i].l=1*new Date();
  for (var j=0;j<document.scripts.length;j++){if(document.scripts[j].src===r){return;}}
  k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
})(window,document,'script','https://mc.yandex.ru/metrika/tag.js?id=${METRIKA_ID}','ym');

ym(${METRIKA_ID}, 'init', {
  ssr: true,
  webvisor: true,
  clickmap: true,
  ecommerce: 'dataLayer',
  referrer: document.referrer,
  url: location.href,
  accurateTrackBounce: true,
  trackLinks: true
});

// Цели: клик по кнопке оплаты и по ссылке поддержки.
// Слушаем на document, поэтому работает и для кнопок, добавленных позже.
document.addEventListener('click', function (e) {
  var el = e.target;
  if (!el || !el.closest) return;

  var pay = el.closest('a[href*="payform.ru"]');
  if (pay) {
    ym(${METRIKA_ID}, 'reachGoal', pay.closest('.pro-plan') ? 'pay_pro' : 'pay_team');
    return;
  }

  var support = el.closest('a[href*="t.me/"]');
  if (support) ym(${METRIKA_ID}, 'reachGoal', 'support_click');
}, true);
`;

export default function Metrika() {
  return <>
    <script dangerouslySetInnerHTML={{ __html: counter }} />
    <noscript>
      <div><img src={`https://mc.yandex.ru/watch/${METRIKA_ID}`} style={{ position: "absolute", left: "-9999px" }} alt="" /></div>
    </noscript>
  </>;
}
