document.querySelectorAll('.js-password-toggle').forEach(toggleRef => {
  const inputRef = toggleRef.parentElement.querySelector('input');

  toggleRef.addEventListener('click', () => {
    const isVisible = inputRef.type === 'password';
    inputRef.type = isVisible ? 'text' : 'password';
    toggleRef.setAttribute('aria-pressed', String(isVisible));
  });
});
