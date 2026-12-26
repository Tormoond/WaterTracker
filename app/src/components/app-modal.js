import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/theme-context';
import { GAP, MAX_WIDTH, RADIUS } from '../theme';
import { AppText } from './app-text';
import { IconButton } from './button';

export const AppModal = ({ title, onClose, children }) => {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      transparent
      visible
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={{
          flex: 1,
          alignItems: 'center',
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 24,
          paddingHorizontal: GAP,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
        }}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          aria-label="Close"
          onPress={onClose}
        />
        <View
          style={{
            flexShrink: 1,
            width: '100%',
            maxWidth: MAX_WIDTH,
            borderRadius: RADIUS,
            overflow: 'hidden',
            backgroundColor: colors.background,
          }}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 24,
              }}
            >
              <AppText
                size={26}
                line={32}
                weight={500}
                role="heading"
                style={{ flexShrink: 1 }}
              >
                {title}
              </AppText>
              <IconButton name="close" label="Close window" onPress={onClose} />
            </View>
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};
