import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {
  MAX_BACKUP_BYTES,
  createAppDataStore,
  deleteScheduleOrTodayItem,
  exportAppData,
  getCalendarDateDotColors,
  getConflictingScheduleIds,
  hasScheduleOverlap,
  normalizeAppData,
  sanitizeAvatarUri,
  syncTodayAndSchedule,
  toggleScheduleOrTodayItem,
  upsertScheduleItem,
  upsertTodayItem,
} from '../src/infrastructure/appDataStore.ts';
import {initialData} from '../src/domain/types.ts';

function createHarness(){
  const sqlite=new DatabaseSync(':memory:');
  const driver={
    async execAsync(sql){sqlite.exec(sql);},
    async getFirstAsync(sql){return sqlite.prepare(sql).get()??null;},
    async runAsync(sql,...params){return sqlite.prepare(sql).run(...params);},
    async withTransactionAsync(fn){sqlite.exec('BEGIN IMMEDIATE');try{await fn();sqlite.exec('COMMIT');}catch(error){sqlite.exec('ROLLBACK');throw error;}}
  };
  return {store:createAppDataStore(driver),sqlite};
}

test('SQLite initializes and seeds the original FocusFlow data only on first load',async()=>{
  const {store,sqlite}=createHarness();
  const data=await store.load();
  assert.equal(data.profile.name,'Kyaw Swar');
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM app_state').get().n,1);
  assert.equal((await store.load()).smallGoals.length,4);
});

test('task, schedule, calendar, goal, and subtask changes persist through SQLite',async()=>{
  const {store}=createHarness();const data=await store.load();
  data.temporary.push({id:'test-task',text:'Test task',completed:false,priority:'normal',date:'2026-11-05'});
  data.todayEvents.push({id:'test-schedule',title:'Test schedule',start:'19:00',end:'20:00',category:'study',notes:'notes',completed:false});
  data.longTermEvents.push({id:'test-event',title:'Test event',date:'2026-11-06',time:'10:30',tag:'rose'});
  data.smallGoals.push({id:'test-goal',title:'Test goal',desc:'Goal description',status:'todo',targetDate:'2026-11-30',subtasks:[]});
  data.smallGoals[0].subtasks.push({id:'test-subtask',text:'Test subtask',done:false});
  data.temporary.find(x=>x.id==='test-task').text='Edited task';
  data.temporary.find(x=>x.id==='test-task').completed=true;
  data.todayEvents.find(x=>x.id==='test-schedule').title='Edited schedule';
  data.todayEvents.find(x=>x.id==='test-schedule').completed=true;
  data.longTermEvents.find(x=>x.id==='test-event').title='Edited event';
  data.smallGoals[0].subtasks.find(x=>x.id==='test-subtask').done=true;
  data.smallGoals[0].subtasks.find(x=>x.id==='test-subtask').text='Edited subtask';
  data.smallGoals[0].status='in-progress';
  await store.save(data);
  let loaded=await store.load();
  assert.equal(loaded.temporary.find(x=>x.id==='test-task')?.text,'Edited task');
  assert.equal(loaded.temporary.find(x=>x.id==='test-task')?.completed,true);
  assert.equal(loaded.todayEvents.find(x=>x.id==='test-schedule')?.title,'Edited schedule');
  assert.equal(loaded.todayEvents.find(x=>x.id==='test-schedule')?.completed,true);
  assert.equal(loaded.longTermEvents.find(x=>x.id==='test-event')?.title,'Edited event');
  assert.equal(loaded.longTermEvents.find(x=>x.id==='test-event')?.tag,'rose');
  assert.equal(loaded.smallGoals.find(x=>x.id==='test-goal')?.title,'Test goal');
  assert.equal(loaded.smallGoals[0].subtasks.find(x=>x.id==='test-subtask')?.done,true);
  assert.equal(loaded.smallGoals[0].subtasks.find(x=>x.id==='test-subtask')?.text,'Edited subtask');
  loaded.temporary=loaded.temporary.filter(x=>x.id!=='test-task');
  loaded.todayEvents=loaded.todayEvents.filter(x=>x.id!=='test-schedule');
  loaded.longTermEvents=loaded.longTermEvents.filter(x=>x.id!=='test-event');
  loaded.smallGoals=loaded.smallGoals.filter(x=>x.id!=='test-goal');
  loaded.smallGoals[0].subtasks=loaded.smallGoals[0].subtasks.filter(x=>x.id!=='test-subtask');
  await store.save(loaded);
  loaded=await store.load();
  assert.equal(loaded.temporary.some(x=>x.id==='test-task'),false);
  assert.equal(loaded.todayEvents.some(x=>x.id==='test-schedule'),false);
  assert.equal(loaded.longTermEvents.some(x=>x.id==='test-event'),false);
  assert.equal(loaded.smallGoals.some(x=>x.id==='test-goal'),false);
  assert.equal(loaded.smallGoals[0].subtasks.some(x=>x.id==='test-subtask'),false);
});

