import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {overlaps, available} from '../src/schedule.js';
test('adjacent events do not overlap', () => assert.equal(overlaps({starts_at:'10',ends_at:'11'}, {starts_at:'11',ends_at:'12'}),false));
test('overlap is detected and free slots are returned', () => {
 const events=[{starts_at:'2027-01-01T10:00:00.000Z',ends_at:'2027-01-01T11:00:00.000Z',status:'pending'}];
 assert.equal(overlaps(events[0],{starts_at:'2027-01-01T10:30:00.000Z',ends_at:'2027-01-01T11:30:00.000Z'}),true);
 assert.deepEqual(available(events,'2027-01-01T09:00:00.000Z','2027-01-01T12:00:00.000Z'),[{starts_at:'2027-01-01T09:00:00.000Z',ends_at:'2027-01-01T10:00:00.000Z'},{starts_at:'2027-01-01T11:00:00.000Z',ends_at:'2027-01-01T12:00:00.000Z'}]);
});
