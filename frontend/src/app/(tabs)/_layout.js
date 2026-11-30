import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '../../ui/TabBar';
import { useTheme } from '../../ui/theme';

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="overview" />
      <Tabs.Screen name="expenses" />
      <Tabs.Screen name="loans" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
