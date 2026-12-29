const MONTHS={enero:0,febrero:1,marzo:2,abril:3,mayo:4,junio:5,julio:6,agosto:7,septiembre:8,setiembre:8,octubre:9,noviembre:10,diciembre:11};
const WEEKDAYS={domingo:0,lunes:1,martes:2,miércoles:3,miercoles:3,jueves:4,viernes:5,sábado:6,sabado:6};
const WORDS={un:1,una:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,once:11,doce:12};
const escape=part=>part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const atMidnight=now=>new Date(now.getFullYear(),now.getMonth(),now.getDate());
const clockValue=value=>Number.isNaN(Number(value)) ? WORDS[value] : Number(value);

function datePart(text,now){
  const absolute=text.match(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de\s+)?(20\d{2}))?/i);
  const numeric=text.match(/(?:^|[\s,])(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](20\d{2}))?(?=$|[\s,])/);
  const weekday=text.match(/\b(?:(este|esta|pr[oó]ximo|pr[oó]xima)\s+)?(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i);
  const relative=text.match(/\b(pasado mañana|mañana|hoy)\b/i);
  if(absolute||numeric){
    const match=absolute||numeric,day=Number(match[1]),month=absolute?MONTHS[match[2].toLowerCase()]:Number(match[2])-1,year=Number(match[3]||now.getFullYear());
    const date=new Date(year,month,day);
    if(month<0||month>11||date.getFullYear()!==year||date.getMonth()!==month||date.getDate()!==day)return {invalid:true};
    if(!match[3]&&date<atMidnight(now))date.setFullYear(year+1);
    return {date,matched:match[0].trim()};
  }
  if(weekday){const date=atMidnight(now),target=WEEKDAYS[weekday[2].toLowerCase()];let days=(target-date.getDay()+7)%7;if(/pr[oó]xim/i.test(weekday[1]||''))days=days===0?7:days;date.setDate(date.getDate()+days);return {date,matched:weekday[0]};}
  if(relative){const date=atMidnight(now);date.setDate(date.getDate()+(relative[1]==='pasado mañana'?2:relative[1]==='mañana'?1:0));return {date,matched:relative[0]};}
  return null;
}
function timePart(text){
  const special=text.match(/\b(?:a\s+)?(mediod[ií]a|medianoche)\b/i);
  if(special)return {hour:/medianoche/i.test(special[1])?0:12,minute:0,matched:special[0]};
  const match=text.match(/\b(?:a\s+las?|para\s+las?|desde\s+las?)\s+(\d{1,2}|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?::(\d{2})|\s+y\s+(media|cuarto))?\s*(?:de la\s+)?(mañana|tarde|noche|a\.?m\.?|p\.?m\.?)?/i);
  if(!match)return null;
  let hour=clockValue(match[1].toLowerCase()),minute=match[2]?Number(match[2]):match[3]==='media'?30:match[3]==='cuarto'?15:0;
  const period=match[4]?.toLowerCase().replace(/\./g,'');
  if(hour>23||minute>59||(period&&(hour<1||hour>12)))return {invalid:true};
  if(!period&&hour>=1&&hour<=7)return {ambiguous:true,matched:match[0]};
  if((period==='tarde'||period==='noche'||period==='pm')&&hour<12)hour+=12;
  if((period==='mañana'||period==='am')&&hour===12)hour=0;
  return {hour,minute,matched:match[0]};
}
function durationPart(text){const match=text.match(/\b(?:por|durante)\s+(\d{1,2}|un|una|dos|tres|cuatro|cinco|seis|siete|ocho)\s*(minutos?|horas?)\b/i);if(!match)return {minutes:60};const minutes=clockValue(match[1].toLowerCase())*(match[2].toLowerCase().startsWith('hora')?60:1);return {minutes,matched:match[0],invalid:minutes<1||minutes>1440};}
function titlePart(source,parts){let title=source;for(const part of parts.filter(Boolean))title=title.replace(new RegExp(escape(part),'i'),' ');return title.replace(/\b(?:el|para|de|a las)\s+(?=\s|$)/gi,' ').replace(/^\s*(?:(?:por favor\s+)?(?:ag[eé]ndame|agendar|agenda|programa|programar|anota|an[oó]tame|tengo|pon|crear?|una?)\s+)+/i,'').replace(/^[\s,.:;¿?¡!-]+|[\s,.:;¿?¡!-]+$/g,'').replace(/\s+/g,' ');}

