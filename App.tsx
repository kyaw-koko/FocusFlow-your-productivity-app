// Import React hooks and core React Native UI components.
import React, {useEffect, useRef, useState} from 'react';
// Import global CSS styles (Nativewind / Tailwind).
import './global.css';
// Import UI primitives: Platform, ScrollView, StatusBar, Text, TouchableOpacity, View.
import {Platform, ScrollView, StatusBar, Text, TouchableOpacity, View} from 'react-native';
// Import safe-area handling for notches and system UI insets.
import {SafeAreaProvider, useSafeAreaInsets} from 'react-native-safe-area-context';
// Import expo-file-system for reading/writing backup files and avatars.
import * as FileSystem from 'expo-file-system/legacy';
// Import expo-sharing for sharing the backup JSON file.
import * as Sharing from 'expo-sharing';
// Import expo-image-picker for choosing a profile photo.
import * as ImagePicker from 'expo-image-picker';
// Import expo-document-picker for selecting a backup JSON file to import.
import * as DocumentPicker from 'expo-document-picker';
// Import expo-status-bar for the Android status bar component.
import {StatusBar as ExpoStatusBar} from 'expo-status-bar';
// Import bundled Plus Jakarta Sans font weights for offline Web and Native typography.
import {
  useFonts,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
// Import TypeScript types and the initial sample data.
import {AppData, LongEvent, Priority, SmallGoal, Task, TodayEvent, initialData} from './src/domain/types';
// Import SQLite-backed persistence functions (load, save, import, reset).
import {loadAppData, saveAppData, resetAppData, importAppData} from './src/infrastructure/database';
// Import the JSON export, validation, and Today-Schedule synchronization helpers.
import {
  MAX_BACKUP_BYTES,
  defaultEndTime,
  deleteScheduleOrTodayItem,
  exportAppData,
  isValidTimeStr,
  parseBackupJson,
  resolveEventColor,
  syncTodayAndSchedule,
  toggleScheduleOrTodayItem,
  upsertScheduleItem,
  upsertTodayItem,
} from './src/infrastructure/appDataStore';
// Import shared types (Tab, Kind, Draft) and helpers (dateToday, fresh, uid, validDate, notify, confirmAction).
import type {Draft, Kind, Tab} from './src/components/types';
import {confirmAction, dateToday, fresh, notify, uid, validDate} from './src/components/utils';
// Import extracted single-responsibility screen and UI components.
import {Header} from './src/components/Header';
import {BottomNav} from './src/components/BottomNav';
import {TaskScreen} from './src/components/TaskScreen';
import {TodayScreen} from './src/components/TodayScreen';
import {CalendarScreen} from './src/components/CalendarScreen';
import {GoalsScreen} from './src/components/GoalsScreen';
import {ProfileScreen} from './src/components/ProfileScreen';
import {ItemModal} from './src/components/ItemModal';

// Main application component managing all state, screens, and persistence.
function FocusFlowApp() {
  // Load bundled Plus Jakarta Sans weights offline (non-blocking).
  useFonts({
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  // Read safe-area insets (status bar, navigation bar) for layout padding.
  const insets = useSafeAreaInsets();
  // Declare component state: app data, ready/busy/load-error flags, active tab, filter, search, goal view, link selection, clock, modal, draft, edit id, sub-goal, month, selected date.
  const [data, setData] = useState<AppData>(initialData);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('tasks');
  const [filter, setFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [search, setSearch] = useState('');
  const [goalView, setGoalView] = useState<'box' | 'bar'>('box');
  const [linkSelection, setLinkSelection] = useState<string[]>([]);
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}));
  const [modal, setModal] = useState<Kind | null>(null);
  const [draft, setDraft] = useState<Draft>(fresh());
  const [editId, setEditId] = useState<string | null>(null);
  const [subGoal, setSubGoal] = useState<string | null>(null);
  const [month, setMonth] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(dateToday());
  const [todaySelectedDate, setTodaySelectedDate] = useState(dateToday());
  const [highlightedGoalId, setHighlightedGoalId] = useState<string | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const goalsContainerY = useRef(0);
  const goalCardY = useRef<Record<string, number>>({});
  const highlightTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // On mount, load persisted app data and restore saved filter, goal view, and active tab; report errors.
  useEffect(() => {
    loadAppData()
      .then((loaded) => {
        setData(syncTodayAndSchedule(loaded, dateToday()));
        const savedFilter = loaded.settings.tempFilter;
        if (savedFilter === 'pending' || savedFilter === 'active') setFilter('pending');
        else if (savedFilter === 'completed') setFilter('completed');
        const savedView = loaded.settings.smallGoalsView;
        if (savedView === 'bar') setGoalView('bar');
        const savedTab = loaded.settings.activeTab;
        if (savedTab === 'today' || savedTab === 'calendar' || savedTab === 'goals' || savedTab === 'profile') setTab(savedTab);
        else if (savedTab === 'goal') setTab('goals');
        else if (savedTab === 'schedule' || savedTab === 'longterm') setTab('calendar');
      })
      .catch((e) => {
        setLoadError(String(e));
        notify('Storage error', String(e));
      })
      .finally(() => setReady(true));
  }, []);

  // Whenever data changes, persist it to storage (with busy indicator).
  useEffect(() => {
    if (ready && !loadError) {
      setBusy(true);
      saveAppData(data)
        .catch((e) => notify('Save error', String(e)))
        .finally(() => setBusy(false));
    }
  }, [data, ready, loadError]);

  // Update the clock cleanly without triggering unnecessary renders when the minute has not changed.
  useEffect(() => {
    const timer = setInterval(() => {
      const next = new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'});
      setClock((prev) => (prev === next ? prev : next));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (highlightTimer.current) clearTimeout(highlightTimer.current);
    };
  }, []);

  // Apply an updater function to the app data state immutably.
  const update = (fn: (d: AppData) => AppData) => setData((old) => fn(old));

  // Switch the active tab and persist it in settings.
  const changeTab = (next: Tab) => {
    setTab(next);
    update((d) => ({...d, settings: {...d.settings, activeTab: next}}));
  };

  // Switch the task filter (all/pending/completed) and persist it in settings.
  const changeFilter = (next: 'all' | 'pending' | 'completed') => {
    setFilter(next);
    update((d) => ({...d, settings: {...d.settings, tempFilter: next === 'pending' ? 'active' : next}}));
  };

  // Switch the small-goals display view (box/bar) and persist it in settings.
  const changeGoalView = (next: 'box' | 'bar') => {
    setGoalView(next);
    update((d) => ({...d, settings: {...d.settings, smallGoalsView: next}}));
  };

  // Open the add/edit modal for a kind, optionally prefilled from an existing item id, start/end times, or targetDate.
  const open = (kind: Kind, id?: string, start?: string, end?: string, targetDate?: string) => {
    setEditId(id || null);
    setDraft(fresh());
    let nextModalKind: Kind = kind;
    const todayStr = dateToday();

    if (id) {
      if (kind === 'today' || kind === 'calendar') {
        const tMatch = data.todayEvents.find((x) => x.id === id);
        const lMatch = !tMatch ? data.longTermEvents.find((x) => x.id === id) : undefined;
        if (tMatch) {
          nextModalKind = 'today';
          setDraft({
            ...fresh(),
            title: tMatch.title,
            detail: tMatch.notes,
            date: tMatch.date || todayStr,
            start: tMatch.start,
            end: tMatch.end,
            category: tMatch.category,
            color: tMatch.color ?? 'none',
          });
        } else if (lMatch) {
          nextModalKind = 'calendar';
          setDraft({
            ...fresh(),
            title: lMatch.title,
            detail: lMatch.notes || '',
            date: lMatch.date,
            start: lMatch.time,
            end: lMatch.endTime || (lMatch.time ? defaultEndTime(lMatch.time) : ''),
            tag: lMatch.tag,
            color: resolveEventColor(lMatch.color, lMatch.tag),
          });
        }
      } else {
        const o =
          kind === 'task'
            ? data.temporary.find((x) => x.id === id)
            : kind === 'goal'
              ? data.smallGoals.find((x) => x.id === id)
              : undefined;
        if (kind === 'task' && o) {
          const x = o as Task;
          setDraft({...fresh(), title: x.text, date: x.date, priority: x.priority, category: x.category || ''});
        }
        if (kind === 'goal' && o) {
          const x = o as SmallGoal;
          setDraft({...fresh(), title: x.title, detail: x.desc, date: x.targetDate, status: x.status});
        }
      }
    } else if (kind === 'today' || kind === 'calendar') {
      const resolvedDate = targetDate || (kind === 'calendar' ? selectedDate : todaySelectedDate);
      nextModalKind = kind === 'today' && resolvedDate === todayStr ? 'today' : 'calendar';
      setDraft((x) => ({
        ...x,
        date: resolvedDate,
        start: start ?? '09:00',
        end: end ?? '10:00',
      }));
    }
    setModal(nextModalKind);
  };

  // Open the links modal to choose which small goals link to the big goal.
  const openGoalLinks = () => {
    setLinkSelection(data.bigGoal.linkedGoalIds.filter((id) => data.smallGoals.some((g) => g.id === id)));
    setEditId(null);
    setModal('links');
  };

  // Validate and submit the draft: create or update a task, schedule, calendar event, goal, big goal, subtask, or links.
  const submit = () => {
    const title = draft.title.trim();
    if (modal !== 'links' && !title) {
      notify('Required', 'Please enter a title.');
      return;
    }
    if (modal === 'task' && draft.date !== '' && !validDate(draft.date)) {
      notify('Invalid due date', 'Enter a valid date in YYYY-MM-DD format, or leave it empty.');
      return;
    }
    if (modal === 'task' && !['low', 'normal', 'urgent'].includes(draft.priority.toLowerCase())) {
      notify('Invalid priority', 'Choose low, normal, or urgent.');
      return;
    }
    if ((modal === 'calendar' && !validDate(draft.date)) || (['goal', 'biggoal'].includes(modal || '') && draft.date !== '' && !validDate(draft.date))) {
      notify('Invalid date', 'Enter a valid date in YYYY-MM-DD format, or leave it empty when the date is optional.');
      return;
    }
    if (modal === 'today') {
      const start = draft.start.trim();
      const end = draft.end.trim();
      const unscheduled = start === '' && end === '';
      if (!unscheduled && (!isValidTimeStr(start) || !isValidTimeStr(end) || start >= end)) {
        notify('Invalid time', 'Use 24-hour HH:MM times with end after start, or switch to Unscheduled.');
        return;
      }
    }
    if (modal === 'calendar') {
      const start = draft.start.trim();
      const end = draft.end.trim();
      const unscheduled = start === '' && end === '';
      if (!unscheduled) {
        if (!isValidTimeStr(start)) {
          notify('Invalid time', 'Use 24-hour HH:MM format for start time, or switch to Unscheduled.');
          return;
        }
        if (end !== '' && (!isValidTimeStr(end) || start >= end)) {
          notify('Invalid end time', 'Use 24-hour HH:MM format and make the end after the start.');
          return;
        }
      }
    }
    if (modal === 'task')
      update((d) => ({
        ...d,
        temporary: editId
          ? d.temporary.map((x) =>
              x.id === editId
                ? {...x, text: title, date: draft.date, priority: draft.priority as Task['priority'], category: draft.category}
                : x
            )
          : [{id: uid(), text: title, date: draft.date, priority: draft.priority as Task['priority'], category: draft.category, completed: false}, ...d.temporary],
      }));
    if (modal === 'today') {
      const start = draft.start.trim();
      const end = draft.end.trim();
      update((d) =>
        upsertTodayItem(
          d,
          {
            id: editId,
            title,
            start,
            end,
            category: draft.category,
            notes: draft.detail,
            date: draft.date || dateToday(),
            color: draft.color,
          },
          dateToday(),
          uid,
        ),
      );
    }
    if (modal === 'calendar') {
      const start = draft.start.trim();
      const end = draft.end.trim();
      update((d) =>
        upsertScheduleItem(
          d,
          {
            id: editId,
            title,
            date: draft.date,
            time: start,
            endTime: end,
            tag: draft.tag,
            notes: draft.detail,
            color: draft.color,
          },
          dateToday(),
          uid,
        ),
      );
    }
    if (modal === 'goal')
      update((d) => {
        if (editId) return {...d, smallGoals: d.smallGoals.map((x) => (x.id === editId ? {...x, title, desc: draft.detail, targetDate: draft.date, status: draft.status} : x))};
        const id = uid();
        return {
          ...d,
          smallGoals: [{id, title, desc: draft.detail, targetDate: draft.date, status: draft.status, subtasks: []}, ...d.smallGoals],
          bigGoal: {...d.bigGoal, linkedGoalIds: [...new Set([...d.bigGoal.linkedGoalIds, id])]},
        };
      });
    if (modal === 'biggoal') update((d) => ({...d, bigGoal: {...d.bigGoal, title, desc: draft.detail, deadline: draft.date}}));
    if (modal === 'subtask' && subGoal)
      update((d) => ({
        ...d,
        smallGoals: d.smallGoals.map((g) =>
          g.id === subGoal ? {...g, subtasks: editId ? g.subtasks.map((x) => (x.id === editId ? {...x, text: title} : x)) : [...g.subtasks, {id: uid(), text: title, done: false}]} : g
        ),
      }));
    if (modal === 'links') update((d) => ({...d, bigGoal: {...d.bigGoal, linkedGoalIds: linkSelection}}));
    setModal(null);
  };

  // Delete a task, schedule, calendar event, or goal after user confirmation.
  // When deleting a small goal, also remove its ID from bigGoal.linkedGoalIds so progress stays accurate.
  const remove = (kind: 'task' | 'today' | 'calendar' | 'goal', id: string) =>
    confirmAction('Delete item?', 'This action cannot be undone.', 'Delete', () =>
      update((d) =>
        kind === 'task'
          ? {...d, temporary: d.temporary.filter((x) => x.id !== id)}
          : kind === 'today' || kind === 'calendar'
            ? deleteScheduleOrTodayItem(d, id)
            : {
                  ...d,
                  smallGoals: d.smallGoals.filter((x) => x.id !== id),
                  bigGoal: {...d.bigGoal, linkedGoalIds: d.bigGoal.linkedGoalIds.filter((x) => x !== id)},
                },
      ),
    );

  // Quickly prepend a new temporary task directly from the Tasks bar.
  const quickAddTask = (text: string, priority: Priority) =>
    update((d) => ({
      ...d,
      temporary: [{id: uid(), text, completed: false, priority, date: dateToday()}, ...d.temporary],
    }));

  // Move a small goal up or down in the list order.
  const moveGoal = (index: number, direction: -1 | 1) =>
    update((d) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= d.smallGoals.length) return d;
      const next = [...d.smallGoals];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return {...d, smallGoals: next};
    });

  // Scroll smoothly to a Small Goal card and temporarily highlight it when tapped from the Journey Roadmap.
  const jumpToGoal = (goalId: string) => {
    const cardOffset = goalCardY.current[goalId];
    if (typeof cardOffset === 'number') {
      scrollRef.current?.scrollTo({y: Math.max(0, goalsContainerY.current + cardOffset - 12), animated: true});
    }
    setHighlightedGoalId(goalId);
    if (highlightTimer.current) clearTimeout(highlightTimer.current);
    highlightTimer.current = setTimeout(() => setHighlightedGoalId(null), 2600);
  };

  // Toggle completion of a task.
  const toggleTask = (id: string) => update((d) => ({...d, temporary: d.temporary.map((x) => (x.id === id ? {...x, completed: !x.completed} : x))}));

  // Toggle completion of a today schedule event or synced schedule item.
  const toggleToday = (id: string) => update((d) => toggleScheduleOrTodayItem(d, id));

  // Toggle completion of a calendar/schedule event or synced today item.
  const toggleCalendar = (id: string) => update((d) => toggleScheduleOrTodayItem(d, id));

  // Toggle completion of a subtask within a small goal.
  const toggleSub = (goalId: string, id: string) =>
    update((d) => ({...d, smallGoals: d.smallGoals.map((g) => g.id === goalId ? {...g, subtasks: g.subtasks.map((x) => x.id === id ? {...x, done: !x.done} : x)} : g)}));

  // Filter tasks by the active filter and search text.
  const filtered = data.temporary.filter(
    (x) =>
      (filter === 'all' || (filter === 'pending' ? !x.completed : x.completed)) &&
      `${x.text} ${x.category || ''} ${x.priority}`.toLowerCase().includes(search.toLowerCase()),
  );
  // Compute linked small goals and overall progress percent for the big goal.
  const linkedGoals = data.smallGoals.filter((g) => data.bigGoal.linkedGoalIds.includes(g.id));
  const goalProgress = linkedGoals.length ? Math.round((linkedGoals.filter((g) => g.status === 'completed').length / linkedGoals.length) * 100) : 0;

  // Export app data to a JSON backup (embedding the avatar image) and share on native or download on web.
  const exportData = async () => {
    try {
      let imageDataUri: string | null = null;
      const avatar = data.profile.avatarUri;
      if (avatar) {
        if (avatar.startsWith('data:image/')) {
          imageDataUri = avatar;
        } else if (Platform.OS !== 'web') {
          const encoded = await FileSystem.readAsStringAsync(avatar, {encoding: FileSystem.EncodingType.Base64});
          const ext = avatar.toLowerCase().includes('.png') ? 'png' : 'jpeg';
          imageDataUri = `data:image/${ext};base64,${encoded}`;
        }
      }
      const payload = exportAppData(data, imageDataUri);
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const blob = new Blob([payload], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `focusflow_backup_${dateToday()}.json`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        notify('Backup exported', 'Downloaded JSON backup file.');
        return;
      }
      const uri = FileSystem.documentDirectory ? `${FileSystem.documentDirectory}focusflow-backup.json` : null;
      if (!uri) throw new Error('App document storage is unavailable.');
      await FileSystem.writeAsStringAsync(uri, payload);
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, {mimeType: 'application/json', dialogTitle: 'Export FocusFlow backup'});
      else notify('Backup saved', uri);
    } catch (e) {
      notify('Export failed', String(e));
    }
  };

  // Pick a backup JSON file via document picker, validate size/schema before confirmation, restore avatar if present, and import data.
  const importData = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({type: ['application/json', 'text/json', 'text/plain'], copyToCacheDirectory: true});
      if (result.canceled) return;
      const asset = result.assets[0];
      if (typeof asset.size === 'number' && asset.size > MAX_BACKUP_BYTES) {
        throw new Error('Backup file exceeds the 5 MB safety limit.');
      }
      const json =
        Platform.OS === 'web'
          ? asset.file
            ? await asset.file.text()
            : await (await fetch(asset.uri)).text()
          : await FileSystem.readAsStringAsync(asset.uri);
      parseBackupJson(json);
      const parsed = JSON.parse(json) as Record<string, any>;
      const profile = parsed.profile && typeof parsed.profile === 'object' ? (parsed.profile as Record<string, unknown>) : null;
      const legacyAvatar = profile?.avatarData ?? profile?.avatar;
      let avatarMatch: RegExpMatchArray | null = null;
      if (typeof legacyAvatar === 'string' && legacyAvatar.trim() !== '') {
        avatarMatch = legacyAvatar.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=\r\n]+)$/i);
        if (!avatarMatch) throw new Error('Backup profile image is invalid.');
      }
      confirmAction('Replace local data?', 'The selected backup will replace all current FocusFlow data.', 'Import backup', async () => {
        try {
          if (avatarMatch && typeof legacyAvatar === 'string') {
            if (Platform.OS === 'web') {
              profile!.avatarUri = legacyAvatar;
            } else {
              const extension = avatarMatch[1].toLowerCase() === 'jpg' ? 'jpeg' : avatarMatch[1].toLowerCase();
              const destination = `${FileSystem.documentDirectory}restored-avatar-${Date.now()}.${extension}`;
              await FileSystem.writeAsStringAsync(destination, avatarMatch[2].replace(/\s/g, ''), {encoding: FileSystem.EncodingType.Base64});
              profile!.avatarUri = destination;
            }
          }
          const imported = await importAppData(JSON.stringify(parsed));
          setData(syncTodayAndSchedule(imported, dateToday()));
          setLoadError(null);
          notify('Backup restored', 'Your FocusFlow data has been restored.');
        } catch (e) {
          notify('Import failed', String(e));
        }
      });
    } catch (e) {
      notify('Import failed', String(e));
    }
  };

  // Request photo permission and store a chosen image in app documents (native) or as a data URI (web).
  const pickAvatar = async () => {
    try {
      if (Platform.OS !== 'web') {
        const p = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!p.granted) {
          notify('Permission needed', 'Allow photo access to choose a profile image.');
          return;
        }
      }
      const r = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: Platform.OS === 'web',
      });
      if (!r.canceled) {
        const asset = r.assets[0];
        if (Platform.OS === 'web') {
          const dataUri = asset.base64 ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}` : asset.uri;
          update((d) => ({...d, profile: {...d.profile, avatarUri: dataUri}}));
        } else {
          const target = `${FileSystem.documentDirectory}avatar-${Date.now()}.jpg`;
          await FileSystem.copyAsync({from: asset.uri, to: target});
          update((d) => ({...d, profile: {...d.profile, avatarUri: target}}));
        }
      }
    } catch (e) {
      notify('Image selection failed', String(e));
    }
  };

  // Confirm and reset all local data to the original sample data.
  const reset = () =>
    confirmAction(
      'Reset FocusFlow?',
      'This will replace all local tasks, schedules, events, goals, and profile data with the starter sample. Export a backup first if you may need the current data.',
      'Reset local data',
      async () => {
        try {
          await resetAppData();
          setData(syncTodayAndSchedule(initialData, dateToday()));
          setLoadError(null);
        } catch (e) {
          notify('Reset failed', String(e));
        }
      },
    );

  // Show a preparing placeholder while data is still loading.
  if (!ready) return <View className="flex-1 w-full bg-[#F7F6F2]" style={{flex: 1, width: '100%', paddingTop: insets.top}}><Text className="m-[30px] text-[#1C1D1B]">FocusFlow is preparing your offline workspace…</Text></View>;
  // Show an error screen when saved data cannot be read, with import or reset options.
  if (loadError) return (
    <View className="flex-1 w-full bg-[#F7F6F2]" style={{flex: 1, width: '100%', paddingTop: insets.top}}>
      <ExpoStatusBar style="dark" />
      <View className="mx-auto w-full max-w-5xl p-4 pb-[30px]">
        <Text className="text-[23px] font-black text-[#1C1D1B]">Saved data needs attention</Text>
        <Text className="mt-1 text-xs text-[#6B6D67]">The saved database could not be read. Its contents have been left untouched. Restore from a JSON backup or reset local data to continue.</Text>
        <TouchableOpacity className="mt-3 self-start rounded-xl border border-[#E5E2DC] bg-[#EFECE6] p-2.5" onPress={importData}>
          <Text className="font-extrabold text-[#1C1D1B]">Import backup JSON</Text>
        </TouchableOpacity>
        <TouchableOpacity className="my-3 items-center rounded-xl border border-[#EAC9C5] bg-[#F9EBE9] p-3" onPress={reset}>
          <Text className="font-extrabold text-[#A8443A]">Reset local data…</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View className="flex-1 w-full bg-[#F7F6F2]" style={{flex: 1, width: '100%', paddingTop: insets.top}}>
      <ExpoStatusBar style="dark" />
      <StatusBar barStyle="dark-content" />
      <Header data={data} onPressProfile={() => changeTab('profile')} />
      <ScrollView
        ref={scrollRef}
        className="flex-1 w-full min-h-0"
        style={{flex: 1, width: '100%'}}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{padding: 16, paddingBottom: insets.bottom + 80}}>
        <View className="mx-auto w-full max-w-5xl">
        {tab === 'tasks' ? (
          <TaskScreen
            data={data}
            filtered={filtered}
            search={search}
            filter={filter}
            onSearch={setSearch}
            onFilter={changeFilter}
            onQuickAddTask={quickAddTask}
            onOpenTask={(id) => open('task', id)}
            onToggleTask={toggleTask}
            onRemoveTask={(id) => remove('task', id)}
            onClearCompleted={() => update((d) => ({...d, temporary: d.temporary.filter((x) => !x.completed)}))}
          />
        ) : tab === 'today' ? (
          <TodayScreen
            data={data}
            clock={clock}
            selectedDate={todaySelectedDate}
            onSelectDate={setTodaySelectedDate}
            onOpenToday={(id, start, end, targetDate) => open('today', id, start, end, targetDate)}
            onToggleToday={toggleToday}
            onRemoveToday={(id) => remove('today', id)}
          />
        ) : tab === 'calendar' ? (
          <CalendarScreen
            data={data}
            month={month}
            selectedDate={selectedDate}
            onPrevMonth={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            onNextMonth={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            onJumpToday={() => {
              const now = new Date();
              setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
              setSelectedDate(dateToday());
            }}
            onSelectedDateChange={setSelectedDate}
            onOpenCalendar={(id, start, end, targetDate) => open('calendar', id, start, end, targetDate)}
            onToggleCalendar={toggleCalendar}
            onRemoveCalendar={(id) => remove('calendar', id)}
          />
        ) : tab === 'goals' ? (
          <GoalsScreen
            data={data}
            goalView={goalView}
            linkedGoals={linkedGoals}
            goalProgress={goalProgress}
            highlightedGoalId={highlightedGoalId}
            onGoalViewChange={changeGoalView}
            onToggleBigGoal={() => update((d) => ({...d, bigGoal: {...d.bigGoal, completed: !d.bigGoal.completed}}))}
            onOpenGoalLinks={openGoalLinks}
            onEditBigGoal={() => {
              setDraft({...fresh(), title: data.bigGoal.title, detail: data.bigGoal.desc, date: data.bigGoal.deadline || ''});
              setEditId(null);
              setModal('biggoal');
            }}
            onJumpToGoal={jumpToGoal}
            onGoalsContainerLayout={(y) => {
              goalsContainerY.current = y;
            }}
            onGoalCardLayout={(goalId, y) => {
              goalCardY.current[goalId] = y;
            }}
            onOpenGoal={(id) => open('goal', id)}
            onRemoveGoal={(id) => remove('goal', id)}
            onToggleGoal={(id) =>
              update((d) => ({
                ...d,
                smallGoals: d.smallGoals.map((x) => (x.id === id ? {...x, status: x.status === 'completed' ? 'in-progress' : 'completed'} : x)),
              }))
            }
            onMoveGoal={moveGoal}
            onToggleSub={toggleSub}
            onEditSubtask={(goalId, subId) => {
              const g = data.smallGoals.find((x) => x.id === goalId);
              const st = g?.subtasks.find((x) => x.id === subId);
              setSubGoal(goalId);
              setEditId(subId);
              setDraft({...fresh(), title: st ? st.text : ''});
              setModal('subtask');
            }}
            onDeleteSubtask={(goalId, subId) =>
              update((d) => ({
                ...d,
                smallGoals: d.smallGoals.map((z) => (z.id === goalId ? {...z, subtasks: z.subtasks.filter((q) => q.id !== subId)} : z)),
              }))
            }
            onAddSubtask={(goalId) => {
              setSubGoal(goalId);
              setEditId(null);
              setDraft(fresh());
              setModal('subtask');
            }}
          />
        ) : (
          <ProfileScreen
            data={data}
            busy={busy}
            onPickAvatar={pickAvatar}
            onChangeName={(v) => update((d) => ({...d, profile: {...d.profile, name: v}}))}
            onChangeBio={(v) => update((d) => ({...d, profile: {...d.profile, bio: v}}))}
            onExport={exportData}
            onImport={importData}
            onReset={reset}
          />
        )}
        </View>
      </ScrollView>
      <BottomNav
        tab={tab}
        pendingTasksCount={data.temporary.filter((t) => !t.completed).length}
        pendingTodayCount={data.todayEvents.filter((e) => !e.completed).length}
        hasActiveGoal={!data.bigGoal.completed}
        onTabChange={changeTab}
      />
      <ItemModal
        modal={modal}
        editId={editId}
        draft={draft}
        data={data}
        linkSelection={linkSelection}
        onClose={() => setModal(null)}
        onDraftChange={(updater) => setDraft(updater)}
        onSubmit={submit}
        onToggleLink={(id) =>
          setLinkSelection((current) => (current.includes(id) ? current.filter((i) => i !== id) : [...current, id]))
        }
      />
    </View>
  );
}

// Default export wrapping the app in a safe-area provider.
export default function App() {
  return <SafeAreaProvider style={{flex: 1, width: '100%'}}><FocusFlowApp /></SafeAreaProvider>;
}
