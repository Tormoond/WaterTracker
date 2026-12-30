// Ті самі кольори, що й у src/css/utils/variables.css сайту.
// accent — малюнки й показники, action — той самий синій, але темніший:
// для тексту й кнопок, щоб їх було легко прочитати,
// actionStrong — для тексту на блакитних кнопках (тло border),
// done — день у календарі, коли норму виконано
export const themes = {
  light: {
    background: '#ffffff',
    main: '#232b3e',
    accent: '#407bff',
    action: '#2b62e6',
    actionStrong: '#1f51c9',
    surface: '#eff4ff',
    danger: '#cf3038',
    accentSoft: '#9ebbff',
    border: '#d7e3ff',
    decor: '#c6d7ff',
    shade: '#f5f5f5',
    note: '#5b6780',
    muted: '#9ebbff',
    done: '#ff9d43',
    onDone: '#232b3e',
    doneBorder: '#ffffff',
    bubble: 'rgba(64, 123, 255, 0.45)',
    bubbleRing: '#ffffff',
    thumb: '#ffffff',
    backdrop: 'rgba(22, 30, 52, 0.5)',
    shadowPopover: '0 8px 28px rgba(35, 60, 130, 0.22)',
  },
  dark: {
    background: '#1c1d26',
    main: '#dfe6f7',
    accent: '#5082f2',
    action: '#86a8ff',
    actionStrong: '#a3bdff',
    surface: '#262b40',
    danger: '#ff8a8a',
    accentSoft: '#2f3875',
    border: '#363e63',
    decor: '#272e59',
    shade: '#1b1b21',
    note: '#a3acc6',
    muted: '#7d8bc4',
    done: '#ff9d43',
    onDone: '#232b3e',
    doneBorder: '#ffffff',
    bubble: 'rgba(158, 187, 255, 0.5)',
    bubbleRing: 'rgba(213, 223, 245, 0.7)',
    thumb: '#dfe6f7',
    backdrop: 'rgba(0, 0, 0, 0.6)',
    shadowPopover: '0 8px 28px rgba(0, 0, 0, 0.5)',
  },
};

// Заокруглення: картки — card, кнопки й поля — control, решта — круглі.
// curve на iPhone робить кути м'якшими, як у системних застосунках
export const RADIUS = { card: 20, control: 12, full: 999 };
export const CURVE = { borderCurve: 'continuous' };
export const GAP = 20; // відступ від країв екрана
export const MAX_WIDTH = 560; // щоб на планшеті вміст не розтягувався
export const TAP = 44; // найменша зона під палець

// Рух: коли тягне палець — пружина, решта — коротка плавна зміна
export const SPRING = { duration: 400, dampingRatio: 1 };
export const EASE = [0.23, 1, 0.32, 1];
