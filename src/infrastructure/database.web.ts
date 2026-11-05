import type {AppData} from '../domain/types';
import {initialData} from '../domain/types';
import {normalizeAppData} from './appDataStore';

const STORAGE_KEY='focusflow.appState.v1';

function storage():Storage {
  if(typeof window==='undefined'||!window.localStorage)throw new Error('Browser storage is unavailable. Open FocusFlow in a supported browser.');
  return window.localStorage;
}

function read():AppData {
  const saved=storage().getItem(STORAGE_KEY);
  if(saved===null)return normalizeAppData(initialData);
  try{return normalizeAppData(JSON.parse(saved));}
  catch(error){throw new Error(`Saved FocusFlow data could not be read. It remains preserved in browser storage. ${String(error)}`);}
}

function write(data:AppData):void {
  storage().setItem(STORAGE_KEY,JSON.stringify(normalizeAppData(data)));
}

export async function loadAppData():Promise<AppData>{
  const data=read();
  if(storage().getItem(STORAGE_KEY)===null)write(data);
  return data;
}

export async function saveAppData(data:AppData):Promise<void>{write(data);}

export async function importAppData(json:string):Promise<AppData>{
  let parsed:unknown;
  try{parsed=JSON.parse(json);}catch{throw new Error('This file is not valid JSON.');}
  const data=normalizeAppData(parsed);
  write(data);
  return data;
}

export async function resetAppData():Promise<void>{write(normalizeAppData(initialData));}
