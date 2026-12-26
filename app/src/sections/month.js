import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from '../components/app-text';
import { Button, IconButton } from '../components/button';
import { useStyles } from '../context/theme-context';
import {
  formatLiters,
  getDateKey,
  getMonthName,
  getMonthStart,
} from '../helpers/format';
import { RADIUS } from '../theme';

const COLUMNS = 5;

const createStyles = colors => ({
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { alignItems: 'center', width: 40, gap: 4 },
  number: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 17,
    borderColor: colors.background,
    backgroundColor: colors.background,
  },
  partial: { borderColor: colors.warning },
  active: { boxShadow: colors.shadowButton },
  info: {
    position: 'absolute',
    right: 0,
    bottom: '100%',
    left: 0,
    zIndex: 1,
    gap: 16,
    marginBottom: 4,
    padding: 16,
    borderRadius: RADIUS,
    backgroundColor: colors.background,
    boxShadow: colors.shadowPopover,
  },
});

const splitRows = days => {
  const rows = [];
  for (let i = 0; i < days.length; i += COLUMNS) {
    rows.push(days.slice(i, i + COLUMNS));
  }
  return rows;
};

// onEditDay(date) відкриває записи вибраного дня
export const Month = ({ month, days, onChangeMonth, onEditDay }) => {
  const styles = useStyles(createStyles);
  const [activeDate, setActiveDate] = useState(null);
  const today = getDateKey();
  const isCurrent = month >= getMonthStart();
  const monthName = getMonthName(month);

  const switchMonth = shift => {
    setActiveDate(null);
    onChangeMonth(getMonthStart(month, shift));
  };

  const renderInfoLine = (label, value) => (
    <AppText>
      {`${label}  `}
      <AppText size={18} weight={500} color="accent">
        {value}
      </AppText>
    </AppText>
  );

  const renderDay = item => {
    const isLoaded = item.percent !== null;
    const isDisabled = item.date > today || !isLoaded;
    const isActive = item.date === activeDate;
    return (
      <Pressable
        key={item.date}
        role="button"
        aria-label={`${item.day} ${monthName}${isLoaded ? `, ${item.percent}%` : ''}`}
        aria-expanded={isActive}
        disabled={isDisabled}
        onPress={() => setActiveDate(isActive ? null : item.date)}
        style={[styles.day, isDisabled && { opacity: 0.5 }]}
      >
        <View
          style={[
            styles.number,
            // Помаранчева рамка: воду пили, але норму не виконали
            item.servings > 0 && item.percent < 100 && styles.partial,
            isActive && styles.active,
          ]}
        >
          <AppText
            size={14}
            weight={item.date === today ? 700 : 400}
            color={item.date === today ? 'accent' : 'main'}
          >
            {item.day}
          </AppText>
        </View>
        <AppText size={11} color="muted">
          {isDisabled ? ' ' : `${item.percent}%`}
        </AppText>
      </Pressable>
    );
  };

  return (
    <View>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <AppText size={24} line={30} weight={500} role="heading">
          Month
        </AppText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <IconButton
            name="chevron-left"
            label="Previous month"
            size={14}
            onPress={() => switchMonth(-1)}
          />
          <AppText
            color="accent"
            style={{ minWidth: 124, textAlign: 'center' }}
          >
            {`${monthName}, ${month.getFullYear()}`}
          </AppText>
          <IconButton
            name="chevron-right"
            label="Next month"
            size={14}
            disabled={isCurrent}
            onPress={() => switchMonth(1)}
          />
        </View>
      </View>
      <View style={{ gap: 16, marginTop: 16 }}>
        {splitRows(days).map(row => {
          const active = row.find(item => item.date === activeDate);
          return (
            <View key={row[0].date} style={active && { zIndex: 1 }}>
              <View style={styles.row}>
                {row.map(renderDay)}
                {/* порожні місця, щоб останній рядок стояв рівно */}
                {Array.from({ length: COLUMNS - row.length }, (_, index) => (
                  <View key={index} style={styles.day} />
                ))}
              </View>
              {active && (
                <View style={styles.info} aria-live="polite">
                  <AppText color="accent">{`${active.day}, ${monthName}`}</AppText>
                  {renderInfoLine('Daily norma:', formatLiters(active.norma))}
                  {renderInfoLine(
                    'Fulfillment of the daily norm:',
                    `${active.percent}%`
                  )}
                  {renderInfoLine(
                    'How many servings of water:',
                    active.servings
                  )}
                  <Button
                    title="Edit day"
                    icon="edit"
                    onPress={() => {
                      setActiveDate(null); // щоб картка не закривала місяць
                      onEditDay(active.date);
                    }}
                  />
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};
