import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

// Легкий відгук телефона. Лише разом зі зміною на екрані й не частіше
// одного разу на дію. У браузері нічого не робить
const play = (android, ios) => {
  if (Platform.OS === 'web') return;
  const answer =
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(android)
      : ios();
  answer.catch(() => {}); // телефон без вібрації — не біда
};

// бігунок або лічильник перейшов на наступну поділку
export const tick = () =>
  play(Haptics.AndroidHaptics.Segment_Tick, () => Haptics.selectionAsync());

export const success = () =>
  play(Haptics.AndroidHaptics.Confirm, () =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
  );
