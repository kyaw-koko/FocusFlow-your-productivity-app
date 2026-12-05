import type {AppData, EventColor, LongEvent, TodayEvent} from '../domain/types.ts';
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

const VALID_TIME_RE=/^([01]\d|2[0-3]):[0-5]\d$/;

function isValidDateStr(x:string):boolean {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
  const [y,m,d]=x.split('-').map(Number);
  const n=new Date(y,m-1,d);
  return n.getFullYear()===y&&n.getMonth()===m-1&&n.getDate()===d;
}

export function isValidTimeStr(x:string):boolean {
  return VALID_TIME_RE.test(x);
}

// Return a default +1 hour end time (capped at 23:59) for schedule items without an explicit end time.
export function defaultEndTime(start:string):string {
  if(!isValidTimeStr(start))return '';
  const [h,m]=start.split(':').map(Number);
  if(h>=23)return '23:59';
  return `${String(h+1).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

const categoryToTag=(category:string):string=>{
  if(category==='study')return 'green';
  if(category==='health'||category==='personal')return 'red';
  return 'blue';
};

const tagToCategory=(tag:string):string=>{
  if(tag==='green'||tag==='emerald')return 'study';
  if(tag==='red'||tag==='rose'||tag==='amber')return 'personal';
  return 'work';
};

export const EVENT_COLORS:readonly EventColor[]=['none','red','blue','green'];
const IMPORTANT_COLOR_ORDER:readonly EventColor[]=['red','blue','green'];
const ACCENT_COLORS=new Set<string>(['red','blue','green']);

// Map current and legacy saved color values (indigo, emerald, amber, rose, etc.) to 'red' | 'blue' | 'green' | 'none'.
export function normalizeLegacyEventColor(color:unknown):EventColor|null {
  if(typeof color!=='string')return null;
  const key=color.trim().toLowerCase();
  if(key===''||key==='none'||key==='routine'||key==='default')return 'none';
  if(key==='red'||key==='rose'||key==='amber'||key==='crimson'||key==='orange')return 'red';
  if(key==='blue'||key==='indigo'||key==='sky')return 'blue';
  if(key==='green'||key==='emerald')return 'green';
  return null;
}

export function isValidEventColor(color:unknown):color is EventColor {
  return typeof color==='string'&&EVENT_COLORS.includes(color as EventColor);
}

// True when an item has an explicit accent color (Important Event); false for 'none' / empty (Daily Routine).
export function isImportantEventColor(color:unknown):boolean {
  return typeof color==='string'&&ACCENT_COLORS.has(color);
}

// Resolve effective color, treating explicit 'none' as routine and mapping legacy colors/tags cleanly.
export function resolveEventColor(color?:string|null,fallbackTag?:string):EventColor {
  if(color==='none'||color==='')return 'none';
  if(typeof color==='string'){
    const mapped=normalizeLegacyEventColor(color);
    if(mapped)return mapped;
  }
  if(typeof fallbackTag==='string'){
    const mappedTag=normalizeLegacyEventColor(fallbackTag);
    if(mappedTag)return mappedTag;
  }
  return 'none';
}

// Compute deduplicated calendar cell dots for a date in strict Red, Blue, Green order (up to maxDots),
// or a single muted 'none' dot when only colorless routines exist, or [] when empty.
export function getCalendarDateDotColors(
  events:Pick<LongEvent,'date'|'color'|'tag'>[],
  dateStr:string,
  maxDots=3
):EventColor[] {
  if(!dateStr||maxDots<=0)return [];
  const onDay=events.filter(e=>e.date===dateStr);
  if(onDay.length===0)return [];
  const presentColors=new Set(
    onDay
      .map(e=>resolveEventColor(e.color,e.tag))
      .filter(c=>isImportantEventColor(c))
  );
  if(presentColors.size>0){
    return IMPORTANT_COLOR_ORDER.filter(c=>presentColors.has(c)).slice(0,maxDots);
  }
  return ['none'];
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

// Check whether a candidate schedule window overlaps any existing important scheduled event (routines never conflict).
export function hasScheduleOverlap(
  events:(Pick<TodayEvent,'id'|'start'|'end'>&{date?:string;syncId?:string;color?:EventColor|string})[],
  start:string,
  end:string,
  excludeId:string|null=null,
  excludeSyncId:string|null=null,
  targetDate?:string,
  candidateColor?:EventColor|string
):boolean {
  if(candidateColor!==undefined&&!isImportantEventColor(candidateColor))return false;
  if(!isValidTimeStr(start)||!isValidTimeStr(end)||start>=end)return false;
  return events.some(e=>{
    if(e.id===excludeId)return false;
    if(excludeSyncId&&e.syncId&&e.syncId===excludeSyncId)return false;
    if(targetDate&&e.date&&e.date!==targetDate)return false;
    if(e.color!==undefined&&!isImportantEventColor(e.color))return false;
    if(candidateColor!==undefined&&e.color===undefined)return false;
    if(!isValidTimeStr(e.start)||!isValidTimeStr(e.end)||e.start>=e.end)return false;
    return start<e.end&&end>e.start;
  });
}

// Return IDs of all overlapping color-coded (important) events; colorless routines never produce conflict badges.
export function getConflictingScheduleIds(
  events:(Pick<TodayEvent,'id'|'start'|'end'>&{date?:string;syncId?:string;color?:EventColor|string})[]
):Set<string> {
  const conflicts=new Set<string>();
  for(let i=0;i<events.length;i++){
    const a=events[i];
    if(!isImportantEventColor(a.color))continue;
    if(!isValidTimeStr(a.start)||!isValidTimeStr(a.end)||a.start>=a.end)continue;
    for(let j=i+1;j<events.length;j++){
      const b=events[j];
      if(!isImportantEventColor(b.color))continue;
      if(!isValidTimeStr(b.start)||!isValidTimeStr(b.end)||b.start>=b.end)continue;
      if(a.date&&b.date&&a.date!==b.date)continue;
      if(a.syncId&&b.syncId&&a.syncId===b.syncId)continue;
      if(a.start<b.end&&a.end>b.start){
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }
  return conflicts;
}

function makePartnerId(baseId:string,prefix:string,usedIds:Set<string>):string {
  let candidate=`${prefix}-${baseId}`;
  let idx=1;
  while(usedIds.has(candidate)){
    candidate=`${prefix}-${baseId}-${idx++}`;
  }
  usedIds.add(candidate);
  return candidate;
}

// Keep Today events and Schedule (longTermEvents) bidirectionally synchronized for todayDate without duplicates.
export function syncTodayAndSchedule(data:AppData,todayDate:string):AppData {
  const usedIds=new Set<string>([
    ...data.temporary.map(x=>x.id),
    ...data.todayEvents.map(x=>x.id),
    ...data.longTermEvents.map(x=>x.id),
    ...data.smallGoals.map(x=>x.id),
  ]);

  const activeToday=data.todayEvents
    .filter(te=>!te.date||te.date===todayDate)
    .map(te=>({...te,date:todayDate,syncId:te.syncId||te.id,color:te.color??'none'}));

  const longEvents=data.longTermEvents.map(le=>({
    ...le,
    syncId:le.syncId||(le.date===todayDate?le.id:le.syncId),
  }));

  for(const te of activeToday){
    const match=longEvents.find(le=>le.id===te.id||(le.syncId&&le.syncId===te.syncId));
    if(!match){
      const color=te.color??'none';
      longEvents.push({
        id:makePartnerId(te.id,'lte',usedIds),
        title:te.title,
        date:todayDate,
        time:te.start,
        endTime:te.end,
        tag:isImportantEventColor(color)?color:categoryToTag(te.category),
        notes:te.notes,
        completed:te.completed,
        syncId:te.syncId,
        color,
      });
    }
  }

  for(const le of longEvents){
    if(le.date!==todayDate)continue;
    const syncId=le.syncId||le.id;
    le.syncId=syncId;
    const match=activeToday.find(te=>te.id===le.id||(te.syncId&&te.syncId===syncId));
    if(!match){
      const start=le.time||'';
      const end=start?(le.endTime&&le.endTime>start?le.endTime:defaultEndTime(start)):'';
      const color=resolveEventColor(le.color,le.tag);
      activeToday.push({
        id:makePartnerId(le.id,'te',usedIds),
        title:le.title,
        start,
        end,
        category:tagToCategory(isImportantEventColor(color)?color:le.tag),
        notes:le.notes??'',
        completed:Boolean(le.completed),
        date:todayDate,
        syncId,
        color,
      });
    }
  }

  return {...data,todayEvents:activeToday,longTermEvents:longEvents};
}

// Create or update a Today item and mirror it to Schedule under input.date.
export function upsertTodayItem(
  data:AppData,
  input:{id?:string|null;title:string;start:string;end:string;category:string;notes:string;date:string;color?:EventColor},
  todayDate:string,
  generateId:()=>string
):AppData {
  const existingToday=input.id?data.todayEvents.find(x=>x.id===input.id):undefined;
  const syncId=existingToday?.syncId||existingToday?.id||`sync-${generateId()}`;
  const targetDate=input.date||todayDate;
  const todayId=existingToday?.id||generateId();
  const completed=existingToday?.completed??false;
  const color:EventColor=input.color??existingToday?.color??'none';

  let nextTodayEvents:TodayEvent[];
  if(targetDate===todayDate){
    const nextItem:TodayEvent={
      id:todayId,
      title:input.title,
      start:input.start,
      end:input.end,
      category:input.category,
      notes:input.notes,
      completed,
      date:todayDate,
      syncId,
      color,
    };
    nextTodayEvents=existingToday
      ?data.todayEvents.map(x=>(x.id===existingToday.id?nextItem:x))
      :[...data.todayEvents,nextItem];
  }else{
    nextTodayEvents=existingToday
      ?data.todayEvents.filter(x=>x.id!==existingToday.id)
      :data.todayEvents;
  }

  const existingLong=data.longTermEvents.find(x=>x.id===todayId||(x.syncId&&x.syncId===syncId));
  const nextTag=isImportantEventColor(color)?color:(existingLong?.tag||categoryToTag(input.category));
  let nextLongEvents:LongEvent[];
  if(existingLong){
    nextLongEvents=data.longTermEvents.map(x=>
      x.id===existingLong.id
        ?{
            ...x,
            title:input.title,
            date:targetDate,
            time:input.start,
            endTime:input.end,
            tag:nextTag,
            notes:input.notes,
            completed,
            syncId,
            color,
          }
        :x
    );
  }else{
    const usedIds=new Set([
      ...data.temporary.map(x=>x.id),
      ...nextTodayEvents.map(x=>x.id),
      ...data.longTermEvents.map(x=>x.id),
      ...data.smallGoals.map(x=>x.id),
    ]);
    let longId=generateId();
    while(usedIds.has(longId))longId=generateId();
    nextLongEvents=[
      ...data.longTermEvents,
      {
        id:longId,
        title:input.title,
        date:targetDate,
        time:input.start,
        endTime:input.end,
        tag:nextTag,
        notes:input.notes,
        completed,
        syncId,
        color,
      },
    ];
  }

  return {...data,todayEvents:nextTodayEvents,longTermEvents:nextLongEvents};
}

// Create or update a Schedule (LongEvent) item and mirror it to Today when date matches todayDate.
export function upsertScheduleItem(
  data:AppData,
  input:{id?:string|null;title:string;date:string;time:string;endTime:string;tag:string;notes:string;color?:EventColor},
  todayDate:string,
  generateId:()=>string
):AppData {
  const existingLong=input.id?data.longTermEvents.find(x=>x.id===input.id):undefined;
  const syncId=existingLong?.syncId||existingLong?.id||`sync-${generateId()}`;
  const longId=existingLong?.id||generateId();
  const completed=existingLong?.completed??false;
  const normalizedEnd=input.time?(input.endTime&&input.endTime>input.time?input.endTime:defaultEndTime(input.time)):'';
  const color:EventColor=input.color??(existingLong?resolveEventColor(existingLong.color,existingLong.tag):'none');
  const resolvedTag=isImportantEventColor(color)?color:input.tag;

  const nextLongItem:LongEvent={
    id:longId,
    title:input.title,
    date:input.date,
    time:input.time,
    endTime:normalizedEnd,
    tag:resolvedTag,
    notes:input.notes,
    completed,
    syncId,
    color,
  };
  const nextLongEvents=existingLong
    ?data.longTermEvents.map(x=>(x.id===existingLong.id?nextLongItem:x))
    :[...data.longTermEvents,nextLongItem];

  const existingToday=data.todayEvents.find(x=>x.id===longId||(x.syncId&&x.syncId===syncId));
  let nextTodayEvents=data.todayEvents;
  if(input.date===todayDate){
    if(existingToday){
      nextTodayEvents=data.todayEvents.map(x=>
        x.id===existingToday.id
          ?{
              ...x,
              title:input.title,
              start:input.time,
              end:normalizedEnd,
              notes:input.notes,
              date:todayDate,
              syncId,
              color,
            }
          :x
      );
    }else{
      const usedIds=new Set([
        ...data.temporary.map(x=>x.id),
        ...data.todayEvents.map(x=>x.id),
        ...nextLongEvents.map(x=>x.id),
        ...data.smallGoals.map(x=>x.id),
      ]);
      let todayId=generateId();
      while(usedIds.has(todayId))todayId=generateId();
      nextTodayEvents=[
        ...data.todayEvents,
        {
          id:todayId,
          title:input.title,
          start:input.time,
          end:normalizedEnd,
          category:tagToCategory(isImportantEventColor(color)?color:resolvedTag),
          notes:input.notes,
          completed,
          date:todayDate,
          syncId,
          color,
        },
      ];
    }
  }else if(existingToday){
    nextTodayEvents=data.todayEvents.filter(x=>x.id!==existingToday.id);
  }

  return {...data,todayEvents:nextTodayEvents,longTermEvents:nextLongEvents};
}

// Toggle completion state on a Today or Schedule item and its synced counterpart.
export function toggleScheduleOrTodayItem(data:AppData,id:string):AppData {
  const tItem=data.todayEvents.find(x=>x.id===id);
  const lItem=data.longTermEvents.find(x=>x.id===id);
  if(!tItem&&!lItem)return data;
  const syncId=tItem?.syncId||lItem?.syncId||id;
  const nextCompleted=tItem?!tItem.completed:!lItem?.completed;
  return {
    ...data,
    todayEvents:data.todayEvents.map(x=>(x.id===id||(x.syncId&&x.syncId===syncId)?{...x,completed:nextCompleted}:x)),
    longTermEvents:data.longTermEvents.map(x=>(x.id===id||(x.syncId&&x.syncId===syncId)?{...x,completed:nextCompleted}:x)),
  };
}

// Delete a Today or Schedule item along with its synced counterpart.
export function deleteScheduleOrTodayItem(data:AppData,id:string):AppData {
  const tItem=data.todayEvents.find(x=>x.id===id);
  const lItem=data.longTermEvents.find(x=>x.id===id);
  const syncId=tItem?.syncId||lItem?.syncId;
  const matches=(x:{id:string;syncId?:string})=>x.id===id||(syncId&&x.syncId===syncId);
  return {
    ...data,
    todayEvents:data.todayEvents.filter(x=>!matches(x)),
    longTermEvents:data.longTermEvents.filter(x=>!matches(x)),
  };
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
  const date=isValidDateStr;
  const time=isValidTimeStr;
// Validate each temporary task has required fields, valid priority, and valid date.
  if(result.temporary.some(x=>!x||!text(x.id)||!text(x.text)||typeof x.completed!=='boolean'||!['low','normal','urgent'].includes(x.priority)||!text(x.date)||(x.date!==''&&!date(x.date))))throw new Error('Backup contains invalid tasks.');
// Validate each today event and map any legacy color values cleanly to 'red' | 'blue' | 'green' | 'none'.
  if(result.todayEvents.some(x=>{
    if(!x||!text(x.id)||!text(x.title)||!text(x.start)||!text(x.end)||!text(x.category)||!text(x.notes)||typeof x.completed!=='boolean')return true;
    if(x.date!==undefined&&(!text(x.date)||(x.date!==''&&!date(x.date))))return true;
    if(x.syncId!==undefined&&!text(x.syncId))return true;
    if(x.color!==undefined){
      const mapped=normalizeLegacyEventColor(x.color);
      if(!mapped)return true;
      x.color=mapped;
    }
    const unscheduled=x.start===''&&x.end==='';
    return !unscheduled&&(!time(x.start)||!time(x.end)||x.start>=x.end);
  }))throw new Error('Backup contains invalid schedules.');
// Validate each calendar event and map any legacy color values cleanly to 'red' | 'blue' | 'green' | 'none'.
  if(result.longTermEvents.some(x=>{
    if(!x||!text(x.id)||!text(x.title)||!text(x.date)||!date(x.date)||!text(x.time)||!text(x.tag))return true;
    if(x.time!==''&&!time(x.time))return true;
    if(x.endTime!==undefined){
      if(!text(x.endTime))return true;
      if(x.endTime!==''&&(x.time===''||!time(x.endTime)||x.time>=x.endTime))return true;
    }
    if(x.notes!==undefined&&!text(x.notes))return true;
    if(x.completed!==undefined&&typeof x.completed!=='boolean')return true;
    if(x.syncId!==undefined&&!text(x.syncId))return true;
    if(x.color!==undefined){
      const mapped=normalizeLegacyEventColor(x.color);
      if(!mapped)return true;
      x.color=mapped;
    }
    return false;
  }))throw new Error('Backup contains invalid calendar events.');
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
