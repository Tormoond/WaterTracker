import { useEffect, useImperativeHandle, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { useStyles } from '../context/theme-context';
import { CURVE, EASE, GAP, MAX_WIDTH, RADIUS, SPRING, TAP } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';

const HIDE_TIME = 200;

const createStyles = colors => ({
  screen: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  backdrop: { backgroundColor: colors.backdrop },
  sheet: {
    flexShrink: 1,
    width: '100%',
    maxWidth: MAX_WIDTH,
    borderTopLeftRadius: RADIUS.card,
    borderTopRightRadius: RADIUS.card,
    backgroundColor: colors.background,
    ...CURVE,
  },
  // під пружиною видно край аркуша, тож продовжуємо його колір униз
  tail: {
    position: 'absolute',
    top: '100%',
    right: 0,
    left: 0,
    height: 60,
    backgroundColor: colors.background,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 5,
    marginTop: 8,
    borderRadius: RADIUS.full,
    backgroundColor: colors.border,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    minHeight: TAP,
    paddingTop: 4,
    paddingLeft: GAP,
    paddingRight: GAP - 12,
  },
});

// Аркуш знизу екрана. Закривається хрестиком, дотиком до тла, кнопкою «Назад»
// або рухом заголовка вниз. ref.current.close(дія) — сховати й потім виконати
export const AppModal = ({ ref, title, onClose, children }) => {
  const styles = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  const window = useWindowDimensions();
  const isStill = useReducedMotion(); // без руху аркуш просто проявляється
  const shown = useSharedValue(0); // 1 — відкрито
  const drag = useSharedValue(0); // наскільки відтягнули вниз
  const isClosing = useRef(false);
  const height = useRef(window.height);

  useEffect(() => {
    shown.value = isStill
      ? withTiming(1, { duration: 150 })
      : withSpring(1, SPRING);
  }, [shown, isStill]);

  const close = (action = onClose) => {
    if (isClosing.current) return;
    isClosing.current = true;
    const run = typeof action === 'function' ? action : onClose;
    shown.value = withTiming(
      0,
      { duration: HIDE_TIME, easing: Easing.bezier(...EASE) },
      () => scheduleOnRN(run)
    );
  };
  useImperativeHandle(ref, () => ({ close }));

  // Обробник жесту створюється один раз, тож свіжу функцію бере звідси
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });

  const [responder] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponder: (event, { dx, dy }) =>
        Math.abs(dy) > 4 && Math.abs(dy) > Math.abs(dx),
      onPanResponderMove: (event, { dy }) => {
        drag.value = dy > 0 ? dy : dy * 0.15; // угору — пружний край
      },
      onPanResponderRelease: (event, { dy, vy }) => {
        if (dy > height.current * 0.3 || (dy > 8 && vy > 0.6)) {
          latest.current();
          return;
        }
        drag.value = withSpring(0, { ...SPRING, velocity: vy * 1000 });
      },
      onPanResponderTerminate: () => {
        drag.value = withSpring(0, SPRING);
      },
    })
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity:
      shown.value *
      interpolate(drag.value, [0, window.height], [1, 0.2], 'clamp'),
  }));
  const sheetStyle = useAnimatedStyle(() =>
    isStill
      ? { opacity: shown.value }
      : {
          transform: [
            { translateY: (1 - shown.value) * window.height + drag.value },
          ],
        }
  );

  return (
    <Modal
      transparent
      visible
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={() => close()}
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, styles.backdrop, backdropStyle]}
      />
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.screen, { paddingTop: insets.top + 24 }]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          aria-label="Close"
          onPress={() => close()}
        />
        <Animated.View
          style={[styles.sheet, sheetStyle]}
          onLayout={({ nativeEvent }) => {
            height.current = nativeEvent.layout.height;
          }}
        >
          <View {...responder.panHandlers}>
            <View style={styles.grabber} />
            <View style={styles.head}>
              <AppText
                size={22}
                line={28}
                weight={700}
                role="heading"
                style={{ flexShrink: 1 }}
              >
                {title}
              </AppText>
              <IconButton
                name="close"
                label="Close window"
                color="note"
                onPress={() => close()}
              />
            </View>
          </View>
          <ScrollView
            style={{ flexGrow: 0 }}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingTop: 12,
              paddingHorizontal: GAP,
              paddingBottom: insets.bottom + 20,
            }}
          >
            {children}
          </ScrollView>
          <View style={styles.tail} />
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
