import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import worker from '../src/worker.js';
const token='a'.repeat(64),after='2026-12-29T12:00:00.000Z';
const events=Array.from({length:51},(_,n)=>({id:String(n).padStart(36,'0'),title:`Cita ${n}`,starts_at:new Date(Date.parse(after)+(n+1)*3600000).toISOString(),ends_at:new Date(Date.parse(after)+(n+2)*3600000).toISOString(),status:'pending'}));
const DB={prepare(sql){return {bind(...args){return {
 async first(){if(sql.startsWith('SELECT users.id'))return {id:'u1'};if(sql.startsWith('SELECT COUNT')){assert.equal(args[0],'u1');return {total:51};}throw new Error(sql);},
 async all(){assert.match(sql,/user_id=\?/);assert.match(sql,/status='pending'/);assert.match(sql,/LIMIT 51/);return {results:args.length===2?events:[events[50]]};}
};}};}};
const get=path=>worker.fetch(new Request(`https://example.test${path}`,{headers:{Authorization:`Bearer ${token}`}}),{DB});
test('all upcoming appointments are paged without a one-year cutoff',async()=>{
 const first=await get(`/api/events/upcoming?after=${encodeURIComponent(after)}`);assert.equal(first.status,200);
 const page=await first.json();assert.equal(page.total,51);assert.equal(page.events.length,50);assert.equal(page.next.cursor_id,events[49].id);
 const second=await get(`/api/events/upcoming?after=${encodeURIComponent(after)}&cursor_at=${encodeURIComponent(page.next.cursor_at)}&cursor_id=${page.next.cursor_id}`);
 const last=await second.json();assert.equal(last.events.length,1);assert.equal(last.next,null);
});
test('invalid cursor is rejected before querying data',async()=>{
 const response=await get(`/api/events/upcoming?after=${encodeURIComponent(after)}&cursor_at=bad&cursor_id=no`);
 assert.equal(response.status,400);
});