test('JSON export/import round-trips complete state and rejects invalid imports without replacing saved data',async()=>{
  const {store,sqlite}=createHarness();const original=await store.load();
  original.profile.name='Backup User';original.bigGoal.linkedGoalIds=['sg1'];
  const avatar='data:image/jpeg;base64,AAECAw==';
  const json=exportAppData(original,avatar);
  assert.equal(JSON.parse(json).profile.avatar,avatar);
  const imported=await store.import(json);
  assert.equal(imported.profile.name,'Backup User');
  assert.equal((await store.load()).bigGoal.linkedGoalIds[0],'sg1');
  const before=sqlite.prepare('SELECT payload FROM app_state WHERE id=1').get().payload;
  await assert.rejects(store.import('{broken json'),/valid JSON/);
  const corrupt=JSON.parse(json);corrupt.todayEvents[0].start='25:99';
  await assert.rejects(store.import(JSON.stringify(corrupt)),/invalid schedules/);
  assert.equal(sqlite.prepare('SELECT payload FROM app_state WHERE id=1').get().payload,before);
});

test('reset restores original sample data after user changes',async()=>{
  const {store}=createHarness();const changed=await store.load();changed.profile.name='Changed';changed.temporary=[];await store.save(changed);
  await store.reset();const reset=await store.load();
  assert.equal(reset.profile.name,initialData.profile.name);
  assert.equal(reset.temporary.length,initialData.temporary.length);
  assert.equal(reset.longTermEvents.length,3);
});

test('invalid saved JSON remains untouched and is surfaced for recovery',async()=>{
  const {store,sqlite}=createHarness();await store.load();
  const payload='not-json';sqlite.prepare('UPDATE app_state SET payload=? WHERE id=1').run(payload);
  await assert.rejects(store.load(),/remains preserved/);
  assert.equal(sqlite.prepare('SELECT payload FROM app_state WHERE id=1').get().payload,payload);
});

test('oversized backup payloads are rejected without overwriting SQLite state',async()=>{
  const {store,sqlite}=createHarness();
  await store.load();
  const before=sqlite.prepare('SELECT payload FROM app_state WHERE id=1').get().payload;
  const oversized='x'.repeat(MAX_BACKUP_BYTES+1);
  await assert.rejects(store.import(oversized),/5 MB/);
  assert.equal(sqlite.prepare('SELECT payload FROM app_state WHERE id=1').get().payload,before);
});

test('sanitizeAvatarUri and normalizeAppData strip unsafe URIs, extra keys, and duplicate linked IDs',async()=>{
  assert.equal(sanitizeAvatarUri('javascript:alert(1)'),null);
  assert.equal(sanitizeAvatarUri('https://example.com/avatar.png'),null);
  assert.equal(sanitizeAvatarUri('data:image/svg+xml;base64,PHN2Zz4='),null);
  assert.equal(sanitizeAvatarUri('data:image/png;base64,AAECAw=='),'data:image/png;base64,AAECAw==');
  assert.equal(sanitizeAvatarUri('file:///data/user/0/avatar.jpg'),'file:///data/user/0/avatar.jpg');

  const raw={
    ...JSON.parse(JSON.stringify(initialData)),
    extraTopLevelField:'should-be-stripped',
    profile:{name:'Tester',bio:'Bio',avatarUri:'javascript:alert(1)'},
    bigGoal:{...initialData.bigGoal,linkedGoalIds:['sg1','sg1','sg2']},
  };
  const normalized=normalizeAppData(raw);
  assert.equal('extraTopLevelField' in normalized,false);
  assert.equal(normalized.profile.avatarUri,null);
  assert.deepEqual(normalized.bigGoal.linkedGoalIds,['sg1','sg2']);
});

