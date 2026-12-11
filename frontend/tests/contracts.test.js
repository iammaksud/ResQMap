import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeDates, readPages, hazardCreateBody } from '../src/api/contracts.js';
import { distanceKm, withDistance } from '../src/utils/mapHelpers.js';

test('normalizes naive server UTC dates without changing offsets or binary images', () => {
  const image = new Blob(['bytes']);
  assert.equal(normalizeDates(image), image);
  assert.deepEqual(normalizeDates({items:[{reported_at:'2026-01-01T12:00:00', created_at:'2026-01-01T12:00:00+06:00',name:'2026-01-01T12:00:00'}]}),
    {items:[{reported_at:'2026-01-01T12:00:00Z',created_at:'2026-01-01T12:00:00+06:00',name:'2026-01-01T12:00:00'}]});
});
test('walks complete paginated responses without dropping filters or abort signal', async () => {
  const signal = new AbortController().signal;
  const seen = [];
  const items = await readPages(async (query, suppliedSignal) => {
    assert.equal(suppliedSignal, signal);
    seen.push(query);
    return {items:query.page === 1 ? Array.from({length:200},(_,i)=>i) : [200],total_pages:2};
  }, {category_id:1}, signal);
  assert.equal(items.length,201);
  assert.deepEqual(seen,[{category_id:1,page:1,page_size:200},{category_id:1,page:2,page_size:200}]);
});
test('empty pages and malformed responses are distinguished', async () => {
  assert.deepEqual(await readPages(async()=>({items:[],total_pages:0})),[]);
  await assert.rejects(readPages(async()=>({items:[]})), /pagination/);
  await assert.rejects(readPages(async()=>{throw new Error('network');}), /network/);
});
const fields = {hazard_category_id:1, description:'Flooded road', latitude:23.75, longitude:90.4, reported_at:'2026-01-01T12:00:00+06:00', status:'verified', title:'not allowed'};
test('JSON hazard body uses only allowed fields and UTC timestamp', () => {
  assert.deepEqual(hazardCreateBody(fields),{hazard_category_id:1,description:'Flooded road',latitude:23.75,longitude:90.4,reported_at:'2026-01-01T06:00:00.000Z'});
});
test('multipart hazard body contains actual image and approved fields', async () => {
  const body = hazardCreateBody({...fields,image:new File(['image'],'photo.png',{type:'image/png'})});
  assert.equal(body.get('hazard_category_id'),'1');
  assert.equal(body.get('reported_at'),'2026-01-01T06:00:00.000Z');
  assert.equal(body.has('status'),false);
  assert.equal(body.get('image').name,'photo.png');
  assert.equal(await body.get('image').text(),'image');
});
test('nearby distance is geographic and missing position is not zero distance', () => {
  assert.equal(distanceKm(23,90,23,90),0);
  assert.ok(Math.abs(distanceKm(0,0,0,1)-111.195)<.01);
  assert.equal(withDistance([{latitude:23,longitude:90}],null)[0].distance_km,null);
});
