import { emit, TAB_CHANGED } from './events';

// Вкладки внизу екрана телефона. Вибрана — в адресі (#history), тож
// працюють кнопка «Назад» і оновлення сторінки. Що ховати — у css/tabbar.css
const tabRefs = [...document.querySelectorAll('.js-tab')];

if (tabRefs.length > 0) {
  const titleRef = document.querySelector('.js-header-title');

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
  };

  window.addEventListener('hashchange', show);
  show();
}
