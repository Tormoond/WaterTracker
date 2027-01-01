import { useRef, useState } from 'react';
import { View } from 'react-native';
import { addEntry, deleteEntry } from '../../api';
import { ErrorBanner } from '../../components/error-banner';
import { TabScreen } from '../../components/tab-screen';
import { useAuth } from '../../context/auth-context';
import { useToast } from '../../context/toast-context';
import { addWater, reduceWater } from '../../helpers/change-total';
import { getDateKey, getTimeValue } from '../../helpers/format';
import { useDay } from '../../helpers/use-day';
import { ConfirmModal } from '../../modals/confirm-modal';
import { NormaModal } from '../../modals/norma-modal';
import { WaterModal } from '../../modals/water-modal';
import { Daily } from '../../sections/daily';
import { Entries } from '../../sections/entries';

export default function HomeScreen() {
  const { user } = useAuth();
  const { day, error, reload, showEntry } = useDay();
  const showToast = useToast();
  const scrollRef = useRef(null);
  const finishReduce = useRef(null);
  const saving = useRef(0); // скільки змін ще в дорозі до сервера
  const [fallKey, setFallKey] = useState(0);
  const [saveError, setSaveError] = useState('');
  const [modal, setModal] = useState(null); // { name, entry, amount }

  if (!user) return null; // щойно вийшли, екран уже закривається

  const close = () => setModal(null);
  const refresh = async () => {
    setSaveError('');
    await reload();
    setFallKey(key => key + 1);
  };

  // Кілька швидких змін поспіль: свіжі дані беремо після останньої,
  // щоб щойно показаний запис не блимав
  const save = async action => {
    setSaveError('');
    saving.current += 1;
    try {
      await action();
    } catch (problem) {
      setSaveError(problem.message);
    }
    saving.current -= 1;
    if (saving.current === 0) await reload();
  };

  // Вода видна одразу, а сервер зберігає її тим часом
  const quickAdd = amount => {
    const time = getTimeValue();
    const saved = addEntry({ amount, time });
    if (day.date === getDateKey()) {
      const id = `new-${Date.now()}`;
      showEntry({ id, amount, time, isNew: true });
    }
    save(async () => {
      try {
        await saved;
      } catch (problem) {
        showToast(`${amount} ml not added`);
        throw problem;
      }
    });
    showToast(`${amount} ml added`, {
      action: 'Undo',
      onAction: () =>
        save(async () => {
          const { entry } = await saved;
          await deleteEntry(entry.id);
        }),
    });
  };

  // Бігунок під пляшкою: праворуч — додаємо воду, ліворуч — питаємо,
  // чи зменшити
  const changeTotal = async total => {
    // Уже настав новий день, а на екрані ще вчорашній
    if (day.date !== getDateKey()) {
      await reload();
      return;
    }
    if (total < day.total) {
      setModal({ name: 'reduce', amount: day.total - total });
      await new Promise(resolve => {
        finishReduce.current = resolve;
      });
      return;
    }
    await save(() => addWater(total - day.total));
  };

  return (
    <View style={{ flex: 1 }}>
      <TabScreen ref={scrollRef} onRefresh={refresh}>
        <ErrorBanner>
          {error ? `${error}. Pull down to refresh` : saveError}
        </ErrorBanner>
        <Daily
          norma={user.norma}
          day={day}
          hasError={Boolean(error)}
          fallKey={fallKey}
          onEditNorma={() => setModal({ name: 'norma' })}
          onQuickAdd={quickAdd}
          onAdd={() => setModal({ name: 'water' })}
          onChangeTotal={changeTotal}
          // воду могли додати знизу екрана — піднімаємося до пляшки
          onGoal={() => scrollRef.current?.scrollTo({ y: 0 })}
        />
        <View style={{ marginTop: 28 }}>
          <Entries
            title="Today's water"
            hint="Tap one of the amounts above to add the first glass"
            entries={day?.entries ?? (error ? [] : null)}
            onEdit={entry => setModal({ name: 'water', entry })}
            onDelete={entry => setModal({ name: 'delete', entry })}
          />
        </View>
      </TabScreen>

      {modal?.name === 'water' && (
        <WaterModal entry={modal.entry} onClose={close} onSaved={reload} />
      )}
      {modal?.name === 'norma' && (
        <NormaModal onClose={close} onSaved={reload} />
      )}
      {modal?.name === 'delete' && (
        <ConfirmModal
          title="Delete entry"
          text="Are you sure you want to delete the entry?"
          action="Delete"
          onClose={close}
          onConfirm={async () => {
            try {
              await deleteEntry(modal.entry.id);
            } finally {
              await reload(); // запис уже могли видалити на іншому пристрої
            }
          }}
        />
      )}
      {modal?.name === 'reduce' && (
        <ConfirmModal
          title="Reduce water"
          text={`Reduce today's water by ${modal.amount} ml? The latest entries will change.`}
          action="Reduce"
          onClose={() => {
            close();
            finishReduce.current?.();
          }}
          onConfirm={async () => {
            try {
              await reduceWater(day.entries, modal.amount);
            } finally {
              await reload();
            }
          }}
        />
      )}
    </View>
  );
}
