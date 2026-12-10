import { Tabs } from 'expo-router';
import { CalendarBlank, ClipboardText, House, UserCircle, UsersThree } from 'phosphor-react-native';
import { useTranslation } from 'react-i18next';

import { colors, fonts } from '@/theme/tokens';

/** Bottom navigation: Home, Students, Attendance, Calendar, Profile (Figma "Navigation bar"). */
export function TabsLayout() {
  const { t } = useTranslation();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accentText,
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
        // 5 tabs share 360 pt: no side padding, so "Attendance" (the longest label) fits at 12 pt.
        tabBarItemStyle: { paddingHorizontal: 0 },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
      }}>
      <Tabs.Screen name="home" options={{ title: t('tabs.home'), tabBarIcon: ({ color }) => <House color={color as string} size={24} /> }} />
      <Tabs.Screen name="students" options={{ title: t('tabs.students'), tabBarIcon: ({ color }) => <UsersThree color={color as string} size={24} /> }} />
      <Tabs.Screen name="attendance" options={{ title: t('tabs.attendance'), tabBarIcon: ({ color }) => <ClipboardText color={color as string} size={24} /> }} />
      <Tabs.Screen name="calendar" options={{ title: t('tabs.calendar'), tabBarIcon: ({ color }) => <CalendarBlank color={color as string} size={24} /> }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile'), tabBarIcon: ({ color }) => <UserCircle color={color as string} size={24} /> }} />
    </Tabs>
  );
}
