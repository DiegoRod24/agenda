import {analyzeVoiceNote,voiceIntent} from './voice.js';
import {reminderBuckets,eventIcs,invitationMailto} from './event-tools.js';
import {rangeForScope} from './query-range.js';
const $ = id => document.getElementById(id);
const pad = n => String(n).padStart(2, '0');
const localKey = date => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const localValue = date => `${localKey(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
const dayStart = date => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const formatTime = iso => new Intl.DateTimeFormat('es-PE', {hour:'2-digit', minute:'2-digit'}).format(new Date(iso));
const formatDate = date => new Intl.DateTimeFormat('es-PE', {weekday:'long', day:'numeric', month:'long', year:'numeric'}).format(date);
const monthName = date => new Intl.DateTimeFormat('es-PE', {month:'long', year:'numeric'}).format(date);
let token = localStorage.getItem('agenda_token');
let user = null, events = [], upcoming = [], reminders = [], selected = dayStart(new Date()), month = new Date(selected.getFullYear(), selected.getMonth(), 1), editing = null, registering = false;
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
$('logout').onclick = async () => {try{await api('/logout','POST');}catch{}token=null;user=null;localStorage.removeItem('agenda_token');clearVoice();showAuth();};
function gridStart() { const first = new Date(month.getFullYear(),month.getMonth(),1); first.setDate(first.getDate() - (first.getDay()+6)%7); return first; }
async function refresh() { const start=gridStart(), end=new Date(start);end.setDate(end.getDate()+42);const future=new Date();future.setDate(future.getDate()+180);const alertStart=dayStart(new Date()),alertEnd=new Date(alertStart);alertEnd.setDate(alertEnd.getDate()+3);const [calendar,next,alerts]=await Promise.all([api(`/events?from=${encodeURIComponent(start.toISOString())}&to=${encodeURIComponent(end.toISOString())}`),api(`/events?from=${encodeURIComponent(new Date().toISOString())}&to=${encodeURIComponent(future.toISOString())}`),api(`/events?from=${encodeURIComponent(alertStart.toISOString())}&to=${encodeURIComponent(alertEnd.toISOString())}`)]);events=calendar.events;upcoming=next.events;reminders=alerts.events;render(); }
function eventsOn(date) {const key=localKey(date);return events.filter(item => localKey(new Date(item.starts_at))===key && item.status!=='cancelled');}
function render() {
  $('monthLabel').textContent = monthName(month); $('calendarGrid').replaceChildren(); const start=gridStart(),today=localKey(new Date()),selectedKey=localKey(selected);
  for(let index=0;index<42;index++) {const date=new Date(start);date.setDate(start.getDate()+index);const key=localKey(date),active=eventsOn(date);const button=document.createElement('button');button.type='button';button.className='day-cell'+(date.getMonth()!==month.getMonth()?' outside':'')+(key===today?' is-today':'')+(key===selectedKey?' is-selected':'');button.setAttribute('role','gridcell');button.setAttribute('aria-label',`${formatDate(date)}${active.length?', '+active.length+' actividades':''}`);button.setAttribute('aria-selected',String(key===selectedKey));const number=document.createElement('span');number.textContent=date.getDate();const dots=document.createElement('span');dots.className='dots';if(active.length)for(let n=0;n<Math.min(active.length,3);n++)dots.append(document.createElement('i'));button.append(number,dots);button.onclick=()=>selectDate(date);$('calendarGrid').append(button);}
  $('selectedDateLabel').textContent=formatDate(selected);renderEvents();renderOverview();renderReminders();
}
function renderReminders(){
  const {today,twoDays}=reminderBuckets(reminders),panel=$('reminderPanel'),list=$('reminderItems');list.replaceChildren();
  panel.hidden=!today.length&&!twoDays.length;
  for(const [label,items] of [['Hoy',today],['En dos días',twoDays]])for(const item of items){
    const row=document.createElement('div');row.className='reminder-item';
    const detail=document.createElement('div'),heading=document.createElement('strong'),time=document.createElement('p');heading.textContent=`${label}: ${item.title}`;time.textContent=`${formatDate(new Date(item.starts_at))} · ${formatTime(item.starts_at)}`;detail.append(heading,time);
    row.append(detail);
    if(item.meet_url){const link=document.createElement('a');link.href=item.meet_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Abrir Meet ↗';row.append(link);}
    else row.append(action('Ver día',()=>selectDate(new Date(item.starts_at))));
    list.append(row);
  }
}
function renderOverview(){const thisMonth=events.filter(item=>{const date=new Date(item.starts_at);return date.getMonth()===month.getMonth()&&date.getFullYear()===month.getFullYear()&&item.status!=='cancelled';});$('summaryCount').textContent=thisMonth.length;$('summaryCaption').textContent=`actividad${thisMonth.length===1?'':'es'} en ${new Intl.DateTimeFormat('es-PE',{month:'long'}).format(month)}`;const next=upcoming.find(item=>item.status==='pending'&&new Date(item.starts_at)>=new Date());$('nextEvent').textContent=next?.title||'Todo en calma';$('nextWhen').textContent=next?`${formatDate(new Date(next.starts_at))} · ${formatTime(next.starts_at)}`:'Sin próximas actividades en 180 días';}
function action(text,callback){const button=document.createElement('button');button.type='button';button.textContent=text;button.onclick=callback;return button;}
function downloadCalendar(item){const blob=new Blob([eventIcs(item)],{type:'text/calendar;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`mi-agenda-${localKey(new Date(item.starts_at))}.ics`;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);}
function renderEvents(){const container=$('events');container.replaceChildren();const dayEvents=eventsOn(selected).sort((a,b)=>a.starts_at.localeCompare(b.starts_at));if(!dayEvents.length){const empty=document.createElement('div');empty.className='empty-state';const icon=document.createElement('span');icon.className='empty-icon';icon.textContent='✧';const heading=document.createElement('strong');heading.textContent='Este día está libre';const p=document.createElement('p');p.textContent='Puedes agregar una actividad cuando quieras.';empty.append(icon,heading,p);container.append(empty);return;}for(const item of dayEvents){const card=document.createElement('article');card.className='event-card '+item.status;const time=document.createElement('span');time.className='event-time';time.textContent=`${formatTime(item.starts_at)} – ${formatTime(item.ends_at)}${item.status==='done'?' · Realizada':''}`;const title=document.createElement('h3');title.textContent=item.title;const info=document.createElement('p');info.textContent=[item.location,item.notes].filter(Boolean).join(' · ');const buttons=document.createElement('div');buttons.className='event-actions';buttons.append(action('Editar',()=>openEditor(item)));if(item.status==='pending'){buttons.append(action('Realizada',()=>updateStatus(item,'done')),action('Cancelar',()=>updateStatus(item,'cancelled')));}if(item.meet_url){const link=document.createElement('a');link.href=item.meet_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Entrar a reunión ↗';buttons.append(link);}buttons.append(action('Calendario .ics',()=>downloadCalendar(item)),action('Compartir correo',()=>{window.location.href=invitationMailto(item);}));card.append(time,title,info,buttons);container.append(card);}}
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
  const result=analyzeVoiceNote(text),parsed=result.event;
  feedback.hidden=false;$('useDictationTitle').hidden=Boolean(parsed);
  if(!parsed){feedback.textContent=result.kind==='invalid'?result.message:result.kind==='unknown'?'No parece una actividad. Prueba «Reunión con Ana mañana a las 10». Tu formulario no cambió.':`${missingPrompt(result.missing)} Puedes completar el formulario manualmente. Tu título y horario no cambiaron.`;return;}
  $('title').value=parsed.title.slice(0,160);
  $('start').value=localValue(parsed.start);$('end').value=localValue(parsed.end);endEdited=false;
  feedback.textContent=parsed.title?'Propuesta lista. Revisa el título y las dos fechas antes de guardar.':'Reconocí el horario. Escribe el nombre de la actividad antes de guardar.';
  validateTime();
});
$('useDictationTitle').onclick=()=>{$('title').value=$('dictation').value.trim().slice(0,160);$('title').focus();$('dictationFeedback').textContent='Título copiado. Completa y revisa el horario antes de guardar.';$('useDictationTitle').hidden=true;};
let pendingVoice=null, voiceDraft='', listening=null, savingVoice=false, queryState=null, queryVersion=0;
const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
function say(message){if(!('speechSynthesis' in window))return;window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(message);utterance.lang='es-PE';utterance.rate=.95;window.speechSynthesis.speak(utterance);}
function hubStatus(message,spoken=false){$('hubStatus').textContent=message;if(spoken)say(message);}
function clearVoice(){queryVersion++;pendingVoice=null;voiceDraft='';queryState=null;$('hubMeet').value='';$('hubPreview').hidden=true;$('hubReset').hidden=true;$('queryPanel').hidden=true;$('queryMore').hidden=true;}
function dateRange(date){const from=dayStart(date),to=new Date(from);to.setDate(to.getDate()+1);return {from:from.toISOString(),to:to.toISOString()};}
function showQueryItems(items,{append=false,title,hasMore=false}={}){
  const list=$('queryList');if(!append)list.replaceChildren();$('queryPanel').hidden=false;$('queryTitle').textContent=title||$('queryTitle').textContent;
  for(const item of items){const row=document.createElement('div');row.className='query-item';const info=document.createElement('div'),name=document.createElement('strong'),when=document.createElement('small');name.textContent=item.title;when.textContent=`${formatDate(new Date(item.starts_at))} · ${formatTime(item.starts_at)}${item.status==='done'?' · Realizada':''}`;info.append(name,when);const actions=document.createElement('div');actions.className='query-item-actions';actions.append(action('Ver',()=>{selectDate(new Date(item.starts_at));$('calendarSection').scrollIntoView({behavior:'smooth'});}));if(item.meet_url){const link=document.createElement('a');link.href=item.meet_url;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Meet ↗';actions.append(link);}row.append(info,actions);list.append(row);}
  $('queryMore').hidden=!hasMore;
}
async function rangePage(state){const params=new URLSearchParams({after:state.after});if(state.before)params.set('before',state.before);if(state.next){params.set('cursor_at',state.next.cursor_at);params.set('cursor_id',state.next.cursor_id);}return api(`/events/upcoming?${params}`);}
async function voiceRange(scope,spoken){
  const version=queryVersion,range=rangeForScope(scope),page=await rangePage({...range,next:null});if(version!==queryVersion)return;queryState={...range,next:page.next};
  showQueryItems(page.events,{title:`${page.total} cita${page.total===1?'':'s'} en ${range.label}`,hasMore:Boolean(page.next)});
  const brief=page.events.slice(0,3).map(item=>`${item.title}, ${formatDate(new Date(item.starts_at))} a las ${formatTime(item.starts_at)}`).join('; ');
  hubStatus(page.total?`Tienes ${page.total} cita${page.total===1?'':'s'} en ${range.label}. ${brief}.${page.total>3?' Te muestro la lista para revisar las demás.':''}`:`No tienes citas pendientes en ${range.label}.`,spoken);
}
$('queryMore').onclick=async()=>{if(!queryState?.next)return;const state=queryState,button=$('queryMore');button.disabled=true;try{const page=await rangePage(state);if(queryState!==state)return;state.next=page.next;showQueryItems(page.events,{append:true,hasMore:Boolean(page.next)});}catch(error){if(queryState===state)hubStatus(error.message);}finally{button.disabled=false;}};
document.querySelectorAll('[data-query-scope]').forEach(button=>button.onclick=()=>{clearVoice();voiceRange(button.dataset.queryScope,false).catch(error=>hubStatus(error.message));});
async function voiceQuery(day,spoken){
  const version=queryVersion,{from,to}=dateRange(day),result=await api(`/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);if(version!==queryVersion)return;
  const active=result.events.filter(item=>item.status!=='cancelled').sort((a,b)=>a.starts_at.localeCompare(b.starts_at));
  const name=new Intl.DateTimeFormat('es-PE',{weekday:'long',day:'numeric',month:'long'}).format(day);
  const message=active.length?`El ${name} tienes ${active.length} actividad${active.length===1?'':'es'}: ${active.slice(0,3).map(item=>`${item.title} a las ${formatTime(item.starts_at)}`).join('; ')}${active.length>3?'; y más en el calendario':''}.`:`El ${name} no tienes actividades registradas.`;
  showQueryItems(active,{title:`${active.length} actividad${active.length===1?'':'es'} el ${name}`});
  hubStatus(message,spoken);selected=dayStart(day);month=new Date(day.getFullYear(),day.getMonth(),1);$('freeDate').value=localKey(day);await refresh();
}
async function voiceAvailability(event,spoken){
  const from=event.start.toISOString(),to=event.end.toISOString();
  const result=await api(`/events?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  const busy=result.events.filter(item=>item.status!=='cancelled'&&new Date(item.starts_at)<event.end&&new Date(item.ends_at)>event.start);
  const when=`${formatDate(event.start)} a las ${formatTime(event.start)}`;
  if(!busy.length){voiceDraft=`${pad(event.start.getDate())}/${pad(event.start.getMonth()+1)}/${event.start.getFullYear()} a las ${pad(event.start.getHours())}:${pad(event.start.getMinutes())}`;$('hubReset').hidden=false;hubStatus(`Sí, el ${when} tienes una hora libre. Dime el nombre del compromiso para proponerlo en esa hora.`,spoken);return;}
  const day=dayStart(event.start),begin=new Date(day),finish=new Date(day);begin.setHours(8);finish.setHours(20);
  const free=await api(`/availability?from=${encodeURIComponent(begin.toISOString())}&to=${encodeURIComponent(finish.toISOString())}`);
  const options=free.slots.filter(slot=>new Date(slot.ends_at)-new Date(slot.starts_at)>=event.end-event.start).slice(0,3).map(slot=>`${formatTime(slot.starts_at)} a ${formatTime(slot.ends_at)}`);
  hubStatus(`El ${when} coincide con ${busy.map(item=>item.title).join(', ')}.${options.length?` Ese día hay espacios de ${options.join('; ')}.`:' No hay otro espacio suficiente entre las 8 y las 20.'}`,spoken);
}
function missingPrompt(missing){
  if(missing.includes('mañana o tarde'))return '¿Te refieres a la mañana o a la tarde? Por ejemplo, di «de la tarde».';
  if(missing.includes('título'))return '¿Cómo se llama el compromiso? Por ejemplo, «reunión con Ana».';
  if(missing.includes('fecha')&&missing.includes('hora'))return '¿Qué día y a qué hora? Por ejemplo, «el próximo viernes a las 10».';
  if(missing.includes('fecha'))return '¿Qué día? Puedes decir «mañana», «el viernes» o «5 de enero de 2027».';
  return '¿A qué hora? Por ejemplo, «a las 10 de la mañana».';
}
async function handleHub(text,spoken=false){
  const command=voiceIntent(text);$('hubText').value='';
  if(command.kind==='cancel'){clearVoice();hubStatus('Propuesta cancelada. No se guardó nada.',spoken);return;}
  if(command.kind==='confirm'){
    if(!pendingVoice){hubStatus('Primero dime qué actividad quieres agendar.',spoken);return;}
    await confirmVoice(spoken);return;
  }
  const combined=voiceDraft?`${voiceDraft} ${text}`:text,intent=voiceIntent(combined);
  queryVersion++;pendingVoice=null;$('hubPreview').hidden=true;$('queryPanel').hidden=true;queryState=null;
  if(intent.kind==='incomplete'){voiceDraft=combined;$('hubReset').hidden=false;hubStatus(missingPrompt(intent.missing),spoken);return;}
  if(intent.kind==='invalid'){voiceDraft='';$('hubReset').hidden=true;hubStatus(intent.message,spoken);return;}
  voiceDraft='';$('hubReset').hidden=true;
  if(intent.kind==='range'){clearVoice();try{await voiceRange(intent.scope,spoken);}catch(error){hubStatus(error.message,spoken);}return;}
  if(intent.kind==='query'){clearVoice();try{await voiceQuery(intent.day,spoken);}catch(error){hubStatus(error.message,spoken);}return;}
  if(intent.kind==='availability'){clearVoice();try{await voiceAvailability(intent.event,spoken);}catch(error){hubStatus(error.message,spoken);}return;}
  if(intent.kind!=='create'){hubStatus('No entendí la solicitud. Prueba: «Reunión con Ana el viernes a las 10».',spoken);return;}
  pendingVoice=intent.event;
  $('hubMeet').value='';
  $('hubPreview').hidden=false;$('hubTitle').textContent=pendingVoice.title;
  $('hubWhen').textContent=`${formatDate(pendingVoice.start)} · ${formatTime(pendingVoice.start)} a ${formatTime(pendingVoice.end)}${localKey(pendingVoice.end)!==localKey(pendingVoice.start)?' del día siguiente':''}`;
  hubStatus(`Entendí ${pendingVoice.title}, ${formatDate(pendingVoice.start)} a las ${formatTime(pendingVoice.start)}. Revisa la propuesta y confirma para guardar.`,spoken);
  $('hubConfirm').focus();
}
async function confirmVoice(spoken=false){
  const event=pendingVoice;if(!event||savingVoice)return;
  const meet=$('hubMeet').value.trim();
  if(meet){try{if(new URL(meet).protocol!=='https:')throw new Error();}catch{hubStatus('El enlace de Meet debe empezar con https://. Corrígelo antes de guardar.',spoken);$('hubMeet').focus();return;}}
  savingVoice=true;
  $('hubConfirm').disabled=true;
  try{
    await api('/events','POST',{title:event.title,starts_at:event.start.toISOString(),ends_at:event.end.toISOString(),location:'',meet_url:meet,notes:''});
    clearVoice();selected=dayStart(event.start);month=new Date(event.start.getFullYear(),event.start.getMonth(),1);$('freeDate').value=localKey(selected);await refresh();hubStatus('Actividad guardada. Ya aparece en tu calendario.',spoken);
  }catch(error){hubStatus(error.details?.conflicts?`Hay un cruce con ${error.details.conflicts.map(item=>`${item.title} a las ${formatTime(item.starts_at)}`).join(', ')}. Cambia el horario en Editar detalles.`:error.message,spoken);}
  finally{savingVoice=false;$('hubConfirm').disabled=false;}
}
$('hubForm').onsubmit=event=>{event.preventDefault();const text=$('hubText').value.trim();if(text)handleHub(text);};
$('hubReset').onclick=()=>{clearVoice();hubStatus('Empezamos de nuevo. Dime qué quieres agendar o consultar.');};
$('hubConfirm').onclick=()=>confirmVoice();$('hubCancel').onclick=()=>{clearVoice();hubStatus('Propuesta cancelada. No se guardó nada.');};
$('hubEdit').onclick=()=>{const event=pendingVoice;if(!event)return;const meet=$('hubMeet').value.trim();selected=dayStart(event.start);openEditor();$('title').value=event.title;$('start').value=localValue(event.start);$('end').value=localValue(event.end);$('meet').value=meet;endEdited=true;clearVoice();};
function listen(button,onText,onStatus){
  if(!Recognition){onStatus('El dictado no está disponible aquí. Puedes escribir la actividad.');return;}
  if(listening){listening.abort();return;}
  window.speechSynthesis?.cancel();
  const recognition=new Recognition();listening=recognition;recognition.lang='es-PE';recognition.interimResults=false;recognition.maxAlternatives=1;
  recognition.onresult=event=>onText(event.results[0][0].transcript);
  recognition.onerror=event=>onStatus(event.error==='not-allowed'?'Permite usar el micrófono en el navegador o escribe la actividad.':'No pude escuchar. Intenta de nuevo o escribe la actividad.');
  recognition.onend=()=>{listening=null;button.classList.remove('is-listening');button.setAttribute('aria-pressed','false');if(button===$('hubMic')&&$('hubStatus').textContent==='Escuchando…')hubStatus('No escuché nada. Toca Hablar para intentar de nuevo.');$('voiceStatus').textContent='';};
  try{recognition.start();button.classList.add('is-listening');button.setAttribute('aria-pressed','true');onStatus('Escuchando…');}catch{listening=null;onStatus('No se pudo iniciar el micrófono. Puedes escribir.');}
}
$('hubMic').onclick=()=>listen($('hubMic'),text=>handleHub(text,true),message=>hubStatus(message));
if(!Recognition){$('hubMic').disabled=true;$('hubStatus').textContent='El dictado no está disponible en este navegador. Escribe tu idea aquí.';$('voiceBtn').disabled=true;$('voiceStatus').textContent='Dictado no disponible en este navegador; puedes escribir.';}
else $('voiceBtn').onclick=()=>listen($('voiceBtn'),text=>{$('dictation').value=text;$('dictation').dispatchEvent(new Event('change'));},message=>$('voiceStatus').textContent=message);
if(token)api('/me').then(result=>{showApp(result.user);return refresh();}).catch(error=>{if(error.status===401){token=null;localStorage.removeItem('agenda_token');}showAuth();if(error.status!==401)notice(error.status===503?'La base de datos de la agenda aún no está activada.':error.message);});else showAuth();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&token)refresh().catch(()=>{});});