test('normalizeAppData rejects impossible dates, invalid priorities, and duplicate IDs',async()=>{
  const badDate=JSON.parse(JSON.stringify(initialData));
  badDate.longTermEvents[0].date='2026-02-30';
  assert.throws(()=>normalizeAppData(badDate),/invalid calendar events/);

  const badPriority=JSON.parse(JSON.stringify(initialData));
  badPriority.temporary[0].priority='critical';
  assert.throws(()=>normalizeAppData(badPriority),/invalid tasks/);

  const dupIds=JSON.parse(JSON.stringify(initialData));
  dupIds.temporary[1].id=dupIds.temporary[0].id;
  assert.throws(()=>normalizeAppData(dupIds),/duplicate IDs/);

  const dupSubtaskIds=JSON.parse(JSON.stringify(initialData));
  dupSubtaskIds.smallGoals[0].subtasks[1].id=dupSubtaskIds.smallGoals[0].subtasks[0].id;
  assert.throws(()=>normalizeAppData(dupSubtaskIds),/invalid subtasks/);
});

test('hasScheduleOverlap allows adjacent slots and self-edits while blocking overlapping intervals',()=>{
  const events=[
    {id:'e1',start:'09:00',end:'10:00'},
    {id:'e2',start:'13:00',end:'15:00'},
  ];
  assert.equal(hasScheduleOverlap(events,'10:00','11:00'),false);
  assert.equal(hasScheduleOverlap(events,'08:00','09:00'),false);
  assert.equal(hasScheduleOverlap(events,'09:30','10:30'),true);
  assert.equal(hasScheduleOverlap(events,'12:30','13:30'),true);
  assert.equal(hasScheduleOverlap(events,'09:00','10:00','e1'),false);
});

