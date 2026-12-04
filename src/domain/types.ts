// Task priority levels: low, normal, urgent.
export type Priority = 'low' | 'normal' | 'urgent';
// A temporary task (to-do) with id, text, completion flag, priority, date, and optional category.
export type Task = { id:string; text:string; completed:boolean; priority:Priority; date:string; category?:string };
// Schedule/Today item color classification: 'none' = Daily Routine (colorless), accent color = Important Event.
export type EventColor = 'none' | 'indigo' | 'emerald' | 'amber' | 'rose';
// A scheduled today event with title, start/end time (empty when unscheduled), category, notes, and completion flag.
export type TodayEvent = {
  id:string;
  title:string;
  start:string;
  end:string;
  category:string;
  notes:string;
  completed:boolean;
  date?:string;
  syncId?:string;
  color?:EventColor;
};
// A calendar or long-term schedule event with id, title, date, time (empty when unscheduled), optional end time/notes/completion/color, and tag.
export type LongEvent = {
  id:string;
  title:string;
  date:string;
  time:string;
  tag:string;
  endTime?:string;
  notes?:string;
  completed?:boolean;
  syncId?:string;
  color?:EventColor;
};
// A subtask belonging to a small goal, with id, text, and done flag.
export type Subtask = { id:string; text:string; done:boolean };
// A small goal or milestone linked to the big goal, with status, target date, and subtasks.
export type SmallGoal = { id:string; title:string; desc:string; status:'todo'|'in-progress'|'completed'; targetDate:string; subtasks:Subtask[] };
// Top-level application state persisted offline (profile, tasks, schedules, events, goals, settings).
export type AppData = {
  profile:{name:string;bio:string;avatarUri:string|null};
  temporary:Task[];
  todayEvents:TodayEvent[];
  longTermEvents:LongEvent[];
  bigGoal:{title:string;desc:string;deadline:string;linkedGoalIds:string[];completed:boolean};
  smallGoals:SmallGoal[];
  settings:Record<string, unknown>;
};

// Original FocusFlow HTML default sample data used as the seed and reset state.
// These are the original FocusFlow HTML defaults (avatar bundled separately).
export const initialData:AppData = {
 profile:{name:'Kyaw Swar',bio:'Focus on growth & daily consistency 🚀',avatarUri:null},
 temporary:[
  {id:'t1',text:'Clean workstation and setup daily water reminder',completed:true,priority:'low',date:'2026-10-23'},
  {id:'t2',text:'Review algorithms and solve 2 practice problems',completed:false,priority:'urgent',date:'2026-10-23'},
  {id:'t3',text:'Buy notebook and productivity journal',completed:false,priority:'normal',date:'2026-10-23'}
 ],
 todayEvents:[
  {id:'te1',title:'Deep Work: Core Web App Development',start:'08:30',end:'11:00',category:'work',notes:'Implement responsive layout and local storage logic',completed:true},
  {id:'te2',title:'System Architecture & Database Design',start:'13:00',end:'15:00',category:'study',notes:'Design schemas for offline sync',completed:false},
  {id:'te3',title:'Physical Workout & Evening Jog',start:'17:30',end:'18:30',category:'health',notes:'5km outdoor run',completed:false}
 ],
 longTermEvents:[
  {id:'lte1',title:'FocusFlow Beta Release',date:'2026-10-23',time:'09:00',tag:'indigo'},
  {id:'lte2',title:'Full-Stack Portfolio Review',date:'2026-10-28',time:'14:00',tag:'amber'},
  {id:'lte3',title:'Product Launch & User Feedback',date:'2026-11-05',time:'10:00',tag:'emerald'}
 ],
 bigGoal:{title:'Full-Stack Developer ဖြစ်လာစေရန် & စနစ်သစ်တည်ဆောက်ခြင်း',desc:'ခေတ်မီ နည်းပညာများဖြင့် မိမိကိုယ်ပိုင် application များကို အောင်မြင်စွာ ရေးဆွဲထုတ်လုပ်နိုင်သော အဆင့်သို့ ရောက်ရှိရန်',deadline:'2027-01-01',linkedGoalIds:['sg1','sg2','sg3','sg4'],completed:false},
 smallGoals:[
  {id:'sg1',title:'HTML5, CSS & Modern Tailwind Mastery',desc:'ကျွမ်းကျင်သော အပြင်အဆင်နှင့် responsive design များ ဖန်တီးနိုင်ရန်',status:'completed',targetDate:'2026-10-15',subtasks:[{id:'st1',text:'CSS Grid & Flexbox practice',done:true},{id:'st2',text:'Tailwind configuration and tokens',done:true}]},
  {id:'sg2',title:'Interactive JavaScript & State Management',desc:'Offline LocalStorage, event handling နှင့် clean state flow ရေးဆွဲခြင်း',status:'in-progress',targetDate:'2026-11-01',subtasks:[{id:'st3',text:'DOM manipulation without frameworks',done:true},{id:'st4',text:'Drag and reorder drafting logic',done:false}]},
  {id:'sg3',title:'Full-Stack REST & GraphQL API Integration',desc:'Backend APIs များ စနစ်တကျ ချိတ်ဆက်နိုင်စေရန်',status:'todo',targetDate:'2026-11-20',subtasks:[{id:'st5',text:'Authentication & token handling',done:false}]},
  {id:'sg4',title:'DevOps & High Performance Deployment',desc:'Docker, CI/CD pipeline နှင့် offline PWA service worker များ တပ်ဆင်ရန်',status:'todo',targetDate:'2026-12-15',subtasks:[{id:'st6',text:'Lighthouse audit 95+ score',done:false}]}
 ],
 settings:{activeTab:'temporary',smallGoalsView:'box',tempFilter:'all'}
};
