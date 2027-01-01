import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AnimatedBottle, toLevel } from '../components/animated-bottle';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { PressableScale } from '../components/pressable-scale';
import { getShore, Scene, SceneFront } from '../components/scene';
import { Skeleton } from '../components/skeleton';
import { Icon } from '../components/svg';
import { WaterSlider } from '../components/water-slider';
import { useStyles, useTheme } from '../context/theme-context';
import { formatLiters, formatToday, getVessel } from '../helpers/format';
import { success, tick } from '../helpers/haptics';
import { CURVE, EASE, GAP, HEADER, MAX_WIDTH, RADIUS } from '../theme';

const STEP = 50; // мл; бігунок рухає воду такими кроками
const QUICK_AMOUNTS = [200, 250, 500];
const WELL_DONE_DELAY = 1600; // вода хлюпнула, кришка впала на місце

const createStyles = colors => ({
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 4,
  },
  digits: { fontVariant: ['tabular-nums'] },
  status: { minHeight: 28, justifyContent: 'center' },
  bottle: { alignItems: 'center', marginTop: 4 },
  norma: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: RADIUS.control,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  normaValue: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: {
    gap: 12,
    padding: 16,
    paddingTop: 12,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  scale: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -10,
    paddingHorizontal: 4,
  },
  quick: { flexDirection: 'row', gap: 8 },
  // плитка з посудиною: скільки води додати одним дотиком
  quickButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 76,
    borderRadius: RADIUS.control,
    backgroundColor: colors.border,
    ...CURVE,
  },
});

// 30% -> мл, кратні 50. Правий край — рівно норма
const toTotal = (percent, norma) =>
  percent >= 100
    ? norma
    : Math.min(Math.round((percent * norma) / 100 / STEP) * STEP, norma);

const Status = ({ norma, total, percent }) => {
  if (percent < 100) {
    return (
      <AppText color="skyNote">
        {`${norma - total} ml left to the norma`}
      </AppText>
    );
  }
  return (
    <Animated.View
      role="status"
      aria-live="polite"
      entering={ZoomIn.delay(WELL_DONE_DELAY)
        .duration(280)
        .easing(Easing.bezier(...EASE))}
      exiting={FadeOut.duration(150)}
      style={{ alignSelf: 'flex-start' }}
    >
      <AppText size={22} line={28} weight={700} color="actionStrong">
        Well done!
      </AppText>
    </Animated.View>
  );
};

