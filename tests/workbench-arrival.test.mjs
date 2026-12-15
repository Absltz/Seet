import test from 'node:test';
import assert from 'node:assert/strict';
import { workbenchOrbitFrame, WORKBENCH_DURATION, HANDOFF_TIME } from '../src/workbenchMotion.mjs';
const config = { origin: { x: 950, y: 440 }, focus: { x: 716, y: 395 }, end: { x: 60, y: 110 }, exhibitRadius: 350, coreRadius: 85, startScale: .85, endScale: .08 };
const at = seconds => workbenchOrbitFrame(seconds / WORKBENCH_DURATION, config);
test('原模型从当前姿态移向画面中央，AI 核心在同一位置浮现并展开轨道', () => {
  const start = workbenchOrbitFrame(0, config);
  assert.equal(start.exhibit.x, config.origin.x);
  assert.equal(start.exhibit.y, config.origin.y);
  assert.equal(start.exhibitScale, 1);
  assert.equal(start.appearance, 0);
  assert.equal(start.yaw, 0);
  const middle = at(.54);
  assert.ok(middle.exhibit.x < start.exhibit.x && middle.exhibit.x > config.focus.x);
  assert.equal(middle.core.x, middle.exhibit.x);
  assert.ok(middle.appearance > 0 && middle.exhibitOpacity > 0 && middle.yaw > 0);
  assert.ok(middle.orbit > start.orbit && middle.orbit < 1);
  assert.equal(at(.9).core.x, config.focus.x);
  assert.equal(at(.9).coreScale, config.startScale);
  assert.equal(at(1).orbit, 1);
});
test('按实际包围半径留出三维间距，交接时不穿模', () => {
  for (const exhibitRadius of [160,350,520]) for (let step=0;step<=200;step++) {
    const frame = workbenchOrbitFrame(step/200,{...config,exhibitRadius});
    if (frame.exhibitScale < .015) continue;
    const a=frame.core,b=frame.exhibit;
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y,a.depth-b.depth) >= exhibitRadius*frame.exhibitScale+config.coreRadius*frame.coreScale/config.startScale, `radius=${exhibitRadius}, progress=${step/200}`);
  }
});
test('原模型连续缩小，AI 沿上弧线飞行并轻微回弹后准确落位', () => {
  let previous=workbenchOrbitFrame(0,config);
  for(let i=1;i<=360;i++) {
    const frame=workbenchOrbitFrame(i/360,config);
    assert.ok(frame.exhibitScale<=previous.exhibitScale);
    if (i/360*WORKBENCH_DURATION <= .89) assert.ok(frame.coreScale>=previous.coreScale);
    if (i/360*WORKBENCH_DURATION > .9 && i/360*WORKBENCH_DURATION <= 1.51)
      assert.ok(frame.coreScale<=previous.coreScale);
    assert.ok(Math.hypot(frame.core.x-previous.core.x,frame.core.y-previous.core.y)<30);
    assert.ok(Math.abs(frame.coreScale-previous.coreScale)<.02);
    previous=frame;
  }
  assert.equal(workbenchOrbitFrame(.7,config).exhibitScale,0);
  assert.ok(at(1.24).core.y < (config.focus.y + config.end.y)/2);
  assert.ok(at(1.64).core.y > config.end.y && at(1.64).core.y < config.end.y + 2);
  assert.ok(at(1.64).coreScale > config.endScale && at(1.64).coreScale < config.endScale * 1.07);
  assert.equal(at(1.85).coreScale, config.endScale);
  assert.deepEqual(previous.core,{x:60,y:110,depth:0});
  assert.equal(previous.coreScale,.08);
});
test('切页取得目标坐标时，模型位置和大小保持连续', () => {
  assert.deepEqual(at(HANDOFF_TIME),workbenchOrbitFrame(HANDOFF_TIME/WORKBENCH_DURATION,{...config,end:config.origin,endScale:1}));
  assert.deepEqual(workbenchOrbitFrame(.4,{...config,end:config.origin}),workbenchOrbitFrame(.4,config));
  const a=workbenchOrbitFrame(.3999,config).core,b=workbenchOrbitFrame(.4001,config).core;
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<2);
});
