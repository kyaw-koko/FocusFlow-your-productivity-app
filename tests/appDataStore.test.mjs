import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {
  MAX_BACKUP_BYTES,
  createAppDataStore,
  exportAppData,
  hasScheduleOverlap,
  normalizeAppData,
  sanitizeAvatarUri,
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
