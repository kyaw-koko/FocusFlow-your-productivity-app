import type {AppData, TodayEvent} from '../domain/types.ts';
import {initialData} from '../domain/types.ts';

// Maximum accepted JSON backup size (5 MB) to protect SQLite and browser localStorage quotas.
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;

// Interface abstracting database operations so the store works with SQLite or browser storage.
export interface AppDataDatabase {
  execAsync(sql:string):Promise<void>;
  getFirstAsync(sql:string):Promise<{payload:string}|null>;
  runAsync(sql:string,...params:unknown[]):Promise<unknown>;
  withTransactionAsync(task:()=>Promise<void>):Promise<void>;
}

// Allow only local app file URIs or safe raster image data URIs for profile avatars.
export function sanitizeAvatarUri(uri:unknown):string|null {
  if(typeof uri!=='string')return null;
  const trimmed=uri.trim();
  if(!trimmed)return null;
  if(/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=\r\n]+$/i.test(trimmed))return trimmed;
  if(/^(file|content|ph|assets-library|blob):\/\//i.test(trimmed)||/^blob:/i.test(trimmed))return trimmed;
  return null;
}

// Check whether a candidate schedule window overlaps any existing TodayEvent (excluding editId).
export function hasScheduleOverlap(
  events:Pick<TodayEvent,'id'|'start'|'end'>[],
  start:string,
  end:string,
  excludeId:string|null=null
):boolean {
  return events.some(e=>e.id!==excludeId&&start<e.end&&end>e.start);
}

// Parse and size-check raw JSON backup text before normalizing.
export function parseBackupJson(json:string):AppData {
  if(typeof json!=='string'||json.length>MAX_BACKUP_BYTES){
    throw new Error('Backup file exceeds the 5 MB safety limit.');
  }
  let parsed:unknown;
  try{parsed=JSON.parse(json);}catch{throw new Error('This file is not valid JSON.');}
  return normalize(parsed);
}

// Normalize and validate imported or stored app data, falling back to initialData for missing fields.
function normalize(value:unknown):AppData {
  if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Backup must contain a JSON object.');
  const v=value as Partial<AppData>;
  const clone=<T,>(item:T):T=>JSON.parse(JSON.stringify(item)) as T;
  const arrayKeys=['temporary','todayEvents','longTermEvents','smallGoals'] as const;
  for(const key of arrayKeys)if(v[key]!==undefined&&!Array.isArray(v[key]))throw new Error(`Invalid ${key} data.`);
  if(v.profile!==undefined&&(!v.profile||typeof v.profile!=='object'||typeof v.profile.name!=='string'||typeof v.profile.bio!=='string'))throw new Error('Invalid profile data.');
  if(v.bigGoal!==undefined&&(!v.bigGoal||typeof v.bigGoal!=='object'||typeof v.bigGoal.title!=='string'))throw new Error('Invalid main goal data.');
  const rawLinked=Array.isArray(v.bigGoal?.linkedGoalIds)?v.bigGoal.linkedGoalIds:initialData.bigGoal.linkedGoalIds;
  const text=(x:unknown):x is string=>typeof x==='string';
  if(rawLinked.some(x=>!text(x)))throw new Error('Backup contains invalid main goal data.');
  const result:AppData={
    profile:clone({
      name:v.profile?.name??initialData.profile.name,
      bio:v.profile?.bio??initialData.profile.bio,
      avatarUri:sanitizeAvatarUri(v.profile?.avatarUri),
    }),
    bigGoal:clone({
      title:v.bigGoal?.title??initialData.bigGoal.title,
      desc:typeof v.bigGoal?.desc==='string'?v.bigGoal.desc:initialData.bigGoal.desc,
      deadline:typeof v.bigGoal?.deadline==='string'?v.bigGoal.deadline:initialData.bigGoal.deadline,
      linkedGoalIds:[...new Set(rawLinked)],
      completed:v.bigGoal?.completed===true,
    }),
    temporary:clone(v.temporary??initialData.temporary),
    todayEvents:clone(v.todayEvents??initialData.todayEvents),
    longTermEvents:clone(v.longTermEvents??initialData.longTermEvents),
    smallGoals:clone(v.smallGoals??initialData.smallGoals),
    settings:clone(v.settings&&typeof v.settings==='object'&&!Array.isArray(v.settings)?{...initialData.settings,...v.settings}:initialData.settings)
  };
  const date=(x:string)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const [y,m,d]=x.split('-').map(Number);const n=new Date(y,m-1,d);return n.getFullYear()===y&&n.getMonth()===m-1&&n.getDate()===d;};
  const time=(x:string)=>/^([01]\d|2[0-3]):[0-5]\d$/.test(x);
