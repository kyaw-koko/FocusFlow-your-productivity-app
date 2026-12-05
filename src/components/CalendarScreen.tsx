import React, {useMemo} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {ChevronLeft, ChevronRight, Plus} from 'lucide-react-native';
import type {AppData} from '../domain/types';
import {getCalendarDateDotColors} from '../infrastructure/appDataStore';
import {CalendarDotRow, HourlyTimeline, buildTimelineItemsForDate} from './HourlyTimeline';
import {dateToday} from './utils';

// Schedule (Calendar) screen: monthly calendar grid on top and unified HourlyTimeline below for the selected date.
type Props = {
  data: AppData;
  month: Date;
  selectedDate: string;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onJumpToday: () => void;
  onSelectedDateChange: (date: string) => void;
  onOpenCalendar: (id?: string, start?: string, end?: string, targetDate?: string) => void;
  onToggleCalendar: (id: string) => void;
  onRemoveCalendar: (id: string) => void;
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

  const todayStr = dateToday();

  const dayItems = useMemo(
    () => buildTimelineItemsForDate(data, selectedDate, todayStr),
    [data, selectedDate, todayStr],
  );

  return (
    <>
      <View className="mb-4">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Long Term Calendar</Text>
          <View className="rounded-full bg-[#EFECE6] px-2.5 py-1">
            <Text className="font-myanmar text-[11px] leading-5 text-[#6B6D67]">ရေရှည် စီမံချက်ပြက္ခဒိန်</Text>
          </View>
        </View>
        <Text className="font-sans mt-1 text-xs leading-5 text-[#6B6D67]">Select a date to view and manage daily plans</Text>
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
                {!!date && <CalendarDotRow colors={dotColors} isSelected={isSelected} dateKey={date} />}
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
            {dayItems.length} scheduled plan(s)
          </Text>
        </View>
        <TouchableOpacity
          className="flex-row items-center justify-center gap-1 rounded-2xl bg-[#242824] px-4 py-2.5 shadow-sm active:opacity-90"
          onPress={() => onOpenCalendar(undefined, undefined, undefined, selectedDate)}>
          <Plus size={14} strokeWidth={2.4} color="#FFFFFF" />
          <Text className="font-sans-extrabold text-xs text-white">Add event</Text>
        </TouchableOpacity>
      </View>

      <HourlyTimeline
        items={dayItems}
        onPressItem={(id) => onOpenCalendar(id, undefined, undefined, selectedDate)}
        onToggleItem={onToggleCalendar}
        onRemoveItem={onRemoveCalendar}
        onQuickAddAtHour={(start, end) => onOpenCalendar(undefined, start, end, selectedDate)}
      />
    </>
  );
}
