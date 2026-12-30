import { useRef, useState } from 'react';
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
import { useToast } from '../context/toast-context';
import { pickPhoto } from '../helpers/pick-photo';
import { useForm } from '../helpers/use-form';
import { checkEmail } from '../helpers/validate';

export const ProfileModal = ({ onClose }) => {
  const sheet = useRef(null);
  const emailRef = useRef(null);
  const { user, setUser } = useAuth();
  const showToast = useToast();
  const { errors, isBusy, clearError, submit } = useForm();
  const [photoError, setPhotoError] = useState('');
  const [values, setValues] = useState({
    name: user.name,
    email: user.email,
    gender: user.gender,
    avatar: user.avatar,
  });
  const [oldPassword, setOldPassword] = useState('');
  // Пароль питаємо лише для нової пошти: на неї приходить код для його скидання
  const isNewEmail =
    values.email.trim().toLowerCase() !== user.email.toLowerCase();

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

  const save = () =>
    submit(
      {
        name: values.name.trim() ? '' : 'Enter your name',
        email: checkEmail(values.email),
        oldPassword:
          isNewEmail && !oldPassword ? 'Enter your current password' : '',
      },
      async () => {
        const answer = await updateUser({
          ...values,
          ...(isNewEmail && { oldPassword }),
        });
        setUser(answer.user);
        showToast('Profile saved');
        sheet.current?.close();
      }
    );

  return (
    <AppModal ref={sheet} title="Edit profile" onClose={onClose}>
      <View style={{ gap: 20 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <Avatar name={values.name} avatar={values.avatar} size={72} />
            <TextButton
              title="Upload a photo"
              icon="upload"
              onPress={choosePhoto}
              style={{ alignSelf: 'center' }}
            />
          </View>
          <ErrorText>{photoError || errors.avatar}</ErrorText>
        </View>
        <Field
          label="Name"
          value={values.name}
          error={errors.name}
          maxLength={32}
          autoComplete="name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          onChangeText={change('name')}
        />
        <EmailField
          ref={emailRef}
          label="Email"
          value={values.email}
          error={errors.email}
          onChangeText={change('email')}
        />
        {isNewEmail && (
          <PasswordField
            label="Current password"
            placeholder="Needed to change the email"
            autoComplete="current-password"
            value={oldPassword}
            error={errors.oldPassword}
            onChangeText={text => {
              setOldPassword(text);
              clearError('oldPassword');
            }}
          />
        )}
        <View style={{ gap: 4 }}>
          <AppText size={15} weight={500}>
            Gender
          </AppText>
          <RadioGroup
            value={values.gender}
            onChange={change('gender')}
            options={[
              { value: 'woman', label: 'Woman' },
              { value: 'man', label: 'Man' },
            ]}
          />
        </View>
        <ErrorText>{errors.form}</ErrorText>
        <Button title="Save" isBusy={isBusy} onPress={save} />
      </View>
    </AppModal>
  );
};
