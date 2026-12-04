import React, {useMemo} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {AlertTriangle, Check, ChevronLeft, ChevronRight, Plus, Trash2} from 'lucide-react-native';
import type {AppData, EventColor, LongEvent} from '../domain/types';
import {
  defaultEndTime,
  getCalendarDateDotColors,
  getConflictingScheduleIds,
  isImportantEventColor,
  resolveEventColor,
} from '../infrastructure/appDataStore';
import {dateToday} from './utils';

// Calendar screen: month navigation, Today jump, day grid with colored tag markers, and selected date events.
type Props = {
  data: AppData;
  month: Date;
  selectedDate: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  onSelectedDateChange: (date: string) => void;
  onOpenCalendar: (id?: string) => void;
  onToggleCalendar: (id: string) => void;
  onRemoveCalendar: (id: string) => void;
};

const importantEventStyles = (color: EventColor) => {
  if (color === 'emerald') {
    return {
      card: 'border-[#B9D5C6] border-l-[#3D6B52] bg-[#E7F1EC]',
      pill: 'bg-[#D6EADF] border-[#B9D5C6]',
      pillText: 'text-[#3D6B52]',
      dot: 'bg-[#3D6B52]',
      dotHex: '#3D6B52',
      label: 'Growth',
    };
  }
  if (color === 'amber') {
    return {
      card: 'border-[#E8CFA3] border-l-[#9A6B2F] bg-[#FBF2E3]',
      pill: 'bg-[#F5E4C6] border-[#E8CFA3]',
      pillText: 'text-[#9A6B2F]',
      dot: 'bg-[#9A6B2F]',
      dotHex: '#9A6B2F',
      label: 'Review',
    };
  }
  if (color === 'rose') {
    return {
      card: 'border-[#E8BFBC] border-l-[#A8443A] bg-[#FAECEB]',
      pill: 'bg-[#F5DBD9] border-[#E8BFBC]',
      pillText: 'text-[#A8443A]',
      dot: 'bg-[#A8443A]',
      dotHex: '#A8443A',
      label: 'Deadline',
    };
  }
  return {
    card: 'border-[#B8C4DF] border-l-[#3B4C73] bg-[#EEF1F7]',
    pill: 'bg-[#DFE6F4] border-[#B8C4DF]',
    pillText: 'text-[#3B4C73]',
    dot: 'bg-[#3B4C73]',
    dotHex: '#3B4C73',
    label: 'Important',
  };
};

