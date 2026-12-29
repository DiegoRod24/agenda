import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {rangeForScope} from '../public/query-range.js';
import {voiceIntent} from '../public/voice.js';
const now=new Date(2026,11,29,13,30);
test('voice separates all, 24-hour, week and month queries',()=>{
 assert.deepEqual(['Mis citas','¿Qué reuniones tengo en las próximas 24 horas?','Dime mis compromisos de esta semana','Todas mis citas de este mes'].map(text=>voiceIntent(text,now).scope),['all','24h','week','month']);
 assert.equal(voiceIntent('¿Qué tengo el viernes?',now).kind,'query');
 assert.equal(voiceIntent('Próximas 24 horas',now).scope,'24h');
 assert.equal(voiceIntent('Esta semana',now).scope,'week');
 assert.equal(voiceIntent('Agéndame reunión el viernes a las 10',now).kind,'create');
});
test('24 hours is a rolling interval, week ends Monday and month ends on first day',()=>{
 const hours=rangeForScope('24h',now);assert.equal(new Date(hours.before)-new Date(hours.after),86400000);
 const week=rangeForScope('week',now);assert.deepEqual([new Date(week.before).getFullYear(),new Date(week.before).getMonth(),new Date(week.before).getDate()],[2027,0,4]);
 const month=rangeForScope('month',now);assert.deepEqual([new Date(month.before).getFullYear(),new Date(month.before).getMonth(),new Date(month.before).getDate()],[2027,0,1]);
 assert.equal(rangeForScope('all',now).before,null);
});
test('next week and next month do not include the current period',()=>{
 const week=rangeForScope('nextWeek',now),month=rangeForScope('nextMonth',now);
 assert.equal(new Date(week.after).getDate(),4);
 assert.equal(new Date(month.after).getMonth(),0);
 assert.equal(voiceIntent('Mis citas de la próxima semana',now).scope,'nextWeek');
 assert.equal(voiceIntent('Mis reuniones del próximo mes',now).scope,'nextMonth');
});
