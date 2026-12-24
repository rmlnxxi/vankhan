import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../../components/Icon';
import { C, F } from '../../theme';

const tab = (title, icon) => ({
  title,
  tabBarLabel: title,
  // Tab đang mở: icon nằm trong ô sáng nhẹ để dễ nhận ra
  tabBarIcon: ({ color, focused }) => (
    <View style={{ width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? 'rgba(255,255,255,0.16)' : 'transparent' }}>
      <Icon name={icon} size={23} color={color} strokeWidth={focused ? 2.1 : 1.8} />
    </View>
  ),
});

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.brand },
        headerTintColor: '#fff',
        headerTitleStyle: { fontFamily: F.serifBold, fontSize: 18 },
        // Thanh tab nền nâu như thanh tiêu đề, tách hẳn khỏi nền kem của nội dung
        tabBarActiveTintColor: C.tabOn,
        tabBarInactiveTintColor: C.tabOff,
        tabBarStyle: { backgroundColor: C.brand, borderTopWidth: 0, height: 64 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginTop: 2 },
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
