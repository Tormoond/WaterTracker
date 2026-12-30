// Ті самі кольори, що й у src/css/utils/variables.css сайту.
// background — вода, на якій лежить усе, surface — картки й вікна,
// well — блоки всередині карток і вікон,
// accent — малюнки й показники, action — той самий синій, але темніший:
// для тексту й кнопок, щоб їх було легко прочитати,
// actionStrong — для тексту на блакитних кнопках (тло border),
// done — сонце й усе, де норму виконано, deep — картка календаря
export const themes = {
  light: {
    background: '#e8f0ff',
    surface: '#ffffff',
    well: '#f0f5ff',
    main: '#17213d',
    note: '#4d5a7a',
    accent: '#407bff',
    action: '#2b62e6',
    actionStrong: '#1f51c9',
    onAction: '#ffffff',
    danger: '#c62b34',
    accentSoft: '#9ebbff',
    border: '#dbe7ff',
    // сонце: норму виконано
    done: '#ff9d43',
    onDone: '#232b3e',
    doneBorder: '#ffffff',
    doneShadow: 'rgba(35, 60, 130, 0.35)',
    // картка календаря
    deep: '#2355cf',
    onDeep: '#ffffff',
    deepNote: '#dbe6ff',
    deepLine: 'rgba(255, 255, 255, 0.28)',
    // небо й вода за пляшкою
    sky: '#cddfff',
    skyLow: '#f1f6ff',
    skyNote: '#46526f',
    dawn: '#ffdcb5',
    seaBack: '#b5ceff',
    // малюнки
    foam: 'rgba(130, 168, 255, 0.34)',
    muted: '#9ebbff',
    shade: '#c3d6fb',
    glare: '#ffffff',
    glass: '#e4edff',
    splash: '#b0c9ff',
    bubble: 'rgba(64, 123, 255, 0.45)',
    bubbleRing: '#ffffff',
    thumb: '#ffffff',
    backdrop: 'rgba(18, 28, 60, 0.5)',
    shadowPopover: '0 10px 32px rgba(35, 60, 130, 0.22)',
  },
  dark: {
    background: '#0f1530',
    surface: '#1a2246',
    well: '#232c56',
    main: '#e6ecfb',
    note: '#a7b2d3',
    accent: '#5082f2',
    action: '#8fb0ff',
    actionStrong: '#b0c7ff',
    onAction: '#101733',
    danger: '#ff8a8a',
    accentSoft: '#2f3875',
    border: '#2e3969',
    done: '#ff9d43',
    onDone: '#232b3e',
    doneBorder: '#ffffff',
    doneShadow: 'rgba(35, 60, 130, 0.35)',
    deep: '#233a86',
    onDeep: '#ffffff',
    deepNote: '#c3d1f7',
    deepLine: 'rgba(255, 255, 255, 0.2)',
    sky: '#0c1230',
    skyLow: '#25326b',
    skyNote: '#d3dcf5',
    dawn: '#8a4f52',
    seaBack: '#22347a',
    foam: 'rgba(143, 176, 255, 0.18)',
    muted: '#7d8bc4',
    shade: '#111838',
    glare: '#b9cdff',
    glass: '#24357a',
    splash: '#35509f',
    bubble: 'rgba(158, 187, 255, 0.5)',
    bubbleRing: 'rgba(213, 223, 245, 0.7)',
    thumb: '#e6ecfb',
    backdrop: 'rgba(3, 6, 20, 0.65)',
    shadowPopover: '0 10px 32px rgba(0, 0, 0, 0.5)',
  },
};

// Заокруглення: картки й вікна — card, поля й плитки — control,
// усе, що натискають, — круглі. curve на iPhone робить кути м'якшими,
// як у системних застосунках
export const RADIUS = { card: 28, control: 16, full: 999 };
export const CURVE = { borderCurve: 'continuous' };
export const FONT = {
  400: 'Rubik_400Regular',
  500: 'Rubik_500Medium',
  700: 'Rubik_700Bold',
};
export const GAP = 20; // відступ від країв екрана
export const MAX_WIDTH = 560; // щоб на планшеті вміст не розтягувався
export const TAP = 44; // найменша зона під палець
export const HEADER = 56; // висота шапки без відступу під виріз екрана
export const TAB_BAR = { height: 64, gap: 12 }; // панель вкладок і місце під нею

// Рух: коли тягне палець — пружина, решта — коротка плавна зміна
export const SPRING = { duration: 400, dampingRatio: 1 };
export const EASE = [0.23, 1, 0.32, 1];
