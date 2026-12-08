// 실제 agent.js + learner.js를 화면 없이 빠르게 돌려 학습을 검증합니다.
// 실행: node tests/learning.mjs
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const brain = new vm.Script(read('learner.js'));

// 무엇을 물어도 답하는 가짜 화면 요소
function element(store = {}) {
  const fn = () => element();
  return new Proxy(fn, {
    get(_, k) {
      if (k in store) return store[k];
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return [][Symbol.iterator].bind([]);
      if (k === 'getBoundingClientRect') return () => ({ left: 0, top: 0, width: 1000, height: 600 });
      if (k === 'children' || k === 'childNodes') return [];
      if (k === 'naturalWidth') return 0;
      if (k === 'complete') return false;
      return (store[k] = element());
    },
    set(_, k, v) { store[k] = v; return true; }
  });
}

function simulate({ minutes = 6, design = {} } = {}) {
  const els = {}, log = [];
  let frame, agent, clock = 0;
  const document = element({
    querySelector: s => (els[s] ??= element()), querySelectorAll: () => [],
    createElement: () => element(), createTextNode: () => element()
  });
  const sandbox = {
    document, console, URLSearchParams, location: { search: '' }, devicePixelRatio: 1,
    Image: function () { return element(); }, ResizeObserver: class { observe() {} },
    performance: { now: () => 0 }, localStorage: { getItem: () => 'ko', setItem() {} },
    addEventListener() {}, requestAnimationFrame: f => { frame = f; }
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  brain.runInContext(sandbox);
  const create = sandbox.RescueLearner.create, base = sandbox.RescueLearner.DESIGN;
  sandbox.RescueLearner.create = () => {
    agent = create({ ...base, ...design });
    const choose = agent.choose, learn = agent.learn;
    agent.choose = s => { const c = choose(s); log.push({ t: clock, s, ...c, reward: 0 }); return c; };
    agent.learn = e => { log.at(-1).reward = e.reward; log.at(-1).next = e.next; return learn(e); };
    return agent;
  };
  world.runInContext(sandbox);
  els['#enter'].onclick();
  // 자동 모드로 전환: 화면의 AUTO 버튼이 부르는 함수
  sandbox.__auto();
  for (let now = 0; now < minutes * 60000; now += 1000 / 30) { clock = now / 1000; frame(now); }
  return { log, agent };
}

// agent.js는 바깥에서 건드릴 수 없게 닫혀 있으므로, 시험할 때만 자동 모드 버튼을 꺼내 옵니다.
const source = read('agent.js').replace('render();display()}requestAnimationFrame', '}requestAnimationFrame').replace(/\}\)\(\);\s*$/, 'window.__auto=()=>modeButton.onclick();})();');
const world = new vm.Script(source);

const RUNS = 80, MIN = 8;
function trial(name, design) {
  const runs = Array.from({ length: RUNS }, () => simulate({ minutes: MIN, design }));
  const mean = f => runs.reduce((a, r) => a + f(r), 0) / RUNS;
  const perMinute = Array.from({ length: MIN }, (_, m) =>
    mean(r => r.log.filter(e => e.t >= m * 60 && e.t < (m + 1) * 60).reduce((a, e) => a + e.reward, 0)));
  const late = runs.flatMap(r => r.log.filter(e => e.t > (MIN - 2) * 60));
  console.log(`\n${name}\n  분당 구조: ${perMinute.map(v => v.toFixed(1)).join('  ')}`);
  for (const s of ['IN', 'OUT', 'OUT_FED']) {
    const here = late.filter(e => e.s === s), share = a => Math.round(100 * here.filter(e => e.action === a).length / (here.length || 1));
    console.log(`  마지막 2분 ${s.padEnd(7)} (${String(here.length).padStart(4)}회)  집게→밖 ${share('CLAW_OUT')}%  집게→안 ${share('CLAW_IN')}%  사탕→밖 ${share('CANDY_OUT')}%  사탕→안 ${share('CANDY_IN')}%  대기 ${share('WAIT')}%`);
  }
  const candy = late.filter(e => e.action === 'CANDY_IN' && e.s !== 'IN' && e.next);
  console.log(`  상자에 넣은 사탕에 고양이가 들어온 비율 ${Math.round(100 * candy.filter(e => e.next === 'IN').length / (candy.length || 1))}%`);
  return { perMinute, runs };
}

const learned = trial('학습하는 에이전트', {});
const random = trial('학습 안 함 (계속 무작위)', { curiosityFloor: 1 });
const blind = trial('미래를 보지 않음 (foresight = 0)', { foresight: 0 });

const end = t => (t.perMinute.at(-1) + t.perMinute.at(-2)) / 2;
assert.ok(end(learned) > learned.perMinute[0] * 1.3, '시간이 지나면 구조가 빨라져야 한다');
assert.ok(end(learned) > end(random) * 1.3, '무작위보다 나아야 한다');
assert.ok(end(learned) > end(blind) * 1.3, '미래를 봐야 가두는 행동을 익힌다');
console.log('\n통과');
