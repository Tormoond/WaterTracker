import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { launchImageLibraryAsync } from 'expo-image-picker';

const SIZE = 160;

// Повертає маленьке квадратне фото як data URL або null, якщо не вибрали
export const pickPhoto = async () => {
  const { canceled, assets } = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: true,
    aspect: [1, 1],
  });
  if (canceled) return null;

  const { uri, width, height } = assets[0];
  const side = Math.min(width, height);
  const image = await ImageManipulator.manipulate(uri)
    .crop({
      originX: Math.floor((width - side) / 2),
      originY: Math.floor((height - side) / 2),
      width: side,
      height: side,
    })
    .resize({ width: SIZE, height: SIZE })
    .renderAsync();
  const { base64 } = await image.saveAsync({
    format: SaveFormat.JPEG,
    compress: 0.85,
    base64: true,
  });
  // На деяких платформах base64 приходить одразу з префіксом
  return `data:image/jpeg;base64,${base64.replace(/^data:[^,]*,/, '')}`;
};
