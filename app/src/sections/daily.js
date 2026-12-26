import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  FadeOut,
  useSharedValue,
  withTiming,
  ZoomIn,
} from 'react-native-reanimated';
import { AnimatedBottle, toLevel } from '../components/animated-bottle';
import { AppText } from '../components/app-text';
import { Button, TextButton } from '../components/button';
import { WaterSlider } from '../components/water-slider';
import { useStyles } from '../context/theme-context';
import { formatLiters } from '../helpers/format';
import { RADIUS } from '../theme';

const STEP = 50; // мл; бігунок рухає воду такими кроками
const WELL_DONE_DELAY = 1600; // вода хлюпнула, кришка впала на місце

const createStyles = colors => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wellDone: { flex: 1, alignItems: 'center' },
  title: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  norma: {
    minWidth: 164,
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: colors.surface,
    borderRadius: RADIUS,
    backgroundColor: colors.background,
    boxShadow: colors.shadowCard,
  },
});

// 30% -> мл, кратні 50. Правий край — рівно норма
const toTotal = (percent, norma) =>
  percent >= 100
    ? norma
    : Math.min(Math.round((percent * norma) / 100 / STEP) * STEP, norma);

// day — null, доки дані завантажуються; hasError — завантажити не вдалося.
// onChangeTotal(мл) зберігає нову кількість води за день
export const Daily = ({
  norma,
  day,
  hasError,
  fallKey,
  onEditNorma,
  onAdd,
  onChangeTotal,
  onGoal,
}) => {
  const styles = useStyles(createStyles);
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
    move(shown);
    setDragTotal(toTotal(shown, day.norma));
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
  const shownPercent =
    dragTotal === null ? percent : Math.floor((dragTotal / day.norma) * 100);

  return (
    <View>
      <View style={styles.top}>
        <View style={styles.norma}>
          <AppText size={18} weight={500}>
            My daily norma
          </AppText>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              marginTop: 8,
            }}
          >
            <AppText size={22} weight={700} color="accent">
              {formatLiters(norma)}
            </AppText>
            <TextButton
              title="Edit"
              onPress={onEditNorma}
              style={{ alignSelf: 'center' }}
            />
          </View>
        </View>
        {percent === 100 && (
          <Animated.View
            role="status"
            aria-live="polite"
            entering={ZoomIn.delay(WELL_DONE_DELAY).duration(400)}
            exiting={FadeOut.duration(200)}
            style={styles.wellDone}
          >
            <AppText
              size={28}
              line={32}
              weight={700}
              color="accent"
              style={{ textAlign: 'center' }}
            >
              Well done!
            </AppText>
          </Animated.View>
        )}
      </View>
      <View style={{ alignItems: 'center', marginTop: 8 }} aria-hidden>
        <AnimatedBottle
          width={218}
          percent={percent}
          level={level}
          isReady={Boolean(day) || hasError}
          fallKey={fallKey}
          settleKey={settleKey}
          onGoal={onGoal}
        />
      </View>
      <View style={styles.title}>
        <AppText size={18} color="accent">
          Today
        </AppText>
        {change !== 0 && (
          <AppText size={18} weight={700} color="accent">
            {`${change > 0 ? '+' : '−'}${Math.abs(change)} ml`}
          </AppText>
        )}
      </View>
      <WaterSlider
        position={position}
        percent={percent}
        isDisabled={!day || isSaving}
        onDrag={drag}
        onDrop={drop}
        onCancel={settle}
      />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <AppText size={12} color="accent">
          0%
        </AppText>
        <AppText weight={500} color="accent">{`${shownPercent}%`}</AppText>
        <AppText size={12} color="accent">
          100%
        </AppText>
      </View>
      <Button title="Add Water" icon="plus-circle" onPress={onAdd} />
    </View>
  );
};
