import type {AppData} from '../domain/types.ts';
import {initialData} from '../domain/types.ts';

export interface AppDataDatabase {
  execAsync(sql:string):Promise<void>;
  getFirstAsync(sql:string):Promise<{payload:string}|null>;
  runAsync(sql:string,...params:unknown[]):Promise<unknown>;
  withTransactionAsync(task:()=>Promise<void>):Promise<void>;
}

function normalize(value:unknown):AppData {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Backup must contain a JSON object.');
  const v=value as Partial<AppData>;
  const clone=<T,>(item:T):T=>JSON.parse(JSON.stringify(item)) as T;
  const arrayKeys=['temporary','todayEvents','longTermEvents','smallGoals'] as const;
  for(const key of arrayKeys)if(v[key]!==undefined&&!Array.isArray(v[key]))throw new Error(`Invalid ${key} data.`);
  if(v.profile!==undefined&&(!v.profile||typeof v.profile!=='object'||typeof v.profile.name!=='string'||typeof v.profile.bio!=='string'))throw new Error('Invalid profile data.');
  if(v.bigGoal!==undefined&&(!v.bigGoal||typeof v.bigGoal!=='object'||typeof v.bigGoal.title!=='string'))throw new Error('Invalid main goal data.');
  const result:AppData={
    ...initialData,...v,
    profile:clone({name:v.profile?.name??initialData.profile.name,bio:v.profile?.bio??initialData.profile.bio,avatarUri:typeof v.profile?.avatarUri==='string'?v.profile.avatarUri:null}),
    bigGoal:clone({...initialData.bigGoal,...v.bigGoal,completed:v.bigGoal?.completed===true}),
    temporary:clone(v.temporary??initialData.temporary),
    todayEvents:clone(v.todayEvents??initialData.todayEvents),
    longTermEvents:clone(v.longTermEvents??initialData.longTermEvents),
    smallGoals:clone(v.smallGoals??initialData.smallGoals),
    settings:clone(v.settings&&typeof v.settings==='object'&&!Array.isArray(v.settings)?{...initialData.settings,...v.settings}:initialData.settings)
  };
  const text=(x:unknown):x is string=>typeof x==='string';
  const date=(x:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const [y,m,d]=x.split('-').map(Number);const n=new Date(y,m-1,d);return n.getFullYear()===y&&n.getMonth()===m-1&&n.getDate()===d;};
  const time=(x:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  if(result.temporary.some(x=>!x||!text(x.id)||!text(x.text)||typeof x.completed!=='boolean'||!['low','normal','urgent'].includes(x.priority)||!text(x.date)||(x.date!==''&&!date(x.date))))throw new Error('Backup contains invalid tasks.');
  if(result.todayEvents.some(x=>!x||!text(x.id)||!text(x.title)||!time(x.start)||!time(x.end)||x.start>=x.end||!text(x.category)||!text(x.notes)||typeof x.completed!=='boolean'))throw new Error('Backup contains invalid schedules.');
  if(result.longTermEvents.some(x=>!x||!text(x.id)||!text(x.title)||!date(x.date)||!time(x.time)||!text(x.tag)))throw new Error('Backup contains invalid calendar events.');
  if(result.smallGoals.some(x=>!x||!text(x.id)||!text(x.title)||!text(x.desc)||!text(x.targetDate)||(x.targetDate!==''&&!date(x.targetDate))||!['todo','in-progress','completed'].includes(x.status)))throw new Error('Backup contains invalid small goals.');
  if(!text(result.bigGoal.title)||!text(result.bigGoal.desc)||!text(result.bigGoal.deadline)||(result.bigGoal.deadline!==''&&!date(result.bigGoal.deadline))||!Array.isArray(result.bigGoal.linkedGoalIds)||result.bigGoal.linkedGoalIds.some(x=>!text(x))||(v.bigGoal?.completed!==undefined&&typeof v.bigGoal.completed!=='boolean'))throw new Error('Backup contains invalid main goal data.');
  const ids=[...result.temporary,...result.todayEvents,...result.longTermEvents,...result.smallGoals].map(x=>x.id);
  if(ids.some(id=>!text(id)||!id)||new Set(ids).size!==ids.length)throw new Error('Backup contains missing or duplicate IDs.');
  for(const goal of result.smallGoals)if(!Array.isArray(goal.subtasks)||goal.subtasks.some(s=>!text(s.id)||!s.id||!text(s.text)||typeof s.done!=='boolean')||new Set(goal.subtasks.map(s=>s.id)).size!==goal.subtasks.length)throw new Error('Backup contains invalid subtasks.');
  return result;
}

export const normalizeAppData=normalize;

export const exportAppData=(data:AppData,avatarDataUri:string|null=null):string=>{
  const validated=normalize(data);
  return JSON.stringify({...validated,profile:{...validated.profile,avatar:avatarDataUri}},null,2);
};

export function createAppDataStore(database:AppDataDatabase){
  let initialized:Promise<void>|null=null;
  const ready=()=>{
    if(!initialized)initialized=database.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1), payload TEXT NOT NULL, updated_at TEXT NOT NULL)');
    return initialized;
  };
  const write=async(data:AppData)=>{
    await database.runAsync('INSERT INTO app_state (id,payload,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at',JSON.stringify(normalize(data)),new Date().toISOString());
  };
  return {
    async load():Promise<AppData>{
      await ready();const row=await database.getFirstAsync('SELECT payload FROM app_state WHERE id=1');
      if(!row){await write(initialData);return normalize(initialData);}
      try{return normalize(JSON.parse(row.payload));}
      catch(error){throw new Error(`Saved FocusFlow data could not be read. It remains preserved in SQLite. ${String(error)}`);}
    },
    async save(data:AppData):Promise<void>{await ready();await write(data);},
    async import(json:string):Promise<AppData>{
      let parsed:unknown;try{parsed=JSON.parse(json);}catch{throw new Error('This file is not valid JSON.');}
      const data=normalize(parsed);await ready();await database.withTransactionAsync(()=>write(data));return data;
    },
    async reset():Promise<void>{await ready();await write(initialData);}
  };
}
