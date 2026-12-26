import iconsUrl from '../img/icons.svg';

const SVG = 'http://www.w3.org/2000/svg';

export const createIcon = (name, size, className = '') => {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('width', size);
  svg.setAttribute('height', size);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(SVG, 'use');
  use.setAttribute('href', `${iconsUrl}#${name}`);
  svg.append(use);
  return svg;
};
