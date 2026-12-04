// Shared type definitions extracted from App.tsx so every screen and modal
// component can reference a single source of truth for Tab, Kind and Draft.

import type {EventColor} from '../domain/types';

// Navigation tab identifiers.
export type Tab = 'tasks' | 'today' | 'calendar' | 'goals' | 'profile';

// Modal kind identifiers used by the add/edit screen.
export type Kind = 'task' | 'today' | 'calendar' | 'goal' | 'biggoal' | 'subtask' | 'links';

// Draft form shape used when creating or editing a task, schedule, calendar
// event, goal, subtask, or the main goal.
export type Draft = {
  // for tasks, calendar events, and goals
  title: string;
  detail: string;
  date: string;

  // for today events
  start: string;
  end: string;

  // for tasks, today events, and calendar events
  priority: string;
  category: string;
  tag: string;
  color: EventColor;
  status: 'todo' | 'in-progress' | 'completed';
};
