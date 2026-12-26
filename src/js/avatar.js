// Фото користувача, а якщо його немає — перша літера імені
export const renderAvatar = (avatarRef, { name, avatar }) => {
  avatarRef.textContent = avatar ? '' : [...name][0];
  avatarRef.style.backgroundImage = avatar ? `url("${avatar}")` : '';
};
