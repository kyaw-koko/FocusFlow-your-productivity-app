import type {AppData} from '../domain/types';
import {initialData} from '../domain/types';
import {normalizeAppData, parseBackupJson} from './appDataStore';

// Browser localStorage key used to persist app state on web.
const STORAGE_KEY='focusflow.appState.v1';

// Return the browser localStorage instance, throwing if unavailable.
function storage():Storage {
  if(typeof window==='undefined'||!window.localStorage)throw new Error('Browser storage is unavailable. Open FocusFlow in a supported browser.');
  return window.localStorage;
}

// Read app data from localStorage, seeding initial data on first use.
function read():AppData {
  const saved=storage().getItem(STORAGE_KEY);
  if(saved===null)return normalizeAppData(initialData);
  try{return normalizeAppData(JSON.parse(saved));}
  catch(error){throw new Error(`Saved FocusFlow data could not be read. It remains preserved in browser storage. ${String(error)}`);}
}

// Write (serialize and persist) app data to localStorage.
function write(data:AppData):void {
  storage().setItem(STORAGE_KEY,JSON.stringify(normalizeAppData(data)));
}

// Load app data from localStorage, persisting on first read.
export async function loadAppData():Promise<AppData>{
  const data=read();
  if(storage().getItem(STORAGE_KEY)===null)write(data);
  return data;
}

// Save app data to localStorage.
export async function saveAppData(data:AppData):Promise<void>{write(data);}

// Import and validate JSON backup data into localStorage.
export async function importAppData(json:string):Promise<AppData>{
  const data=parseBackupJson(json);
  write(data);
  return data;
}

// Reset app data to initial sample data in localStorage.
export async function resetAppData():Promise<void>{write(normalizeAppData(initialData));}
