import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { Pressable, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeOut,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/app-text';
import { CURVE, EASE, GAP, MAX_WIDTH, RADIUS, TAB_BAR, TAP } from '../theme';
import { useStyles } from './theme-context';

const ToastContext = createContext(null);
const VISIBLE_TIME = 3000;
const ACTION_TIME = 6000; // щоб встигнути натиснути Undo
const PLACE = TAB_BAR.gap * 2 + TAB_BAR.height; // над панеллю вкладок

const createStyles = colors => ({
  place: {
    position: 'absolute',
    right: 0,
    left: 0,
    alignItems: 'center',
    paddingHorizontal: GAP,
    pointerEvents: 'box-none',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    maxWidth: MAX_WIDTH - GAP * 2,
    minHeight: 48,
    paddingHorizontal: 16,
    borderRadius: RADIUS.control,
    backgroundColor: colors.main,
    boxShadow: colors.shadowPopover,
    ...CURVE,
  },
  action: { justifyContent: 'center', minWidth: TAP, minHeight: TAP },
});

const Toast = ({ text, action, onAction, onHide }) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const isStill = useReducedMotion();

  useEffect(() => {
    const timer = setTimeout(onHide, action ? ACTION_TIME : VISIBLE_TIME);
    return () => clearTimeout(timer);
  }, [action, onHide]);

  return (
    <View style={[styles.place, { bottom: insets.bottom + PLACE }]}>
      <Animated.View
        role="status"
        aria-live="polite"
        entering={(isStill ? FadeIn : FadeInDown)
          .duration(220)
          .easing(Easing.bezier(...EASE))}
        exiting={FadeOut.duration(150)}
        style={styles.toast}
      >
        <AppText color="background" style={{ flexShrink: 1 }}>
          {text}
        </AppText>
        {action && (
          <Pressable
            role="button"
            aria-label={action}
            onPress={() => {
              onHide();
              onAction();
            }}
            style={({ pressed }) => [
              styles.action,
              pressed && { opacity: 0.5 },
            ]}
          >
            <AppText weight={700} color="accentSoft">
              {action}
            </AppText>
          </Pressable>
        )}
      </Animated.View>
    </View>
  );
};

// showToast('250 ml added', { action: 'Undo', onAction })
export const ToastProvider = ({ children }) => {
  const [toast, setToast] = useState(null);
  const hide = useCallback(() => setToast(null), []);
  const showToast = useCallback(
    (text, options) =>
      setToast(current => ({ key: (current?.key ?? 0) + 1, text, ...options })),
    []
  );
  return (
    <ToastContext value={showToast}>
      {children}
      {toast && <Toast {...toast} key={toast.key} onHide={hide} />}
    </ToastContext>
  );
};

export const useToast = () => useContext(ToastContext);
