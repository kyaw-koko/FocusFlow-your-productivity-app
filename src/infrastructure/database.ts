import * as SQLite from 'expo-sqlite';
import type {AppData} from '../domain/types';
import {createAppDataStore} from './appDataStore';
import type {AppDataDatabase} from './appDataStore';

// Lazily open the focusflow.db SQLite database and create the app-data store (cached).
let storePromise:Promise<ReturnType<typeof createAppDataStore>>|null=null;
async function store(){
  if(!storePromise)storePromise=SQLite.openDatabaseAsync('focusflow.db').then(database=>createAppDataStore({
    execAsync:sql=>database.execAsync(sql),
    getFirstAsync:sql=>database.getFirstAsync<{payload:string}>(sql),
    runAsync:(sql,...params)=>database.runAsync(sql,...params as SQLite.SQLiteBindValue[]),
    withTransactionAsync:task=>database.withTransactionAsync(task)
  } satisfies AppDataDatabase));
  return storePromise;
}
// Load app data from SQLite.
export async function loadAppData():Promise<AppData>{return (await store()).load();}
// Save app data to SQLite.
export async function saveAppData(data:AppData):Promise<void>{return (await store()).save(data);}
// Import JSON backup data into SQLite.
export async function importAppData(json:string):Promise<AppData>{return (await store()).import(json);}
// Reset app data to initial sample data in SQLite.
export async function resetAppData():Promise<void>{return (await store()).reset();}
