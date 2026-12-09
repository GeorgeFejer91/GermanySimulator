import {test} from 'node:test';
import assert from 'node:assert/strict';
import parking from '../parking-survey.js';

const {cars, progressFromSave, applyAction, phase, limit} = parking;
const move = (progress, type, id) => applyAction(progress, {type, id});
const authorized = () => move(move(move(progressFromSave(), 'join'), 'stamp', 'A0'), 'stamp', 'E31');

test('measurement and membership depend on the club paperwork in order', () => {
  const fresh = progressFromSave();
  const joined = move(fresh, 'join');
  assert.equal(phase(joined), 'A0');
  assert.equal(move(joined, 'stamp', 'E31'), joined);
  assert.equal(move(joined, 'measure', cars[0].id), joined);

  let progress = authorized();
  assert.equal(phase(progress), 'patrol');
  assert.equal(move(progress, 'stamp', 'C5'), progress);
  assert.equal(move(progress, 'report', cars[0].id), progress);

  const legal = cars.find(car => car.gapCm === limit);
  progress = move(progress, 'measure', legal.id);
  assert.equal(move(progress, 'measure', legal.id), progress);
  assert.equal(move(progress, 'report', legal.id), progress);

  for (const car of cars.filter(car => car.gapCm > limit).slice(0, 5)){
    progress = move(move(progress, 'measure', car.id), 'report', car.id);
    assert.equal(move(progress, 'report', car.id), progress);
  }
  assert.equal(progress.measured.length, 6);
  assert.equal(progress.reports.length, 5);
  assert.equal(phase(progress), 'C5');
  assert.equal(move(progress, 'graduate'), progress);
  progress = move(progress, 'stamp', 'C5');
  assert.equal(phase(progress), 'return');
  progress = move(progress, 'graduate');
  assert.equal(phase(progress), 'member');
  assert.equal(move(progress, 'graduate'), progress);
  assert.deepEqual(progressFromSave(JSON.parse(JSON.stringify(progress))), progress);
});

test('restore validates the old survey format and discards duplicate, illegal and unmeasured reports', () => {
  const progress = progressFromSave({
    version: 1, stage: 'patrol', measured: ['kk-01', 'kk-01', 'kk-02', 'invalid'],
    reports: ['kk-01', 'kk-01', 'kk-02', 'kk-03']
  });
  assert.equal(phase(progress), 'patrol');
  assert.deepEqual(progress.measured, ['kk-01', 'kk-02']);
  assert.deepEqual(progress.reports, ['kk-01']);
  assert.equal(phase(progressFromSave({version: 2, stage: 'member', permits: ['C5']})), 'A0');
});

test('car collision, displayed distance and curbside interaction use the same positions', () => {
  const {roads, crossings, playerReach, southExtension} = parking;
  assert.ok(parking.bounds.y + parking.bounds.h > 5360);
  assert.ok(parking.bounds.y + parking.bounds.h < 5360 + southExtension - 232);
  for (const car of cars){
    const road = roads[car.roadIndex];
    assert.ok(car.d >= 220 && car.d <= 240);
    const a=car.collisionRect;
    for(const other of cars.filter(other=>other!==car)){
      const b=other.collisionRect;
      assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y,car.id+" overlaps "+other.id);
    }
    const edge = car.side < 0 ? car.collisionRect.x : car.collisionRect.x + car.w;
    assert.ok(Math.abs(Math.abs(edge - car.curbX) * 2 - car.gapCm) < 1e-8);
    assert.ok(car.collisionRect.x > road.x && car.collisionRect.x + car.w < road.x + road.w);
    assert.ok(car.side * (car.x - car.measure.x) < 0);
    assert.ok(Math.abs(car.measure.x - car.curbX) > 16);
    assert.ok(!crossings.some(c => car.y + car.d / 2 > c.y && car.y - car.d / 2 < c.y + c.h));
    assert.equal(parking.targetAt(car.measure), car);
    assert.equal(parking.targetAt({x: car.measure.x, y: car.y + playerReach + 1}), null);
  }
});
