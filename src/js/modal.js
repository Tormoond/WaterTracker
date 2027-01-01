// Вікно — це <dialog data-modal="назва">.
// Кнопка відкриття: data-modal-open="назва", закриття: data-modal-close
export const getModal = name =>
  document.querySelector(`[data-modal="${name}"]`);

export const openModal = name => {
  const modalRef = getModal(name);
  if (!modalRef || modalRef.open) return;
  modalRef.dispatchEvent(new CustomEvent('modal:open'));
  modalRef.showModal();
  modalRef.scrollTop = 0;
};

export const closeModal = name => getModal(name)?.close();

document.addEventListener('click', ({ target }) => {
  const openRef = target.closest('[data-modal-open]');
  if (openRef) openModal(openRef.dataset.modalOpen);
  if (target.closest('[data-modal-close]')) target.closest('dialog').close();
});

// Клік по темному тлу. Дивимось на mousedown, щоб виділення тексту
// з випадковим відпусканням миші за межами вікна його не закривало
document.querySelectorAll('.modal').forEach(modalRef => {
  modalRef.addEventListener('mousedown', ({ target, clientX, clientY }) => {
    if (target !== modalRef) return;
    const { left, right, top, bottom } = modalRef.getBoundingClientRect();
    const isInside =
      clientX >= left &&
      clientX <= right &&
      clientY >= top &&
      clientY <= bottom;
    if (!isInside) modalRef.close();
  });
});
