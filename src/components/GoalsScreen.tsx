import React from 'react';
import {ScrollView, Text, TouchableOpacity, View} from 'react-native';
import {Check, ChevronDown, ChevronUp, LayoutGrid, Link2, List, Pencil, Plus, Trash2, X} from 'lucide-react-native';
import type {AppData, SmallGoal} from '../domain/types';

// Goals screen: Big Goal hero card, interactive Journey Roadmap, Box/Bar view modes, up/down reordering, and subtasks.
type Props = {
  data: AppData;
  goalView: 'box' | 'bar';
  linkedGoals: SmallGoal[];
  goalProgress: number;
  highlightedGoalId: string | null;
  onGoalViewChange: (next: 'box' | 'bar') => void;
  onToggleBigGoal: () => void;
  onOpenGoalLinks: () => void;
  onEditBigGoal: () => void;
  onJumpToGoal: (goalId: string) => void;
  onGoalsContainerLayout: (y: number) => void;
  onGoalCardLayout: (goalId: string, y: number) => void;
  onOpenGoal: (id?: string) => void;
  onRemoveGoal: (id: string) => void;
  onToggleGoal: (id: string) => void;
  onMoveGoal: (index: number, direction: -1 | 1) => void;
  onToggleSub: (goalId: string, subId: string) => void;
  onEditSubtask: (goalId: string, subId: string) => void;
  onDeleteSubtask: (goalId: string, subId: string) => void;
  onAddSubtask: (goalId: string) => void;
};

const statusBadgeMeta = (status: SmallGoal['status']) => {
  if (status === 'completed') return {bg: 'bg-[#E9F0EA]', text: 'text-[#4A6B53]', label: 'Completed'};
  if (status === 'in-progress') return {bg: 'bg-[#F5EFE3]', text: 'text-[#8C6D3F]', label: 'In Progress'};
  return {bg: 'bg-[#EFECE6]', text: 'text-[#6B6D67]', label: 'To Do'};
};

