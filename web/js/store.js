// Where changes go. The demo keeps them in memory; the live version sends them to Supabase.
// Access is decided by the database (supabase/migrations), never here.
const newId=()=>'x'+Math.random().toString(36).slice(2,9);
const put=(list,x)=>{const i=list.findIndex(y=>y.id===x.id);if(i<0)list.push({...x,id:newId()});else list[i]={...list[i],...x}};
const demoContent=()=>OKContent.saveDemo({events:dates,news:newsList,texts});
const Store={roles:Object.keys(ROLES),
 async load(){if(this.ready)return;this.ready=true;const c=await OKContent.load();dates=c.events.map(x=>({...x}));newsList=c.news.map(x=>({...x}));texts={...c.texts};
  const course=dates.find(d=>d.kind==='course');if(course)signups=[['Petra L.','petra@example.org',false],['Vanja D.','vanja@example.org',false,'I can only come on Tuesdays'],['Ema R.','ema@example.org',true]].map((s,i)=>({id:'s'+i,event_id:course.id,full_name:s[0],email:s[1],under_15:s[2],guardian_email:s[2]?'parent@example.org':null,note:s[3]||'',status:'new'}));
  roleReqs=[['Lena K','debater','waiting'],['Bogdan T.','trainer','waiting'],['Trainer Sofija','trainer','approved'],['Tab lead Marko','tab','approved'],['Coordinator Jana','core','approved']].map((r,i)=>({id:'r'+i,name:r[0],role:r[1],status:r[2]}));removals=[{id:'m1',name:'Filip J.',on:'2026-12-20'}];trainers=ME.trainer.map(g=>({group:g,name:'Trainer Sofija'}))},
 logout(){gate()},
 done(t){edit=null;if(t)toast(t);draw()},
 saveTask(t){put(tasks,t);if(view==='projects')draw()},
 saveDate(e){put(dates,e.id?e:{...e,sample:true});demoContent();this.done('Saved')},// A photo can fill up the browser's storage. Then nothing is saved and the form stays open.
 saveNews(n){const old=newsList.map(x=>({...x}));put(newsList,n);if(!demoContent()){newsList=old;return toast('This browser has no room for more photos. Remove one from another article first.',1)}this.done('Saved')},
 saveText(k,t){if(t)texts[k]=t;else delete texts[k];demoContent();this.done('Saved')},
 del(k,id){if(k==='date'){dates=dates.filter(x=>x.id!==id);signups=signups.filter(s=>s.event_id!==id);demoContent()}if(k==='news'){newsList=newsList.filter(x=>x.id!==id);demoContent()}if(k==='task')tasks=tasks.filter(x=>String(x.id)!==id);if(k==='area')BUDGET=BUDGET.filter(b=>b.area!==id);if(k==='spend')BUDGET.forEach(b=>{b.items=b.items.filter(i=>i.id!==id);sumArea(b)});this.done('Deleted')},
 signup(id,status,ok,group){const s=byId(signups,id);if(status==='accepted'&&s.under_15&&!ok&&!s.guardian_confirmed_at)return toast('A parent or guardian has to agree first',1);if(ok)s.guardian_confirmed_at='now';if(status==='accepted'&&group)people.push({id:newId(),name:s.full_name,group,stage:0,weeks:Array(10).fill(false)});s.status=status;this.done()},
 decide(id,yes){const r=byId(roleReqs,id);if(!yes&&r.role==='core'&&roleReqs.filter(x=>x.role==='core'&&x.status==='approved').length===1&&r.status==='approved')return toast('At least one core login has to remain',1);r.status=yes?'approved':'declined';this.done(yes?'Approved':'Declined')},
 remove(id){const n=byId(removals,id).name,to='Former member '+(1+speeches().filter(x=>x.name.startsWith('Former')).length);rows.forEach(r=>[1,2].forEach(i=>{if(r['speaker'+i]===n)r['speaker'+i]=to}));people=people.filter(p=>p.name!==n);removals=removals.filter(r=>r.id!==id);this.done('Removed')},
 consent(k,v){consent[k]=v;toast('Saved')},leave(){myRemoval=true;removals.push({id:newId(),name:ROLES[role][3],on:new Date().toISOString().slice(0,10)});draw()},
 myData(){const n=ROLES[role][3];return{name:n,role:ROLES[role][0],agreed:consent,speeches:speeches().filter(s=>s.name===n).map(s=>({tournament:s.r.event,round:s.r.round,motion:s.r.motion,score:s.score}))}},
 saveArea(area,plan,isNew){if(isNew&&BUDGET.some(b=>b.area===area))return toast('That area already exists',1);const b=BUDGET.find(b=>b.area===area);if(b)b.plan=plan;else BUDGET.push({area,plan,items:[],spent:0});this.done('Saved')},
 spend(area,label,amount){const b=BUDGET.find(b=>b.area===area);b.items.push({id:newId(),label,amount});sumArea(b);this.done('Saved')},
 addGroup(g){if(GROUPS.includes(g))return toast('That group already exists',1);GROUPS.push(g);this.done('Saved')},setTrainer(u,g){trainers=trainers.filter(t=>t.group!==g).concat({group:g,name:byId(roleReqs,u).name});this.done('Saved')},
 attend(p,w){p.weeks[w-1]=!p.weeks[w-1];draw()},stage(p,s){p.stage=s;this.done('Saved')},
 saveAlum(){draw()},answer(r,a){r.a=a;draw()},askAlum(p){p.asked=true;draw()},askRole(){},
 importTab(rs,map,names){const f=n=>map[n]||n.trim();rows=rows.filter(r=>!names.includes(r.event)).concat(rs.map(r=>({...r,speaker1:f(r.speaker1),speaker2:f(r.speaker2)})));Object.entries(map).forEach(([k,v])=>{if(v&&v!==k)aliases[k.toLowerCase().trim()]=v});return true}};