test('two-way Today <-> Schedule sync persists timed, unscheduled, toggles, edits, and deletes without duplicates',async()=>{
  const {store}=createHarness();
  let seq=1;
  const nextId=()=>`gen-${seq++}`;
  const today='2026-12-05';

  const s0=syncTodayAndSchedule(await store.load(),today);

  // 1. Today -> Schedule (timed routine defaulting to color 'none')
  const s1=upsertTodayItem(
    s0,
    {title:'Sprint Planning',start:'09:00',end:'10:00',category:'work',notes:'Roadmap sync',date:today},
    today,
    nextId,
  );
  const todayTimed=s1.todayEvents.find(x=>x.title==='Sprint Planning');
  const scheduleTimed=s1.longTermEvents.find(x=>x.title==='Sprint Planning');
  assert.ok(todayTimed);
  assert.ok(scheduleTimed);
  assert.equal(todayTimed.syncId,scheduleTimed.syncId);
  assert.notEqual(todayTimed.id,scheduleTimed.id);
  assert.equal(todayTimed.color,'none');
  assert.equal(scheduleTimed.color,'none');
  assert.equal(scheduleTimed.date,today);
  assert.equal(scheduleTimed.time,'09:00');
  assert.equal(scheduleTimed.endTime,'10:00');

  // 2. Today -> Schedule (unscheduled)
  const s2=upsertTodayItem(
    s1,
    {title:'Buy Coffee Beans',start:'',end:'',category:'personal',notes:'Dark roast',date:today},
    today,
    nextId,
  );
  const unscheduledLong=s2.longTermEvents.find(x=>x.title==='Buy Coffee Beans');
  assert.ok(unscheduledLong);
  assert.equal(unscheduledLong.time,'');
  assert.equal(unscheduledLong.endTime,'');

  // 3. Schedule -> Today (color-coded event scheduled for a future date, then arrives on that date)
  const s3=upsertScheduleItem(
    s2,
    {title:'Architecture Review',date:'2026-12-06',time:'14:00',endTime:'15:30',tag:'green',notes:'DB schema',color:'green'},
    today,
    nextId,
  );
  assert.equal(s3.todayEvents.some(x=>x.title==='Architecture Review'),false);
  const nextDayState=syncTodayAndSchedule(s3,'2026-12-06');
  const arrivedToday=nextDayState.todayEvents.find(x=>x.title==='Architecture Review');
  assert.ok(arrivedToday);
  assert.equal(arrivedToday.start,'14:00');
  assert.equal(arrivedToday.end,'15:30');
  assert.equal(arrivedToday.notes,'DB schema');
  assert.equal(arrivedToday.color,'green');

  // 4. Bidirectional toggle & edit (including promoting routine to important color) persists cleanly through SQLite
  const s4=toggleScheduleOrTodayItem(s3,scheduleTimed.id);
  assert.equal(s4.todayEvents.find(x=>x.id===todayTimed.id)?.completed,true);
  assert.equal(s4.longTermEvents.find(x=>x.id===scheduleTimed.id)?.completed,true);

  const s5=upsertScheduleItem(
    s4,
    {id:scheduleTimed.id,title:'Sprint Planning v2',date:today,time:'09:30',endTime:'10:30',tag:'red',notes:'Updated notes',color:'red'},
    today,
    nextId,
  );
  assert.equal(s5.todayEvents.filter(x=>x.syncId===todayTimed.syncId).length,1);
  assert.equal(s5.longTermEvents.filter(x=>x.syncId===scheduleTimed.syncId).length,1);
  assert.equal(s5.todayEvents.find(x=>x.id===todayTimed.id)?.title,'Sprint Planning v2');
  assert.equal(s5.todayEvents.find(x=>x.id===todayTimed.id)?.start,'09:30');
  assert.equal(s5.todayEvents.find(x=>x.id===todayTimed.id)?.notes,'Updated notes');
  assert.equal(s5.todayEvents.find(x=>x.id===todayTimed.id)?.color,'red');

  await store.save(s5);
  const loaded=syncTodayAndSchedule(await store.load(),today);
  assert.equal(loaded.todayEvents.filter(x=>x.title==='Sprint Planning v2').length,1);
  assert.equal(loaded.longTermEvents.filter(x=>x.title==='Sprint Planning v2').length,1);

  // 5. Deleting either side removes both linked items
  const afterDelete=deleteScheduleOrTodayItem(loaded,todayTimed.id);
  assert.equal(afterDelete.todayEvents.some(x=>x.syncId===todayTimed.syncId),false);
  assert.equal(afterDelete.longTermEvents.some(x=>x.syncId===scheduleTimed.syncId),false);
});

test('colorless routines do not conflict while overlapping color-coded important events flag conflicts and persist',async()=>{
  const {store}=createHarness();
  let seq=1;
  const nextId=()=>`ov-${seq++}`;
  const today='2026-12-05';

  const s0=await store.load();
  // Daily routine (color: 'none')
  const s1=upsertTodayItem(
    s0,
    {title:'Breakfast Routine',start:'10:00',end:'11:00',category:'health',notes:'Daily habit',date:today,color:'none'},
    today,
    nextId,
  );
  // First color-coded important event at the exact same time as the routine -> NO conflict
  assert.equal(hasScheduleOverlap(s1.todayEvents,'10:00','11:00',null,null,today,'blue'),false);

  const s2=upsertTodayItem(
    s1,
    {title:'Important Exam Prep',start:'10:00',end:'11:00',category:'study',notes:'',date:today,color:'blue'},
    today,
    nextId,
  );
  // Adding a second routine during an important event -> NO conflict
  assert.equal(hasScheduleOverlap(s2.todayEvents,'10:15','10:45',null,null,today,'none'),false);

  // Adding a second color-coded important event overlapping the first -> flags soft warning, still saves cleanly
  assert.equal(hasScheduleOverlap(s2.todayEvents,'10:30','11:30',null,null,today,'red'),true);
  const s3=upsertTodayItem(
    s2,
    {title:'Client Demo',start:'10:30',end:'11:30',category:'work',notes:'',date:today,color:'red'},
    today,
    nextId,
  );

  const routine=s3.todayEvents.find(x=>x.title==='Breakfast Routine');
  const importantA=s3.todayEvents.find(x=>x.title==='Important Exam Prep');
  const importantB=s3.todayEvents.find(x=>x.title==='Client Demo');
  assert.ok(routine&&importantA&&importantB);

  const conflicts=getConflictingScheduleIds(s3.todayEvents);
  assert.equal(conflicts.has(routine.id),false);
  assert.equal(conflicts.has(importantA.id),true);
  assert.equal(conflicts.has(importantB.id),true);

  await store.save(s3);
  const loaded=await store.load();
  assert.equal(loaded.todayEvents.some(x=>x.title==='Breakfast Routine'),true);
  assert.equal(loaded.todayEvents.some(x=>x.title==='Important Exam Prep'),true);
  assert.equal(loaded.todayEvents.some(x=>x.title==='Client Demo'),true);
});

