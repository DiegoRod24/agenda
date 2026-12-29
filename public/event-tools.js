const pad=n=>String(n).padStart(2,'0');
const localDay=date=>`${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}`;
const escapeIcs=value=>String(value||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/,/g,'\\,').replace(/;/g,'\\;');
const utc=date=>new Date(date).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
export function reminderBuckets(items,now=new Date()){
  const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const later=new Date(today);later.setDate(later.getDate()+2);
  const pending=items.filter(item=>item.status==='pending'&&new Date(item.ends_at)>now);
  return {today:pending.filter(item=>localDay(new Date(item.starts_at))===localDay(today)),twoDays:pending.filter(item=>localDay(new Date(item.starts_at))===localDay(later))};
}
export function eventIcs(item,now=new Date()){
  const fields=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Mi Agenda//ES','CALSCALE:GREGORIAN','METHOD:PUBLISH','BEGIN:VEVENT',`UID:${escapeIcs(item.id)}@agenda-aob.pages.dev`,`DTSTAMP:${utc(now)}`,`DTSTART:${utc(item.starts_at)}`,`DTEND:${utc(item.ends_at)}`,`SUMMARY:${escapeIcs(item.title)}`,`DESCRIPTION:${escapeIcs([item.notes,item.meet_url].filter(Boolean).join('\n'))}`,`LOCATION:${escapeIcs(item.location)}`];
  if(item.meet_url)fields.push(`URL:${escapeIcs(item.meet_url)}`);
  return [...fields,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
export function invitationMailto(item){
  const date=new Intl.DateTimeFormat('es-PE',{dateStyle:'full',timeStyle:'short'}).format(new Date(item.starts_at));
  const body=[`Te comparto el compromiso: ${item.title}`,`Fecha: ${date}`,item.location?`Lugar: ${item.location}`:'',item.meet_url?`Enlace: ${item.meet_url}`:'',item.notes?`Notas: ${item.notes}`:''].filter(Boolean).join('\n');
  return `mailto:?subject=${encodeURIComponent(`Invitación: ${item.title}`)}&body=${encodeURIComponent(body)}`;
}
