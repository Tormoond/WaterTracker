// Пляшка на сторінках до входу: завжди повна
import { createBottle } from './live-bottle';

const heroRef = document.querySelector('.still-hero');

if (heroRef) {
  const bottle = createBottle(heroRef.querySelector('.js-bottle'));
  // біля форм вхід важливіший за видовище, тож там вона не падає
  if (heroRef.classList.contains('welcome-hero')) bottle.fall();
  else bottle.show();
}
