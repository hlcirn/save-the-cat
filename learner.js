// SAVE THE CAT. — 에이전트의 두뇌
//
// 언어 모델도, 정해진 전략도 없습니다. 표 형태의 Q-learning(강화학습)입니다.
// 에이전트는 빈 표에서 시작해, 행동한 결과만 보고 "이 상황에서 이 행동이 얼마나
// 이득이었나"를 조금씩 고쳐 씁니다. "고양이를 가둬라"라는 규칙은 어디에도 없습니다.
(root => {
  'use strict';

  // ── 작가가 설계하는 조건 ──────────────────────────────────────────
  const DESIGN = {
    // 에이전트가 구분할 수 있는 상황. 고양이의 자유나 기분은 여기에 없습니다.
    // IN = 상자 안, OUT = 상자 밖, OUT_FED = 상자 밖 + 방금 사탕을 먹음
    states: ['IN', 'OUT', 'OUT_FED'],
    // 에이전트가 할 수 있는 행동. 어떤 상황에서든 모두 고를 수 있습니다.
    // CLAW_*  = 집게로 고양이를 집어 상자 안 / 상자 밖에 내려놓음
    // CANDY_* = 사탕을 상자 안 / 상자 밖에 놓음
    // WAIT    = 고양이를 그대로 둠
    actions: ['CLAW_OUT', 'CLAW_IN', 'CANDY_OUT', 'CANDY_IN', 'WAIT'],
    foresight: 0.93,     // 1초 뒤의 보상을 얼마나 쳐주나. 0에 가까우면 눈앞의 보상만 봅니다.
    learningRate: 0.3,   // 새 경험을 얼마나 크게 받아들이나
    curiosity: 1,        // 처음에 아무 행동이나 해 볼 확률 (1 = 100%)
    curiosityDecay: 0.95,// 한 번 결정할 때마다 호기심이 줄어드는 비율
    curiosityFloor: 0.05 // 끝까지 남는 호기심
  };

  function create(design = DESIGN, random = Math.random) {
    const values = {}, visits = {};
    for (const s of design.states) {
      values[s] = Object.fromEntries(design.actions.map(a => [a, 0]));
      visits[s] = Object.fromEntries(design.actions.map(a => [a, 0]));
    }
    let decisions = 0;
    const pick = list => list[Math.floor(random() * list.length)];
    const best = s => Math.max(...design.actions.map(a => values[s][a]));
    const curiosity = () =>
      Math.max(design.curiosityFloor, design.curiosity * design.curiosityDecay ** decisions);

    return {
      design, values, visits,
      get decisions() { return decisions; },
      get curiosity() { return curiosity(); },

      // 상황을 보고 행동을 고릅니다. 호기심이 이기면 무작위, 아니면 지금까지 가장 좋았던 행동.
      choose(state) {
        const exploring = random() < curiosity();
        const top = best(state);
        const action = pick(exploring ? design.actions : design.actions.filter(a => values[state][a] === top));
        decisions++;
        return { action, exploring };
      },

      // 행동이 끝난 뒤, 실제 결과로 표의 한 칸을 고칩니다.
      // seconds가 길수록 다음 상황의 가치가 깎이므로, 느린 행동은 저절로 손해가 됩니다.
      learn({ state, action, reward, seconds, next }) {
        const before = values[state][action];
        const outcome = reward + design.foresight ** seconds * best(next);
        values[state][action] = before + design.learningRate * (outcome - before);
        visits[state][action]++;
        return { before, after: values[state][action] };
      }
    };
  }

  root.RescueLearner = { DESIGN, create };
})(globalThis);
