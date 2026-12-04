import React, {useState} from 'react';
import {Text, TextInput, TouchableOpacity, View} from 'react-native';
import {Check, Plus, Search, Trash2} from 'lucide-react-native';
import type {AppData, Priority, Task} from '../domain/types';
import {confirmAction} from './utils';

// Tasks screen: quick-add bar, search, filter pills with live counts, clear completed, and task list.
type TabFilter = 'all' | 'pending' | 'completed';

type Props = {
  data: AppData;
  filtered: Task[];
  search: string;
  filter: TabFilter;
  onSearch: (v: string) => void;
  onFilter: (next: TabFilter) => void;
  onQuickAddTask: (text: string, priority: Priority) => void;
  onOpenTask: (id?: string) => void;
  onToggleTask: (id: string) => void;
  onRemoveTask: (id: string) => void;
  onClearCompleted: () => void;
};

export function TaskScreen({
  data,
  filtered,
  search,
  filter,
  onSearch,
  onFilter,
  onQuickAddTask,
  onOpenTask,
  onToggleTask,
  onRemoveTask,
  onClearCompleted,
}: Props) {
  const [quickText, setQuickText] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('normal');

  const totalCount = data.temporary.length;
  const doneCount = data.temporary.filter((t) => t.completed).length;
  const activeCount = totalCount - doneCount;

  const priorityMeta = (priority: Priority) =>
    priority === 'urgent'
      ? {pillBg: 'bg-[#F9EBE9]', pillText: 'text-[#A8443A]', label: 'High Priority'}
      : priority === 'normal'
        ? {pillBg: 'bg-[#F5EFE3]', pillText: 'text-[#8C6D3F]', label: 'Normal'}
        : {pillBg: 'bg-[#E9F0EA]', pillText: 'text-[#4A6B53]', label: 'Low'};

  const handleQuickAdd = () => {
    const trimmed = quickText.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed, quickPriority);
    setQuickText('');
    setQuickPriority('normal');
  };

  return (
    <>
      <View className="mb-4">
        <View className="flex-row flex-wrap items-center gap-2">
          <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Temporary Tasks</Text>
          <View className="rounded-full bg-[#EFECE6] px-2.5 py-1">
            <Text className="font-myanmar text-[11px] leading-5 text-[#6B6D67]">ယာယီ To-Do စာရင်း</Text>
          </View>
        </View>
        <Text className="font-sans mt-1 text-xs leading-5 text-[#6B6D67]">Capture, prioritize, and complete quick actions</Text>
      </View>

      {/* Quick Add Task Bar */}
      <View className="mb-4 rounded-2xl border border-[#E5E2DC] bg-white p-3.5 shadow-sm">
        <View className="flex-row items-center gap-2">
          <TextInput
            value={quickText}
            onChangeText={setQuickText}
            onSubmitEditing={handleQuickAdd}
            returnKeyType="done"
            placeholder="Add a quick task..."
            placeholderTextColor="#6B6D67"
            className="font-sans flex-1 rounded-xl border border-[#E5E2DC] bg-[#F7F6F2] px-3.5 py-2.5 text-sm leading-5 text-[#1C1D1B]"
          />
          <TouchableOpacity
            onPress={handleQuickAdd}
            disabled={!quickText.trim()}
            className={`flex-row items-center gap-1 rounded-xl px-4 py-2.5 ${
              quickText.trim() ? 'bg-[#242824] active:opacity-90' : 'bg-[#6B6D67]/40'
            }`}>
            <Plus size={15} strokeWidth={2.4} color="#FFFFFF" />
            <Text className="font-sans-extrabold text-sm text-white">Add</Text>
          </TouchableOpacity>
        </View>
        <View className="mt-2.5 flex-row items-center justify-between gap-2">
          <Text className="font-sans-semibold text-[11px] text-[#6B6D67]">Priority:</Text>
          <View className="flex-row gap-1.5">
            {([
              ['low', 'Low'],
              ['normal', 'Normal'],
              ['urgent', 'High'],
            ] as const).map(([value, label]) => (
              <TouchableOpacity
                key={value}
                onPress={() => setQuickPriority(value)}
                className={`rounded-full px-3 py-1 ${quickPriority === value ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}>
                <Text className={`font-sans-bold text-xs ${quickPriority === value ? 'text-white' : 'text-[#6B6D67]'}`}>
                  {label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>

      {/* Search Bar */}
      <View className="mb-3 flex-row items-center gap-2.5 rounded-2xl border border-[#E5E2DC] bg-white px-3.5 py-2.5 shadow-sm">
        <Search size={16} strokeWidth={2} color="#6B6D67" />
        <TextInput
          value={search}
          onChangeText={onSearch}
          placeholder="Search tasks"
          placeholderTextColor="#6B6D67"
          className="font-sans flex-1 py-0.5 text-sm leading-5 text-[#1C1D1B]"
        />
      </View>

      {/* Filter Pills with Live Counts + Clear Completed */}
      <View className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
        <View className="flex-row flex-wrap gap-1.5">
          {([
            ['all', `All (${totalCount})`],
            ['pending', `Active (${activeCount})`],
            ['completed', `Completed (${doneCount})`],
          ] as const).map(([key, label]) => (
            <TouchableOpacity
              key={key}
              onPress={() => onFilter(key)}
              className={`rounded-full px-3.5 py-1.5 ${filter === key ? 'bg-[#242824]' : 'bg-[#EFECE6]'}`}>
              <Text
                style={{fontVariant: ['tabular-nums']}}
                className={`font-sans-bold tabular-nums text-xs ${filter === key ? 'text-white' : 'text-[#6B6D67]'}`}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
        {doneCount > 0 && (
          <TouchableOpacity
            onPress={() =>
              confirmAction(
                'Clear completed tasks?',
                'Completed tasks will be removed from this device.',
                'Clear',
                onClearCompleted,
              )
            }>
            <Text className="font-sans-semibold text-xs text-[#4A6B53]">Clear completed</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Task List */}
      {filtered.length ? (
        filtered.map((x) => {
          const pm = priorityMeta(x.priority);
          return (
            <View
              key={x.id}
              className={`mb-2.5 flex-row items-center justify-between rounded-2xl border p-4 shadow-sm ${
                x.completed ? 'border-[#E5E2DC]/70 bg-[#EFECE6]/55' : 'border-[#E5E2DC] bg-white'
              }`}>
              <TouchableOpacity
                accessibilityRole="checkbox"
                accessibilityState={{checked: x.completed}}
                onPress={() => onToggleTask(x.id)}
                className={`mr-3 h-6 w-6 items-center justify-center rounded-lg border ${
                  x.completed ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
                }`}>
                {x.completed && <Check size={14} strokeWidth={2.5} color="#FFFFFF" />}
              </TouchableOpacity>
              <TouchableOpacity className="min-w-0 flex-1" onPress={() => onOpenTask(x.id)}>
                <Text className={`font-sans-semibold text-sm leading-6 ${x.completed ? 'text-[#6B6D67] line-through' : 'text-[#1C1D1B]'}`}>
                  {x.text}
                </Text>
                <View className="mt-2 flex-row flex-wrap items-center gap-2">
                  <View className={`rounded-full px-2 py-0.5 ${pm.pillBg}`}>
                    <Text className={`font-sans-bold text-[10px] uppercase ${pm.pillText}`}>{pm.label}</Text>
                  </View>
                  {!!x.category && (
                    <View className="rounded-full bg-[#ECEFE8] px-2 py-0.5">
                      <Text className="font-sans-semibold text-[10px] leading-4 text-[#596654]">{x.category}</Text>
                    </View>
                  )}
                  <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums text-[11px] text-[#6B6D67]">
                    {x.date || 'Today'}
                  </Text>
                </View>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Delete ${x.text}`}
                onPress={() => onRemoveTask(x.id)}
                className="ml-2 rounded-lg p-2">
                <Trash2 size={16} strokeWidth={1.9} color="#A8443A" />
              </TouchableOpacity>
            </View>
          );
        })
      ) : (
        <View className="rounded-2xl border border-dashed border-[#E5E2DC] bg-white py-10">
          <Text className="font-sans-semibold text-center text-sm text-[#6B6D67]">
            {search ? 'No matching tasks' : 'No tasks yet'}
          </Text>
        </View>
      )}
    </>
  );
}
