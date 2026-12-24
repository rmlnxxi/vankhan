import { Pressable } from 'react-native';
import Icon from './Icon';
import { useFav } from '../lib/store';

// Nút "Lưu" trên thanh tiêu đề
export default function FavButton({ href }) {
  const [on, toggle] = useFav(href);
  return (
    <Pressable onPress={toggle} hitSlop={12} accessibilityRole="button" accessibilityLabel={on ? 'Bỏ lưu bài' : 'Lưu bài'} style={{ padding: 6 }}>
      <Icon name="heart" size={24} color="#fff" fill={on ? '#fff' : 'none'} />
    </Pressable>
  );
}
