import * as SQLite from 'expo-sqlite';
import type {AppData} from '../domain/types';
import {createAppDataStore} from './appDataStore';
import type {AppDataDatabase} from './appDataStore';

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
export async function loadAppData():Promise<AppData>{return (await store()).load();}
export async function saveAppData(data:AppData):Promise<void>{return (await store()).save(data);}
export async function importAppData(json:string):Promise<AppData>{return (await store()).import(json);}
export async function resetAppData():Promise<void>{return (await store()).reset();}
