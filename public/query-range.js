const dayStart=date=>new Date(date.getFullYear(),date.getMonth(),date.getDate());
const monday=date=>{const result=dayStart(date);result.setDate(result.getDate()-(result.getDay()+6)%7);return result;};
export function rangeForScope(scope,now=new Date()){
  const after=new Date(now);let before=null,label='todas tus próximas citas';
  if(scope==='24h'){before=new Date(now.getTime()+24*3600000);label='las próximas 24 horas';}
  if(scope==='week'||scope==='nextWeek'){
    const next=monday(now);next.setDate(next.getDate()+7);
    if(scope==='nextWeek'){after.setTime(next.getTime());next.setDate(next.getDate()+7);label='la próxima semana';}
    else label='el resto de esta semana';
    before=next;
  }
  if(scope==='month'||scope==='nextMonth'){
    const next=new Date(now.getFullYear(),now.getMonth()+1,1);
    if(scope==='nextMonth'){after.setTime(next.getTime());before=new Date(now.getFullYear(),now.getMonth()+2,1);label='el próximo mes';}
    else {before=next;label='el resto de este mes';}
  }
  return {after:after.toISOString(),before:before?.toISOString()||null,label};
}
