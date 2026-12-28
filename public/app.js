import {parseVoiceNote} from './voice.js';
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const localKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const localValue = date => `${localKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
const dayStart = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const formatTime = iso => new Intl.DateTimeFormat('es-PE', {hour:'2-digit', minute:'2-digit'}).format(new Date(iso));
const formatDate = date => new Intl.DateTimeFormat('es-PE', {weekday:'long', day:'numeric', month:'long', year:'numeric'}).format(date);
const monthName = date => new Intl.DateTimeFormat('es-PE', {month:'long', year:'numeric'}).format(date);
let token = localStorage.getItem('agenda_token');
let user = null, events = [], selected = dayStart(new Date()), month = new Date(selected.getFullYear(), selected.getMonth(), 1), editing = null, registering = false;
let messageTimer, endEdited = false;
function notice(message) { $('message').textContent = message; clearTimeout(messageTimer); messageTimer = setTimeout(() => $('message').textContent = '', 8500); }
async function api(path, method='GET', data) {
  let response;
  try { response = await fetch('/api' + path, {method, headers:{...(token ? {Authorization:`Bearer ${token}`} : {}), ...(data ? {'Content-Type':'application/json'} : {})}, body:data ? JSON.stringify(data) : undefined}); }
  catch { throw new Error('No hay conexión. Comprueba Internet y vuelve a intentarlo.'); }
  const result = await response.json();
  if (!response.ok) { const error = new Error(result.error || 'No se pudo completar la operación.'); error.status = response.status; error.details = result; throw error; }
  return result;
}
function showAuth() { $('auth').hidden = false; $('app').hidden = true; $('editor').hidden = true; $('logout').hidden = true; $('accountName').hidden = true; }
function showApp(profile) { user = profile; $('auth').hidden = true; $('editor').hidden = true; $('app').hidden = false; $('logout').hidden = false; $('accountName').hidden = false; $('accountName').textContent = profile.name; $('greeting').textContent = `Hola, ${profile.name.split(' ')[0]} ✦`; $('todayLabel').textContent = formatDate(new Date()); }
function changeTab(value) { registering = value; $('nameWrap').hidden = !value; $('name').required = value; $('password').autocomplete = value ? 'new-password' : 'current-password'; $('passwordHint').hidden = !value; $('authHeading').textContent = value ? 'Crea tu espacio' : 'Qué bueno verte'; $('authDescription').textContent = value ? 'Guarda tus actividades en una agenda solo tuya.' : 'Ingresa para continuar con tus actividades.'; $('authSubmit').firstChild.textContent = value ? 'Crear mi cuenta ' : 'Ingresar '; $('loginTab').classList.toggle('active', !value); $('registerTab').classList.toggle('active', value); }
$('loginTab').onclick = () => changeTab(false);
$('registerTab').onclick = () => changeTab(true);
$('authForm').onsubmit = async event => { event.preventDefault(); const button=$('authSubmit'); button.disabled=true; try { const result=await api(registering?'/register':'/login','POST',{name:$('name').value,email:$('email').value,password:$('password').value}); token=result.token;localStorage.setItem('agenda_token',token);$('password').value='';showApp(result.user);await refresh(); } catch(error) { notice(error.status===503?'Todavía no se pueden crear cuentas: falta activar la base de datos de la agenda.':error.message); } finally {button.disabled=false;} };
$('logout').onclick = async () => {try{await api('/logout','POST');}catch{}token=null;user=null;localStorage.removeItem('agenda_token');showAuth();};
function gridStart() { const first = new Date(month.getFullYear(),month.getMonth(),1); first.setDate(first.getDate() - (first.getDay()+6)%7); return first; }
async function refresh() { const start=gridStart(), end=new Date(start);end.setDate(end.getDate()+42);const result=await api(`/events?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`);events=result.events;render(); }
function eventsOn(date) {const key=localKey(date);return events.filter(item => localKey(new Date(item.starts_at))===key && item.status!=='cancelled');}
function render() {
  $('monthLabel').textContent = monthName(month); $('calendarGrid').replaceChildren(); const start=gridStart(),today=localKey(new Date()),selectedKey=localKey(selected);
  for(let index=0;index<42;index++) {const date=new Date(start);date.setDate(start.getDate()+index);const key=localKey(date),active=eventsOn(date);const button=document.createElement('button');button.type='button';button.className='day-cell'+(date.getMonth()!==month.getMonth()?' outside':'')+(key===today?' is-today':'')+(key===selectedKey?' is-selected':'');button.setAttribute('role','gridcell');button.setAttribute('aria-label',`${formatDate(date)}${active.length?', '+active.length+' actividades':''}`);button.setAttribute('aria-selected',String(key===selectedKey));const number=document.createElement('span');number.textContent=date.getDate();const dots=document.createElement('span');dots.className='dots';if(active.length)for(let n=0;n<Math.min(active.length,3);n++)dots.append(document.createElement('i'));button.append(number,dots);button.onclick=()=>selectDate(date);$('calendarGrid').append(button);}
  $('selectedDateLabel').textContent=formatDate(selected);renderEvents();renderOverview();
}
function renderOverview(){const thisMonth=events.filter(item=>{const date=new Date(item.starts_at);return date.getMonth()===month.getMonth()&&date.getFullYear()===month.getFullYear()&&item.status!=='cancelled';});$('summaryCount').textContent=thisMonth.length;$('summaryCaption').textContent=`actividad${thisMonth.length===1?'':'es'} en ${new Intl.DateTimeFormat('es-PE',{month:'long'}).format(month)}`;const next=events.filter(item=>item.status==='pending'&&new Date(item.starts_at)>=new Date()).sort((a,b)=>a.starts_at.localeCompare(b.starts_at))[0];$('nextEvent').textContent=next?.title||'Todo en calma';$('nextWhen').textContent=next?`${formatDate(new Date(next.starts_at))} · ${formatTime(next.starts_at)}`:'Sin reuniones próximas en este mes';}
function action(text,callback){const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=callback;return button;}
function renderEvents(){const container=$('events');container.replaceChildren();const dayEvents=eventsOn(selected).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));if(!dayEvents.length){const empty=document.createElement('div');empty.className='empty-state';const icon=document.createElement('span');icon.className='empty-icon';icon.textContent='✧';const heading=document.createElement('strong');heading.textContent='Este día está libre';const p=document.createElement('p');p.textContent='Puedes agregar una actividad cuando quieras.';empty.append(icon,heading,p);container.append(empty);return;}for(const item of dayEvents){const card=document.createElement('article');card.className='event-card '+item.status;const time=document.createElement('span');time.className='event-time';time.textContent=`${formatTime(item.starts_at)} – ${formatTime(item.ends_at)}${item.status==='done'?' · Realizada':''}`;const title=document.createElement('h3');title.textContent=item.title;const info=document.createElement('p');info.textContent=[item.location,item.notes].filter(Boolean).join(' · ');const buttons=document.createElement('div');buttons.className='event-actions';buttons.append(action('Editar',()=>openEditor(item)));if(item.status==='pending'){buttons.append(action('Realizada',()=>updateStatus(item,'done')),action('Cancelar',()=>updateStatus(item,'cancelled')));}if(item.meet_url){const link=document.createElement('a');link.href=item.meet_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Entrar a reunión ↗';buttons.append(link);}card.append(time,title,info,buttons);container.append(card);}}
function selectDate(date){selected=dayStart(date);if(month.getMonth()!==date.getMonth()||month.getFullYear()!==date.getFullYear()){month=new Date(date.getFullYear(),date.getMonth(),1);refresh().catch(error=>notice(error.message));}else render();$('freeDate').value=localKey(selected);}
function moveMonth(delta){month=new Date(month.getFullYear(),month.getMonth()+delta,1);selected=new Date(month);$('freeDate').value=localKey(selected);refresh().catch(error=>notice(error.message));}
$('prevMonth').onclick=()=>moveMonth(-1);$('nextMonth').onclick=()=>moveMonth(1);$('jumpToday').onclick=()=>{selectDate(new Date());$('calendarSection').scrollIntoView({behavior:'smooth'});};$('jump2027').onclick=()=>{selectDate(new Date(2027,0,1));$('calendarSection').scrollIntoView({behavior:'smooth'});};
$('navToday').onclick=()=>{$('jumpToday').click();};$('navCalendar').onclick=()=>$('calendarSection').scrollIntoView({behavior:'smooth'});$('navFree').onclick=()=>$('availabilitySection').scrollIntoView({behavior:'smooth'});
function openEditor(item=null){editing=item;$('editorTitle').textContent=item?'Editar actividad':'Nueva actividad';$('title').value=item?.title||'';const suggested=new Date(selected);suggested.setHours(9,0,0,0);$('start').value=item?localValue(new Date(item.starts_at)):localValue(suggested);suggested.setHours(10);$('end').value=item?localValue(new Date(item.ends_at)):localValue(suggested);$('location').value=item?.location||'';$('meet').value=item?.meet_url||'';$('notes').value=item?.notes||'';$('dictation').value='';$('dictationFeedback').hidden=true;$('useDictationTitle').hidden=true;$('timeError').hidden=true;endEdited=Boolean(item);$('app').hidden=true;$('editor').hidden=false;window.scrollTo({top:0,behavior:'smooth'});}
function closeEditor(){$('editor').hidden=true;$('app').hidden=false;editing=null;window.scrollTo({top:0,behavior:'smooth'});}
$('newBtn').onclick=()=>openEditor();$('navNew').onclick=()=>openEditor();$('addSelected').onclick=()=>openEditor();$('cancelEdit').onclick=closeEditor;$('backBtn').onclick=closeEditor;
async function updateStatus(item,status){if(status==='cancelled'&&!confirm('¿Cancelar esta actividad?'))return;try{await api(`/events/${item.id}`,'PUT',{...item,status});await refresh();notice(status==='done'?'Actividad marcada como realizada.':'Actividad cancelada.');}catch(error){notice(error.message);}}
$('eventForm').onsubmit=async event=>{event.preventDefault();if(!validateTime(true))return;const start=new Date($('start').value),end=new Date($('end').value);const data={title:$('title').value,starts_at:start.toISOString(),ends_at:end.toISOString(),location:$('location').value,meet_url:$('meet').value,notes:$('notes').value,...(editing?{status:editing.status}:{})};const button=$('saveEvent');button.disabled=true;try{await api(editing?`/events/${editing.id}`:'/events',editing?'PUT':'POST',data);selected=dayStart(start);month=new Date(start.getFullYear(),start.getMonth(),1);$('freeDate').value=localKey(selected);closeEditor();await refresh();notice('Actividad guardada.');}catch(error){notice(error.details?.conflicts?`${error.message} Coincide con: ${error.details.conflicts.map(item=>`${item.title} (${formatTime(item.starts_at)})`).join(', ')}.`:error.message);}finally{button.disabled=false;}};
$('freeDate').value=localKey(selected);
$('freeBtn').onclick=async()=>{const value=$('freeDate').value;if(!value)return notice('Elige un día.');const from=new Date(`${value}T08:00`),to=new Date(`${value}T20:00`),container=$('freeSlots');try{const result=await api(`/availability?from=${encodeURIComponent(from.toISOString())}&to=${encodeURIComponent(to.toISOString())}`);container.replaceChildren();if(!result.slots.length){const p=document.createElement('p');p.textContent='No hay espacios libres en ese horario.';container.append(p);}else result.slots.forEach(slot=>{const badge=document.createElement('span');badge.textContent=`${formatTime(slot.starts_at)} – ${formatTime(slot.ends_at)}`;container.append(badge);});}catch(error){notice(error.message);}};
function validateTime(focus=false){
  const start=new Date($('start').value),end=new Date($('end').value),duration=end-start;
  const error=!Number.isFinite(duration)?'Completa la fecha y hora de inicio y fin.':duration<=0?'La hora de fin debe ser posterior al inicio.':duration>86400000?'La actividad no puede durar más de 24 horas. Corrige la hora de fin.':'';
  $('timeError').textContent=error;$('timeError').hidden=!error;$('end').setAttribute('aria-invalid',String(Boolean(error)));
  if(error&&focus)$('end').focus();return !error;
}
$('start').addEventListener('change',()=>{
  const start=new Date($('start').value);
  if(Number.isFinite(start.getTime())&&!endEdited)$('end').value=localValue(new Date(start.getTime()+3600000));
  validateTime();
});
$('end').addEventListener('change',()=>{endEdited=true;validateTime();});
$('dictation').addEventListener('change',()=>{
  const text=$('dictation').value.trim(),feedback=$('dictationFeedback');
  if(!text){feedback.hidden=true;$('useDictationTitle').hidden=true;return;}
  const parsed=parseVoiceNote(text);
  feedback.hidden=false;$('useDictationTitle').hidden=Boolean(parsed);
  if(!parsed){feedback.textContent='No reconocí una fecha y hora completas. Escríbelas en el formulario o vuelve a dictar. Tu título y horario no cambiaron.';return;}
  $('title').value=parsed.title.slice(0,160);
  $('start').value=localValue(parsed.start);$('end').value=localValue(parsed.end);endEdited=false;
  feedback.textContent=parsed.title?'Propuesta lista. Revisa el título y las dos fechas antes de guardar.':'Reconocí el horario. Escribe el nombre de la actividad antes de guardar.';
  validateTime();
});
$('useDictationTitle').onclick=()=>{$('title').value=$('dictation').value.trim().slice(0,160);$('title').focus();$('dictationFeedback').textContent='Título copiado. Completa y revisa el horario antes de guardar.';$('useDictationTitle').hidden=true;};
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Recognition){$('voiceBtn').disabled=true;$('voiceStatus').textContent='Dictado no disponible en este navegador; puedes escribir.';}else $('voiceBtn').onclick=()=>{const recognition=new Recognition();recognition.lang='es-PE';recognition.interimResults=false;recognition.onresult=event=>{$('dictation').value=event.results[0][0].transcript;$('dictation').dispatchEvent(new Event('change'));};recognition.onerror=()=>notice('No se pudo escuchar. Prueba otra vez o escribe la actividad.');$('voiceStatus').textContent='Escuchando…';recognition.onend=()=>$('voiceStatus').textContent='';recognition.start();};
if(token)api('/me').then(result=>{showApp(result.user);return refresh();}).catch(error=>{if(error.status===401){token=null;localStorage.removeItem('agenda_token');}showAuth();if(error.status!==401)notice(error.status===503?'La base de datos de la agenda aún no está activada.':error.message);});else showAuth();
