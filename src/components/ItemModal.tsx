import React from 'react';
import {KeyboardAvoidingView, Modal, Platform, ScrollView, Text, TextInput, TouchableOpacity, View} from 'react-native';
import {AlertTriangle, Check, X} from 'lucide-react-native';
import type {AppData, EventColor} from '../domain/types';
import {
  defaultEndTime,
  hasScheduleOverlap,
  isImportantEventColor,
  isValidTimeStr,
  resolveEventColor,
} from '../infrastructure/appDataStore';
import type {Draft, Kind} from './types';
import {dateToday} from './utils';

// Add/edit modal form fields rendered centered in the viewport based on the active modal kind.
type Props = {
  modal: Kind | null;
  editId: string | null;
  draft: Draft;
  data: AppData;
  linkSelection: string[];
  onClose: () => void;
  onDraftChange: (updater: (draft: Draft) => Draft) => void;
  onSubmit: () => void;
  onToggleLink: (id: string) => void;
};

const COLOR_OPTIONS: {value: EventColor; label: string; dotHex: string}[] = [
  {value: 'none', label: 'None (Routine)', dotHex: '#C5C1B9'},
  {value: 'red', label: 'Red', dotHex: '#DC2626'},
  {value: 'blue', label: 'Blue', dotHex: '#2563EB'},
  {value: 'green', label: 'Green', dotHex: '#16A34A'},
];

function checkDraftOverlap(
  modal: Kind | null,
  editId: string | null,
  draft: Draft,
  data: AppData,
  todayStr: string,
): boolean {
  if (modal !== 'today' && modal !== 'calendar') return false;
  if (!isImportantEventColor(draft.color)) return false;
  const start = draft.start.trim();
  const rawEnd = draft.end.trim();
  if (start === '' && rawEnd === '') return false;
  if (!isValidTimeStr(start)) return false;
  const end = modal === 'calendar' && rawEnd === '' ? defaultEndTime(start) : rawEnd;
  if (!isValidTimeStr(end) || start >= end) return false;

  if (modal === 'today') {
    const editingItem = editId ? data.todayEvents.find((x) => x.id === editId) : undefined;
    return hasScheduleOverlap(
      data.todayEvents.map((x) => ({...x, color: x.color ?? 'none'})),
      start,
      end,
      editId,
      editingItem?.syncId ?? null,
      todayStr,
      draft.color,
    );
  }

  const editingItem = editId ? data.longTermEvents.find((x) => x.id === editId) : undefined;
  const dateEvents = data.longTermEvents
    .filter((x) => x.date === draft.date && !!x.time)
    .map((x) => ({
      id: x.id,
      start: x.time,
      end: x.endTime && x.endTime > x.time ? x.endTime : defaultEndTime(x.time),
      date: x.date,
      syncId: x.syncId,
      color: resolveEventColor(x.color, x.tag),
    }));
  return hasScheduleOverlap(
    dateEvents,
    start,
    end,
    editId,
    editingItem?.syncId ?? null,
    draft.date,
    draft.color,
  );
}

