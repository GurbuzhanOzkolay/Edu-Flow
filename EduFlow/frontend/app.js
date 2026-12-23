const $=id=>document.getElementById(id);
let me=null, data={courses:[],exams:[],assignments:[],plans:[]};

async function api(method,url,body){
 const res=await fetch('/api'+url,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
 const json=await res.json().catch(()=>null);
 if(!res.ok){
  if(res.status===401&&me){me=null;render()}
  throw new Error(json?.error||'Something went wrong. Please try again.');
 }
 return json;
}
async function load(){
 me=await api('GET','/me');
 const keys=Object.keys(data), lists=await Promise.all(keys.map(k=>api('GET','/'+k)));
 keys.forEach((k,i)=>data[k]=lists[i]);
}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const plus=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const days=s=>Math.round((new Date(s+'T00:00')-new Date(plus(0)+'T00:00'))/864e5);
const fmt=s=>new Date(s+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const user=()=>me&&{...me,first:me.firstName,last:me.lastName,...data};
const course=id=>data.courses.find(c=>c.id===id);
const cname=id=>course(id)?.name||'';
let toastT;function toast(m){const t=$('toast');t.textContent=m;t.hidden=false;clearTimeout(toastT);toastT=setTimeout(()=>t.hidden=true,2600)}

/* ---------- account ---------- */
function authTab(reg){$('regForm').hidden=!reg;$('loginForm').hidden=reg;$('tabReg').className=reg?'':'ghost';$('tabLogin').className=reg?'ghost':'';$('liErr').textContent=$('rgErr').textContent=''}
$('tabLogin').onclick=()=>authTab(false);$('tabReg').onclick=()=>authTab(true);
const emailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
$('regForm').onsubmit=async e=>{e.preventDefault();
 const firstName=$('rgFirst').value.trim(),lastName=$('rgLast').value.trim(),email=$('rgEmail').value.trim().toLowerCase(),password=$('rgPass').value,err=$('rgErr');
 if(!firstName||!lastName||!email||!password)return err.textContent='Please fill in all required fields.';
 if(!emailOk(email))return err.textContent='Please enter a valid email address.';
 if(password.length<6)return err.textContent='The password must have at least 6 characters.';
 try{await api('POST','/auth/register',{firstName,lastName,email,password})}catch(x){return err.textContent=x.message}
 e.target.reset();authTab(false);$('liEmail').value=email;toast('Account created. You can log in now.')};
$('loginForm').onsubmit=async e=>{e.preventDefault();
 const email=$('liEmail').value.trim().toLowerCase(),password=$('liPass').value,err=$('liErr');
 if(!email||!password)return err.textContent='Please enter your email and password.';
 try{await api('POST','/auth/login',{email,password});await load()}catch(x){return err.textContent=x.message}
 e.target.reset();err.textContent='';view='home';render()};

/* Creates a sample account so the app can be shown quickly. */
$('demo').onclick=async()=>{
 const login={email:'demo@eduflow.test',password:'demo123'};
 try{
  try{await api('POST','/auth/register',{firstName:'Demo',lastName:'Student',...login})}catch(x){}
  await api('POST','/auth/login',login);await load();
  if(!data.courses.length){
   const add=(k,v)=>api('POST','/'+k,v);
   const a=await add('courses',{name:'Software Project Management',code:'SENG 330',teacher:'Sample Lecturer',description:'Scrum, Jira and teamwork'});
   const b=await add('courses',{name:'Database Systems',code:'SENG 301',teacher:'Sample Lecturer'});
   await add('exams',{name:'Final exam',courseId:a.id,date:plus(12)});
   await add('assignments',{title:'Project presentation',courseId:a.id,dueDate:plus(1),description:'Slides and demo',priority:'High',status:'In progress'});
   await add('assignments',{title:'ER diagram',courseId:b.id,dueDate:plus(3),priority:'Medium',status:'To do'});
   await add('plans',{courseId:b.id,date:plus(1),minutes:90});
   await load();
  }
  view='home';render();
 }catch(x){$('liErr').textContent=x.message}
};

/* ---------- pages ---------- */
const F=(k,label,type='text',extra={})=>({k,label,type,...extra});
const due=d=>{const n=days(d);return n<0?['late','Overdue']:n===0?['soon','Today']:n<=3?['soon',n===1?'Tomorrow':'In '+n+' days']:['','In '+n+' days']};
const tag=([cls,t])=>`<span class="tag ${cls}">${t}</span>`;
const E={
 assignments:{title:'Assignments',one:'Assignment',sub:'Keep track of your homework and deadlines.',empty:'No assignments added yet.',needsCourse:true,sort:(a,b)=>(a.status==='Done')-(b.status==='Done')||a.dueDate.localeCompare(b.dueDate),
  fields:[F('title','Assignment name'),F('courseId','Course','course'),F('dueDate','Due date','date'),F('description','Description','textarea',{opt:true}),F('priority','Priority','select',{list:['Low','Medium','High'],def:'Medium'}),F('status','Status','select',{list:['To do','In progress','Done'],def:'To do'})],
  row:r=>[r.title,`${cname(r.courseId)} · due ${fmt(r.dueDate)} · ${r.priority} priority${r.description?' · '+r.description:''}`,r.status==='Done'?['ok','Done']:due(r.dueDate)]},
 exams:{title:'Exams',one:'Exam',sub:'See your exam dates and courses.',empty:'No exams added yet.',needsCourse:true,sort:(a,b)=>a.date.localeCompare(b.date),
  fields:[F('name','Exam name'),F('courseId','Course','course'),F('date','Exam date','date')],
  row:r=>[r.name,`${cname(r.courseId)} · ${fmt(r.date)}`,days(r.date)<0?['ok','Past']:due(r.date)]},
 courses:{title:'Courses',one:'Course',sub:'All your courses in one place.',empty:'No courses added yet.',sort:(a,b)=>a.name.localeCompare(b.name),
  fields:[F('name','Course name'),F('code','Course code'),F('teacher','Lecturer','text',{opt:true}),F('description','Description','textarea',{opt:true})],
  row:r=>[r.name,[r.teacher,r.description].filter(Boolean).join(' · '),['',r.code]]},
 plans:{title:'Study plan',one:'Study session',sub:'Plan when and how long you will study.',empty:'No study plans created yet.',needsCourse:true,sort:(a,b)=>a.date.localeCompare(b.date),
  fields:[F('courseId','Course','course'),F('date','Study date','date'),F('minutes','Duration (minutes)','number',{def:60})],
  row:r=>[cname(r.courseId),fmt(r.date),['',r.minutes+' min']]}
};
const NAV=[['home','Home'],['assignments','Assignments'],['exams','Exams'],['courses','Courses'],['plans','Study plan'],['profile','Profile']];
let view='home',editing=null,confirming=null;
function go(v){view=v;editing=confirming=null;render();window.scrollTo(0,0)}
function render(){
 const u=user();$('auth').hidden=!!u;$('app').hidden=!u;if(!u)return;
 $('nav').innerHTML='<div class="brand">EduFlow</div>'+NAV.map(([k,t])=>`<button data-go="${k}" ${k===view?'aria-current="page"':''}>${t}</button>`).join('')+'<button class="out" data-act="logout">Log out</button>';
 $('main').innerHTML=view==='home'?home(u):view==='profile'?profile(u):list(u,view);
}
const head=(t,s)=>`<h1>${t}</h1><p class="sub">${s}</p>`;
const itemRow=(main,sub,t,btns='')=>`<div class="row"><div class="info"><strong>${esc(main)}</strong><span class="muted">${esc(sub)}</span></div>${t[1]?`<span class="tag ${t[0]}">${esc(t[1])}</span>`:''}${btns}</div>`;
function home(u){
 const open=u.assignments.filter(a=>a.status!=='Done'),ex=u.exams.filter(x=>days(x.date)>=0),pl=u.plans.filter(p=>days(p.date)>=0);
 const soon=[...open.map(a=>({t:a.title,s:'Assignment · '+cname(a.courseId),d:a.dueDate})),...ex.map(x=>({t:x.name,s:'Exam · '+cname(x.courseId),d:x.date}))].filter(i=>days(i.d)<=3).sort((a,b)=>a.d.localeCompare(b.d));
 const next=[...pl].sort(E.plans.sort).slice(0,4);
 return head('Hello, '+esc(u.first),new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}))+
 `<div class="stats">${[[u.courses.length,'courses','courses'],[open.length,'open assignments','assignments'],[ex.length,'upcoming exams','exams'],[pl.reduce((s,p)=>s+ +p.minutes,0),'planned study minutes','plans']].map(([n,l,k])=>`<div class="card" data-go="${k}" style="cursor:pointer"><b>${n}</b>${l}</div>`).join('')}</div>
 <div class="two"><section class="card"><h2>Due in the next 3 days</h2>${soon.map(i=>itemRow(i.t,i.s+' · '+fmt(i.d),due(i.d))).join('')||'<p class="muted">Nothing is due soon.</p>'}</section>
 <section class="card"><h2>Next study sessions</h2>${next.map(p=>itemRow(cname(p.courseId),fmt(p.date),['',p.minutes+' min'])).join('')||'<p class="muted">No study plans created yet.</p>'}</section></div>`;
}
function input(f,val,u){
 const v=val??f.def??'',id='f_'+f.k;let c;
 if(f.type==='textarea')c=`<textarea id="${id}">${esc(v)}</textarea>`;
 else if(f.type==='select')c=`<select id="${id}">${f.list.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select>`;
 else if(f.type==='course')c=`<select id="${id}"><option value="">Choose a course</option>${u.courses.map(o=>`<option value="${o.id}" ${String(o.id)===String(v)?'selected':''}>${esc(o.name)} (${esc(o.code)})</option>`).join('')}</select>`;
 else c=`<input id="${id}" type="${f.type}" value="${esc(v)}" ${f.type==='number'?'min="1" max="1440" step="1"':''}>`;
 return `<label>${f.label}${f.opt?' (optional)':''}${c}</label>`;
}
function list(u,k){
 const d=E[k],rec=u[k].find(r=>r.id===editing);
 const form=d.needsCourse&&!u.courses.length?`<div class="card"><h2>Add a course first</h2><p class="muted" style="margin-bottom:14px">You need a course before you can add this.</p><button data-go="courses">Add a course</button></div>`:
 `<form class="card" id="itemForm" novalidate><h2>${rec?'Edit':'Add'} ${d.one.toLowerCase()}</h2>${d.fields.map(f=>input(f,rec?.[f.k],u)).join('')}<div class="err" id="fErr" role="alert"></div><div class="btns"><button>${rec?'Save changes':'Add '+d.one.toLowerCase()}</button>${rec?'<button type="button" class="ghost" data-act="cancel">Cancel</button>':''}</div></form>`;
 const rows=[...u[k]].sort(d.sort).map(r=>{const [a,b,t]=d.row(r);
  const btns=confirming===r.id?`<div class="btns"><span class="muted">${k==='courses'?'Delete this course and its items?':'Delete?'}</span><button class="small danger" data-act="del" data-id="${r.id}">Yes, delete</button><button class="small ghost" data-act="nodel">No</button></div>`
  :`<div class="btns"><button class="small ghost" data-act="edit" data-id="${r.id}">Edit</button><button class="small ghost" data-act="ask" data-id="${r.id}">Delete</button></div>`;
  return itemRow(a,b,t,btns)}).join('');
 return head(d.title,d.sub)+`<div class="split">${form}<section class="card"><h2>${d.title} (${u[k].length})</h2>${rows||`<p class="muted">${d.empty}</p>`}</section></div>`;
}
function profile(u){return head('Profile','View and update your information.')+
 `<form class="card" id="profileForm" novalidate style="max-width:460px"><label>First name<input id="pFirst" value="${esc(u.first)}"></label><label>Last name<input id="pLast" value="${esc(u.last)}"></label><label>Email (cannot be changed)<input value="${esc(u.email)}" readonly style="background:var(--bg)"></label><div class="err" id="fErr" role="alert"></div><button>Save changes</button></form>`}

