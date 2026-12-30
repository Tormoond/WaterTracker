// Готові значення: <div class="chips"><button class="chip" data-value="250">
// onChoose(число) — натиснули; повертає mark(число) — позначити вибране
export const bindChips = (chipsRef, onChoose) => {
  const chipRefs = [...chipsRef.querySelectorAll('.chip')];
  chipRefs.forEach(ref =>
    ref.addEventListener('click', () => onChoose(Number(ref.dataset.value)))
  );
  return value =>
    chipRefs.forEach(ref =>
      ref.setAttribute(
        'aria-pressed',
        String(Number(ref.dataset.value) === value)
      )
    );
};
