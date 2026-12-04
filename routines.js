(() => {
const builtins = [
['Deadlift','Strength','Barbell','reps'],['Romanian deadlift','Strength','Barbell / dumbbells','reps'],['Kettlebell swing','Strength','Kettlebell','reps'],['Farmer’s carry','Strength','Dumbbells / kettlebells','yards'],['Push-up','Strength','Bodyweight','reps'],['Pull-up','Strength','Pull-up bar','reps'],['Plank','Core','Bodyweight','sec'],['Run a lap','Cardio','Track','mi',0.25],['Sprint','Cardio','Track','m',100],['Goblet squat','Strength','Kettlebell / dumbbell','reps'],['Bench press','Strength','Barbell / dumbbells','reps'],['Dumbbell row','Strength','Dumbbells','reps'],['Overhead press','Strength','Dumbbells','reps'],['Reverse lunge','Strength','Bodyweight / dumbbells','reps'],['Step-up','Strength','Bench','reps'],['Kettlebell clean','Strength','Kettlebell','reps'],['Kettlebell press','Strength','Kettlebell','reps'],['Suitcase carry','Strength','Kettlebell','yards'],['Glute bridge','Strength','Bodyweight','reps'],['Biceps curl','Strength','Dumbbells','reps'],['Triceps extension','Strength','Dumbbells','reps'],['Side plank','Core','Bodyweight','sec'],['Dead bug','Core','Bodyweight','reps'],['Bird dog','Core','Bodyweight','reps'],['Mountain climber','Core','Bodyweight','sec'],['Burpee','Cardio','Bodyweight','reps'],['Run','Cardio','Outdoor / treadmill','mi',1],['Walk','Cardio','Outdoor / treadmill','mi',1],['Stationary bike','Cardio','Bike','min',10],['Jump rope','Cardio','Rope','min',2],['Jumping jack','Cardio','Bodyweight','reps'],['Rest','Recovery','None','sec',60],['Hip flexor stretch','Recovery','Bodyweight','sec'],['Calf stretch','Recovery','Bodyweight','sec']
].map(([name,category,equipment,unit,amount],i)=>({id:'builtin-'+i,name,category,equipment,unit,amount:amount??(unit==='reps'?10:unit==='yards'?40:30)}));
const units=['reps','sec','min','mi','m','yards']; const categories=['Strength','Core','Cardio','Recovery','Other'];
const init=()=>{state.routines??=[];state.customExercises??=[];state.activeRoutine??=null;state.schedule??=[];};
const oldNormalize=normalize;normalize=function(){oldNormalize();init()};
window.validRoutineData = state => {
  const string = value => typeof value === 'string';
  const finitePositive = value => Number.isFinite(value) && value > 0;
  const measure = value => isRecord(value) && finitePositive(value.amount) &&
    Number.isFinite(value.weight) && value.weight >= 0;
  const item = value => measure(value) && string(value.name) && string(value.exerciseId) &&
    units.includes(value.unit) && Number.isInteger(value.sets) && value.sets >= 1 && value.sets <= 100;
  const arrayOf = (value, check) => Array.isArray(value) && value.every(check);
  const optionalNumber = (value, min, max = Infinity) => value == null ||
    Number.isInteger(value) && value >= min && value <= max;
  const routine = value => isRecord(value) && string(value.id) && string(value.name) &&
    arrayOf(value.items, item) && optionalNumber(value.rounds, 1, 20) &&
    optionalNumber(value.rest, 0, 600);
  const counts = (value, items) => Array.isArray(value) && value.length === items.length &&
    value.every((count, index) => Number.isInteger(count) && count >= 0 && count <= items[index].sets);
  const results = (value, items) => value == null || Array.isArray(value) &&
    value.length <= items.length && value.every((sets, index) => sets == null ||
      arrayOf(sets, result => result == null || measure(result)) && sets.length <= items[index].sets);
  const workout = value => value.routineItems == null ?
    value.completedSets == null && value.results == null :
    arrayOf(value.routineItems, item) &&
    (value.completedSets == null || counts(value.completedSets, value.routineItems)) &&
    results(value.results, value.routineItems);
  const active = state.activeRoutine;
  return (state.routines === undefined || arrayOf(state.routines, routine)) &&
    (state.customExercises === undefined || arrayOf(state.customExercises, exercise =>
      isRecord(exercise) && string(exercise.id) && string(exercise.name) &&
      string(exercise.equipment) && categories.includes(exercise.category) &&
      units.includes(exercise.unit) && finitePositive(exercise.amount))) &&
    (state.schedule === undefined || arrayOf(state.schedule, entry =>
      isRecord(entry) && string(entry.id) && string(entry.routineId) && string(entry.name) && validDate(entry.date) &&
      (entry.reminderTime === undefined || validTime(entry.reminderTime)))) &&
    (state.workouts === undefined || state.workouts.every(workout)) &&
    (active == null || routine(active) && counts(active.done, active.items) &&
      results(active.results, active.items) && optionalNumber(active.started, 0) &&
      optionalNumber(active.restUntil, 0) && (active.scheduleId === undefined || string(active.scheduleId)));
};
loadState();
normalize();
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};const button=(txt,fn,cls='alt')=>{let b=el('button',txt,cls);b.type='button';b.onclick=fn;return b};const link=name=>{let a=el('a','▶ Demo search','demo-link');a.href='https://www.youtube.com/results?search_query='+encodeURIComponent(name+' exercise proper form tutorial');a.target='_blank';a.rel='noopener noreferrer';return a};const clone=x=>JSON.parse(JSON.stringify(x));
const library=()=>[...builtins,...state.customExercises];let draft=null;
window.resetRoutineBuilder = () => {
  draft = null;
  $('routineBuilder').hidden = true;
};
function showBuilder(r){tab('routines');draft=r?clone(r):{id:uid(),name:'',items:[]};$('routineName').value=draft.name;$('rounds').value=draft.rounds||1;$('rest').value=draft.rest??60;$('routineBuilder').hidden=false;$('exerciseSearch').value='';$('exerciseFilter').value='All';$('routineNotice').textContent='';renderBuilder();$('routineBuilder').scrollIntoView({block:'start'});$('builderTitle').focus({preventScroll:true})}
function target(x){return `${x.sets} × ${x.amount} ${x.unit}${x.weight?' · '+x.weight+' lb':''}`}
function inputField(label,value,step,min,onchange,max){let wrap=el('label',label);let n=el('input');n.type='number';n.inputMode='decimal';n.step=step;n.min=min;n.max=max;n.value=value;n.onchange=()=>{if(!n.checkValidity()||!Number.isFinite(Number(n.value))||n.value===''){n.value=value;return}onchange(Number(n.value))};wrap.append(n);return wrap}
function renderBuilder(){if(!draft)return;let root=$('selectedExercises');root.replaceChildren();if(!draft.items.length)root.append(el('p','Tap + Add in the library below.'));draft.items.forEach((x,i)=>{let card=el('div',null,'exercise-card');let head=el('div',null,'exercise-head');head.append(el('strong',`${i+1}. ${x.name}`));card.append(head);let fields=el('div',null,'exercise-fields');fields.append(inputField('Sets',x.sets,1,1,v=>x.sets=v,100),inputField('Amount',x.amount,'any',0.01,v=>x.amount=v,100000));let unit=el('label','Unit');let sel=el('select');units.forEach(u=>{let o=el('option',u);o.value=u;sel.append(o)});sel.value=x.unit;sel.onchange=()=>x.unit=sel.value;unit.append(sel);fields.append(unit,inputField('Weight (lb)',x.weight,'any',0,v=>x.weight=v,5000));card.append(fields);let controls=el('div',null,'exercise-actions');let up=button('↑',()=>{if(i>0){[draft.items[i-1],draft.items[i]]=[draft.items[i],draft.items[i-1]];renderBuilder()}});up.disabled=i===0;let down=button('↓',()=>{if(i<draft.items.length-1){[draft.items[i+1],draft.items[i]]=[draft.items[i],draft.items[i+1]];renderBuilder()}});down.disabled=i===draft.items.length-1;controls.append(up,down,button('Remove',()=>{draft.items.splice(i,1);renderBuilder()},'delete'));card.append(controls);root.append(card)});renderLibrary()}
function renderLibrary(){let root=$('exerciseLibrary');root.replaceChildren();let q=$('exerciseSearch').value.trim().toLowerCase(),filter=$('exerciseFilter').value;library().filter(x=>(filter==='All'||x.category===filter)&&`${x.name} ${x.equipment}`.toLowerCase().includes(q)).forEach(x=>{let row=el('div',null,'library-row');let info=el('div');info.append(el('strong',x.name),el('small',`${x.category} · ${x.equipment}`));row.append(info,button('+ Add',()=>{draft.items.push({exerciseId:x.id,name:x.name,sets:1,amount:x.amount,unit:x.unit,weight:0});renderBuilder();$('routineNotice').textContent=x.name+' added · '+draft.items.length+' exercises'}));root.append(row)});if(!root.children.length)root.append(el('p','No matching exercises. Add your own below.'))}
const starterRoutines = [
  { name: 'Bodyweight Basics', rounds: 2, rest: 30, items: [[4, 1, 8], [18, 1, 12], [6, 1, 20]] },
  { name: 'Full-Body Strength', rounds: 1, rest: 60, items: [[9, 3, 8], [11, 3, 10], [12, 3, 8]] },
  { name: 'Core & Mobility', rounds: 2, rest: 30, items: [[22, 1, 8], [23, 1, 8], [21, 1, 20], [32, 1, 30]] },
  { name: 'Kettlebell Circuit', rounds: 3, rest: 60, items: [[2, 1, 10], [9, 1, 8], [3, 1, 30]] }
];

function routineSummary(routine) {
  return [
    routine.rounds > 1 ? routine.rounds + ' rounds' : '',
    routine.items.map(item => item.name).join(' · ')
  ].filter(Boolean).join(' · ');
}

function renderStarters() {
  const root = $('starterRoutines');
  starterRoutines.forEach(starter => {
    const items = starter.items.map(([id, sets, amount]) => {
      const exercise = builtins[id];
      return { exerciseId: exercise.id, name: exercise.name, unit: exercise.unit, sets, amount, weight: 0 };
    });
    const routine = { ...starter, items };
    const card = el('article', null, 'exercise-card');
    card.append(el('strong', routine.name), el('p', routineSummary(routine)),
      button('Use ' + routine.name, () => showBuilder({ ...routine, id: uid() })));
    root.append(card);
  });
}

function renderSaved() {
  const manager = $('savedRoutines');
  const picker = $('workoutRoutines');
  manager.replaceChildren();
  picker.replaceChildren();
  if (!state.routines.length) {
    manager.append(el('p', 'No saved routines yet. Create one or try a starter below.'));
    picker.append(el('p', 'Your saved routines will appear here.'));
  }
  state.routines.forEach(routine => {
    const card = el('article', null, 'exercise-card');
    const actions = el('div', null, 'exercise-actions');
    actions.append(
      button('Start', () => start(routine), ''),
      button('Plan', () => {
        tab('calendar', true);
        $('scheduleRoutine').value = routine.id;
        $('scheduleRoutine').focus();
      }),
      button('Edit', () => showBuilder(routine)),
      button('Copy', () => showBuilder({ ...routine, id: uid(), name: routine.name + ' (copy)' })),
      button('Delete', () => {
        if (!confirm('Delete this routine? Completed workouts will remain.')) return;
        state.routines = state.routines.filter(item => item.id !== routine.id);
        save();
      }, 'delete')
    );
    card.append(el('strong', routine.name), el('p', routineSummary(routine)), actions);
    manager.append(card);

    const row = el('div', null, 'entry');
    row.append(el('div', routine.name), button(state.activeRoutine?.id === routine.id ? 'Resume' : 'Start',
      () => start(routine), 'alt'));
    picker.append(row);
  });
  renderSession();
}

function start(routine, plan) {
  const active = state.activeRoutine;
  const resuming = active && (plan ? active.scheduleId === plan.id : active.id === routine.id);
  if (!resuming) {
    if (active && !confirm('Replace the current unfinished workout?')) return;
    const rounds = routine.rounds || 1;
    const items = Array.from({ length: rounds }, (_, round) =>
      routine.items.map(item => ({ ...clone(item), round: round + 1 }))
    ).flat();
    state.activeRoutine = {
      ...clone(routine), items, done: items.map(() => 0), started: Date.now(), restUntil: 0
    };
    if (plan) state.activeRoutine.scheduleId = plan.id;
    save(false);
  }
  selectWorkoutMode('routines');
  tab('workouts');
  $('activeSession').scrollIntoView({ block: 'start' });
  $('sessionTitle').focus({ preventScroll: true });
}

function renderSession(){let r=state.activeRoutine;let root=$('sessionItems');$('activeSession').hidden=!r;root.replaceChildren();if(!r)return;$('sessionTitle').textContent=r.name;let count=r.done.reduce((a,b)=>a+b,0),total=r.items.reduce((a,x)=>a+x.sets,0);$('sessionProgress').textContent=`${count} / ${total} sets or rounds completed`;$('sessionBar').style.width=100*count/Math.max(1,total)+'%';r.items.forEach((x,i)=>{let card=el('div',null,'exercise-card');let head=el('div',null,'exercise-head');head.append(el('strong',`${i+1}. ${x.name}`));card.append(head,el('p',target(x)));if(r.rounds>1)card.append(el('small','Circuit round '+x.round));let prev=previous(x);if(prev)card.append(el('small','Last session: '+prev));let fields=el('div',null,'exercise-fields');fields.append(inputField('Actual amount',x.amount,'any',0.01,v=>{x.amount=v;save(false)},100000),inputField('Actual weight (lb)',x.weight,'any',0,v=>{x.weight=v;save(false)},5000));card.append(fields);let a=el('div',null,'exercise-actions');a.append(button('−',()=>{r.done[i]=Math.max(0,r.done[i]-1);r.results?.[i]?.pop();save();renderSession()}),el('strong',`${r.done[i]} / ${x.sets}`),button(r.done[i]===x.sets?'✓ Done':'+ Complete set',()=>{if(r.done[i]<x.sets){r.done[i]++;r.results??=r.items.map(()=>[]);r.results[i]??=[];r.results[i][r.done[i]-1]={amount:x.amount,weight:x.weight};r.restUntil=Date.now()+1000*(r.rest??60);save();renderSession()}},r.done[i]===x.sets?'alt':''));card.append(a);root.append(card)});}
$('newRoutine').onclick=()=>showBuilder();$('cancelRoutine').onclick=()=>{draft=null;$('routineBuilder').hidden=true};$('routineName').oninput=()=>{if(draft)draft.name=$('routineName').value};$('exerciseSearch').oninput=renderLibrary;$('exerciseFilter').onchange=renderLibrary;$('saveRoutine').onclick=()=>{if(!draft)return;draft.name=$('routineName').value.trim();draft.rounds=Number($('rounds').value);draft.rest=Number($('rest').value);if(!Number.isInteger(draft.rounds)||draft.rounds<1||draft.rounds>20||!Number.isInteger(draft.rest)||draft.rest<0||draft.rest>600){$('routineNotice').textContent='Use 1–20 rounds and 0–600 seconds rest.';return}if(!draft.name||!draft.items.length){$('routineNotice').textContent='Enter a name and add at least one exercise.';return}let idx=state.routines.findIndex(r=>r.id===draft.id);const name=draft.name;if(idx<0)state.routines.push(clone(draft));else state.routines[idx]=clone(draft);window.resetRoutineBuilder();$('routineSavedNotice').textContent=save()?'Saved '+name+'.':'';tab('routines',true)};
$('customExerciseForm').onsubmit=e=>{e.preventDefault();let name=$('customExerciseName').value.trim();if(!name)return;let unit=$('customExerciseUnit').value;state.customExercises.push({id:uid(),name,category:$('customExerciseCategory').value,equipment:$('customExerciseEquipment').value.trim()||'Any',unit,amount:unit==='reps'?10:unit==='mi'?0.25:30});e.target.reset();save();$('exerciseSearch').value=name;$('exerciseFilter').value='All';renderLibrary()};
$('finishRoutine').onclick = () => {
  const session = state.activeRoutine;
  if (!session) return;
  if (!session.done.some(Boolean)) {
    alert('Complete at least one set or round first.');
    return;
  }
  if (session.items.some((item, i) => session.done[i] < item.sets) && !confirm('Finish this partial workout?')) return;
  const miles = runningMiles(session);
  let loggedMiles = 0;
  if (miles > 0 && confirm('Also add ' + fmt(miles) + ' miles from completed running sets to your running goal? Skip if already logged.')) {
    loggedMiles = miles;
    state.runs.push({ id: uid(), date: today(), miles });
  }
  const workout = {
    id: uid(), date: today(), type: session.name,
    minutes: Math.max(1, Math.round(workoutElapsedMs(session) / 60000)),
    routineItems: clone(session.items), completedSets: [...session.done], results: clone(session.results || []), loggedMiles
  };
  if (session.scheduleId) workout.scheduleId = session.scheduleId;
  state.workouts.push(workout);
  state.activeRoutine = null;
  $('workoutNotice').textContent = save() ? 'Completed ' + session.name + '.' : '';
  window.scrollTo(0, 0);
  $('workouts').querySelector('h1').focus({ preventScroll: true });
};
$('discardRoutine').onclick = () => {
  if (!confirm('Discard this workout without logging it?')) return;
  state.activeRoutine = null;
  save();
};

const oldRender=renderExtras;renderExtras=function(){oldRender();renderSaved();calendar();records();timer();renderReminders();let root=$('workoutHistory');let history=sorted(state.workouts);Array.from(root.children).forEach((row,i)=>{let r=history[i];if(!r||!Array.isArray(r.routineItems)||!Array.isArray(r.completedSets))return;let details=el('details');details.append(el('summary','Session details'));r.routineItems.forEach((x,j)=>details.append(el('small',`${x.name}: ${r.completedSets[j]||0}/${x.sets} sets · ${x.amount} ${x.unit}${x.weight?' · '+x.weight+' lb':''}`)));(r.results||[]).forEach((sets,j)=>(sets||[]).forEach((v,k)=>{if(v)details.append(el('small',`${r.routineItems[j].name} set ${k+1}: ${v.amount} ${r.routineItems[j].unit} · ${v.weight} lb`))}));row.firstChild.append(details)})};
function actualTotal(r,x,i){return Array.from({length:r.done[i]},(_,j)=>r.results?.[i]?.[j]?.amount??x.amount).reduce((a,b)=>a+b,0)}
function runningMiles(session) {
  const milesPerUnit = { mi: 1, m: 1 / 1609.344, yards: 1 / 1760 };
  return session.items.reduce((total, item, index) => {
    const builtinRunning = ['builtin-7', 'builtin-8', 'builtin-26'].includes(item.exerciseId);
    const customRunning = !item.exerciseId.startsWith('builtin-') &&
      /\b(run|running|sprint|sprints|jog|jogging)\b/i.test(item.name) &&
      !/\b(walk|walking|carry|carries)\b/i.test(item.name);
    const conversion = milesPerUnit[item.unit];
    return conversion && (builtinRunning || customRunning) ?
      total + actualTotal(session, item, index) * conversion : total;
  }, 0);
}
function samples(w){return (w.routineItems||[]).flatMap((x,i)=>Array.from({length:Math.min(100,w.completedSets?.[i]||0)},(_,j)=>({...x,...(w.results?.[i]?.[j]||{})}))) }
function previous(x){let w=sorted(state.workouts).find(w=>samples(w).some(y=>y.exerciseId===x.exerciseId&&y.unit===x.unit));return w?samples(w).filter(y=>y.exerciseId===x.exerciseId&&y.unit===x.unit).map(y=>`${y.amount} ${y.unit}${y.weight?' @ '+y.weight+' lb':''}`).join(' · '):''}
function records(){let root=$('records');root.replaceChildren();let m=new Map();state.workouts.flatMap(samples).forEach(x=>{let k=x.exerciseId+'|'+x.unit,r=m.get(k)||{name:x.name,unit:x.unit,weight:0,amount:0};r.weight=Math.max(r.weight,x.weight);r.amount=Math.max(r.amount,x.amount);m.set(k,r)});if(!m.size)root.append(el('p','Complete a routine to see records.'));for(let r of m.values()){let n=el('div',null,'entry');n.append(el('strong',r.name),el('small',`${r.weight?'Heaviest: '+fmt(r.weight)+' lb · ':''}Best set: ${fmt(r.amount)} ${r.unit}`));root.append(n)}}
let month = new Date();
month.setDate(1);

function selectCalendarDate(date) {
  $('scheduleDate').value = date;
  month = parseLocalDate(date);
  month.setDate(1);
  $('scheduleNotice').textContent = '';
  calendar();
}

function calendar() {
  const select = $('scheduleRoutine');
  const previous = select.value;
  select.replaceChildren();
  for (const routine of state.routines) {
    const option = el('option', routine.name);
    option.value = routine.id;
    select.append(option);
  }
  if (state.routines.some(routine => routine.id === previous)) select.value = previous;
  $('scheduleFields').hidden = !state.routines.length;
  $('scheduleBrowse').hidden = !!state.routines.length;

  const date = $('scheduleDate').value || today();
  const completedPlans = new Map(state.workouts.filter(workout => workout.scheduleId)
    .map(workout => [workout.scheduleId, workout]));
  const plannedDates = new Set(state.schedule.filter(plan => !completedPlans.has(plan.id)).map(plan => plan.date));
  const completedDates = new Set(state.workouts.map(workout => workout.date));
  state.schedule.filter(plan => completedPlans.has(plan.id)).forEach(plan => completedDates.add(plan.date));
  const grid = $('calendarGrid');
  $('calendarTitle').textContent = month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  grid.replaceChildren();
  for (const day of ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) grid.append(el('small', day));
  for (let index = 0; index < (month.getDay() + 6) % 7; index++) grid.append(el('span'));
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  for (let day = 1; day <= days; day++) {
    const local = new Date(month.getFullYear(), month.getMonth(), day);
    const key = localDate(local);
    const planned = plannedDates.has(key);
    const completed = completedDates.has(key);
    const dayButton = button(day, () => {
      selectCalendarDate(key);
      grid.querySelector('[data-date="' + key + '"]').focus();
    });
    dayButton.dataset.date = key;
    dayButton.setAttribute('aria-pressed', String(key === date));
    dayButton.setAttribute('aria-label', local.toLocaleDateString(undefined, { dateStyle: 'long' }) +
      (planned ? ', planned workout' : '') + (completed ? ', completed workout' : ''));
    if (key === today()) dayButton.setAttribute('aria-current', 'date');
    if (key === date) dayButton.classList.add('chosen');
    const mark = el('span', (planned ? '•' : '') + (completed ? '✓' : ''), 'calendar-marker');
    mark.setAttribute('aria-hidden', 'true');
    dayButton.append(mark);
    grid.append(dayButton);
  }

  const list = $('scheduleList');
  $('calendarDay').textContent = parseLocalDate(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  list.replaceChildren();
  const shown = new Set();
  for (const plan of state.schedule.filter(entry => entry.date === date)) {
    const workout = completedPlans.get(plan.id);
    const routine = state.routines.find(item => item.id === plan.routineId);
    const row = el('article', null, 'exercise-card');
    row.append(el('strong', workout?.type || routine?.name || plan.name));
    if (workout) {
      const completion = workout.date === date ? '✓ Completed' :
        '✓ Completed on ' + parseLocalDate(workout.date).toLocaleDateString(undefined, { dateStyle: 'medium' });
      row.append(el('small', completion, 'schedule-status'));
      shown.add(workout.id);
    } else {
      const status = !routine ? 'Routine was removed' :
        plan.reminderTime ? 'Planned · Reminder at ' + formatReminderTime(plan.reminderTime) : 'Planned';
      row.append(el('small', status, 'schedule-status'));
      const actions = el('div', null, 'exercise-actions');
      if (routine) actions.append(button(state.activeRoutine?.scheduleId === plan.id ? 'Resume' : 'Start',
        () => start(routine, plan), ''),
      button(plan.reminderTime ? 'Edit reminder' : 'Set reminder', () => editWorkoutReminder(plan, routine)));
      actions.append(button('Remove plan', () => {
        state.schedule = state.schedule.filter(entry => entry.id !== plan.id);
        save();
      }, 'delete'));
      row.append(actions);
    }
    list.append(row);
  }
  for (const workout of state.workouts.filter(row => row.date === date && !shown.has(row.id))) {
    const row = el('article', null, 'exercise-card');
    row.append(el('strong', describeWorkout(workout)), el('small', '✓ Completed', 'schedule-status'));
    list.append(row);
  }
  if (!list.children.length) list.append(el('p', 'No workouts planned or logged for this day.'));
}

$('scheduleDate').value = today();
$('scheduleDate').onchange = () => {
  const date = $('scheduleDate').value;
  if (validDate(date)) selectCalendarDate(date);
};
$('scheduleForm').onsubmit = event => {
  event.preventDefault();
  const routine = state.routines.find(item => item.id === $('scheduleRoutine').value);
  const date = $('scheduleDate').value;
  if (!routine || !validDate(date)) return;
  const reminderTime = $('scheduleReminder').value;
  let added = 0;
  const weeks = $('scheduleRepeat').checked ? 8 : 1;
  for (let week = 0; week < weeks; week++) {
    const occurrence = parseLocalDate(date);
    occurrence.setDate(occurrence.getDate() + 7 * week);
    const key = localDate(occurrence);
    if (state.schedule.some(item => item.date === key && item.routineId === routine.id)) continue;
    const plan = { id: uid(), routineId: routine.id, name: routine.name, date: key };
    if (validTime(reminderTime)) plan.reminderTime = reminderTime;
    state.schedule.push(plan);
    added++;
  }
  if (added && !save()) return;
  $('scheduleNotice').textContent = added === 1 ? 'Planned ' + routine.name + '.' :
    added ? 'Planned ' + added + ' dates for ' + routine.name + '.' : 'Already planned for the selected date or dates.';
};
for (const [id, delta] of [['calendarPrev', -1], ['calendarNext', 1]]) {
  $(id).onclick = () => {
    const next = new Date(month.getFullYear(), month.getMonth() + delta, 1);
    selectCalendarDate(localDate(next));
  };
}

function workoutElapsedMs(session) {
  return session.started ? Math.max(0, Date.now() - session.started) : 0;
}

function timer() {
  const session = state.activeRoutine;
  if (!session) return;
  const elapsed = formatDuration(Math.floor(workoutElapsedMs(session) / 1000));
  const remaining = Math.max(0, Math.ceil(((session.restUntil || 0) - Date.now()) / 1000));
  const rest = remaining ? formatDuration(remaining) : 'Ready';
  if ($('sessionClock').textContent !== elapsed) $('sessionClock').textContent = elapsed;
  if ($('restClock').textContent !== rest) $('restClock').textContent = rest;
}
$('restStart').onclick=()=>{if(state.activeRoutine){state.activeRoutine.restUntil=Date.now()+1000*(state.activeRoutine.rest??60);save()}};$('restSkip').onclick=()=>{if(state.activeRoutine){state.activeRoutine.restUntil=0;save()}};setInterval(timer,250);renderStarters();if(!recoveryRequired)render();
})();
