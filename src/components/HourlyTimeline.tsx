import React from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {AlertTriangle, Check, Plus, Trash2} from 'lucide-react-native';
import type {AppData, EventColor} from '../domain/types';
import {
  defaultEndTime,
  getConflictingScheduleIds,
  isImportantEventColor,
  resolveEventColor,
} from '../infrastructure/appDataStore';

// Unified timeline item shape shared between TodayScreen and CalendarScreen (Schedule tab).
export type TimelineItem = {
  id: string;
  title: string;
  start: string;
  end: string;
  notes: string;
  completed: boolean;
  color: EventColor;
  subtitle: string;
  date: string;
  syncId?: string;
};

export const importantEventStyles = (color: EventColor) => {
  if (color === 'red') {
    return {
      card: 'border-[#FECACA] border-l-[#DC2626] bg-[#FEF2F2]',
      pill: 'bg-[#FEE2E2] border-[#FECACA]',
      pillText: 'text-[#DC2626]',
      badgeBg: 'bg-[#FEE2E2]',
      badgeText: 'text-[#B91C1C]',
      dot: 'bg-[#DC2626]',
      dotHex: '#DC2626',
      label: 'Red',
    };
  }
  if (color === 'green') {
    return {
      card: 'border-[#BBF7D0] border-l-[#16A34A] bg-[#F0FDF4]',
      pill: 'bg-[#DCFCE7] border-[#BBF7D0]',
      pillText: 'text-[#16A34A]',
      badgeBg: 'bg-[#DCFCE7]',
      badgeText: 'text-[#15803D]',
      dot: 'bg-[#16A34A]',
      dotHex: '#16A34A',
      label: 'Green',
    };
  }
  return {
    card: 'border-[#BFDBFE] border-l-[#2563EB] bg-[#EFF6FF]',
    pill: 'bg-[#DBEAFE] border-[#BFDBFE]',
    pillText: 'text-[#2563EB]',
    badgeBg: 'bg-[#DBEAFE]',
    badgeText: 'text-[#1D4ED8]',
    dot: 'bg-[#2563EB]',
    dotHex: '#2563EB',
    label: 'Blue',
  };
};

// Shared indicator dot row preserving accent colors and contrast rings on selected dark cells.
export function CalendarDotRow({
  colors,
  isSelected,
  dateKey,
}: {
  colors: EventColor[];
  isSelected: boolean;
  dateKey: string;
}) {
  if (!colors.length) return null;
  return (
    <View className="mt-1 flex-row items-center gap-0.5">
      {colors.map((color, dotIdx) => {
        const isImportant = isImportantEventColor(color);
        const backgroundColor = isImportant
          ? importantEventStyles(color).dotHex
          : isSelected
            ? 'rgba(255, 255, 255, 0.45)'
            : '#8E9089';
        return (
          <View
            key={`${dateKey}-dot-${dotIdx}`}
            style={{
              width: isSelected && isImportant ? 8 : 6,
              height: isSelected && isImportant ? 8 : 6,
              borderRadius: 9999,
              backgroundColor,
              ...(isSelected && isImportant
                ? {borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.75)'}
                : {}),
            }}
          />
        );
      })}
    </View>
  );
}

// Derive normalized TimelineItems for any date, preserving bidirectional Today/Schedule parity.
export function buildTimelineItemsForDate(
  data: AppData,
  targetDate: string,
  todayStr: string,
): TimelineItem[] {
  if (targetDate === todayStr) {
    return data.todayEvents.map((e) => ({
      id: e.id,
      title: e.title,
      start: e.start,
      end: e.end,
      notes: e.notes,
      completed: e.completed,
      color: e.color ?? 'none',
      subtitle: e.category,
      date: e.date || todayStr,
      syncId: e.syncId,
    }));
  }

  return data.longTermEvents
    .filter((x) => x.date === targetDate)
    .map((x) => ({
      id: x.id,
      title: x.title,
      start: x.time,
      end: x.time ? (x.endTime && x.endTime > x.time ? x.endTime : defaultEndTime(x.time)) : '',
      notes: x.notes ?? '',
      completed: Boolean(x.completed),
      color: resolveEventColor(x.color, x.tag),
      subtitle: x.tag,
      date: x.date,
      syncId: x.syncId,
    }));
}

type Props = {
  items: TimelineItem[];
  onPressItem: (id: string) => void;
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onQuickAddAtHour: (start: string, end: string) => void;
};

// Reusable Unscheduled + Early Hours + 06:00-23:00 Hourly Timeline shared by Today and Schedule.
export function HourlyTimeline({
  items,
  onPressItem,
  onToggleItem,
  onRemoveItem,
  onQuickAddAtHour,
}: Props) {
  const conflictIds = getConflictingScheduleIds(items);
  const unscheduledItems = items.filter((e) => !e.start || !e.end);
  const earlyItems = items
    .filter((e) => !!e.start && !!e.end && Number(e.start.slice(0, 2)) < 6)
    .sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));

  const renderEventCard = (e: TimelineItem, compact = false) => {
    const completed = e.completed;
    const isImportant = isImportantEventColor(e.color);
    const hasConflict = isImportant && conflictIds.has(e.id);
    const cs = isImportant ? importantEventStyles(e.color) : null;
    const isUnscheduled = !e.start || !e.end;

    return (
      <View
        key={e.id}
        className={`${compact ? 'my-1' : 'mb-2'} rounded-xl border p-2.5 ${
          cs ? `border-l-4 ${cs.card}` : 'border-dashed border-[#D3CFC7] bg-white'
        } ${hasConflict ? 'border-[#C89B54] border-l-[#C89B54]' : ''} ${completed ? 'opacity-55' : ''}`}>
        <View className="flex-row items-center gap-2.5">
          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{checked: completed}}
            className={`h-6 w-6 items-center justify-center rounded-lg border ${
              completed ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
            }`}
            onPress={() => onToggleItem(e.id)}>
            {completed && <Check size={14} strokeWidth={2.5} color="#FFFFFF" />}
          </TouchableOpacity>
          <TouchableOpacity className="min-w-0 flex-1" onPress={() => onPressItem(e.id)}>
            <View className="flex-row items-center gap-1.5">
              {cs && <View className={`h-2 w-2 rounded-full ${cs.dot}`} />}
              <Text
                numberOfLines={1}
                className={`flex-1 text-sm leading-5 ${
                  cs ? 'font-sans-extrabold text-[#1C1D1B]' : 'font-sans-semibold text-[#575852]'
                } ${completed ? 'line-through' : ''}`}>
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
                <Text className="font-sans-medium text-[11px] leading-4 text-[#6B6D67]">
                  · Routine{e.subtitle ? ` · ${e.subtitle}` : ''}
                </Text>
              )}
            </View>
            {!!e.notes && <Text className="font-sans mt-1 text-[11px] leading-5 text-[#6B6D67]">{e.notes}</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onRemoveItem(e.id)} className="rounded-lg p-1.5">
            <Trash2 size={15} strokeWidth={1.9} color="#A8443A" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <>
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
          const hourItems = items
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
                    onQuickAddAtHour(start, end);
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
