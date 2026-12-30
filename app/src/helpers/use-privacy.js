import { Linking } from 'react-native';
import { useToast } from '../context/toast-context';

const SITE = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');

// Відкриває політику приватності в браузері: її текст один, на сайті
export const usePrivacy = () => {
  const showToast = useToast();
  return () => {
    if (!SITE) {
      showToast('This page will open once the site is published');
      return;
    }
    Linking.openURL(`${SITE}/privacy.html`).catch(() =>
      showToast('Could not open the browser')
    );
  };
};