export function GoalsScreen({
  data,
  goalView,
  linkedGoals,
  goalProgress,
  highlightedGoalId,
  onGoalViewChange,
  onToggleBigGoal,
  onOpenGoalLinks,
  onEditBigGoal,
  onJumpToGoal,
  onGoalsContainerLayout,
  onGoalCardLayout,
  onOpenGoal,
  onRemoveGoal,
  onToggleGoal,
  onMoveGoal,
  onToggleSub,
  onEditSubtask,
  onDeleteSubtask,
  onAddSubtask,
}: Props) {
  const completedLinkedCount = linkedGoals.filter((g) => g.status === 'completed').length;

  return (
    <>
      <View className="mb-4">
        <Text className="font-sans-bold text-2xl leading-8 text-[#1C1D1B]">Goals & Roadmap</Text>
        <Text className="font-sans mt-1 text-xs leading-5 text-[#6B6D67]">Big Goal journey milestones and reorderable Small Goals</Text>
      </View>

      {/* Big Goal Dark Charcoal Hero Card + Interactive Journey Roadmap */}
      <View className="mb-5 rounded-3xl border border-[#323632] bg-[#242824] p-5 shadow-md">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-1.5 self-start rounded-full border border-white/15 bg-white/10 px-3 py-1">
            <View className={`h-2 w-2 rounded-full ${data.bigGoal.completed ? 'bg-[#86B091]' : 'bg-[#D6B882]'}`} />
            <Text className="font-sans-bold text-[10px] uppercase tracking-wider text-[#EFECE6]">
              {data.bigGoal.completed ? 'Completed Big Goal' : 'Active Big Goal'}
            </Text>
          </View>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-medium tabular-nums text-[11px] text-[#B8B9B2]">
            Deadline: {data.bigGoal.deadline || 'Not set'}
          </Text>
        </View>

        <Text className="font-myanmar mt-3 py-0.5 text-xl font-bold leading-8 text-white">{data.bigGoal.title}</Text>
        <Text className="font-myanmar mt-1.5 text-xs leading-6 text-[#D5D3CC]">{data.bigGoal.desc}</Text>

        {/* Big Goal Action Buttons */}
        <View className="mt-4 flex-row flex-wrap gap-2">
          <TouchableOpacity
            onPress={onEditBigGoal}
            className="flex-row items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2 active:opacity-80">
            <Pencil size={13} strokeWidth={2} color="#FFFFFF" />
            <Text className="font-sans-bold text-xs text-white">Edit Big Goal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onOpenGoalLinks}
            className="flex-row items-center gap-1.5 rounded-xl bg-[#4A6B53] px-3 py-2 active:opacity-80">
            <Link2 size={13} strokeWidth={2} color="#FFFFFF" />
            <Text className="font-sans-bold text-xs text-white">Link Small Goals</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={onToggleBigGoal}
            className="flex-row items-center gap-1.5 rounded-xl border border-[#86B091]/35 bg-[#4A6B53]/25 px-3 py-2 active:opacity-80">
            <Check size={13} strokeWidth={2.2} color="#C7D8CB" />
            <Text className="font-sans-bold text-xs text-[#C7D8CB]">
              {data.bigGoal.completed ? 'Mark Active' : 'Mark Complete'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Journey Progress Bar */}
        <View className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3.5">
          <View className="flex-row items-center justify-between">
            <Text className="font-sans-semibold text-xs text-[#D5D3CC]">Journey Progress</Text>
            <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-extrabold tabular-nums text-base text-[#C7D8CB]">
              {goalProgress}%
            </Text>
          </View>
          <View className="mt-2 h-2.5 overflow-hidden rounded-full bg-black/30">
            <View className="h-2.5 rounded-full bg-[#6F9679]" style={{width: `${goalProgress}%`}} />
          </View>
          <Text style={{fontVariant: ['tabular-nums']}} className="font-sans tabular-nums mt-2 text-[11px] text-[#B8B9B2]">
            {completedLinkedCount} of {linkedGoals.length} linked milestones complete
          </Text>
        </View>

        {/* Interactive Journey Visualizer Roadmap */}
        <View className="mt-4">
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="font-sans-bold text-[10px] uppercase tracking-wider text-[#B8B9B2]">
              Journey Roadmap Steps
            </Text>
            <Text className="font-sans text-[10px] text-[#B8B9B2]">Tap a step to jump</Text>
          </View>
          {linkedGoals.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{alignItems: 'center', paddingVertical: 4}}>
              {linkedGoals.map((sg, index) => {
                const isDone = sg.status === 'completed';
                const isInProgress = sg.status === 'in-progress';
                return (
                  <View key={sg.id} className="flex-row items-center">
                    <TouchableOpacity
                      onPress={() => onJumpToGoal(sg.id)}
                      className={`flex-row items-center gap-2 rounded-2xl border px-3 py-2 ${
                        isDone
                          ? 'border-[#6F9679]/70 bg-[#4A6B53]/25'
                          : isInProgress
                            ? 'border-[#D6B882] bg-[#8C6D3F]/25'
                            : 'border-white/15 bg-white/5'
                      }`}>
                      <View
                        className={`h-6 w-6 items-center justify-center rounded-full ${
                          isDone ? 'bg-[#4A6B53]/50' : isInProgress ? 'bg-[#8C6D3F]/50' : 'bg-black/30'
                        }`}>
                        {isDone ? (
                          <Check size={13} strokeWidth={2.5} color="#C7D8CB" />
                        ) : (
                          <Text
                            style={{fontVariant: ['tabular-nums']}}
                            className={`font-sans-extrabold tabular-nums text-xs ${isInProgress ? 'text-[#F5EFE3]' : 'text-[#D5D3CC]'}`}>
                            {index + 1}
                          </Text>
                        )}
                      </View>
                      <View>
                        <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-bold tabular-nums text-[9px] uppercase text-[#B8B9B2]">
                          Step {index + 1}
                        </Text>
                        <Text numberOfLines={1} className="font-sans-bold max-w-[130px] py-0.5 text-xs leading-5 text-white">
                          {sg.title}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    {index < linkedGoals.length - 1 && <View className="mx-1.5 h-0.5 w-4 bg-white/20" />}
                  </View>
                );
              })}
            </ScrollView>
          ) : (
            <View className="rounded-xl border border-white/10 bg-white/5 p-3">
              <Text className="font-sans text-center text-xs leading-5 text-[#D5D3CC]">
                No Small Goals linked yet. Tap "Link Small Goals" to build your roadmap.
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Small Goals Collection Header + Box/Bar Toggle + Add Button */}
      <View className="mb-3 rounded-2xl border border-[#E5E2DC] bg-white p-4 shadow-sm">
        <View className="flex-row items-center justify-between gap-2">
          <View className="flex-row items-center gap-2">
            <Text className="font-sans-extrabold text-base text-[#1C1D1B]">Small Goals</Text>
            <View className="rounded-full bg-[#EFECE6] px-2.5 py-0.5">
              <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-bold tabular-nums text-[11px] text-[#6B6D67]">
                {data.smallGoals.length} Goals
              </Text>
            </View>
          </View>
          <View className="flex-row rounded-xl border border-[#E5E2DC] bg-[#EFECE6] p-1">
            <TouchableOpacity
              onPress={() => onGoalViewChange('box')}
              className={`flex-row items-center gap-1 rounded-lg px-2.5 py-1 ${goalView === 'box' ? 'bg-white shadow-sm' : ''}`}>
              <LayoutGrid size={13} strokeWidth={2} color={goalView === 'box' ? '#1C1D1B' : '#6B6D67'} />
              <Text className={`font-sans-bold text-xs ${goalView === 'box' ? 'text-[#1C1D1B]' : 'text-[#6B6D67]'}`}>
                Box
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => onGoalViewChange('bar')}
              className={`flex-row items-center gap-1 rounded-lg px-2.5 py-1 ${goalView === 'bar' ? 'bg-white shadow-sm' : ''}`}>
              <List size={13} strokeWidth={2} color={goalView === 'bar' ? '#1C1D1B' : '#6B6D67'} />
              <Text className={`font-sans-bold text-xs ${goalView === 'bar' ? 'text-[#1C1D1B]' : 'text-[#6B6D67]'}`}>
                Bar
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => onOpenGoal()}
          className="mt-3 flex-row items-center justify-center gap-1.5 rounded-xl bg-[#242824] py-2.5 active:opacity-90">
          <Plus size={15} strokeWidth={2.4} color="#FFFFFF" />
          <Text className="font-sans-extrabold text-xs text-white">Add Small Goal</Text>
        </TouchableOpacity>
      </View>

      {/* Small Goals List (Box vs Bar Modes) */}
      <View onLayout={(e) => onGoalsContainerLayout(e.nativeEvent.layout.y)}>
        {data.smallGoals.length === 0 ? (
          <View className="rounded-2xl border border-dashed border-[#E5E2DC] bg-white py-10">
            <Text className="font-sans-semibold text-center text-sm text-[#6B6D67]">No Small Goals yet</Text>
            <Text className="font-sans mt-1 text-center text-xs text-[#6B6D67]">Tap "+ Add Small Goal" above to create one</Text>
          </View>
        ) : (
          data.smallGoals.map((g, index) => {
            const done = g.subtasks.filter((s) => s.done).length;
            const totalSubs = g.subtasks.length;
            const isLinked = data.bigGoal.linkedGoalIds.includes(g.id);
            const isHighlighted = highlightedGoalId === g.id;
            const sb = statusBadgeMeta(g.status);
            const subPercent = totalSubs ? Math.round((done / totalSubs) * 100) : 0;

            if (goalView === 'bar') {
              return (
                <View
                  key={g.id}
                  onLayout={(e) => onGoalCardLayout(g.id, e.nativeEvent.layout.y)}
                  className={`mb-2.5 rounded-2xl border p-3.5 shadow-sm ${
                    isHighlighted ? 'border-2 border-[#4A6B53] bg-[#E9F0EA]' : 'border-[#E5E2DC] bg-white'
                  }`}>
                  <View className="flex-row items-center gap-3">
                    <View className="gap-1 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-1">
                      <TouchableOpacity
                        disabled={index === 0}
                        onPress={() => onMoveGoal(index, -1)}
                        className={`p-0.5 ${index === 0 ? 'opacity-25' : ''}`}>
                        <ChevronUp size={14} strokeWidth={2.2} color="#1C1D1B" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={index === data.smallGoals.length - 1}
                        onPress={() => onMoveGoal(index, 1)}
                        className={`p-0.5 ${index === data.smallGoals.length - 1 ? 'opacity-25' : ''}`}>
                        <ChevronDown size={14} strokeWidth={2.2} color="#1C1D1B" />
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={() => onOpenGoal(g.id)} className="min-w-0 flex-1">
                      <Text numberOfLines={1} className="font-sans-extrabold py-0.5 text-sm leading-5 text-[#1C1D1B]">
                        {g.title}
                      </Text>
                      <View className="mt-1 flex-row flex-wrap items-center gap-1.5">
                        <View className={`rounded-full px-2 py-0.5 ${sb.bg}`}>
                          <Text className={`font-sans-bold text-[10px] ${sb.text}`}>{sb.label}</Text>
                        </View>
                        {isLinked && (
                          <View className="flex-row items-center gap-1 rounded-full border border-[#CFD6C9] bg-[#ECEFE8] px-2 py-0.5">
                            <Link2 size={10} strokeWidth={2.2} color="#596654" />
                            <Text className="font-sans-bold text-[10px] text-[#596654]">Linked</Text>
                          </View>
                        )}
                        <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-medium tabular-nums text-[11px] text-[#6B6D67]">
                          Subtasks: {done}/{totalSubs}
                        </Text>
                      </View>
                      <View className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#EFECE6]">
                        <View className="h-1.5 bg-[#4A6B53]" style={{width: `${subPercent}%`}} />
                      </View>
                    </TouchableOpacity>
                    <View className="items-end gap-1.5">
                      <TouchableOpacity onPress={() => onOpenGoal(g.id)} className="rounded-lg bg-[#EFECE6] px-2.5 py-1">
                        <Text className="font-sans-bold text-xs text-[#1C1D1B]">Edit</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => onRemoveGoal(g.id)} className="p-1">
                        <Trash2 size={15} strokeWidth={1.9} color="#A8443A" />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            }

            return (
              <View
                key={g.id}
                onLayout={(e) => onGoalCardLayout(g.id, e.nativeEvent.layout.y)}
                className={`mb-3 rounded-2xl border p-4 shadow-sm ${
                  isHighlighted ? 'border-2 border-[#4A6B53] bg-[#E9F0EA]' : 'border-[#E5E2DC] bg-white'
                }`}>
                <View className="flex-row items-center justify-between gap-2">
                  <View className="flex-row flex-wrap items-center gap-1.5">
                    <View className={`rounded-full px-2.5 py-0.5 ${sb.bg}`}>
                      <Text className={`font-sans-bold text-[10px] ${sb.text}`}>{sb.label}</Text>
                    </View>
                    {isLinked && (
                      <View className="flex-row items-center gap-1 rounded-full border border-[#CFD6C9] bg-[#ECEFE8] px-2.5 py-0.5">
                        <Link2 size={10} strokeWidth={2.2} color="#596654" />
                        <Text className="font-sans-bold text-[10px] text-[#596654]">Linked</Text>
                      </View>
                    )}
                  </View>
                  <View className="flex-row items-center gap-1 rounded-lg border border-[#E5E2DC] bg-[#F7F6F2] p-1">
                    <TouchableOpacity
                      disabled={index === 0}
                      onPress={() => onMoveGoal(index, -1)}
                      className={`p-0.5 ${index === 0 ? 'opacity-25' : ''}`}>
                      <ChevronUp size={14} strokeWidth={2.2} color="#1C1D1B" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={index === data.smallGoals.length - 1}
                      onPress={() => onMoveGoal(index, 1)}
                      className={`p-0.5 ${index === data.smallGoals.length - 1 ? 'opacity-25' : ''}`}>
                      <ChevronDown size={14} strokeWidth={2.2} color="#1C1D1B" />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity onPress={() => onOpenGoal(g.id)} className="mt-2.5">
                  <Text className="font-sans-extrabold text-base leading-6 text-[#1C1D1B]">{g.title}</Text>
                  <Text className="font-myanmar mt-1 text-xs leading-6 text-[#6B6D67]">{g.desc}</Text>
                  <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-medium tabular-nums mt-1 text-[11px] text-[#6B6D67]">
                    Target: {g.targetDate || 'No deadline'}
                  </Text>
                </TouchableOpacity>

                {/* Subtasks Checklist Inside Box View */}
                <View className="mt-3 border-t border-[#E5E2DC]/70 pt-2.5">
                  <View className="mb-1 flex-row items-center justify-between">
                    <Text className="font-sans-bold text-[11px] text-[#6B6D67]">Subtasks</Text>
                    <Text style={{fontVariant: ['tabular-nums']}} className="font-sans-bold tabular-nums text-[11px] text-[#6B6D67]">
                      {done}/{totalSubs}
                    </Text>
                  </View>
                  {g.subtasks.map((st) => (
                    <View key={st.id} className="flex-row items-center gap-2 py-1">
                      <TouchableOpacity className="min-w-0 flex-1 flex-row items-center gap-2" onPress={() => onToggleSub(g.id, st.id)}>
                        <View
                          className={`h-4 w-4 items-center justify-center rounded border ${
                            st.done ? 'border-[#4A6B53] bg-[#4A6B53]' : 'border-[#D3CFC7] bg-white'
                          }`}>
                          {st.done && <Check size={11} strokeWidth={2.5} color="#FFFFFF" />}
                        </View>
                        <Text className={`font-sans flex-1 text-xs leading-5 ${st.done ? 'text-[#4A6B53] line-through' : 'text-[#1C1D1B]'}`}>
                          {st.text}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => onEditSubtask(g.id, st.id)} className="p-1.5">
                        <Pencil size={13} strokeWidth={2} color="#596654" />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => onDeleteSubtask(g.id, st.id)} className="p-1.5">
                        <X size={14} strokeWidth={2.2} color="#A8443A" />
                      </TouchableOpacity>
                    </View>
                  ))}
                  <TouchableOpacity onPress={() => onAddSubtask(g.id)} className="flex-row items-center gap-1 self-start py-1.5">
                    <Plus size={13} strokeWidth={2.2} color="#4A6B53" />
                    <Text className="font-sans-bold text-xs text-[#4A6B53]">Add subtask</Text>
                  </TouchableOpacity>
                  <View className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#EFECE6]">
                    <View className="h-1.5 bg-[#4A6B53]" style={{width: `${subPercent}%`}} />
                  </View>
                </View>

                {/* Footer Actions */}
                <View className="mt-3 flex-row items-center justify-between border-t border-[#E5E2DC]/70 pt-3">
                  <TouchableOpacity onPress={() => onToggleGoal(g.id)}>
                    <Text className="font-sans-bold text-xs text-[#4A6B53]">
                      {g.status === 'completed' ? 'Mark active' : 'Mark complete'}
                    </Text>
                  </TouchableOpacity>
                  <View className="flex-row items-center gap-3">
                    <TouchableOpacity onPress={() => onOpenGoal(g.id)} className="flex-row items-center gap-1">
                      <Pencil size={13} strokeWidth={2} color="#1C1D1B" />
                      <Text className="font-sans-bold text-xs text-[#1C1D1B]">Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => onRemoveGoal(g.id)} className="flex-row items-center gap-1">
                      <Trash2 size={14} strokeWidth={1.9} color="#A8443A" />
                      <Text className="font-sans-bold text-xs text-[#A8443A]">Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </View>
    </>
  );
}