// Validate each temporary task has required fields, valid priority, and valid date.
  if(result.temporary.some(x=>!x||!text(x.id)||!text(x.text)||typeof x.completed!=='boolean'||!['low','normal','urgent'].includes(x.priority)||!text(x.date)||(x.date!==''&&!date(x.date))))throw new Error('Backup contains invalid tasks.');
// Validate each today event has valid times, end after start, and required fields.
  if(result.todayEvents.some(x=>!x||!text(x.id)||!text(x.title)||!time(x.start)||!time(x.end)||x.start>=x.end||!text(x.category)||!text(x.notes)||typeof x.completed!=='boolean'))throw new Error('Backup contains invalid schedules.');
// Validate each calendar event has valid date, time, and tag.
  if(result.longTermEvents.some(x=>!x||!text(x.id)||!text(x.title)||!date(x.date)||!time(x.time)||!text(x.tag)))throw new Error('Backup contains invalid calendar events.');
// Validate each small goal has required fields, valid target date, and status.
  if(result.smallGoals.some(x=>!x||!text(x.id)||!text(x.title)||!text(x.desc)||!text(x.targetDate)||(x.targetDate!==''&&!date(x.targetDate))||!['todo','in-progress','completed'].includes(x.status)))throw new Error('Backup contains invalid small goals.');
// Validate the big goal has required fields, valid deadline, and linked goal ids.
  if(!text(result.bigGoal.title)||!text(result.bigGoal.desc)||!text(result.bigGoal.deadline)||(result.bigGoal.deadline!==''&&!date(result.bigGoal.deadline))||!Array.isArray(result.bigGoal.linkedGoalIds)||result.bigGoal.linkedGoalIds.some(x=>!text(x))||(v.bigGoal?.completed!==undefined&&typeof v.bigGoal.completed!=='boolean'))throw new Error('Backup contains invalid main goal data.');
// Collect all ids and reject missing, empty, or duplicate ids; validate subtasks.
  const ids=[...result.temporary,...result.todayEvents,...result.longTermEvents,...result.smallGoals].map(x=>x.id);
  if(ids.some(id=>!text(id)||!id)||new Set(ids).size!==ids.length)throw new Error('Backup contains missing or duplicate IDs.');
  for(const goal of result.smallGoals)if(!Array.isArray(goal.subtasks)||goal.subtasks.some(s=>!text(s.id)||!s.id||!text(s.text)||typeof s.done!=='boolean')||new Set(goal.subtasks.map(s=>s.id)).size!==goal.subtasks.length)throw new Error('Backup contains invalid subtasks.');
  return result;
}

// Exported alias of the normalize function for validating data shapes.
export const normalizeAppData=normalize;

// Export app data to a JSON string, attaching the profile avatar as a data URI when provided.
export const exportAppData=(data:AppData,avatarDataUri:string|null=null):string=>{
  const validated=normalize(data);
  return JSON.stringify({...validated,profile:{...validated.profile,avatar:avatarDataUri}},null,2);
};

// Create an app-data store backed by a database, with lazy table initialization and CRUD methods.
export function createAppDataStore(database:AppDataDatabase){
  let initialized:Promise<void>|null=null;
  const ready=()=>{
    if(!initialized)initialized=database.execAsync('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1), payload TEXT NOT NULL, updated_at TEXT NOT NULL)');
    return initialized;
  };
// Write (upsert) serialized app data into the app_state table with a timestamp.
  const write=async(data:AppData)=>{
    await database.runAsync('INSERT INTO app_state (id,payload,updated_at) VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload, updated_at=excluded.updated_at',JSON.stringify(normalize(data)),new Date().toISOString());
  };
  return {
// Load app data from SQLite, seeding initial data on first use; surface corruption errors.
    async load():Promise<AppData>{
      await ready();const row=await database.getFirstAsync('SELECT payload FROM app_state WHERE id=1');
      if(!row){await write(initialData);return normalize(initialData);}
      try{return normalize(JSON.parse(row.payload));}
      catch(error){throw new Error(`Saved FocusFlow data could not be read. It remains preserved in SQLite. ${String(error)}`);}
    },
// Save app data to SQLite.
    async save(data:AppData):Promise<void>{await ready();await write(data);},
// Import and validate JSON backup data within a transaction, then persist.
    async import(json:string):Promise<AppData>{
      const data=parseBackupJson(json);
      await ready();
      await database.withTransactionAsync(()=>write(data));
      return data;
    },
// Reset app data to the original initial sample data.
    async reset():Promise<void>{await ready();await write(initialData);}
  };
}