document.addEventListener('click',async e=>{
 const g=e.target.closest('[data-go]');if(g)return go(g.dataset.go);
 const b=e.target.closest('[data-act]');if(!b)return;const {act}=b.dataset,id=Number(b.dataset.id);
 if(act==='logout'){await api('POST','/auth/logout').catch(()=>{});me=null;authTab(false);return render()}
 if(act==='edit'){editing=id;confirming=null;render();$('itemForm')?.scrollIntoView({block:'nearest'});return}
 if(act==='cancel')editing=null;
 if(act==='ask')confirming=id;
 if(act==='nodel')confirming=null;
 if(act==='del'){
  try{await api('DELETE','/'+view+'/'+id);await load()}catch(x){return toast(x.message)}
  if(editing===id)editing=null;confirming=null;toast('Deleted.')}
 render()});
document.addEventListener('submit',async e=>{
 const f=e.target;if(f.id!=='itemForm'&&f.id!=='profileForm')return;e.preventDefault();
 if(f.id==='profileForm'){
  const firstName=$('pFirst').value.trim(),lastName=$('pLast').value.trim();
  if(!firstName||!lastName)return $('fErr').textContent='First name and last name are required.';
  try{await api('PUT','/me',{firstName,lastName});await load()}catch(x){return $('fErr').textContent=x.message}
  render();return toast('Profile updated.')}
 const d=E[view],rec={};
 for(const x of d.fields){const v=$('f_'+x.k).value.trim();if(!v&&!x.opt)return $('fErr').textContent=x.label+' is required.';rec[x.k]=x.type==='number'||x.type==='course'?Number(v):v}
 if(view==='plans'&&!(rec.minutes>0&&rec.minutes<=1440&&Number.isInteger(rec.minutes)))return $('fErr').textContent='Duration must be between 1 and 1440 minutes.';
 const old=editing;
 try{await api(old?'PUT':'POST','/'+view+(old?'/'+old:''),rec);await load()}catch(x){return $('fErr').textContent=x.message}
 editing=null;render();toast(d.one+(old?' updated.':' saved.'))});

load().catch(()=>{me=null}).finally(render);
