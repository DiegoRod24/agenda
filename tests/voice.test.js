import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {parseVoiceNote} from '../public/voice.js';

const today = new Date(2026, 11, 28, 11, 0);
test('a meeting in January 2027 has a one-hour end on the same date', () => {
  const item=parseVoiceNote('Agéndame reunión con Carlos el 5 de enero de 2027 a las 10',today);
  assert.equal(item.title,'reunión con Carlos');
  assert.deepEqual([item.start.getFullYear(),item.start.getMonth(),item.start.getDate(),item.start.getHours()],[2027,0,5,10]);
  assert.equal(item.end.getTime()-item.start.getTime(),3600000);
});
test('unrelated speech never fills an activity automatically', () => assert.equal(parseVoiceNote('deja tu like manito para arriba',today),null));
test('relative day and explicit duration are interpreted', () => {
  const item=parseVoiceNote('Llamada con Ana mañana a las 3 de la tarde por 30 minutos',today);
  assert.equal(item.title,'Llamada con Ana');
  assert.deepEqual([item.start.getDate(),item.start.getHours(),item.end.getHours(),item.end.getMinutes()],[29,15,15,30]);
});
test('a past month without a year is scheduled for the next year', () => assert.equal(parseVoiceNote('Cita 5 de enero a las 9',today).start.getFullYear(),2027));

test('invalid calendar dates are rejected', () => assert.equal(parseVoiceNote('Cita el 31 de febrero de 2027 a las 9',today),null));
