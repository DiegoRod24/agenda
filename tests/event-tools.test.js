import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {reminderBuckets,eventIcs,invitationMailto} from '../public/event-tools.js';
const item=(date,status='pending')=>({id:'abc',title:'Reunión, equipo; 2027',starts_at:date.toISOString(),ends_at:new Date(date.getTime()+3600000).toISOString(),status,meet_url:'https://meet.google.com/abc-defg-hij',notes:'Punto 1\nPunto 2',location:'Lima'});
test('reminder groups today and exactly two calendar days before, excluding finished events',()=>{
 const now=new Date(2027,0,1,8),today=item(new Date(2027,0,1,10)),later=item(new Date(2027,0,3,9)),done=item(new Date(2027,0,3,11),'done');
 const result=reminderBuckets([today,later,done],now);
 assert.deepEqual(result.today,[today]);assert.deepEqual(result.twoDays,[later]);
});
test('calendar export preserves UTC times, Meet URL and escapes user text',()=>{
 const event=item(new Date('2027-01-05T15:00:00.000Z'));
 const ics=eventIcs(event,new Date('2026-12-29T12:00:00.000Z'));
 assert.match(ics,/DTSTART:20270105T150000Z/);
 assert.match(ics,/SUMMARY:Reunión\\, equipo\\; 2027/);
 assert.match(ics,/URL:https:\/\/meet.google.com\/abc-defg-hij/);
 assert.match(ics,/Punto 1\\nPunto 2/);
});
test('sharing prepares an email draft with recipient chosen by the user',()=>{
 const url=invitationMailto(item(new Date(2027,0,5,10)));
 assert.match(url,/^mailto:\?subject=/);
 assert.match(decodeURIComponent(url),/Enlace: https:\/\/meet.google.com/);
});
