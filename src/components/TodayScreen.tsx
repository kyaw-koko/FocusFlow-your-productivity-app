import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {AlertTriangle, Check, Plus, Trash2} from 'lucide-react-native';
import type {AppData, EventColor, TodayEvent} from '../domain/types';
import {getConflictingScheduleIds, isImportantEventColor} from '../infrastructure/appDataStore';

// Today Schedule screen: KPI summary cards, 06:00-23:00 hourly slots, routine vs color-coded event styling, and quick-add per hour.
type Props = {
  data: AppData;
  clock: string;
  onOpenToday: (id?: string, start?: string, end?: string) => void;
  onToggleToday: (id: string) => void;
  onRemoveToday: (id: string) => void;
};

const importantColorStyle = (color?: EventColor) => {
  if (color === 'emerald') {
    return {card: 'border-[#B9D5C6] border-l-[#3D6B52] bg-[#E7F1EC]', dot: 'bg-[#3D6B52]', badgeBg: 'bg-[#D6EADF]', badgeText: 'text-[#3D6B52]', label: 'Emerald'};
  }
  if (color === 'amber') {
    return {card: 'border-[#E8CFA3] border-l-[#9A6B2F] bg-[#FBF2E3]', dot: 'bg-[#9A6B2F]', badgeBg: 'bg-[#F5E4C6]', badgeText: 'text-[#9A6B2F]', label: 'Amber'};
  }
  if (color === 'rose') {
    return {card: 'border-[#E8BFBC] border-l-[#A8443A] bg-[#FAECEB]', dot: 'bg-[#A8443A]', badgeBg: 'bg-[#F5DBD9]', badgeText: 'text-[#A8443A]', label: 'Rose'};
  }
  return {card: 'border-[#B8C4DF] border-l-[#3B4C73] bg-[#EEF1F7]', dot: 'bg-[#3B4C73]', badgeBg: 'bg-[#DFE6F4]', badgeText: 'text-[#3B4C73]', label: 'Indigo'};
};

export function TodayScreen({data, clock, onOpenToday, onToggleToday, onRemoveToday}: Props) {
  const totalCount = data.todayEvents.length;
  const completedCount = data.todayEvents.filter((e) => e.completed).length;
  const weekday = new Date().toLocaleDateString('en-US', {weekday: 'long'});
  const conflictIds = getConflictingScheduleIds(
    data.todayEvents.map((e) => ({...e, color: e.color ?? 'none'})),
  );
  const unscheduledItems = data.todayEvents.filter((e) => !e.start || !e.end);
  const earlyItems = data.todayEvents
    .filter((e) => !!e.start && !!e.end && Number(e.start.slice(0, 2)) < 6)
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

  const renderEventCard = (e: TodayEvent, compact = false) => {
    const completed = e.completed;
    const isImportant = isImportantEventColor(e.color);
    const hasConflict = isImportant && conflictIds.has(e.id);
    const cs = isImportant ? importantColorStyle(e.color) : null;
    const isUnscheduled = !e.start || !e.end;
    return (
      <View
        key={e.id}
        className={`${compact ? 'my-1' : 'mb-2'} rounded-xl border p-2.5 ${
          cs ? `border-l-4 ${cs.card}` : 'border-[#E5E2DC] bg-white'
        } ${hasConflict ? 'border-[#C89B54] border-l-[#C89B54]' : ''} ${completed ? 'opacity-55' : ''}`}>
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
              {cs && <View className={`h-2 w-2 rounded-full ${cs.dot}`} />}
              <Text
                numberOfLines={1}
                className={`font-sans-extrabold flex-1 text-sm leading-5 text-[#1C1D1B] ${completed ? 'line-through' : ''}`}>
                {e.title}
              </Text>
              {hasConflict && (
                <View className="flex-row items-center gap-1 rounded-full border border-[#E4D7BE] bg-[#F5EFE3] px-2 py-0.5">
                  <AlertTriangle size={10} strokeWidth={2.3} color="#8C6D3F" />
                  <Text className="font-sans-bold text-[10px] text-[#8C6D3F]">Conflict</Text>
                </View>
              )}
            </View>
            <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
              <View className={`rounded-md px-1.5 py-0.5 ${cs ? 'bg-white/85' : 'bg-[#F7F6F2]'}`}>
                <Text
                  style={{fontVariant: ['tabular-nums']}}
                  className="font-sans-semibold tabular-nums text-[11px] leading-4 text-[#1C1D1B]">
                  {isUnscheduled ? 'Unscheduled' : `${e.start} - ${e.end}`}
                </Text>
              </View>
              {cs ? (
                <View className={`rounded-full px-2 py-0.5 ${cs.badgeBg}`}>
                  <Text className={`font-sans-bold text-[10px] ${cs.badgeText}`}>Important · {cs.label}</Text>
                </View>
              ) : (
                <Text className="font-sans-medium text-[11px] leading-4 text-[#6B6D67]">· Routine · {e.category}</Text>
              )}
            </View>
            {!!e.notes && <Text className="font-sans mt-1 text-[11px] leading-5 text-[#6B6D67]">{e.notes}</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onRemoveToday(e.id)} className="rounded-lg p-1.5">
            <Trash2 size={15} strokeWidth={1.9} color="#A8443A" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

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

      {unscheduledItems.length > 0 && (
        <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm">
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="font-sans-extrabold text-xs uppercase tracking-wider text-[#6B6D67]">
              Unscheduled Tasks
            </Text>
            <View className="rounded-full bg-[#EFECE6] px-2 py-0.5">
              <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-bold tabular-nums text-[10px] text-[#1C1D1B]">
                {unscheduledItems.length}
              </Text>
            </View>
          </View>
          {unscheduledItems.map((e) => renderEventCard(e))}
        </View>
      )}

      {earlyItems.length > 0 && (
        <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm">
          <Text className="font-sans-extrabold mb-2 text-xs uppercase tracking-wider text-[#6B6D67]">
            Early Hours (00:00 – 05:59)
          </Text>
          {earlyItems.map((e) => renderEventCard(e))}
        </View>
      )}

      <View className="overflow-hidden rounded-2xl border border-[#E5E2DC] bg-white shadow-sm">
        <View className="flex-row items-center justify-between border-b border-[#E5E2DC] bg-[#EFECE6]/70 px-3 py-2">
          <Text className="font-sans-medium text-[11px] text-[#6B6D67]">Tap + in any hour to quick-add</Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums text-[11px] text-[#6B6D67]">
            06:00 – 23:00
          </Text>
        </View>
        {Array.from({length: 18}, (_, i) => i + 6).map((hour) => {
          const hourItems = data.todayEvents
            .filter((e) => !!e.start && !!e.end && Number(e.start.slice(0, 2)) === hour)
            .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
          const label = `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;
          return (
            <View key={hour} className="min-h-[64px] flex-row border-b border-[#E5E2DC]/60">
              <Text
                style={{fontVariant: ['tabular-nums']}}
                className="font-sans-semibold tabular-nums w-[74px] shrink-0 border-r border-[#E5E2DC] pr-2.5 pt-3 text-right text-[11px] text-[#6B6D67]">
                {label}
              </Text>
              <View className="min-h-[64px] flex-1 justify-center px-2 py-1.5">
                {hourItems.map((e) => renderEventCard(e, true))}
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
