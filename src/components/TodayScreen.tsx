import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {Check, Plus, Trash2} from 'lucide-react-native';
import type {AppData} from '../domain/types';

// Today Schedule screen: KPI summary cards, 06:00-23:00 hourly slots, category colors, and quick-add per hour.
type Props = {
  data: AppData;
  clock: string;
  onOpenToday: (id?: string, start?: string, end?: string) => void;
  onToggleToday: (id: string) => void;
  onRemoveToday: (id: string) => void;
};

const categoryStyle = (category: string) => {
  if (category === 'study') return {card: 'border-[#C7D8CB] border-l-[#4A6B53] bg-[#E9F0EA]', dot: 'bg-[#4A6B53]', text: 'text-[#1C1D1B]'};
  if (category === 'personal') return {card: 'border-[#D5D1CE] border-l-[#596654] bg-[#EFECE6]', dot: 'bg-[#596654]', text: 'text-[#1C1D1B]'};
  if (category === 'health') return {card: 'border-[#E4D7BE] border-l-[#8C6D3F] bg-[#F5EFE3]', dot: 'bg-[#8C6D3F]', text: 'text-[#1C1D1B]'};
  return {card: 'border-[#CFD6C9] border-l-[#242824] bg-[#ECEFE8]', dot: 'bg-[#242824]', text: 'text-[#1C1D1B]'};
};

export function TodayScreen({data, clock, onOpenToday, onToggleToday, onRemoveToday}: Props) {
  const totalCount = data.todayEvents.length;
  const completedCount = data.todayEvents.filter((e) => e.completed).length;
  const weekday = new Date().toLocaleDateString('en-US', {weekday: 'long'});

  return (
    <>
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1">
          <View className="flex-row items-center gap-2">
            <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Today Schedule</Text>
            <View className="rounded-full bg-[#EFECE6] px-2.5 py-0.5">
              <Text className="font-sans-bold text-[11px] text-[#6B6D67]">{weekday}</Text>
            </View>
          </View>
          <Text className="font-sans mt-0.5 text-xs leading-5 text-[#6B6D67]">06:00 AM – 11:00 PM daily time blocks</Text>
        </View>
      </View>

      {/* 3 Summary KPI Cards */}
      <View className="mb-4 flex-row gap-2">
        <View className="flex-1 rounded-2xl border border-[#E5E2DC] bg-white p-3">
          <Text className="font-sans-bold text-[10px] uppercase text-[#6B6D67]">Total</Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-extrabold tabular-nums mt-1 text-xl text-[#1C1D1B]">
            {totalCount}
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-[#C7D8CB] bg-[#E9F0EA] p-3">
          <Text className="font-sans-bold text-[10px] uppercase text-[#4A6B53]">Completed</Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-extrabold tabular-nums mt-1 text-xl text-[#1C1D1B]">
            {completedCount}
          </Text>
        </View>
        <View className="flex-1 rounded-2xl border border-[#E4D7BE] bg-[#F5EFE3] p-3">
          <Text className="font-sans-bold text-[10px] uppercase text-[#8C6D3F]">Local Time</Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-extrabold tabular-nums mt-1 text-xl text-[#1C1D1B]">
            {clock}
          </Text>
        </View>
      </View>

      <TouchableOpacity
        className="mb-5 flex-row items-center justify-center gap-1.5 rounded-2xl bg-[#242824] py-3.5 shadow-sm active:opacity-90"
        onPress={() => onOpenToday()}>
        <Plus size={16} strokeWidth={2.4} color="#FFFFFF" />
        <Text className="font-sans-extrabold text-white">Add schedule</Text>
      </TouchableOpacity>

      <View className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
        <View className="flex-row items-center justify-between border-b border-[#E5E2DC] bg-[#EFECE6]/70 px-3 py-2">
          <Text className="font-sans-medium text-[11px] text-[#6B6D67]">Tap + in any hour to quick-add</Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums text-[11px] text-[#6B6D67]">
            06:00 – 23:00
          </Text>
        </View>
        {Array.from({length: 18}, (_, i) => i + 6).map((hour) => {
          const hourItems = data.todayEvents
            .filter((e) => Number(e.start.slice(0, 2)) === hour)
            .sort((a, b) => a.start.localeCompare(b.start));
          const label = `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
          return (
            <View key={hour} className="min-h-[64px] flex-row border-b border-[#E5E2DC]/60">
              <Text
                style={{fontVariant: ['tabular-nums']}}
                className="font-sans-semibold tabular-nums w-[74px] shrink-0 border-r border-[#E5E2DC] pr-2.5 pt-3 text-right text-[11px] text-[#6B6D67]">
                {label}
              </Text>
              <View className="min-h-[64px] flex-1 justify-center px-2 py-1.5">
                {hourItems.map((e) => {
                  const completed = e.completed;
                  const cs = categoryStyle(e.category);
                  return (
                    <View
                      key={e.id}
                      className={`my-1 rounded-xl border border-l-4 p-2.5 ${cs.card} ${completed ? 'opacity-55' : ''}`}>
                      <View className="flex-row items-center gap-2.5">
                        <TouchableOpacity
                          accessibilityRole="checkbox"
                          accessibilityState={{checked: completed}}
                          className={`h-6 w-6 items-center justify-center rounded-lg border ${
                            completed ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
                          }`}
                          onPress={() => onToggleToday(e.id)}>
                          {completed && <Check size={14} strokeWidth={2.5} color="#FFFFFF" />}
                        </TouchableOpacity>
                        <TouchableOpacity className="min-w-0 flex-1" onPress={() => onOpenToday(e.id)}>
                          <View className="flex-row items-center gap-1.5">
                            <View className={`h-2 w-2 rounded-full ${cs.dot}`} />
                            <Text
                              numberOfLines={1}
                              className={`font-sans-extrabold flex-1 text-sm leading-5 ${cs.text} ${completed ? 'line-through' : ''}`}>
                              {e.title}
                            </Text>
                          </View>
                          <Text
                            style={{fontVariant: ['tabular-nums']}}
                            className="font-sans-medium tabular-nums mt-1 text-[11px] leading-4 text-[#6B6D67]">
                            {e.start} – {e.end} · {e.category}
                          </Text>
                          {!!e.notes && <Text className="font-sans mt-0.5 text-[11px] leading-5 text-[#6B6D67]">{e.notes}</Text>}
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => onRemoveToday(e.id)} className="rounded-lg p-1.5">
                          <Trash2 size={15} strokeWidth={1.9} color="#A8443A" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
                <TouchableOpacity
                  className="mt-0.5 flex-row items-center justify-end gap-1 rounded-lg px-2 py-1"
                  onPress={() => {
                    const start = `${String(hour).padStart(2, '0')}:00`;
                    const end = hour === 23 ? '23:59' : `${String(hour + 1).padStart(2, '0')}:00`;
                    onOpenToday(undefined, start, end);
                  }}>
                  <Plus size={12} strokeWidth={2.2} color="#596654" />
                  <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-semibold tabular-nums text-[11px] text-[#596654]">
                    Add at {label}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          );
        })}
      </View>
    </>
  );
}
