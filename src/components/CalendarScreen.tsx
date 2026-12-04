import React, {useMemo} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {ChevronLeft, ChevronRight, Plus, Trash2} from 'lucide-react-native';
import type {AppData} from '../domain/types';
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
  onRemoveCalendar: (id: string) => void;
};

const tagStyles = (tag: string) => {
  if (tag === 'emerald') {
    return {
      border: 'border-l-[#4A6B53]',
      pill: 'bg-[#E9F0EA] border-[#C7D8CB]',
      pillText: 'text-[#4A6B53]',
      dot: 'bg-[#4A6B53]',
      label: 'Growth',
    };
  }
  if (tag === 'amber') {
    return {
      border: 'border-l-[#8C6D3F]',
      pill: 'bg-[#F5EFE3] border-[#E4D7BE]',
      pillText: 'text-[#8C6D3F]',
      dot: 'bg-[#8C6D3F]',
      label: 'Review',
    };
  }
  if (tag === 'rose') {
    return {
      border: 'border-l-[#A8443A]',
      pill: 'bg-[#F9EBE9] border-[#EAC9C5]',
      pillText: 'text-[#A8443A]',
      dot: 'bg-[#A8443A]',
      label: 'Deadline',
    };
  }
  return {
    border: 'border-l-[#242824]',
    pill: 'bg-[#ECEFE8] border-[#CFD6C9]',
    pillText: 'text-[#596654]',
    dot: 'bg-[#242824]',
    label: 'Milestone',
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
  onRemoveCalendar,
}: Props) {
  const monthDays = useMemo(() => {
    const offset = new Date(month.getFullYear(), month.getMonth(), 1).getDay();
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(0), ...Array.from({length: count}, (_, i) => i + 1)];
  }, [month]);

  const dayEvents = data.longTermEvents
    .filter((x) => x.date === selectedDate)
    .sort((a, b) => a.time.localeCompare(b.time));

  const todayStr = dateToday();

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
            const eventsOnDay = date ? data.longTermEvents.filter((x) => x.date === date) : [];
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
                {eventsOnDay.length > 0 && (
                  <View className="mt-1 flex-row gap-0.5">
                    {eventsOnDay.slice(0, 3).map((ev) => (
                      <View
                        key={ev.id}
                        className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-white' : tagStyles(ev.tag).dot}`}
                      />
                    ))}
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

      {dayEvents.map((e) => {
        const ts = tagStyles(e.tag);
        return (
          <View key={e.id} className={`mb-2.5 rounded-2xl border border-[#E5E2DC] border-l-4 bg-white p-4 shadow-sm ${ts.border}`}>
            <View className="flex-row items-center gap-3">
              <TouchableOpacity className="min-w-0 flex-1" onPress={() => onOpenCalendar(e.id)}>
                <Text className="font-sans-extrabold text-sm leading-6 text-[#1C1D1B]">{e.title}</Text>
                <View className="mt-1.5 flex-row flex-wrap items-center gap-2">
                  <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-semibold tabular-nums text-xs text-[#6B6D67]">
                    {e.time}
                  </Text>
                  <View className={`flex-row items-center gap-1 rounded-full border px-2 py-0.5 ${ts.pill}`}>
                    <View className={`h-1.5 w-1.5 rounded-full ${ts.dot}`} />
                    <Text className={`font-sans-bold text-[10px] uppercase ${ts.pillText}`}>
                      {e.tag} · {ts.label}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => onRemoveCalendar(e.id)} className="rounded-lg p-2">
                <Trash2 size={16} strokeWidth={1.9} color="#A8443A" />
              </TouchableOpacity>
            </View>
          </View>
        );
      })}
      {!dayEvents.length && (
        <View className="rounded-2xl border border-dashed border-[#E5E2DC] bg-white py-8">
          <Text className="font-sans-medium text-center text-sm text-[#6B6D67]">No events for this date</Text>
        </View>
      )}
    </>
  );
}
