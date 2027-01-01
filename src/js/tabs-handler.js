import { emit, TAB_CHANGED } from './events';
import { createFizz } from './fizz';

// Вкладки внизу екрана телефона. Вибрана — в адресі (#history), тож
// працюють кнопка «Назад» і оновлення сторінки. Що ховати — у css/tabbar.css
const tabRefs = [...document.querySelectorAll('.js-tab')];

if (tabRefs.length > 0) {
  const titleRef = document.querySelector('.js-header-title');
  const fizz = createFizz(document.querySelector('.js-fizz'));

  const isActive = ref => ref.hasAttribute('aria-current');

  const show = () => {
    const activeRef =
      tabRefs.find(({ hash }) => hash === location.hash) ?? tabRefs[0];
    tabRefs.forEach(ref => {
      if (ref === activeRef) ref.setAttribute('aria-current', 'page');
      else ref.removeAttribute('aria-current');
    });
    document.body.dataset.tab = activeRef.hash.slice(1);
    titleRef.textContent = activeRef.textContent.trim();
    window.scrollTo(0, 0);
    emit(TAB_CHANGED);
    fizz.leave();
  };

  // Вкладку міняємо, коли сторінка розчинилася між бульбашками
  const handleClick = event => {
    const isNewWindow = event.ctrlKey || event.metaKey || event.shiftKey;
    const ref = event.currentTarget;
    if (isNewWindow || (isActive(ref) && !fizz.isRising())) return;
    const isCaught = fizz.rise(() => {
      if (isActive(ref)) fizz.leave();
      else location.hash = ref.hash;
    });
    if (isCaught) event.preventDefault();
  };

  tabRefs.forEach(ref => ref.addEventListener('click', handleClick));
  window.addEventListener('hashchange', show);
  show();

  // Малюнки бульбашок — після всього, що видно одразу
  if (document.readyState === 'complete') fizz.load();
  else window.addEventListener('load', fizz.load);
}