export function CalendarScreen({
  data,
  month,
  selectedDate,
  onPrevMonth,
  onNextMonth,
  onJumpToday,
  onSelectedDateChange,
  onOpenCalendar,
  onToggleCalendar,
  onRemoveCalendar,
}: Props) {
  const monthDays = useMemo(() => {
    const offset = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(0), ...Array.from({length: count}, (_, i) => i + 1)];
  }, [month]);

  const dayEvents = data.longTermEvents.filter((x) => x.date === selectedDate);
  const unscheduledDayEvents = dayEvents.filter((x) => !x.time);
  const timedDayEvents = dayEvents
    .filter((x) => !!x.time)
    .sort((a, b) => a.time.localeCompare(b.time) || (a.endTime || '').localeCompare(b.endTime || ''));

  const dayConflictIds = getConflictingScheduleIds(
    timedDayEvents.map((e) => ({
      id: e.id,
      start: e.time,
      end: e.endTime && e.endTime > e.time ? e.endTime : defaultEndTime(e.time),
      date: e.date,
      syncId: e.syncId,
      color: resolveEventColor(e.color, e.tag),
    })),
  );

  const todayStr = dateToday();

  const renderScheduleCard = (e: LongEvent) => {
    const resolvedColor = resolveEventColor(e.color, e.tag);
    const isImportant = isImportantEventColor(resolvedColor);
    const es = isImportant ? importantEventStyles(resolvedColor) : null;
    const completed = Boolean(e.completed);
    const hasConflict = isImportant && dayConflictIds.has(e.id);
    const timeLabel = !e.time
      ? 'Unscheduled'
      : e.endTime && e.endTime > e.time
        ? `${e.time} - ${e.endTime}`
        : e.time;
    return (
      <View
        key={e.id}
        className={`mb-2.5 rounded-2xl p-4 ${
          es
            ? `border border-l-4 shadow-sm ${es.card}`
            : 'border border-dashed border-[#D3CFC7] bg-transparent'
        } ${hasConflict ? 'border-[#C89B54] border-l-[#C89B54]' : ''} ${completed ? 'opacity-60' : ''}`}>
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            accessibilityRole="checkbox"
            accessibilityState={{checked: completed}}
            className={`h-6 w-6 items-center justify-center rounded-lg border ${
              completed ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
            }`}
            onPress={() => onToggleCalendar(e.id)}>
            {completed && <Check size={14} strokeWidth={2.5} color="#FFFFFF" />}
          </TouchableOpacity>
          <TouchableOpacity className="min-w-0 flex-1" onPress={() => onOpenCalendar(e.id)}>
            <View className="flex-row items-center gap-2">
              <Text
                numberOfLines={2}
                className={`flex-1 text-sm leading-6 ${
                  es ? 'font-sans-extrabold text-[#1C1D1B]' : 'font-sans-semibold text-[#6B6D67]'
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
            <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
              <View className={`rounded-md px-2 py-0.5 ${es ? 'bg-white/85' : 'bg-[#EFECE6]/70'}`}>
                <Text
                  style={{fontVariant: ['tabular-nums']}}
                  className={`font-sans-semibold tabular-nums text-xs ${es ? 'text-[#1C1D1B]' : 'text-[#6B6D67]'}`}>
                  {timeLabel}
                </Text>
              </View>
              {es ? (
                <View className={`flex-row items-center gap-1 rounded-full border px-2 py-0.5 ${es.pill}`}>
                  <View className={`h-1.5 w-1.5 rounded-full ${es.dot}`} />
                  <Text className={`font-sans-bold text-[10px] uppercase ${es.pillText}`}>
                    {resolvedColor} · {es.label}
                  </Text>
                </View>
              ) : (
                <View className="rounded-full border border-[#D3CFC7] px-2 py-0.5">
                  <Text className="font-sans-medium text-[10px] uppercase text-[#6B6D67]">Routine</Text>
                </View>
              )}
            </View>
            {!!e.notes && <Text className="font-sans mt-1.5 text-xs leading-5 text-[#6B6D67]">{e.notes}</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => onRemoveCalendar(e.id)} className="rounded-lg p-2">
            <Trash2 size={16} strokeWidth={1.9} color="#A8443A" />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <>
      <View className="mb-4">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Long Term Calendar</Text>
          <View className="rounded-full bg-[#EFECE6] px-2.5 py-1">
            <Text className="font-myanmar text-[11px] leading-5 text-[#6B6D67]">ရေရှည် စီမံချက်ပြက္ခဒိန်</Text>
          </View>
        </View>
        <Text className="font-sans mt-1 text-xs leading-5 text-[#6B6D67]">Select a date to view and manage tagged plans</Text>
      </View>

      <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1">
            <TouchableOpacity onPress={onPrevMonth} className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-2">
              <ChevronLeft size={16} strokeWidth={2.2} color="#1C1D1B" />
            </TouchableOpacity>
            <Text className="font-sans-extrabold min-w-[130px] text-center text-sm text-[#1C1D1B]">
              {month.toLocaleString('en-US', {month: 'long', year: 'numeric'})}
            </Text>
            <TouchableOpacity onPress={onNextMonth} className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-2">
              <ChevronRight size={16} strokeWidth={2.2} color="#1C1D1B" />
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={onJumpToday} className="rounded-xl bg-[#EFECE6] px-3 py-1.5">
            <Text className="font-sans-bold text-xs text-[#1C1D1B]">Today</Text>
          </TouchableOpacity>
        </View>

        <View className="mt-3 flex-row flex-wrap">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => (
            <Text
              key={i}
              className={`font-sans-extrabold w-[14.285%] py-2 text-center text-xs ${
                i === 0 ? 'text-[#A8443A]' : i === 6 ? 'text-[#4A6B53]' : 'text-[#6B6D67]'
              }`}>
              {x}
            </Text>
          ))}
          {monthDays.map((day, i) => {
            const date = day
              ? `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
              : '';
            const dotColors = date ? getCalendarDateDotColors(data.longTermEvents, date, 3) : [];
            const isSelected = date === selectedDate;
            const isToday = date === todayStr;
            return (
              <TouchableOpacity
                key={i}
                disabled={!day}
                onPress={() => onSelectedDateChange(date)}
                className={`h-[44px] w-[14.285%] items-center justify-center rounded-xl ${
                  isSelected ? 'bg-[#242824]' : ''
                } ${isToday && !isSelected ? 'border border-[#4A6B53] bg-[#E9F0EA]/60' : ''}`}>
                <Text
                  style={{fontVariant: ['tabular-nums']}}
                  className={`font-sans-bold tabular-nums text-xs ${
                    isSelected ? 'text-white' : isToday ? 'text-[#4A6B53]' : 'text-[#1C1D1B]'
                  }`}>
                  {day || ''}
                </Text>
                {dotColors.length > 0 && (
                  <View className="mt-1 flex-row items-center gap-0.5">
                    {dotColors.map((color, dotIdx) => {
                      const isImportant = isImportantEventColor(color);
                      const backgroundColor = isImportant
                        ? importantEventStyles(color).dotHex
                        : isSelected
                          ? 'rgba(255, 255, 255, 0.45)'
                          : '#8E9089';
                      return (
                        <View
                          key={`${date}-dot-${dotIdx}`}
                          style={{
                            width: isSelected && isImportant ? 8 : 6,
                            height: isSelected && isImportant ? 8 : 6,
                            borderRadius: 9999,
                            backgroundColor,
                            ...(isSelected && isImportant
                              ? {borderWidth: 1, borderColor: 'rgba(255, 255, 255, 0.7)'}
                              : {}),
                          }}
                        />
                      );
                    })}
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View className="mb-3 flex-row items-center justify-between gap-2">
        <View>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-extrabold tabular-nums text-base text-[#1C1D1B]">
            {selectedDate}
          </Text>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums text-[11px] text-[#6B6D67]">
            {dayEvents.length} scheduled plan(s)
          </Text>
        </View>
        <TouchableOpacity
          className="flex-row items-center justify-center gap-1 rounded-2xl bg-[#242824] px-4 py-2.5 shadow-sm active:opacity-90"
          onPress={() => onOpenCalendar()}>
          <Plus size={14} strokeWidth={2.4} color="#FFFFFF" />
          <Text className="font-sans-extrabold text-xs text-white">Add event</Text>
        </TouchableOpacity>
      </View>

      {unscheduledDayEvents.length > 0 && (
        <View className="mb-3">
          <View className="mb-2 flex-row items-center justify-between px-1">
            <Text className="font-sans-extrabold text-xs uppercase tracking-wider text-[#6B6D67]">
              Unscheduled Tasks
            </Text>
            <View className="rounded-full bg-[#EFECE6] px-2 py-0.5">
              <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-bold tabular-nums text-[10px] text-[#1C1D1B]">
                {unscheduledDayEvents.length}
              </Text>
            </View>
          </View>
          {unscheduledDayEvents.map((e) => renderScheduleCard(e))}
        </View>
      )}

      {timedDayEvents.length > 0 && (
        <View>
          {unscheduledDayEvents.length > 0 && (
            <Text className="font-sans-extrabold mb-2 px-1 text-xs uppercase tracking-wider text-[#6B6D67]">
              Scheduled Timeline
            </Text>
          )}
          {timedDayEvents.map((e) => renderScheduleCard(e))}
        </View>
      )}
      {!dayEvents.length && (
        <View className="rounded-2xl border border-dashed border-[#E5E2DC] bg-white py-8">
          <Text className="font-sans-medium text-center text-sm text-[#6B6D67]">No events for this date</Text>
        </View>
      )}
    </>
  );
}