export function ItemModal({
  modal,
  editId,
  draft,
  data,
  linkSelection,
  onClose,
  onDraftChange,
  onSubmit,
  onToggleLink,
}: Props) {
  const titleLabel = editId ? 'Edit' : 'Add';
  const kindLabel =
    modal === 'task'
      ? 'Task'
      : modal === 'today'
        ? 'Schedule'
        : modal === 'calendar'
          ? 'Calendar Event'
          : modal === 'goal'
            ? 'Goal'
            : modal === 'subtask'
              ? 'Subtask'
              : modal === 'links'
                ? 'Link Small Goals'
                : 'Main Goal';

  const isScheduleKind = modal === 'today' || modal === 'calendar';
  const isUnscheduled = isScheduleKind && draft.start.trim() === '' && draft.end.trim() === '';
  const hasOverlap = checkDraftOverlap(modal, editId, draft, data, dateToday());

  return (
    <Modal visible={!!modal} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        className="flex-1 items-center justify-center bg-black/45 p-4">
        <View
          className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#E5E2DC] bg-[#F7F6F2] shadow-xl"
          style={{maxHeight: '85%'}}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{padding: 20, paddingBottom: 24}}>
            <View className="mb-3 flex-row items-center justify-between gap-2 border-b border-[#E5E2DC] pb-3">
              <Text className="font-sans-extrabold text-base text-[#1C1D1B]">{titleLabel} {kindLabel}</Text>
              <TouchableOpacity
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Close modal"
                className="rounded-full bg-[#EFECE6] p-1.5">
                <X size={16} strokeWidth={2.2} color="#1C1D1B" />
              </TouchableOpacity>
            </View>

            {modal === 'links' ? (
              <View>
                {data.smallGoals.map((g) => {
                  const selected = linkSelection.includes(g.id);
                  return (
                    <TouchableOpacity
                      key={g.id}
                      className="mb-2.5 flex-row items-start gap-3 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm"
                      onPress={() => onToggleLink(g.id)}>
                      <View
                        className={`mt-0.5 h-5 w-5 items-center justify-center rounded border ${
                          selected ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
                        }`}>
                        {selected && <Check size={13} strokeWidth={2.5} color="#FFFFFF" />}
                      </View>
                      <View className="min-w-0 flex-1">
                        <Text className="font-sans-extrabold text-sm leading-6 text-[#1C1D1B]">{g.title}</Text>
                        <Text className="font-myanmar mt-1 text-[11px] leading-5 text-[#6B6D67]">{g.desc}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <>
                <TextInput
                  placeholder="Title"
                  placeholderTextColor="#6B6D67"
                  value={draft.title}
                  onChangeText={(v) => onDraftChange((d) => ({...d, title: v}))}
                  className="font-sans my-1.5 rounded-xl border border-[#E5E2DC] bg-white p-3 leading-5 text-[#1C1D1B]"
                />
                {['today', 'calendar', 'goal', 'biggoal'].includes(modal || '') && (
                  <TextInput
                    placeholder="Description / Notes"
                    placeholderTextColor="#6B6D67"
                    value={draft.detail}
                    onChangeText={(v) => onDraftChange((d) => ({...d, detail: v}))}
                    className="font-sans my-1.5 h-[78px] rounded-xl border border-[#E5E2DC] bg-white p-3 leading-5 text-[#1C1D1B]"
                    multiline
                  />
                )}
                {['task', 'calendar', 'goal', 'biggoal'].includes(modal || '') && (
                  <TextInput
                    placeholder="Date (YYYY-MM-DD)"
                    placeholderTextColor="#6B6D67"
                    value={draft.date}
                    onChangeText={(v) => onDraftChange((d) => ({...d, date: v}))}
                    style={{fontVariant: ['tabular-nums']}}
                    className="font-sans tabular-nums my-1.5 rounded-xl border border-[#E5E2DC] bg-white p-3 text-[#1C1D1B]"
                  />
                )}
                {isScheduleKind && (
                  <>
                    <Text className="font-sans-extrabold mb-1.5 mt-2 text-[10px] text-[#6B6D67]">TIME SLOT</Text>
                    <View className="mb-2 flex-row gap-2">
                      <TouchableOpacity
                        className={`rounded-full px-4 py-2 ${!isUnscheduled ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}
                        onPress={() =>
                          onDraftChange((d) => ({
                            ...d,
                            start: d.start.trim() || '09:00',
                            end: d.end.trim() || '10:00',
                          }))
                        }>
                        <Text className={`font-sans-bold text-xs ${!isUnscheduled ? 'text-white' : 'text-[#6B6D67]'}`}>
                          Scheduled Time
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        className={`rounded-full px-4 py-2 ${isUnscheduled ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}
                        onPress={() => onDraftChange((d) => ({...d, start: '', end: ''}))}>
                        <Text className={`font-sans-bold text-xs ${isUnscheduled ? 'text-white' : 'text-[#6B6D67]'}`}>
                          Unscheduled
                        </Text>
                      </TouchableOpacity>
                    </View>
                    {isUnscheduled ? (
                      <View className="my-1.5 rounded-xl border border-dashed border-[#D3CFC7] bg-white px-3 py-2.5">
                        <Text className="font-sans text-xs text-[#6B6D67]">
                          No specific time set. This item will appear under Unscheduled Tasks.
                        </Text>
                      </View>
                    ) : (
                      <View className="flex-row gap-2">
                        <TextInput
                          placeholder="Start (HH:MM)"
                          placeholderTextColor="#6B6D67"
                          value={draft.start}
                          onChangeText={(v) => onDraftChange((d) => ({...d, start: v}))}
                          style={{fontVariant: ['tabular-nums']}}
                          className="font-sans tabular-nums my-1.5 flex-1 rounded-xl border border-[#E5E2DC] bg-white p-3 text-[#1C1D1B]"
                        />
                        <TextInput
                          placeholder={modal === 'calendar' ? 'End (HH:MM, optional)' : 'End (HH:MM)'}
                          placeholderTextColor="#6B6D67"
                          value={draft.end}
                          onChangeText={(v) => onDraftChange((d) => ({...d, end: v}))}
                          style={{fontVariant: ['tabular-nums']}}
                          className="font-sans tabular-nums my-1.5 flex-1 rounded-xl border border-[#E5E2DC] bg-white p-3 text-[#1C1D1B]"
                        />
                      </View>
                    )}
                    {hasOverlap && (
                      <View className="my-1.5 flex-row items-center gap-2 rounded-xl border border-[#E4D7BE] bg-[#F5EFE3] px-3 py-2.5">
                        <AlertTriangle size={16} strokeWidth={2.2} color="#8C6D3F" />
                        <Text className="font-sans-semibold flex-1 text-xs leading-5 text-[#8C6D3F]">
                          Overlaps with another important event
                        </Text>
                      </View>
                    )}
                    <Text className="font-sans-extrabold mb-1.5 mt-2 text-[10px] text-[#6B6D67]">
                      IMPORTANCE COLOR (ROUTINE VS IMPORTANT EVENT)
                    </Text>
                    <View className="mb-2.5 flex-row flex-wrap gap-2">
                      {COLOR_OPTIONS.map((opt) => {
                        const active = draft.color === opt.value;
                        return (
                          <TouchableOpacity
                            key={opt.value}
                            className={`flex-row items-center gap-1.5 rounded-full px-3.5 py-2 ${
                              active ? 'bg-[#242824]' : 'bg-[#EFECE6]'
                            }`}
                            onPress={() =>
                              onDraftChange((d) => ({
                                ...d,
                                color: opt.value,
                                tag: opt.value === 'none' ? d.tag : opt.value,
                              }))
                            }>
                            <View
                              className="h-2.5 w-2.5 rounded-full"
                              style={{backgroundColor: opt.dotHex}}
                            />
                            <Text className={`font-sans-bold text-xs ${active ? 'text-white' : 'text-[#6B6D67]'}`}>
                              {opt.label}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  </>
                )}
                {modal === 'today' && (
                  <>
                    <Text className="font-sans-extrabold mb-1.5 mt-2 text-[10px] text-[#6B6D67]">CATEGORY</Text>
                    <View className="mb-2.5 flex-row flex-wrap gap-2">
                      {(['work', 'study', 'personal', 'health'] as const).map((v) => (
                        <TouchableOpacity
                          key={v}
                          className={`rounded-full px-4 py-2 ${draft.category === v ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}
                          onPress={() => onDraftChange((d) => ({...d, category: v}))}>
                          <Text className={`font-sans-bold ${draft.category === v ? 'text-white' : 'text-[#6B6D67]'}`}>{v}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
                {modal === 'goal' && (
                  <>
                    <Text className="font-sans-extrabold mb-1.5 mt-2 text-[10px] text-[#6B6D67]">STATUS</Text>
                    <View className="mb-2.5 flex-row flex-wrap gap-2">
                      {(['todo', 'in-progress', 'completed'] as const).map((v) => (
                        <TouchableOpacity
                          key={v}
                          className={`rounded-full px-4 py-2 ${draft.status === v ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}
                          onPress={() => onDraftChange((d) => ({...d, status: v}))}>
                          <Text className={`font-sans-bold ${draft.status === v ? 'text-white' : 'text-[#6B6D67]'}`}>
                            {v === 'todo' ? 'To Do' : v === 'in-progress' ? 'In Progress' : 'Completed'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </>
                )}
                {modal === 'task' && (
                  <>
                    <Text className="font-sans-extrabold mb-1.5 mt-2 text-[10px] text-[#6B6D67]">PRIORITY</Text>
                    <View className="mb-2.5 flex-row flex-wrap gap-2">
                      {(['low', 'normal', 'urgent'] as const).map((v) => (
                        <TouchableOpacity
                          key={v}
                          className={`rounded-full px-4 py-2 ${draft.priority === v ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}
                          onPress={() => onDraftChange((d) => ({...d, priority: v}))}>
                          <Text className={`font-sans-bold ${draft.priority === v ? 'text-white' : 'text-[#6B6D67]'}`}>
                            {v === 'urgent' ? 'High' : v === 'normal' ? 'Normal' : 'Low'}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                    <TextInput
                      placeholder="Category"
                      placeholderTextColor="#6B6D67"
                      value={draft.category}
                      onChangeText={(v) => onDraftChange((d) => ({...d, category: v}))}
                      className="font-sans my-1.5 rounded-xl border border-[#E5E2DC] bg-white p-3 leading-5 text-[#1C1D1B]"
                    />
                  </>
                )}
              </>
            )}
            <TouchableOpacity
              className="mt-3 flex-row items-center justify-center rounded-2xl bg-[#242824] py-3.5 shadow-sm active:opacity-90"
              onPress={onSubmit}>
              <Text className="font-sans-extrabold text-white">Save</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
