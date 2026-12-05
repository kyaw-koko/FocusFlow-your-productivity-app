import React, {useMemo, useState} from 'react';
import {Text, TouchableOpacity, View} from 'react-native';
import {Calendar, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Crosshair, Plus} from 'lucide-react-native';
import type {AppData} from '../domain/types';
import {getCalendarDateDotColors} from '../infrastructure/appDataStore';
import {CalendarDotRow, HourlyTimeline, buildTimelineItemsForDate} from './HourlyTimeline';
import {dateToday} from './utils';

// Today screen: Focus mode toggle, collapsible 7-day week strip / monthly grid, smart KPI cards, and shared HourlyTimeline.
type Props = {
  data: AppData;
  clock: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onOpenToday: (id?: string, start?: string, end?: string, targetDate?: string) => void;
  onToggleToday: (id: string) => void;
  onRemoveToday: (id: string) => void;
};

const parseLocalDate = (dateStr: string): Date => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatLocalDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function TodayScreen({
  data,
  clock,
  selectedDate,
  onSelectDate,
  onOpenToday,
  onToggleToday,
  onRemoveToday,
}: Props) {
  const [focusMode, setFocusMode] = useState(false);
  const [monthExpanded, setMonthExpanded] = useState(false);
  const [displayMonth, setDisplayMonth] = useState(() => {
    const base = parseLocalDate(selectedDate);
    return new Date(base.getFullYear(), base.getMonth(), 1);
  });

  const todayStr = dateToday();
  const isTodaySelected = selectedDate === todayStr;

  const items = useMemo(
    () => buildTimelineItemsForDate(data, selectedDate, todayStr),
    [data, selectedDate, todayStr],
  );
  const totalCount = items.length;
  const completedCount = items.filter((e) => e.completed).length;

  const selectedDateObj = useMemo(() => parseLocalDate(selectedDate), [selectedDate]);
  const weekday = selectedDateObj.toLocaleDateString('en-US', {weekday: 'long'});

  const weekDays = useMemo(() => {
    const start = new Date(selectedDateObj);
    start.setDate(start.getDate() - start.getDay());
    return Array.from({length: 7}, (_, idx) => {
      const d = new Date(start);
      d.setDate(start.getDate() + idx);
      return {
        date: formatLocalDate(d),
        dayNumber: d.getDate(),
      };
    });
  }, [selectedDateObj]);

  const monthDays = useMemo(() => {
    const offset = new Date(displayMonth.getFullYear(), displayMonth.getMonth(), 1).getDay();
    const count = new Date(displayMonth.getFullYear(), displayMonth.getMonth() + 1, 0).getDate();
    return [...Array(offset).fill(0), ...Array.from({length: count}, (_, i) => i + 1)];
  }, [displayMonth]);

  const handleSelectDate = (nextDate: string) => {
    onSelectDate(nextDate);
    const parsed = parseLocalDate(nextDate);
    setDisplayMonth(new Date(parsed.getFullYear(), parsed.getMonth(), 1));
  };

  const shiftPeriod = (delta: -1 | 1) => {
    if (monthExpanded) {
      setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth() + delta, 1));
      return;
    }
    const next = new Date(selectedDateObj);
    next.setDate(next.getDate() + delta * 7);
    handleSelectDate(formatLocalDate(next));
  };

  const jumpToToday = () => handleSelectDate(todayStr);

  const toggleMonthDropdown = () => {
    if (!monthExpanded) {
      setDisplayMonth(new Date(selectedDateObj.getFullYear(), selectedDateObj.getMonth(), 1));
    }
    setMonthExpanded((prev) => !prev);
  };

  return (
    <>
      {/* Header with Weekday Badge, Calendar Dropdown, and Focus Mode Toggle */}
      <View className="mb-4 flex-row items-center justify-between gap-2">
        <View className="min-w-0 flex-1">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Today Schedule</Text>
            <View className="rounded-full bg-[#EFECE6] px-2.5 py-0.5">
              <Text className="font-sans-bold text-[11px] text-[#6B6D67]">{weekday}</Text>
            </View>
          </View>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums mt-0.5 text-xs leading-5 text-[#6B6D67]">
            {isTodaySelected ? '06:00 AM – 11:00 PM daily time blocks' : `${selectedDate} · 06:00 AM – 11:00 PM`}
          </Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          {!focusMode && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Toggle monthly calendar"
              onPress={toggleMonthDropdown}
              className={`flex-row items-center gap-1 rounded-full border px-2.5 py-1.5 ${
                monthExpanded ? 'border-[#242824] bg-[#EFECE6]' : 'border-[#E5E2DC] bg-white'
              }`}>
              <Calendar size={13} strokeWidth={2} color="#1C1D1B" />
              {monthExpanded ? (
                <ChevronUp size={13} strokeWidth={2.2} color="#1C1D1B" />
              ) : (
                <ChevronDown size={13} strokeWidth={2.2} color="#1C1D1B" />
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            accessibilityRole="switch"
            accessibilityState={{checked: focusMode}}
            onPress={() => setFocusMode((prev) => !prev)}
            className={`flex-row items-center gap-1.5 rounded-full border px-3 py-1.5 ${
              focusMode ? 'border-[#242824] bg-[#242824]' : 'border-[#E5E2DC] bg-[#EFECE6]'
            }`}>
            <Crosshair size={13} strokeWidth={2.2} color={focusMode ? '#FFFFFF' : '#1C1D1B'} />
            <Text className={`font-sans-bold text-xs ${focusMode ? 'text-white' : 'text-[#1C1D1B]'}`}>Focus</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Collapsible 7-Day Week Strip / Monthly Calendar Grid (Hidden when Focus mode is ON) */}
      {!focusMode && (
        <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm">
          <View className="mb-2.5 flex-row items-center justify-between gap-2">
            <TouchableOpacity
              onPress={toggleMonthDropdown}
              className="flex-row items-center gap-1 rounded-xl bg-[#F7F6F2] px-2.5 py-1.5">
              <Text className="font-sans-extrabold text-xs text-[#1C1D1B]">
                {(monthExpanded ? displayMonth : selectedDateObj).toLocaleString('en-US', {
                  month: 'long',
                  year: 'numeric',
                })}
              </Text>
              {monthExpanded ? (
                <ChevronUp size={14} strokeWidth={2.2} color="#6B6D67" />
              ) : (
                <ChevronDown size={14} strokeWidth={2.2} color="#6B6D67" />
              )}
            </TouchableOpacity>
            <View className="flex-row items-center gap-1.5">
              {!isTodaySelected && (
                <TouchableOpacity onPress={jumpToToday} className="rounded-xl bg-[#E9F0EA] px-2.5 py-1.5">
                  <Text className="font-sans-bold text-[11px] text-[#4A6B53]">Today</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                onPress={() => shiftPeriod(-1)}
                className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-1.5">
                <ChevronLeft size={14} strokeWidth={2.2} color="#1C1D1B" />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => shiftPeriod(1)}
                className="rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] p-1.5">
                <ChevronRight size={14} strokeWidth={2.2} color="#1C1D1B" />
              </TouchableOpacity>
            </View>
          </View>

          <View className="flex-row">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x, i) => (
              <Text
                key={i}
                className={`font-sans-extrabold w-[14.285%] py-1 text-center text-[11px] ${
                  i === 0 ? 'text-[#A8443A]' : i === 6 ? 'text-[#4A6B53]' : 'text-[#6B6D67]'
                }`}>
                {x}
              </Text>
            ))}
          </View>

          {!monthExpanded ? (
            <View className="mt-1 flex-row">
              {weekDays.map((wd) => {
                const dotColors = getCalendarDateDotColors(data.longTermEvents, wd.date, 3);
                const isSelected = wd.date === selectedDate;
                const isToday = wd.date === todayStr;
                return (
                  <TouchableOpacity
                    key={wd.date}
                    onPress={() => handleSelectDate(wd.date)}
                    className={`h-[44px] w-[14.285%] items-center justify-center rounded-xl ${
                      isSelected ? 'bg-[#242824]' : ''
                    } ${isToday && !isSelected ? 'border border-[#4A6B53] bg-[#E9F0EA]/60' : ''}`}>
                    <Text
                      style={{fontVariant: ['tabular-nums']}}
                      className={`font-sans-bold tabular-nums text-xs ${
                        isSelected ? 'text-white' : isToday ? 'text-[#4A6B53]' : 'text-[#1C1D1B]'
                      }`}>
                      {wd.dayNumber}
                    </Text>
                    <CalendarDotRow colors={dotColors} isSelected={isSelected} dateKey={wd.date} />
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View className="mt-1 flex-row flex-wrap">
              {monthDays.map((day, i) => {
                const date = day
                  ? `${displayMonth.getFullYear()}-${String(displayMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
                  : '';
                const dotColors = date ? getCalendarDateDotColors(data.longTermEvents, date, 3) : [];
                const isSelected = date === selectedDate;
                const isToday = date === todayStr;
                return (
                  <TouchableOpacity
                    key={i}
                    disabled={!day}
                    onPress={() => handleSelectDate(date)}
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
          )}
        </View>
      )}

      {/* 3 Summary KPI Cards: visible ONLY when today's date is selected AND Focus mode is OFF */}
      {!focusMode && isTodaySelected && (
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
      )}

      <TouchableOpacity
        className="mb-5 flex-row items-center justify-center gap-1.5 rounded-2xl bg-[#242824] py-3.5 shadow-sm active:opacity-90"
        onPress={() => onOpenToday(undefined, undefined, undefined, selectedDate)}>
        <Plus size={16} strokeWidth={2.4} color="#FFFFFF" />
        <Text className="font-sans-extrabold text-white">Add schedule</Text>
      </TouchableOpacity>

      <HourlyTimeline
        items={items}
        onPressItem={(id) => onOpenToday(id, undefined, undefined, selectedDate)}
        onToggleItem={onToggleToday}
        onRemoveItem={onRemoveToday}
        onQuickAddAtHour={(start, end) => onOpenToday(undefined, start, end, selectedDate)}
      />
    </>
  );
}
