import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { C, F } from '../../theme';

const tab = (title, icon) => ({
  title,
  tabBarLabel: title,
  tabBarIcon: ({ color }) => <Icon name={icon} size={24} color={color} />,
});

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.brand },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: F.serifBold, fontSize: 18 },
        tabBarActiveTintColor: C.brand,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.surface, borderTopColor: C.line, height: 62 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ ...tab('Văn khấn', 'book'), headerTitle: 'Văn Khấn' }} />
      <Tabs.Screen name="lich" options={tab('Lịch âm', 'calendar')} />
      <Tabs.Screen name="nhac" options={tab('Nhắc lịch', 'bell')} />
      <Tabs.Screen name="da-luu" options={tab('Đã lưu', 'heart')} />
    </Tabs>
  );
}