// day — null, доки дані завантажуються; hasError — завантажити не вдалося.
// onQuickAdd(мл) одразу записує воду, onAdd відкриває вікно з часом і кількістю,
// onChangeTotal(мл) зберігає нову кількість води за день
export const Daily = ({
  norma,
  day,
  hasError,
  fallKey,
  onEditNorma,
  onQuickAdd,
  onAdd,
  onChangeTotal,
  onGoal,
}) => {
  const styles = useStyles(createStyles);
  const { colors } = useTheme();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const percent = day?.percent ?? 0;
  const level = useSharedValue(toLevel(0));
  const position = useSharedValue(0);
  const light = useSharedValue(0); // сходить повільніше за бігунок
  const [dragTotal, setDragTotal] = useState(null); // мл, доки рухаємо
  const [isSaving, setIsSaving] = useState(false);
  const [settleKey, setSettleKey] = useState(0);
  const isMounted = useRef(true);

  useEffect(() => {
    position.value = withTiming(percent, { duration: 500 });
    light.value = withTiming(percent, {
      duration: 1100,
      easing: Easing.bezier(...EASE),
    });
  }, [position, light, percent, settleKey]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const move = shown => {
    position.value = shown;
    light.value = shown;
    level.value = toLevel(shown);
  };
  // Норму перевиконано, а бігунок праворуч: це не зміна
  const getChange = total =>
    total === day.norma && day.total > total ? 0 : total - day.total;
  const drag = shown => {
    const total = toTotal(shown, day.norma);
    move(shown);
    if (dragTotal !== null && total !== dragTotal) tick();
    setDragTotal(total);
  };
  const settle = () => {
    setDragTotal(null);
    setSettleKey(key => key + 1);
  };
  const drop = async shown => {
    const total = toTotal(shown, day.norma);
    if (getChange(total) === 0) {
      settle();
      return;
    }
    move((total / day.norma) * 100);
    setDragTotal(total);
    setIsSaving(true);
    await onChangeTotal(total);
    if (!isMounted.current) return;
    setIsSaving(false);
    settle();
  };

  const change = dragTotal === null ? 0 : getChange(dragTotal);
  const shownTotal = change === 0 ? day?.total : dragTotal;
  const shownPercent =
    dragTotal === null ? percent : Math.floor((dragTotal / day.norma) * 100);

  const isFull = shownPercent === 100;
  // на низькому екрані менша, щоб кнопки під нею було видно одразу
  const bottleWidth = Math.min(Math.max(window.height * 0.31, 150), 270);
  // небо йде від краю до краю екрана й заходить під шапку
  const side = Math.max(window.width - MAX_WIDTH, 0) / 2 + GAP;

  return (
    <View>
      <View>
        <Scene
          bottle={bottleWidth}
          level={light}
          isFull={isFull}
          style={{
            top: -(insets.top + HEADER + 12),
            right: -side,
            bottom: 0,
            left: -side,
          }}
        />
        <AppText size={15} color="skyNote">
          {formatToday()}
        </AppText>
        <View style={styles.top}>
          {day ? (
            <AppText
              size={52}
              line={56}
              weight={700}
              numberOfLines={1}
              style={[styles.digits, { flexShrink: 1 }]}
            >
              {formatLiters(shownTotal)}
            </AppText>
          ) : (
            <Skeleton width={148} height={44} style={{ marginVertical: 6 }} />
          )}
          <PressableScale
            role="button"
            aria-label={`Daily norma ${formatLiters(norma)}, edit`}
            onPress={onEditNorma}
            style={styles.norma}
          >
            <AppText size={13} color="note">
              Daily norma
            </AppText>
            <View style={styles.normaValue}>
              <AppText size={20} weight={700} color="action">
                {formatLiters(norma)}
              </AppText>
              <Icon name="edit" size={18} color="action" />
            </View>
          </PressableScale>
        </View>
        <View style={styles.status}>
          {change !== 0 && (
            <AppText size={18} weight={700} color="actionStrong">
              {`${change > 0 ? '+' : '−'}${Math.abs(change)} ml`}
            </AppText>
          )}
          {day && change === 0 && <Status {...day} />}
          {!day && !hasError && <Skeleton width={160} height={16} />}
        </View>
        <View
          style={[styles.bottle, { paddingBottom: getShore(bottleWidth) }]}
          aria-hidden
        >
          <AnimatedBottle
            width={bottleWidth}
            percent={percent}
            level={level}
            isReady={Boolean(day) || hasError}
            fallKey={fallKey}
            settleKey={settleKey}
            onGoal={() => {
              success();
              onGoal();
            }}
          />
        </View>
        <SceneFront
          bottle={bottleWidth}
          color={colors.background}
          style={{ right: -side, left: -side }}
        />
      </View>
      <View style={styles.card}>
        <WaterSlider
          position={position}
          percent={percent}
          isFull={isFull}
          isDisabled={!day || isSaving}
          onDrag={drag}
          onDrop={drop}
          onCancel={settle}
        />
        <View style={styles.scale}>
          <AppText size={13} color="note">
            0%
          </AppText>
          <AppText size={18} weight={700} color="action" style={styles.digits}>
            {`${shownPercent}%`}
          </AppText>
          <AppText size={13} color="note">
            100%
          </AppText>
        </View>
        <View style={styles.quick}>
          {QUICK_AMOUNTS.map(amount => (
            <PressableScale
              key={amount}
              role="button"
              aria-label={`Add ${amount} ml`}
              disabled={!day}
              onPress={() => {
                tick();
                onQuickAdd(amount);
              }}
              style={styles.quickButton}
            >
              <Icon name={getVessel(amount)} size={28} />
              <AppText weight={500} color="actionStrong" numberOfLines={1}>
                {`+${amount} ml`}
              </AppText>
            </PressableScale>
          ))}
        </View>
        <Button title="Add water" icon="plus" onPress={onAdd} />
      </View>
    </View>
  );
};
