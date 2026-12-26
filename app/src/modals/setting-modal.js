import { useState } from 'react';
import { View } from 'react-native';
import { updateUser } from '../api';
import { AppModal } from '../components/app-modal';
import { AppText } from '../components/app-text';
import { Avatar } from '../components/avatar';
import { Button, TextButton } from '../components/button';
import {
  EmailField,
  ErrorText,
  Field,
  PasswordField,
} from '../components/field';
import { RadioGroup } from '../components/radio-group';
import { useAuth } from '../context/auth-context';
import { pickPhoto } from '../helpers/pick-photo';
import { useForm } from '../helpers/use-form';
import { checkEmail, checkPassword, checkRepeat } from '../helpers/validate';

const BOLD = { size: 18, weight: 500 };

export const SettingModal = ({ onClose }) => {
  const { user, setUser } = useAuth();
  const { errors, isBusy, clearError, submit } = useForm();
  const [photoError, setPhotoError] = useState('');
  const [values, setValues] = useState({
    name: user.name,
    email: user.email,
    gender: user.gender,
    avatar: user.avatar,
    oldPassword: '',
    newPassword: '',
    repeatPassword: '',
  });

  const change = field => value => {
    setValues(current => ({ ...current, [field]: value }));
    clearError(field);
  };

  const choosePhoto = async () => {
    setPhotoError('');
    try {
      const avatar = await pickPhoto();
      if (avatar) change('avatar')(avatar);
    } catch {
      setPhotoError('This file is not an image we can open');
    }
  };

  const save = () => {
    const { oldPassword, newPassword, repeatPassword, ...profile } = values;
    const checks = {
      name: profile.name.trim() ? '' : 'Enter your name',
      email: checkEmail(profile.email),
    };
    // Пароль міняємо, лише якщо заповнено хоч одне з полів
    const hasPassword = Boolean(oldPassword || newPassword || repeatPassword);
    if (hasPassword) {
      checks.oldPassword = oldPassword ? '' : 'Enter your outdated password';
      checks.newPassword = checkPassword(newPassword);
      checks.repeatPassword = checkRepeat(repeatPassword, newPassword);
    }
    submit(checks, async () => {
      const answer = await updateUser({
        ...profile,
        ...(hasPassword && { oldPassword, newPassword }),
      });
      setUser(answer.user);
      onClose();
    });
  };

  const bind = field => ({
    value: values[field],
    error: errors[field],
    onChangeText: change(field),
  });

  return (
    <AppModal title="Setting" onClose={onClose}>
      <View style={{ gap: 24 }}>
        <View style={{ gap: 8 }}>
          <AppText {...BOLD}>Your photo</AppText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar name={values.name} avatar={values.avatar} size={80} />
            <TextButton
              title="Upload a photo"
              icon="upload"
              weight={500}
              onPress={choosePhoto}
              style={{ alignSelf: 'center' }}
            />
          </View>
          <ErrorText>{photoError || errors.avatar}</ErrorText>
        </View>
        <View style={{ gap: 12 }}>
          <AppText {...BOLD}>Your gender identity</AppText>
          <RadioGroup
            value={values.gender}
            onChange={change('gender')}
            options={[
              { value: 'woman', label: 'Woman' },
              { value: 'man', label: 'Man' },
            ]}
          />
        </View>
        <Field
          label="Your name"
          labelProps={BOLD}
          maxLength={32}
          autoComplete="name"
          {...bind('name')}
        />
        <EmailField label="E-mail" labelProps={BOLD} {...bind('email')} />
        <View style={{ gap: 12 }}>
          <AppText {...BOLD}>Password</AppText>
          <PasswordField
            label="Outdated password:"
            autoComplete="current-password"
            {...bind('oldPassword')}
          />
          <PasswordField
            label="New Password:"
            autoComplete="new-password"
            {...bind('newPassword')}
          />
          <PasswordField
            label="Repeat new password:"
            autoComplete="new-password"
            {...bind('repeatPassword')}
          />
        </View>
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Save" isBusy={isBusy} onPress={save} />
      </View>
    </AppModal>
  );
};
