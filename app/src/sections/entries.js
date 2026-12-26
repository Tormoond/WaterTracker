import { View } from 'react-native';
import { AppText } from '../components/app-text';
import { IconButton, TextButton } from '../components/button';
import { Icon } from '../components/svg';
import { useStyles } from '../context/theme-context';
import { formatTime } from '../helpers/format';

const createStyles = colors => ({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 50,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
});

export const Entries = ({ title, entries, onAdd, onEdit, onDelete }) => {
  const styles = useStyles(createStyles);
  return (
    <View>
      <AppText size={24} line={30} weight={500} role="heading">
        {title}
      </AppText>
      <View style={{ marginVertical: 12 }}>
        {entries.map(entry => {
          const amount = `${entry.amount} ml`;
          const time = formatTime(entry.time);
          return (
            <View key={entry.id} style={styles.item}>
              <Icon name="glass" size={26} />
              <AppText size={18} color="accent" style={{ minWidth: 60 }}>
                {amount}
              </AppText>
              <AppText size={12} style={{ flex: 1 }}>
                {time}
              </AppText>
              <IconButton
                name="edit"
                size={18}
                color="muted"
                label={`Edit ${amount}, ${time}`}
                onPress={() => onEdit(entry)}
              />
              <IconButton
                name="trash"
                size={18}
                color="danger"
                label={`Delete ${amount}, ${time}`}
                onPress={() => onDelete(entry)}
              />
            </View>
          );
        })}
        {!entries.length && <AppText color="note">No notes yet</AppText>}
      </View>
      <TextButton title="Add water" icon="plus" weight={500} onPress={onAdd} />
    </View>
  );
};
