const THUMB = 28; // --thumb у css/daily.css
const GRAB = 28; // наскільки повз бігунок може влучити палець

// Бігунок під пляшкою. Відсотки — від 0 до 100:
// getPercent() — де він зараз, onDrag(percent) — під час руху,
// onDrop(percent) — відпустили, onCancel() — рух перервав браузер
export const bindSlider = (
  sliderRef,
  { canDrag, getPercent, onDrag, onDrop, onCancel }
) => {
  let drag = null;

  const toPercent = clientX => {
    const share = (clientX - drag.start) / drag.length;
    return Math.min(Math.max(share, 0), 1) * 100;
  };

  sliderRef.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !canDrag()) return;
    const { left, width } = sliderRef.getBoundingClientRect();
    const length = width - THUMB;
    const start = left + THUMB / 2;
    const thumb = start + (getPercent() / 100) * length;
    // Торкнулися бігунка — ведемо його з місця, інакше він іде до пальця
    const miss = event.clientX - thumb;
    drag = {
      start: Math.abs(miss) <= GRAB ? start + miss : start,
      length,
      x: event.clientX,
      y: event.clientY,
      isMoving: false,
    };
    sliderRef.setPointerCapture(event.pointerId);
  });

  sliderRef.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    // Лише горизонтальний рух: випадковий дотик воду не змінить
    const dx = Math.abs(event.clientX - drag.x);
    const dy = Math.abs(event.clientY - drag.y);
    drag.isMoving ||= dx > 4 && dx > dy * 1.5;
    if (drag.isMoving) onDrag(toPercent(event.clientX));
  });

  sliderRef.addEventListener('pointerup', event => {
    if (!drag || !event.isPrimary) return;
    const percent = drag.isMoving ? toPercent(event.clientX) : null;
    drag = null;
    if (percent !== null) onDrop(percent);
  });

  // Також коли сторінку почали прокручувати вертикально
  sliderRef.addEventListener('pointercancel', () => {
    const isMoving = drag?.isMoving;
    drag = null;
    if (isMoving) onCancel();
  });
};
