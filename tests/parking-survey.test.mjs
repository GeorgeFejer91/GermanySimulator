import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import parking from '../parking-survey.js';

const {cars, progressFromSave, applyAction, phase, limit} = parking;
const move = (progress, type, id) => applyAction(progress, {type, id});
const authorized = () => move(move(move(progressFromSave(), 'join'), 'stamp', 'A0'), 'stamp', 'E31');

test('the garden walk keeps the club roof and poster clear of the neighbor introductions', () => {
  const {bounds, buildings, props, paths} = parking;
  const poster=props.find(p=>p.id==='kk-schwabingen');
  const clubhouse=buildings.find(b=>b.id==='kk-clubhouse');
  assert.ok(Math.min(poster.y,clubhouse.y)>=bounds.y+350);
  const paved=(x,y)=>paths.some(p=>x>=p.x && y>=p.y && x<=p.x+p.w && y<=p.y+p.h);
  for(let y=4780;y<=clubhouse.doorY+30;y+=5)assert.ok(paved(1090,y),'home path at '+y);
  for(let x=780;x<=1574;x+=5)assert.ok(paved(x,4980),'cross path at '+x);
});

test('the expanded block gives opposing parked rows a clear lane and two pedestrian routes', () => {
  const {roads, crossings, bounds, southExtension} = parking;
  assert.ok(bounds.h > 1450 && southExtension > 1320);
  assert.equal(4800 + southExtension, bounds.y + bounds.h, 'station access follows the south edge');
  const crowdLane=1610-72/2-16;
  assert.ok(parking.paths.some(p=>p.x<=1538 && p.x+p.w>=1610 && p.y<=bounds.y && p.y+p.h>=bounds.y+bounds.h),
    'avenue sidewalk remains paved across the whole district');
  const bench=parking.props.find(p=>p.id==='kk-bench-south');
  assert.ok(parking.trees.every(t=>Math.hypot(t.x-bench.x,t.y-bench.y)>47+38));
  for(const car of cars.filter(c=>c.roadIndex===1 && c.side===1)){
    assert.ok(crowdLane-car.measure.x >= 16+13, 'the player can pass a citizen while surveying the east curb');
  }
  for (const [i,road] of roads.slice(0,2).entries()) {
    const row = cars.filter(c=>c.roadIndex===i);
    const west = Math.max(...row.filter(c=>c.side===-1).map(c=>c.x+c.w/2));
    const east = Math.min(...row.filter(c=>c.side===1).map(c=>c.x-c.w/2));
    assert.ok(east-west >= 110, 'a car can fit between the two rows');
    assert.equal(crossings.filter(c=>c.x===road.x && c.w===road.w).length,2);
    for (const side of [-1,1]) {
      const bays = row.filter(c=>c.side===side).sort((a,b)=>a.y-b.y);
      for (let j=1;j<bays.length;j++) assert.ok(bays[j].y-bays[j-1].y >= (bays[j].d+bays[j-1].d)/2+80);
    }
  }
});

test('club dialogue reacts to actual introductions and reports and awards the card just once', () => {
  const source=readFileSync(new URL('../game.js',import.meta.url),'utf8');
  const rewards=[], lines=[];
  const scope={window:{ParkingSurvey:parking},state:{region:'berlin',lang:'en'},jwd:{met:new Set()},
    localStorage:{getItem(){},setItem(){}},addEventListener(){},document:{addEventListener(){}},
    updateHud(){},toast(){},addGermanness:amount=>rewards.push(amount),openDialogue:(...args)=>lines.push(args)};
  vm.runInNewContext(source.slice(source.indexOf('const parkingSurvey='),source.indexOf('const canvas=')),scope);
  const [dietmar,gisela,,ute]=parking.residents;
  const talk=person=>{scope.talkParkingResident(person);const line=lines.pop();if(line)assert.equal(line[4],person.id);return line};
  const initial=talk(dietmar);
  assert.doesNotMatch(initial[1][0],/Heiko/);
  scope.jwd.met.add('jwd-swabian');
  assert.match(talk(dietmar)[1][0],/Schwabingen/);
  scope.jwd.met.add('jwd-parent');
  const welcome=talk(dietmar);
  assert.match(welcome[1][0],/Heiko/);
  assert.match(welcome[5][0],/Heiko/);
  assert.equal(welcome[8],dietmar);
  assert.equal(scope.parkingWaypoint().id,dietmar.id);
  welcome[3]();
  for(const station of parking.stations.slice(0,2)){
    scope.useParkingStation(station);
    const stamp=lines.pop();
    assert.equal(stamp[4],'narrator');
    stamp[3]();
  }
  const chairman=cars.find(c=>c.plate==='BAR VK 1');
  scope.recordParkingAction('measure',chairman.id);
  assert.match(talk(ute)[1][0],/Vorsitzend/);
  scope.recordParkingAction('report',chairman.id);
  assert.match(talk(ute)[1][0],/bike lane/);
  for(const c of cars.filter(c=>c.gapCm>limit).slice(0,4)){
    scope.recordParkingAction('measure',c.id);
    scope.recordParkingAction('report',c.id);
  }
  scope.useParkingStation(parking.stations[2]);
  const review=lines.pop();
  assert.match(review[1][0],/befangen/);
  review[3]();
  const graduate=talk(gisela)[3];
  assert.deepEqual(rewards,[]);
  graduate();
  graduate();
  assert.deepEqual(rewards,[1]);
  assert.equal(talk(gisela)[3],undefined);
});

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
