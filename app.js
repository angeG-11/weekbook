const KEY='weekbook-v1';
const blank = {semester:'Fall semester', weeks:12, students:[]};
// Check both saved records and imported backups before displaying them.
function validateBook(book) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  if (!object(book) || typeof book.semester !== 'string' || !Number.isInteger(book.weeks) || book.weeks < 1 || book.weeks > 52 || !Array.isArray(book.students)) throw Error('This is not a valid Weekbook backup.');
  const ids = new Set();
  for (const student of book.students) {
    if (!object(student) || typeof student.id !== 'string' || !student.id || ids.has(student.id) || typeof student.name !== 'string' || !student.name.trim() || !object(student.marks) || (student.classGroup !== undefined && !['AM','PM'].includes(student.classGroup))) throw Error('Invalid student record.');
    ids.add(student.id);
    const validWeek = week => /^(?:[1-9]|[1-4][0-9]|5[0-2])$/.test(week) && Number(week) <= book.weeks;
    if (Object.entries(student.marks).some(([week,mark]) => !validWeek(week) || ![0,1,2].includes(mark))) throw Error('Invalid weekly mark.');
    if (student.notes !== undefined && (!object(student.notes) || Object.entries(student.notes).some(([week,note]) => !validWeek(week) || typeof note !== 'string'))) throw Error('Invalid weekly note.');
  }
  return book;
}
let loadError = '';
let unsaved = false;
let state;
try {
  const stored = localStorage.getItem(KEY);
  state = stored ? validateBook(JSON.parse(stored)) : structuredClone(blank);
} catch {
  state = structuredClone(blank);
  loadError = 'Saved records could not be read. They have not been overwritten. Please ask for help recovering these records before continuing.';
}
state.students.forEach(student => student.classGroup ??= 'AM');
let mobileDetail = false;
let activeClass = 'AM';
let selected = state.students.find(student => student.classGroup === activeClass)?.id;const $=id=>document.getElementById(id);const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));const initials=s=>s.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
function toast(s){$('toast').textContent=s;$('toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('toast').style.display='none',2400)}
let demo = false;
const previewMode = () => {
  $('saveWarning').hidden = !(loadError || unsaved);
  $('notice').textContent = demo ? 'Sample gradebook · changes here are temporary.' : loadError || (unsaved ? 'Changes are NOT saved. Export a backup before closing this page.' : 'Saved records stay in this browser. Export a backup after each marking session.');

  $('export').disabled = demo;

  $('saveStatus').textContent = demo ? 'Sample mode' : loadError ? 'Saved records need attention' : unsaved ? 'Unsaved changes' : 'Saved in this browser';
  $('notice').setAttribute('role', !demo && (unsaved || loadError) ? 'alert' : 'status');
};
function save(){
  if(demo)return true;
  if(loadError){unsaved=true;previewMode();return false;}
  try {
    localStorage.setItem(KEY,JSON.stringify(state));
    unsaved=false;
    previewMode();
    return true;
  } catch {
    unsaved=true;
    previewMode();
    toast('Could not save. Export a backup before closing.');
    return false;
  }
}
window.addEventListener('beforeunload', event => {
  if(unsaved){event.preventDefault();event.returnValue='';}
});
function render(){ $('workspace').setAttribute('data-view', mobileDetail ? 'student' : 'list'); $('semesterLabel').textContent=state.semester+' · '+state.weeks+' weeks';previewMode();$('count').textContent=state.students.filter(student => student.classGroup === activeClass).length;
$('classAM').setAttribute('aria-pressed', activeClass === 'AM');
$('classPM').setAttribute('aria-pressed', activeClass === 'PM');const q=$('search').value.toLowerCase();$('students').innerHTML=state.students.filter(s=>s.classGroup===activeClass && s.name.toLowerCase().includes(q)).map(s=>`<button class="student ${s.id===selected?'selected':''}" data-id="${esc(s.id)}"><span class="avatar">${esc(initials(s.name))}</span><span><strong>${esc(s.name)}</strong><small>${Object.keys(s.marks).length} of ${state.weeks} recorded</small></span></button>`).join('')||'<p class="muted">No students found.</p>';document.querySelectorAll('.student').forEach(b=>b.onclick=()=>{selected=b.dataset.id;mobileDetail=true;render()});const s=state.students.find(s=>s.id===selected);if(!s){$('detail').innerHTML='<div class="empty"><h2>A fresh start.</h2><p>Add a student to begin recording weekly workplans.</p><button class="primary" onclick="addStudent()">+ Add your first student</button></div>';return}const vals=Object.values(s.marks);$('detail').innerHTML=`<button id="backToClass" class="back-to-class">Back to class</button><div class="profile"><span class="avatar">${esc(initials(s.name))}</span><div><h2>${esc(s.name)}</h2><p>${esc(s.classGroup)} class · Weekly workplan record</p></div><button id="edit">Edit student</button></div><div class="stats"><div class="stat"><strong>${vals.reduce((sum, mark) => sum + mark, 0)}</strong><span>Total points</span></div><div class="stat"><strong>${vals.length}<span> / ${state.weeks}</span></strong><span>Weeks recorded</span></div><div class="stat"><strong>${vals.filter(x=>x===2).length}</strong><span>Marked 2</span></div><div class="stat"><strong>${vals.filter(x=>x===1).length}</strong><span>Marked 1</span></div><div class="stat"><strong>${vals.filter(x=>x===0).length}</strong><span>Marked 0</span></div></div><div class="section-title"><h3>The weekly record</h3><span>Tap a mark to record it</span></div><p class="legend">Choose 0, 1, or 2. You can change a mark at any time.</p>${Array.from({length:state.weeks},(_,i)=>{const w=i+1;const m=s.marks[w];const recorded=m!==undefined;return `<div class="week"><div class="week-label"><strong>Week ${String(w).padStart(2,'0')}</strong><small>${recorded?'Mark: '+m:'Not recorded'}${s.notes?.[w]?' · '+esc(s.notes[w]):''}</small></div><div class="marks">${[0,1,2].map(n=>`<button class="mark ${m===n?'chosen':''}" data-week="${w}" data-mark="${n}" aria-label="Week ${w}: mark ${n}" aria-pressed="${m===n}">${n}</button>`).join('')}</div><button class="clear" data-note="${w}" aria-label="Note for week ${w}">✎</button>${recorded?`<button class="clear" data-clear="${w}" aria-label="Clear week ${w}">×</button>`:''}</div>`}).join('')}<div class="summary"><strong>${state.weeks-vals.length} weeks not recorded</strong> · Unrecorded weeks may be upcoming or missing.</div>`;$('backToClass').onclick=()=>{mobileDetail=false;render()};$('edit').onclick=()=>editStudent(s);document.querySelectorAll('.mark').forEach(b=>b.onclick=()=>{s.marks[b.dataset.week]=Number(b.dataset.mark);save();render()});document.querySelectorAll('[data-clear]').forEach(b=>b.onclick=()=>{delete s.marks[b.dataset.clear];save();render()});document.querySelectorAll('[data-note]').forEach(b=>b.onclick=()=>modal('Week '+b.dataset.note+' note',[['note','Optional note',s.notes?.[b.dataset.note]||'']],data=>{s.notes??={};if(data.note.trim())s.notes[b.dataset.note]=data.note.trim();else delete s.notes[b.dataset.note];save();render()}))}
function modal(title,fields,submit,extra=''){if(loadError&&!demo){toast('Please ask for help recovering your saved records before editing.');return;} $('backupControls').hidden = title !== 'Semester settings';$('dialogTitle').textContent=title;$('fields').innerHTML=fields.map(([name,label,value,type])=>`<label>${esc(label)}<input name="${name}" type="${type||'text'}" value="${esc(value)}" ${name==='name'?'required maxlength="80"':''} ${name==='weeks'?'min="1" max="52" required':''}></label>`).join('')+extra;$('error').textContent='';$('form').onsubmit=e=>{e.preventDefault();try{submit(Object.fromEntries(new FormData($('form'))));$('modal').close()}catch(e){$('error').textContent=e.message}};$('modal').showModal()}
function addStudent(){modal('Add a student',[['name','Student name or identifier','']],data=>{if(!data.name.trim())throw Error('Please enter a name.');const s={id:crypto.randomUUID(),name:data.name.trim(),classGroup:activeClass,marks:{},notes:{}};state.students.push(s);$('search').value='';selected=s.id;mobileDetail=true;save();render()})}
function editStudent(s){modal('Edit student',[['name','Student name or identifier',s.name]],data=>{if(!data.name.trim())throw Error('Please enter a name.');s.name=data.name.trim();s.classGroup=data.classGroup;if(s.classGroup!==activeClass)selected=state.students.find(student=>student.classGroup===activeClass)?.id;save();render()},`<label>Class<select name="classGroup"><option value="AM" ${s.classGroup==='AM'?'selected':''}>AM</option><option value="PM" ${s.classGroup==='PM'?'selected':''}>PM</option></select></label><p><button type="button" class="danger" id="remove">Remove student</button></p>`);$('remove').onclick=()=>{if(confirm('Remove '+s.name+' and all their marks?')){state.students=state.students.filter(x=>x.id!==s.id);selected=state.students.find(student=>student.classGroup===activeClass)?.id;save();render();$('modal').close()}}}
function switchClass(group) {
  activeClass = group;
  mobileDetail = false;
  selected = state.students.find(student => student.classGroup === group)?.id;
  $('search').value = '';
  render();
}
$('classAM').onclick = () => switchClass('AM');
$('classPM').onclick = () => switchClass('PM');
$('add').onclick=addStudent;$('cancel').onclick=()=>$('modal').close();$('search').oninput=render;$('settings').onclick=()=>modal('Semester settings',[['semester','Semester name',state.semester],['weeks','Number of weeks',state.weeks,'number']],data=>{const n=Number(data.weeks);if(!Number.isInteger(n)||n<1||n>52)throw Error('Choose 1–52 weeks.');if(state.students.some(s=>[...Object.keys(s.marks),...Object.keys(s.notes||{})].some(w=>Number(w)>n)))throw Error('Some marks or notes are beyond that week. Clear those entries first.');state.semester=data.semester.trim()||'Semester';state.weeks=n;save();render()});
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:'application/json'}));a.download='weekbook-backup-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Backup download started. Keep the downloaded file somewhere safe.')};
render();
