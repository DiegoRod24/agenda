const MONTHS = {enero:0,febrero:1,marzo:2,abril:3,mayo:4,junio:5,julio:6,agosto:7,septiembre:8,setiembre:8,octubre:9,noviembre:10,diciembre:11};

export function voiceIntent(text, now = new Date()) {
  const value=String(text||'').trim().toLocaleLowerCase('es-PE');
  if (/^(?:sí|si|confirmar|confirma|guarda|guardar|guárdalo|guardalo)[.!\s]*$/.test(value)) return {kind:'confirm'};
  if (/^(?:no|cancelar|cancela|olvídalo|olvidalo)[.!\s]*$/.test(value)) return {kind:'cancel'};
  const query=/^¿?\s*(?:qué|que|cuáles|cuales|dime|mostrar|muéstrame|muestrame)(?:\s|[?.,])/.test(value) && /(?:^|\s)(?:hoy|pasado mañana|mañana)(?:\s|[?.,!]|$)/.test(value);
  if (query) {
    const day=new Date(now.getFullYear(),now.getMonth(),now.getDate());
    day.setDate(day.getDate()+(value.includes('pasado mañana')?2:value.includes('mañana')?1:0));
    return {kind:'query',day};
  }
  const event=parseVoiceNote(text,now);
  return event?.title ? {kind:'create',event} : {kind:'unknown'};
}

// Only recognize patterns we can confirm. Unrecognized dictation stays in the editable transcript.
export function parseVoiceNote(text, now = new Date()) {
  const source = String(text || '').trim();
  const normalized = source.toLocaleLowerCase('es-PE');
  const relative = normalized.match(/\b(pasado mañana|mañana|hoy)\b/);
  const absolute = normalized.match(/\b(\d{1,2})\s+de\s+(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre)(?:\s+(?:de\s+)?(20\d{2}))?/);
  const time = normalized.match(/\b(?:a\s+las?|para\s+las?)\s+(\d{1,2})(?::(\d{2}))?\s*(?:de la\s+)?(mañana|tarde|noche|am|pm)?\b/);
  if ((!relative && !absolute) || !time) return null;

  let date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (absolute) {
    const day = Number(absolute[1]), month = MONTHS[absolute[2]], year = Number(absolute[3] || now.getFullYear());
    date = new Date(year, month, day);
    if (date.getMonth() !== month || date.getDate() !== day) return null;
    if (!absolute[3] && date < new Date(now.getFullYear(),now.getMonth(),now.getDate())) date.setFullYear(year + 1);
  } else date.setDate(date.getDate() + (relative[1] === 'pasado mañana' ? 2 : relative[1] === 'mañana' ? 1 : 0));
  let hour = Number(time[1]);
  const minute = Number(time[2] || 0), period = time[3];
  if (hour > 23 || minute > 59 || (period && (hour < 1 || hour > 12))) return null;
  if ((period === 'tarde' || period === 'noche' || period === 'pm') && hour < 12) hour += 12;
  if ((period === 'mañana' || period === 'am') && hour === 12) hour = 0;
  date.setHours(hour, minute, 0, 0);
  const duration = normalized.match(/\b(?:por|durante)\s+(\d{1,2})\s*(minutos?|horas?)\b/);
  const minutes = duration ? Number(duration[1]) * (duration[2].startsWith('hora') ? 60 : 1) : 60;
  if (minutes < 1 || minutes > 1440) return null;
  const end = new Date(date.getTime() + minutes * 60000);
  const remove = [absolute?.[0], time[0], absolute ? null : relative?.[0], duration?.[0]].filter(Boolean);
  let title = source;
  for (const part of remove) title = title.replace(new RegExp(part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), ' ');
  title = title.replace(/\b(?:el|para)\s+(?=\s|$)/gi, ' ');
  title = title.replace(/^\s*(?:ag[eé]ndame|agenda|programa|programar|anota|tengo|pon|crear?|una?)\s+/i, '').replace(/^[\s,.:;-]+|[\s,.:;-]+$/g, '').replace(/\s+/g,' ');
  return {title, start:date, end};
}