// Deterministic proposal; never invent a missing date, time, or title.
export function analyzeVoiceNote(source,now=new Date()){
  const text=String(source||'').trim(),date=datePart(text,now),time=timePart(text),duration=durationPart(text);
  if(!date&&!time&&!/^(?:ag[eé]ndame|agendar|agenda|anota|an[oó]tame|programa|programar|tengo|pon|crear?|reuni[oó]n|cita|llamada|visita|evento|compromiso|consulta|almuerzo|cena|m[eé]dico|doctor|dentista|clase|entrevista)\b/i.test(text))return {kind:'unknown'};
  const title=titlePart(text,[date?.matched,time?.matched,duration.matched]);
  if(date?.invalid||time?.invalid||duration.invalid)return {kind:'invalid',message:'Hay una fecha, hora o duración inválida. Dímela de nuevo.'};
  const missing=[];
  if(!title)missing.push('título');
  if(!date)missing.push('fecha');
  if(!time)missing.push('hora');
  else if(time.ambiguous)missing.push('mañana o tarde');
  if(missing.length)return {kind:'incomplete',missing,title};
  const start=new Date(date.date);start.setHours(time.hour,time.minute,0,0);
  return {kind:'complete',event:{title,start,end:new Date(start.getTime()+duration.minutes*60000)}};
}
export function parseVoiceNote(text,now=new Date()){const result=analyzeVoiceNote(text,now);return result.kind==='complete'?result.event:null;}
export function voiceIntent(text,now=new Date()){
  const value=String(text||'').trim().toLocaleLowerCase('es-PE');
  if(/^(?:sí|si|confirmar|confirma|guarda|guardar|guárdalo|guardalo)[.!\s]*$/.test(value))return {kind:'confirm'};
  if(/^(?:no|cancelar|cancela|olvídalo|olvidalo)[.!\s]*$/.test(value))return {kind:'cancel'};
  const query=/^¿?\s*(?:qué|que|cuáles|cuales|dime|mostrar|muéstrame|muestrame)(?:\s|[?.,])/.test(value);
  const availability=/\b(?:estoy libre|tengo libre|hay espacio|est[aá] libre|disponible)\b/.test(value);
  if(availability){const parsed=analyzeVoiceNote(`cita ${text}`,now);return parsed.kind==='complete'?{kind:'availability',event:parsed.event}:{kind:'incomplete',missing:parsed.missing||['fecha','hora'],title:''};}
  const plain=value.normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/^(?:¿?\s*)?(?:proximas?\s+)?24\s+horas?\??$/.test(plain))return {kind:'range',scope:'24h'};
  if(/^¿?\s*esta\s+semana\??$/.test(plain))return {kind:'range',scope:'week'};
  if(/^¿?\s*este\s+mes\??$/.test(plain))return {kind:'range',scope:'month'};
  const asksAgenda=/^¿?\s*(?:que|cuales|dime|mostrar|muestrame|lista(?:me)?|mis|todas?|cuantas?|ver)\b/.test(plain) && /\b(?:citas?|reuniones?|compromisos?|actividades?|agenda|tengo)\b/.test(plain);
  if(asksAgenda){
    if(/\b(?:24\s*horas?|veinticuatro\s*horas?)\b/.test(plain))return {kind:'range',scope:'24h'};
    if(/\bproxima\s+semana\b/.test(plain))return {kind:'range',scope:'nextWeek'};
    if(/\b(?:esta|la)\s+semana\b/.test(plain))return {kind:'range',scope:'week'};
    if(/\bproximo\s+mes\b/.test(plain))return {kind:'range',scope:'nextMonth'};
    if(/\b(?:este|el)\s+mes\b/.test(plain))return {kind:'range',scope:'month'};
    if(!datePart(value,now))return {kind:'range',scope:'all'};
  }
  if(query){const date=datePart(value,now);if(date?.date)return {kind:'query',day:date.date};return {kind:'incomplete',missing:['fecha'],title:''};}
  const parsed=analyzeVoiceNote(text,now);
  return parsed.kind==='complete'?{kind:'create',event:parsed.event}:parsed;
}
