import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button, IconButton } from '../components/button';
import { ProgressRing } from '../components/progress-ring';
import { useStyles } from '../context/theme-context';
import {
  formatDate,
  formatLiters,
  getDateKey,
  getMonthName,
  getMonthStart,
} from '../helpers/format';
import { CURVE, GAP, RADIUS } from '../theme';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const PADDING = 12; // у картці з календарем
const MAX_RING = 38;

const createStyles = colors => ({
  card: {
    padding: PADDING,
    borderRadius: RADIUS.card,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  // небо, на якому кожен виконаний день — сонце
  sky: { backgroundColor: colors.deep },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  row: { flexDirection: 'row' },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', height: 48 },
  number: { alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', top: 0, left: 0 },
  // обраний день: рамка довкола кільця
  active: {
    position: 'absolute',
    top: -4,
    right: -4,
    bottom: -4,
    left: -4,
    borderWidth: 2,
    borderColor: colors.onDeep,
    borderRadius: RADIUS.full,
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 8,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  stat: {
    flex: 1,
    gap: 2,
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderRadius: RADIUS.control,
    backgroundColor: colors.surface,
    ...CURVE,
  },
  digits: { fontVariant: ['tabular-nums'] },
  day: { gap: 12, marginTop: 12, padding: 16 },
});

// Тижні з понеділка; null — порожнє місце до першого й після останнього дня
const splitWeeks = (month, days) => {
  const shift = (month.getDay() + 6) % 7;
  const cells = [...Array(shift).fill(null), ...days];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, index) =>
    cells.slice(index * 7, index * 7 + 7)
  );
};

const Stat = ({ label, value }) => {
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  return (
    <View style={styles.stat}>
      <AppText size={13} color="note" numberOfLines={1}>
        {label}
      </AppText>
      <AppText
        size={width < 360 ? 16 : 18}
        weight={700}
        style={styles.digits}
        numberOfLines={1}
      >
        {value}
      </AppText>
    </View>
  );
};

const Stats = ({ days, isLoaded }) => {
  const styles = useStyles(createStyles);
  const total = days.reduce((sum, day) => sum + day.total, 0);
  const drunk = days.filter(day => day.servings > 0).length;
  const done = days.filter(day => day.percent === 100).length;
  const show = value => (isLoaded ? value : '–');
  return (
    <View style={styles.stats}>
      <Stat
        label="Norma met"
        value={show(`${done} ${done === 1 ? 'day' : 'days'}`)}
      />
      <Stat
        label="Average"
        value={show(formatLiters(drunk ? total / drunk : 0, 1))}
      />
      <Stat label="Total" value={show(formatLiters(total, 1))} />
    </View>
  );
};

// onEditDay(date) відкриває записи вибраного дня
export const Month = ({ month, days, isLoaded, onChangeMonth, onEditDay }) => {
  const styles = useStyles(createStyles);
  const { width } = useWindowDimensions();
  const cellWidth = (width - (GAP + PADDING) * 2) / WEEK.length;
  const ring = Math.min(MAX_RING, Math.floor(cellWidth) - 4);
  const today = getDateKey();
  const [activeDate, setActiveDate] = useState(today);
  const isCurrent = month >= getMonthStart();
  const monthName = getMonthName(month);
  const active = isLoaded && days.find(({ date }) => date === activeDate);

  const renderDay = (item, index) => {
    if (!item) return <View key={`empty-${index}`} style={styles.cell} />;
    const isFuture = item.date > today;
    const isActive = item.date === activeDate;
    const isDone = isLoaded && item.percent === 100;
    return (
      <Pressable
        key={item.date}
        role="button"
        aria-label={`${item.day} ${monthName}${isLoaded ? `, ${item.percent}%` : ''}`}
        aria-pressed={isActive}
        disabled={isFuture || !isLoaded}
        onPress={() => setActiveDate(item.date)}
        style={({ pressed }) => [styles.cell, pressed && { opacity: 0.5 }]}
      >
        <View style={[styles.number, { width: ring, height: ring }]}>
          {!isFuture && (
            <View style={styles.ring}>
              <ProgressRing size={ring} percent={item.percent ?? 0} />
            </View>
          )}
          {isActive && isLoaded && <View style={styles.active} />}
          <AppText
            size={15}
            weight={item.date === today ? 700 : 500}
            color={isDone ? 'onDone' : isFuture ? 'deepNote' : 'onDeep'}
            maxFontSizeMultiplier={1.15}
            style={styles.digits}
          >
            {item.day}
          </AppText>
        </View>
      </Pressable>
    );
  };

  return (
    <View>
      <View style={[styles.card, styles.sky]}>
        <View style={styles.head}>
          <IconButton
            name="chevron-left"
            label="Previous month"
            size={16}
            color="onDeep"
            onPress={() => onChangeMonth(getMonthStart(month, -1))}
          />
          <AppText
            size={18}
            weight={700}
            color="onDeep"
            role="heading"
            aria-live="polite"
          >
            {`${monthName} ${month.getFullYear()}`}
          </AppText>
          <IconButton
            name="chevron-right"
            label="Next month"
            size={16}
            color="onDeep"
            disabled={isCurrent}
            onPress={() => onChangeMonth(getMonthStart(month, 1))}
          />
        </View>
        <View style={styles.row} aria-hidden>
          {WEEK.map(name => (
            <View key={name} style={[styles.cell, { height: 28 }]}>
              <AppText size={13} color="deepNote" maxFontSizeMultiplier={1.15}>
                {name}
              </AppText>
            </View>
          ))}
        </View>
        {splitWeeks(month, days).map((week, index) => (
          <View key={index} style={styles.row}>
            {week.map(renderDay)}
          </View>
        ))}
        <View style={styles.legend} aria-hidden>
          <View style={styles.legendItem}>
            <ProgressRing size={16} percent={60} />
            <AppText size={13} color="deepNote">
              Part of the norma
            </AppText>
          </View>
          <View style={styles.legendItem}>
            <ProgressRing size={16} percent={100} />
            <AppText size={13} color="deepNote">
              Norma met
            </AppText>
          </View>
        </View>
      </View>
      {active ? (
        <View style={[styles.card, styles.day]}>
          <View style={styles.head}>
            <View style={{ flexShrink: 1, gap: 2 }}>
              <AppText size={18} weight={700}>
                {active.date === today ? 'Today' : formatDate(active.date)}
              </AppText>
              <AppText size={15} color="note">
                {`${formatLiters(active.total)} of ${formatLiters(active.norma)}, servings: ${active.servings}`}
              </AppText>
            </View>
            <AppText
              size={24}
              line={30}
              weight={700}
              color="action"
              style={styles.digits}
            >
              {`${active.percent}%`}
            </AppText>
          </View>
          <Button
            title="Edit day"
            icon="edit"
            kind="secondary"
            onPress={() => onEditDay(active.date)}
          />
        </View>
      ) : (
        <View style={[styles.card, styles.day]}>
          <AppText color="note">Tap a day to see and edit its water</AppText>
        </View>
      )}
      <Stats days={days} isLoaded={isLoaded} />
    </View>
  );
};
