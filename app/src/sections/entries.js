import { Pressable, View } from 'react-native';
import { AppText } from '../components/app-text';
import { IconButton, TextButton } from '../components/button';
import { Skeleton } from '../components/skeleton';
import { Icon } from '../components/svg';
import { useStyles } from '../context/theme-context';
import { formatTime, getVessel } from '../helpers/format';
import { CURVE, RADIUS } from '../theme';

const createStyles = colors => ({
  list: {
    marginTop: 12,
    borderRadius: RADIUS.card,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...CURVE,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    paddingRight: 6,
  },
  line: { borderTopWidth: 1, borderTopColor: colors.border },
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 64,
    paddingLeft: 12,
  },
  vessel: {
    padding: 8,
    borderRadius: RADIUS.full,
    backgroundColor: colors.well,
  },
  pressed: { backgroundColor: colors.well },
  empty: { alignItems: 'center', gap: 4, padding: 24 },
});

const Item = ({ entry, isFirst, onEdit, onDelete }) => {
  const styles = useStyles(createStyles);
  const amount = `${entry.amount} ml`;
  const time = formatTime(entry.time);
  return (
    <View style={[styles.item, !isFirst && styles.line]}>
      <Pressable
        role="button"
        aria-label={`Edit ${amount}, ${time}`}
        disabled={entry.isNew}
        onPress={() => onEdit(entry)}
        style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      >
        <View style={styles.vessel}>
          <Icon name={getVessel(entry.amount)} size={24} />
        </View>
        <AppText size={18} weight={500} style={{ minWidth: 76 }}>
          {amount}
        </AppText>
        <AppText size={15} color="note">
          {time}
        </AppText>
      </Pressable>
      <IconButton
        name="trash"
        size={20}
        color="note"
        label={`Delete ${amount}, ${time}`}
        disabled={entry.isNew}
        onPress={() => onDelete(entry)}
      />
    </View>
  );
};

// entries — null, доки дані завантажуються. Натиснули запис — редагуємо його.
// hint — підказка для порожнього дня, onAdd — кнопка під списком (за потреби)
export const Entries = ({ title, entries, hint, onAdd, onEdit, onDelete }) => {
  const styles = useStyles(createStyles);
  return (
    <View>
      <AppText size={20} line={26} weight={700} role="heading">
        {title}
      </AppText>
      <View style={styles.list}>
        {!entries &&
          [0, 1, 2].map(index => (
            <View key={index} style={[styles.link, index > 0 && styles.line]}>
              <Skeleton width={40} height={40} radius={20} />
              <Skeleton width={150} height={16} />
            </View>
          ))}
        {entries?.map((entry, index) => (
          <Item
            key={entry.id}
            entry={entry}
            isFirst={index === 0}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
        {entries?.length === 0 && (
          <View style={styles.empty}>
            <AppText weight={500}>No notes yet</AppText>
            <AppText size={15} color="note" style={{ textAlign: 'center' }}>
              {hint}
            </AppText>
          </View>
        )}
      </View>
      {onAdd && (
        <TextButton
          title="Add water"
          icon="plus"
          onPress={onAdd}
          style={{ marginTop: 8 }}
        />
      )}
    </View>
  );
};