if(LIVE){
 rows=[];people=[];tasks=[];BUDGET=[];PEOPLE=[];GROUPS=[];reqs=[];ME.member=null;ME.debater=ME.alum='';ME.trainer=[];CLUBS.length=0;$('#note').hidden=true;
 let sb,user,mine=[],courseId={},areaId={};
 const ok=async q=>{const{data,error}=await q;if(error)throw error;return data};
 const run=async(f,msg)=>{try{await f();edit=null;await Store.load(role);if(msg)toast(msg);draw();return true}catch(e){toast(e.message||'That didn’t work. Try again.',1);return false}};
 const pages=async(t,order)=>{let out=[],n=0;for(;;){const d=await ok(sb.from(t).select('*').order(order).range(n,n+999));out=out.concat(d);if(d.length<1000)return out;n+=1000}};
 const box=h=>{$('#app').hidden=true;const g=$('#gate');g.hidden=false;g.innerHTML=`<div class="login"><div class="row" style="justify-content:space-between"><a href="site.html">Back to the website</a><button class="langb" data-lang>Srpski</button></div>${h}</div>`;translate(document.body)};
 const want=v=>{try{if(v)localStorage.setItem('ok-role',v);return localStorage.getItem('ok-role')||'member'}catch(e){return'member'}};
 Object.assign(Store,{roles:[],
  async start(){await new Promise((y,n)=>{const s=document.createElement('script');s.src='js/vendor/supabase.js';s.onload=y;s.onerror=n;document.head.append(s)});sb=supabase.createClient(OK_CONFIG.url,OK_CONFIG.key);
   const{data}=await sb.auth.getSession();user=data.session?.user||null;sb.auth.onAuthStateChange((e,s)=>{const u=s?.user||null;if(u?.id!==user?.id){user=u;setTimeout(()=>this.route())}});await this.route()},
  async route(){if(!user)return this.gate();try{mine=await ok(sb.from('user_roles').select('*').eq('user_id',user.id))}catch(e){return box('<h1>Something went wrong</h1><p>Reload the page and try again.</p>')}
   this.roles=Object.keys(ROLES).filter(r=>mine.some(m=>m.role===r&&m.status==='approved'));if(this.roles.length)return enter(this.roles.includes(want())?want():this.roles[0]);
   if(mine.some(m=>m.status==='waiting'))return box('<h1>Waiting for approval</h1><p>The core team has your request. Come back here once they’ve approved it.</p><button class="btn" id="out">Log out</button>'),$('#out').onclick=()=>this.logout();
   box(`<h1>One more thing</h1><p>The core team checks every login before it opens.</p><form class="form" data-submit="name"><label class="wide">Full name<input name="name" id="f-name" required minlength="2" maxlength="120" autocomplete="name"></label><label class="wide">Role<select name="role" id="f-role">${Object.entries(ROLES).map(([k,x])=>`<option value="${k}"${k===want()?' selected':''}>${x[0]}</option>`).join('')}</select></label><button class="btn main">Send request</button></form>`)},
  gate(r){if(r){want(r);box(`<button class="lk" id="again">Change role</button><h1>${ROLES[r][0]}</h1><p>Enter your email and we’ll send you a link. There’s no password to remember.</p><form class="form" data-submit="email"><label class="wide">Email<input name="email" id="f-email" type="email" required autocomplete="email" maxlength="200"></label><button class="btn main">Send me a link</button></form>`);$('#again').onclick=()=>this.gate();return}
   const g=$('#gate');$('#app').hidden=true;g.hidden=false;g.innerHTML=`<div><div class="row" style="justify-content:space-between"><a href="site.html">Back to the website</a><button class="langb" data-lang>Srpski</button></div><h1 style="margin-top:14px">Who’s logging in?</h1><p class="lead">Pick the one that fits today. One account can hold several roles, and you can switch once you’re in.</p></div><div class="roles">${Object.entries(ROLES).map(([k,x])=>`<button data-r="${k}"><b>${x[0]}</b><span>${x[1]}</span><span class="small">${x[2]}</span></button>`).join('')}</div>`;$$('[data-r]',g).forEach(b=>b.onclick=()=>this.gate(b.dataset.r));translate(document.body)},
  async sendLink(email){const{error}=await sb.auth.signInWithOtp({email,options:{emailRedirectTo:location.href.split('#')[0]}});if(error)return toast('The link couldn’t be sent. Try again in a few minutes.',1);box('<h1>Check your email</h1><p>Open the link in this browser. If it isn’t there in a few minutes, look in spam.</p>')},
  async askRole(r,name){try{await ok(sb.rpc('request_role',{p_role:r,p_name:name||ROLES[role][3]}));want(r);if(name)await this.route();else toast('Request sent')}catch(e){toast(e.message,1)}},
  async logout(){await sb.auth.signOut();user=null;mine=[];this.roles=[];rows=[];people=[];tasks=[];BUDGET=[];PEOPLE=[];signups=[];roleReqs=[];removals=[];reqs=[];myDump='';this.gate()},
  async load(r){want(r);const is=(...x)=>x.includes(r);
   const[prof,person,tabs,cp,cs,con,rem]=await Promise.all([ok(sb.from('profiles').select('*').eq('user_id',user.id)),ok(sb.from('persons').select('*').eq('user_id',user.id)),pages('tab_rows','id'),pages('course_people','id'),ok(sb.from('courses').select('*').order('name')),ok(sb.from('consents').select('*').eq('user_id',user.id).order('id')),ok(sb.from('removal_requests').select('*'))]);
   const nm=prof[0]?.full_name||user.email,pn=person[0]?.display_name||'';Object.values(ROLES).forEach(x=>x[3]=nm);ME.debater=ME.alum=pn;
   rows=tabs.map(t=>({...t,score1:+t.score1,score2:+t.score2,judge:t.judge||'Not recorded'}));
   people=cp.map(p=>({...p,weeks:[...Array(10)].map((_,i)=>p.weeks.includes(i+1))}));courseId=Object.fromEntries(cs.map(c=>[c.name,c.id]));GROUPS=cs.map(c=>c.name);ME.trainer=is('trainer')?GROUPS:[];ME.member=people.find(p=>p.id===person[0]?.id)||null;
   consent={records:false,photos:false,newsletter:false};con.forEach(c=>consent[c.kind]=c.given);myRemoval=rem.some(x=>x.user_id===user.id&&x.status==='waiting');
   if(is('trainer','tab','core'))tasks=(await ok(sb.from('tasks').select('*'))).map(t=>({...t,due:t.due||''}));
   if(is('tab'))aliases=Object.fromEntries((await ok(sb.from('person_aliases').select('norm,persons(display_name)'))).map(a=>[a.norm,a.persons?.display_name]).filter(a=>a[1]));
   if(is('member','debater','alum','core'))PEOPLE=(await ok(sb.rpc('alumni_directory')));
   if(is('alum')){const a=(await ok(sb.from('alumni_profiles').select('*').eq('user_id',user.id)))[0]||{};me={visible:!!a.visible,city:!!a.show_city,field:!!a.show_field,email:!!a.show_email,offers:a.offers||[],cityText:a.city||'',fieldText:a.field||'',year:a.debated_from||null};reqs=(await ok(sb.rpc('my_alumni_requests'))).map(q=>({id:q.id,t:q.from_name+(q.message?': '+q.message:''),email:q.from_email,a:{waiting:'',approved:'Accepted',declined:'Declined'}[q.status]}))}
   if(is('core')){texts=Object.fromEntries((await ok(sb.from('page_texts').select('*'))).map(t=>[t.key,{en:t.en,sr:t.sr}]));const[ev,nw,su,ro,pr,ba,bi,ct]=await Promise.all([ok(sb.from('events').select('*')),ok(sb.from('news').select('*')),ok(sb.from('signups').select('*').order('created_at')),ok(sb.from('user_roles').select('*').order('requested_at')),ok(sb.from('profiles').select('*')),ok(sb.from('budget_areas').select('*').order('name')),ok(sb.from('budget_items').select('*').order('spent_on')),ok(sb.from('course_trainers').select('*'))]);
    dates=ev;newsList=nw;signups=su;const who=Object.fromEntries(pr.map(p=>[p.user_id,p.full_name]));roleReqs=ro.map(x=>({id:x.id,user:x.user_id,name:x.requested_name||who[x.user_id]||'Core',role:x.role,status:x.status}));removals=rem.filter(x=>x.status==='waiting').map(x=>({id:x.id,name:who[x.user_id]||'',on:x.requested_at.slice(0,10)}));
    areaId=Object.fromEntries(ba.map(b=>[b.name,b.id]));BUDGET=ba.map(b=>{const o={area:b.name,plan:+b.planned,items:bi.filter(i=>i.area_id===b.id).map(i=>({id:i.id,label:i.label,amount:+i.amount}))};sumArea(o);return o});trainers=ct.map(t=>({group:cs.find(c=>c.id===t.course_id)?.name,name:who[t.user_id]||''}))}},
  saveTask(t){const d={title:t.title,area:t.area,col:t.col,owner:t.owner||'',due:t.due||null};return run(()=>ok(t.id?sb.from('tasks').update(d).eq('id',t.id):sb.from('tasks').insert(d)))},
  saveDate(e){const d={};['kind','title_en','title_sr','info_en','info_sr','place','link','starts_on','ends_on','capacity','signup_open','published','time_of_day','repeat','repeat_until','skip'].forEach(k=>d[k]=e[k]??(['ends_on','capacity','repeat_until'].includes(k)?null:k==='skip'?[]:''));return run(()=>ok(e.id?sb.from('events').update(d).eq('id',e.id):sb.from('events').insert(d)),'Saved')},
  saveNews(n){const d={};['title_en','title_sr','body_en','body_sr','published_on','published','image','image_alt_en','image_alt_sr'].forEach(k=>d[k]=n[k]??'');return run(()=>ok(n.id?sb.from('news').update(d).eq('id',n.id):sb.from('news').insert(d)),'Saved')},
  saveText(k,t){return run(()=>ok(t?sb.from('page_texts').upsert({key:k,...t,updated_at:new Date().toISOString()}):sb.from('page_texts').delete().eq('key',k)),'Saved')},
  del(k,id){const t={date:'events',news:'news',task:'tasks',spend:'budget_items',area:'budget_areas'}[k];return run(()=>ok(sb.from(t).delete().eq('id',k==='area'?areaId[id]:id)),'Deleted')},
  signup(id,s,g,c){return run(()=>ok(sb.rpc('decide_signup',{p_id:id,p_status:s,p_guardian_ok:!!g,p_course:c?courseId[c]:null})))},
  decide(id,y,p){return run(()=>ok(sb.rpc('decide_role',{p_id:id,p_approve:y,p_person:p||null})),y?'Approved':'Declined')},
  remove(id){return run(()=>ok(sb.rpc('process_removal',{p_id:id})),'Removed')},
  consent(k,v){return run(()=>ok(sb.from('consents').insert({user_id:user.id,kind:k,given:v})),'Saved')},
  leave(){return run(()=>ok(sb.from('removal_requests').insert({user_id:user.id})))},
  myData(){return ok(sb.rpc('my_data')).catch(e=>({error:e.message}))},
  saveArea(a,p,n){return run(()=>ok(n?sb.from('budget_areas').insert({name:a,planned:p}):sb.from('budget_areas').update({planned:p}).eq('id',areaId[a])),'Saved')},
  spend(a,l,m){return run(()=>ok(sb.from('budget_items').insert({area_id:areaId[a],label:l,amount:m})),'Saved')},
  addGroup(g){return run(()=>ok(sb.from('courses').insert({name:g})),'Saved')},
  setTrainer(u,g){return run(async()=>{await ok(sb.from('course_trainers').delete().eq('course_id',courseId[g]));await ok(sb.from('course_trainers').insert({course_id:courseId[g],user_id:u}))},'Saved')},
  attend(p,w){const k={course_id:p.course_id,person_id:p.id,week:w};return run(()=>ok(p.weeks[w-1]?sb.from('attendance').delete().match(k):sb.from('attendance').insert(k)))},
  stage(p,s){return run(()=>ok(sb.rpc('set_stage',{p_course:p.course_id,p_person:p.id,p_stage:s})),'Saved')},
  saveAlum(){return run(()=>ok(sb.from('alumni_profiles').upsert({user_id:user.id,visible:me.visible,city:me.cityText,field:me.fieldText,debated_from:me.year||null,show_city:me.city,show_field:me.field,show_email:me.email,offers:me.offers})))},
  answer(q,a){return run(()=>ok(sb.rpc('answer_request',{p_id:q.id,p_accept:a==='Accepted'})))},askAlum(p){return run(()=>ok(sb.rpc('ask_alum',{p_to:p.id,p_message:''})),'Asked')},
  async importTab(rs,map,names){return run(async()=>{for(const n of names){const part=rs.filter(r=>r.event===n),who={};speeches(part).forEach(x=>who[x.name]=map[x.name]);await ok(sb.rpc('import_tab',{p:{event:n,rows:part,people:who}}));Object.keys(who).forEach(k=>{if(!map[k])map[k]=k.trim()})}})}});
 Store.start().catch(()=>box('<h1>Something went wrong</h1><p>Reload the page and try again.</p>'));
}else {const r=new URLSearchParams(location.search).get('role');gate(ROLES[r]?r:undefined)}