test('normalizeAppData validates event colors, maps legacy palette values, and preserves backups without color',()=>{
  const legacy=JSON.parse(JSON.stringify(initialData));
  assert.equal(normalizeAppData(legacy).todayEvents[0].color,undefined);

  const withValidColor=JSON.parse(JSON.stringify(initialData));
  withValidColor.todayEvents[0].color='none';
  withValidColor.todayEvents[1].color='blue';
  withValidColor.longTermEvents[0].color='green';
  const normalized=normalizeAppData(withValidColor);
  assert.equal(normalized.todayEvents[0].color,'none');
  assert.equal(normalized.todayEvents[1].color,'blue');
  assert.equal(normalized.longTermEvents[0].color,'green');

  // Legacy accent colors map gracefully to red | blue | green | none
  const withLegacyColors=JSON.parse(JSON.stringify(initialData));
  withLegacyColors.todayEvents[0].color='indigo';
  withLegacyColors.todayEvents[1].color='emerald';
  withLegacyColors.todayEvents[2].color='rose';
  withLegacyColors.longTermEvents[0].color='amber';
  const mappedLegacy=normalizeAppData(withLegacyColors);
  assert.equal(mappedLegacy.todayEvents[0].color,'blue');
  assert.equal(mappedLegacy.todayEvents[1].color,'green');
  assert.equal(mappedLegacy.todayEvents[2].color,'red');
  assert.equal(mappedLegacy.longTermEvents[0].color,'red');

  const withInvalidColor=JSON.parse(JSON.stringify(initialData));
  withInvalidColor.todayEvents[0].color='neon-pink';
  assert.throws(()=>normalizeAppData(withInvalidColor),/invalid schedules/);

  const withInvalidLongColor=JSON.parse(JSON.stringify(initialData));
  withInvalidLongColor.longTermEvents[0].color='violet';
  assert.throws(()=>normalizeAppData(withInvalidLongColor),/invalid calendar events/);
});

test('getCalendarDateDotColors deduplicates colored events and orders dots strictly as Red, Blue, Green',()=>{
  const events=[
    {date:'2026-12-05',color:'none',tag:'indigo'},
    {date:'2026-12-05',color:'none',tag:'amber'},
    {date:'2026-12-06',color:'none',tag:'indigo'},
    {date:'2026-12-06',color:'green',tag:'green'},
    {date:'2026-12-06',color:'green',tag:'green'},
    {date:'2026-12-06',color:'red',tag:'red'},
    {date:'2026-12-06',color:'rose',tag:'rose'},
    {date:'2026-12-07',color:'blue',tag:'blue'},
    {date:'2026-12-07',color:'green',tag:'green'},
    {date:'2026-12-07',color:'red',tag:'red'},
    {date:'2026-12-07',color:'blue',tag:'blue'},
    {date:'2026-12-07',color:'none',tag:'indigo'},
  ];

  // Empty date -> no dots
  assert.deepEqual(getCalendarDateDotColors(events,'2026-12-04'),[]);
  // Routines only -> single subtle muted 'none' dot
  assert.deepEqual(getCalendarDateDotColors(events,'2026-12-05'),['none']);
  // Multiple Green & Red events + routines -> deduplicated ['red', 'green'] (Red before Green, routines hidden)
  assert.deepEqual(getCalendarDateDotColors(events,'2026-12-06'),['red','green']);
  // All three colors + duplicates + routine -> deduplicated and ordered strictly as ['red', 'blue', 'green']
  assert.deepEqual(getCalendarDateDotColors(events,'2026-12-07'),['red','blue','green']);
});
