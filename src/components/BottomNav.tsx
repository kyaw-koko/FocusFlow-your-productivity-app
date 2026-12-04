import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {Calendar, CheckSquare, Clock, Target, User} from 'lucide-react-native';
import type {Tab} from './types';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

// Bottom navigation tabs with Lucide vector icons, labels, and live count/status indicators.
type Props = {
  tab: Tab;
  pendingTasksCount: number;
  pendingTodayCount: number;
  hasActiveGoal: boolean;
  onTabChange: (id: Tab) => void;
};

export function BottomNav({tab, pendingTasksCount, pendingTodayCount, hasActiveGoal, onTabChange}: Props) {
  const insets = useSafeAreaInsets();
  const tabs: {
    id: Tab;
    label: string;
    Icon: typeof CheckSquare;
    badge?: number;
    dot?: boolean;
  }[] = [
    {id: 'tasks', label: 'Temporary', Icon: CheckSquare, badge: pendingTasksCount},
    {id: 'today', label: 'Today', Icon: Clock, badge: pendingTodayCount},
    {id: 'calendar', label: 'Schedule', Icon: Calendar},
    {id: 'goals', label: 'Goal', Icon: Target, dot: hasActiveGoal},
    {id: 'profile', label: 'Profile', Icon: User},
  ];

  return (
    <View
      className="w-full border-t border-[#E5E2DC] bg-white"
      style={{height: 62 + insets.bottom, paddingBottom: insets.bottom > 0 ? insets.bottom : 8, paddingTop: 8}}>
      <View className="mx-auto w-full max-w-5xl flex-row items-center">
        {tabs.map((item) => {
          const active = tab === item.id;
          const IconComponent = item.Icon;
          return (
            <TouchableOpacity
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{selected: active}}
              className="flex-1 items-center justify-center gap-1"
              onPress={() => onTabChange(item.id)}>
              <View className="relative items-center justify-center px-2">
                <IconComponent
                  size={20}
                  strokeWidth={active ? 2.2 : 1.75}
                  color={active ? '#242824' : '#6B6D67'}
                />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <View
                    className={`absolute -right-2.5 -top-1.5 min-w-[16px] items-center justify-center rounded-full px-1 ${
                      active ? 'bg-[#242824]' : 'bg-[#EFECE6]'
                    }`}>
                    <Text
                      style={{fontVariant: ['tabular-nums']}}
                      className={`font-sans-extrabold tabular-nums text-[9px] ${active ? 'text-white' : 'text-[#1C1D1B]'}`}>
                      {item.badge > 99 ? '99+' : item.badge}
                    </Text>
                  </View>
                )}
                {item.dot && (
                  <View className="absolute -right-1 top-0 h-2 w-2 rounded-full bg-[#8C6D3F]" />
                )}
              </View>
              <Text
                numberOfLines={1}
                className={active ? 'font-sans-extrabold text-[10px] text-[#1C1D1B]' : 'font-sans-medium text-[10px] text-[#6B6D67]'}>
                {item.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}
