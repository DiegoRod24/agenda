import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {analyzeVoiceNote,parseVoiceNote,voiceIntent} from '../public/voice.js';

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
test('a spoken agenda query is not mistaken for an appointment', () => {
  const intent=voiceIntent('¿Qué tengo mañana?',today);
  assert.equal(intent.kind,'query');
  assert.equal(intent.day.getDate(),29);
});
test('spoken confirmation needs an existing proposal in the UI', () => {
  assert.equal(voiceIntent('confirmar',today).kind,'confirm');
  assert.equal(voiceIntent('cancelar',today).kind,'cancel');
});
test('a statement about a meeting stays a create action', () => assert.equal(voiceIntent('Tengo reunión con Ana mañana a las 10',today).kind,'create'));
test('a named date takes precedence over morning as a time of day', () => {
  const item=parseVoiceNote('Cita el 5 de enero de 2027 a las 10 de la mañana',today);
  assert.equal(item.start.getDate(),5);
  assert.equal(item.title,'Cita');
});
test('next weekday and spoken afternoon hour are recognized',()=>{
  const item=parseVoiceNote('Agéndame reunión con Juan el próximo viernes a las tres de la tarde',today);
  assert.deepEqual([item.start.getFullYear(),item.start.getMonth(),item.start.getDate(),item.start.getHours()],[2027,0,1,15]);
  assert.equal(item.title,'reunión con Juan');
});
test('numeric date, minute and word duration are recognized',()=>{
  const item=parseVoiceNote('Reunión con Ana el 15/01/2027 a las 16:30 por dos horas',today);
  assert.equal(item.title,'Reunión con Ana');
  assert.deepEqual([item.start.getDate(),item.start.getHours(),item.start.getMinutes()],[15,16,30]);
  assert.equal(item.end-item.start,7200000);
});
test('missing details can be completed in a second utterance',()=>{
  const partial=analyzeVoiceNote('Reunión con Juan',today);
  assert.deepEqual(partial.missing,['fecha','hora']);
  const item=voiceIntent('Reunión con Juan el viernes a las 10',today);
  assert.equal(item.kind,'create');assert.equal(item.event.title,'Reunión con Juan');
});
test('ambiguous afternoon hours ask rather than schedule at 3 AM',()=>{
  const partial=voiceIntent('Cita con Juan mañana a las 3',today);
  assert.deepEqual(partial.missing,['mañana o tarde']);
  const full=voiceIntent('Cita con Juan mañana a las 3 de la tarde',today);
  assert.equal(full.event.start.getHours(),15);
});
test('dated query and availability are separate from creation',()=>{
  assert.equal(voiceIntent('¿Qué tengo el 5 de enero de 2027?',today).day.getDate(),5);
  const free=voiceIntent('¿Estoy libre el viernes a las 10?',today);
  assert.equal(free.kind,'availability');assert.equal(free.event.start.getHours(),10);
});
test('invalid numeric date does not silently roll into another month',()=>{
  assert.equal(voiceIntent('Cita el 31/02/2027 a las 10',today).kind,'invalid');
});
test('after a free-slot question, the next title can complete the proposal',()=>{
  const item=voiceIntent('01/01/2027 a las 10:00 reunión con Juan',today);
  assert.equal(item.kind,'create');
  assert.equal(item.event.title,'reunión con Juan');
});
test('unrelated speech does not start a multi-turn appointment',()=>{
  assert.equal(voiceIntent('deja tu like manito para arriba',today).kind,'unknown');
});
