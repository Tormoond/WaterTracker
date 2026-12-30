import { useEffect, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeOut,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { AnimatedBottle, toLevel } from '../components/animated-bottle';
import { AppText } from '../components/app-text';
import { Button } from '../components/button';
import { PressableScale } from '../components/pressable-scale';
import { Skeleton } from '../components/skeleton';
import { Icon } from '../components/svg';
import { WaterSlider } from '../components/water-slider';
import { useStyles } from '../context/theme-context';
import { formatLiters, formatToday } from '../helpers/format';
import { success, tick } from '../helpers/haptics';
import { CURVE, EASE, RADIUS } from '../theme';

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
  norma: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: RADIUS.control,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  normaValue: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: {
    gap: 12,
    padding: 16,
    paddingTop: 8,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  scale: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: -8,
    paddingHorizontal: 4,
  },
  quick: { flexDirection: 'row', gap: 8 },
  quickButton: { flex: 1, paddingHorizontal: 4 },
});

// 30% -> мл, кратні 50. Правий край — рівно норма
const toTotal = (percent, norma) =>
  percent >= 100
    ? norma
    : Math.min(Math.round((percent * norma) / 100 / STEP) * STEP, norma);

const Status = ({ norma, total, percent }) => {
  if (percent < 100) {
    return (
      <AppText color="note">{`${norma - total} ml left to the norma`}</AppText>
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
      <AppText size={22} line={28} weight={700} color="action">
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
  const window = useWindowDimensions();
  const percent = day?.percent ?? 0;
  const level = useSharedValue(toLevel(0));
  const position = useSharedValue(0);
  const [dragTotal, setDragTotal] = useState(null); // мл, доки рухаємо
  const [isSaving, setIsSaving] = useState(false);
  const [settleKey, setSettleKey] = useState(0);
  const isMounted = useRef(true);

  useEffect(() => {
    position.value = withTiming(percent, { duration: 500 });
  }, [position, percent, settleKey]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
    };
  }, []);

  const move = shown => {
    position.value = shown;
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

  return (
    <View>
      <AppText size={15} color="note">
        {formatToday()}
      </AppText>
      <View style={styles.top}>
        {day ? (
          <AppText
            size={44}
            line={52}
            weight={700}
            numberOfLines={1}
            style={[styles.digits, { flexShrink: 1 }]}
          >
            {formatLiters(shownTotal)}
          </AppText>
        ) : (
          <Skeleton width={128} height={40} style={{ marginVertical: 6 }} />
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
          <AppText size={18} weight={700} color="action">
            {`${change > 0 ? '+' : '−'}${Math.abs(change)} ml`}
          </AppText>
        )}
        {day && change === 0 && <Status {...day} />}
        {!day && !hasError && <Skeleton width={160} height={16} />}
      </View>
      <View style={{ alignItems: 'center', marginBottom: 12 }} aria-hidden>
        <AnimatedBottle
          // на низькому екрані менша, щоб кнопки під нею було видно одразу
          width={Math.min(Math.max(window.height * 0.27, 150), 260)}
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
      <View style={styles.card}>
        <WaterSlider
          position={position}
          percent={percent}
          isDisabled={!day || isSaving}
          onDrag={drag}
          onDrop={drop}
          onCancel={settle}
        />
        <View style={styles.scale}>
          <AppText size={13} color="note">
            0%
          </AppText>
          <AppText weight={700} color="action" style={styles.digits}>
            {`${shownPercent}%`}
          </AppText>
          <AppText size={13} color="note">
            100%
          </AppText>
        </View>
        <View style={styles.quick}>
          {QUICK_AMOUNTS.map(amount => (
            <Button
              key={amount}
              title={`+${amount} ml`}
              label={`Add ${amount} ml`}
              kind="secondary"
              disabled={!day}
              onPress={() => {
                tick();
                onQuickAdd(amount);
              }}
              style={styles.quickButton}
            />
          ))}
        </View>
        <Button title="Add water" icon="plus" onPress={onAdd} />
      </View>
    </View>
  );
};
