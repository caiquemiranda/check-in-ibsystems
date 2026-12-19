import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { PunchSyncProvider } from '@/features/punch/punch-sync'
import { useClockCalibration } from '@/features/punch/use-clock-calibration'
import { colors } from '@/theme'

type IconName = ComponentProps<typeof Ionicons>['name']

type TabIconProps = { color: ColorValue; focused: boolean; size: number }

function tabIcon(name: IconName, focusedName: IconName) {
  return function TabIcon({ color, focused, size }: TabIconProps) {
    return <Ionicons name={focused ? focusedName : name} size={size} color={String(color)} />
  }
}

export default function AppTabs() {
  const insets = useSafeAreaInsets()
  useClockCalibration()

  return (
    <PunchSyncProvider>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            height: 72 + insets.bottom,
            paddingTop: 6,
            paddingBottom: 6 + insets.bottom,
          },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600', lineHeight: 16 },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{ title: 'Início', tabBarIcon: tabIcon('time-outline', 'time') }}
        />
        <Tabs.Screen
          name="history"
          options={{ title: 'Histórico', tabBarIcon: tabIcon('list-outline', 'list') }}
        />
        <Tabs.Screen
          name="timesheet"
          options={{ title: 'Espelho', tabBarIcon: tabIcon('calendar-outline', 'calendar') }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: 'Perfil', tabBarIcon: tabIcon('person-outline', 'person') }}
        />
      </Tabs>
    </PunchSyncProvider>
  )
}
