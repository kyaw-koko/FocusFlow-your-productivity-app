// Shared helper functions extracted from App.tsx.
// Used by the container and several screen/modal components.

import {Alert, Platform} from 'react-native';
import type { Draft } from './types';

// Show a cross-platform alert message (native Alert.alert or browser window.alert).
export const notify = (title: string, message?: string): void => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.alert === 'function') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
};

// Show a cross-platform confirmation prompt before executing a destructive action.
export const confirmAction = (
  title: string,
  message: string,
  confirmLabel: string,
  onConfirm: () => void,
): void => {
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.confirm === 'function') {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    {text: 'Cancel', style: 'cancel'},
    {text: confirmLabel, style: 'destructive', onPress: onConfirm},
  ]);
};

// Return today's date as YYYY-MM-DD.
export const dateToday = (): string => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Validate a date string is a real calendar date in YYYY-MM-DD format.
export const validDate = (v: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
};

// Generate a unique id using timestamp plus random characters.
export const uid = (): string =>
  `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

// Return a blank draft form prefilled with today's date and default values.
export const fresh = (): Draft => ({
  title: '',
  detail: '',
  date: dateToday(),
  start: '09:00',
  end: '10:00',
  priority: 'normal',
  category: 'work',
  tag: 'indigo',
  color: 'none',
  status: 'todo',
});
