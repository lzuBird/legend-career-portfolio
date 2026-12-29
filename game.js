"use strict";

const clubs = {
  harbor: { name: "铸港联", crest: "港", color: "#e6ad82", league: "沿海甲级联赛", strength: 86, rank: 3, wage: 950, role: 0, note: "争冠阵容厚，首季多半从板凳起步。" },
  cape: { name: "海岬竞技", crest: "岬", color: "#b6dce1", league: "沿海甲级联赛", strength: 76, rank: 7, wage: 680, role: 1, note: "中游球队有轮换空间，赛季表现会影响你的顺位。" },
  pine: { name: "松岭体育", crest: "松", color: "#c4e7a0", league: "沿海乙级联赛", strength: 68, rank: 12, wage: 420, role: 2, note: "上场机会最多，比赛环境和薪水更低。" },
  shore: { name: "北岸城", crest: "岸", color: "#e4cb83", league: "沿海乙级联赛", strength: 73, rank: 5, wage: 530, role: 1, note: "这支冲级队愿意培养新人，但前场位置需要竞争。" }
};

const roles = ["替补", "轮换", "主力"];
const offers = {
  standard: { name: "接受原报价", pay: 1, role: 0, years: 2, note: "两年合同，按俱乐部原计划起步。" },
  minutes: { name: "争取更多出场", pay: .85, role: 1, years: 1, note: "接受较低周薪，换取出场承诺和一年短约。" },
  wage: { name: "争取更高周薪", pay: 1.2, role: -1, years: 3, note: "争取更高收入，接受更长合约和更激烈的位置竞争。" }
};

const decisions = {
  train: { name: "加练临门一脚", note: "个人表现更容易突破，额外训练会损耗体能。", meta: "射门状态 +8 · 体能 −12", form: 8, fitness: -12, trust: 0 },
  team: { name: "主动承担前场逼抢", note: "多做球队需要的工作，争取教练增加你的上场时间。", meta: "教练信任 +9 · 体能 −6", form: 1, fitness: -6, trust: 9 },
  rest: { name: "减少加练，专注恢复", note: "保持健康，提高打完一个完整赛季的机会。", meta: "体能 +12", form: 0, fitness: 12, trust: 0 }
};

const steps = ["初次选队", "合同谈判", "赛季抉择", "赛季总结"];
const saveKey = "legend-career-first-season-v1";
const stage = document.getElementById("stage");
const profile = document.getElementById("profile");
const progress = document.getElementById("steps");
const resetButton = document.getElementById("restart");
const clamp = (value, lower, upper) => Math.min(upper, Math.max(lower, value));

function freshGame() {
  return { step: 0, name: "", club: "cape", offer: "standard", decision: "team", next: null };
}

function readSave() {
  try {
    const saved = JSON.parse(localStorage.getItem(saveKey));
    const valid = saved && Number.isInteger(saved.step) && saved.step >= 0 && saved.step <= 4 &&
      typeof saved.name === "string" && Object.hasOwn(clubs, saved.club) &&
      Object.hasOwn(offers, saved.offer) && Object.hasOwn(decisions, saved.decision) &&
      (saved.step < 4 || saved.next === "stay" || saved.next === "move" && saved.offer === "minutes");
    if (valid) return { ...saved, name: saved.name.slice(0, 18) };
  } catch {
    // A disabled or unavailable local save does not stop the demo.
  }
  return freshGame();
}

let game = readSave();

function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(game));
  } catch {
    // The current session remains playable without persistent storage.
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

function formatWage(amount) {
  return `€${amount.toLocaleString("en-US")}/周`;
}

function playerName() {
  return escapeHtml(game.name.trim() || "林川");
}

function contract() {
  const team = clubs[game.club];
  const offer = offers[game.offer];
  return {
    years: offer.years,
    role: clamp(team.role + offer.role, 0, roles.length - 1),
    wage: Math.round(team.wage * offer.pay / 5) * 5
  };
}

function seasonResult() {
  const team = clubs[game.club];
  const deal = contract();
  const choice = decisions[game.decision];
  const fitness = 79 + choice.fitness;
  const leagueMatches = 34;
  const missed = Math.max(0, Math.ceil((76 - fitness) / 3));
  const appearances = clamp(12 + deal.role * 8 + Math.round(choice.trust / 2) - missed, 1, leagueMatches);
  const goalRate = .15 + choice.form * .016 + (team.strength - 68) * .002;
  const goals = Math.round(appearances * goalRate);
  const assists = Math.round(appearances * (.09 + choice.trust * .007));
  const growth = clamp(1 + Math.floor((goals + assists + appearances / 4) / 7), 1, 5);
  const rank = clamp(team.rank - Math.floor((goals + assists) / 6), 1, 16);
  return { fitness, missed, appearances, goals, assists, growth, rank, prize: rank === 1 };
}

function nextOffer() {
  const deal = contract();
  const result = seasonResult();
  const nextClub = game.club === "harbor" ? "cape" : "harbor";
  const team = clubs[nextClub];
  const role = clamp(team.role + Math.floor((result.goals + result.assists) / 10), 0, 2);
  return { team, role, wage: Math.round(Math.max(team.wage, deal.wage * 1.08) / 5) * 5 };
}

function choiceButton({ id, selected, group, name, meta, note, crest = "" }) {
  return `<button class="choice" type="button" data-group="${group}" data-value="${id}" aria-pressed="${id === selected}">
    <span class="choice-title">${crest}${name}</span>
    <span class="choice-meta">${meta}</span>
    <span class="choice-note">${note}</span>
  </button>`;
}

function heading(eyebrow, title, description) {
  return `<p class="eyebrow">${eyebrow}</p>
    <h1 id="stage-title" tabindex="-1">${title}</h1>
    <p class="intro">${description}</p>`;
}

function clubStage() {
  const choices = Object.entries(clubs).map(([id, team]) => choiceButton({
    id, selected: game.club, group: "club", name: team.name,
    meta: `${roles[team.role]} · ${formatWage(team.wage)}`,
    note: `${team.league} · ${team.note}`,
    crest: `<span class="shield" style="--club:${team.color}" aria-hidden="true">${team.crest}</span>`
  }));
  return `${heading("首赛季试玩 · 2026/27", "第一份合同，签给谁？",
    "你是一名 16 岁的前锋。四支球队递来了报价。挑一支你愿意为它踢球的球队。")}
    <div class="fields"><label for="player-name">球员名字
      <input id="player-name" type="text" maxlength="18" placeholder="林川" autocomplete="off" value="${escapeHtml(game.name)}">
    </label></div>
    <div class="pick-grid" aria-label="球队报价">${choices.join("")}</div>
    <div class="bar"><button class="primary right" type="button" data-action="next">查看合同 →</button></div>`;
}

function negotiationStage() {
  const deal = contract();
  const choices = Object.entries(offers).map(([id, offer]) => {
    const team = clubs[game.club];
    const role = roles[clamp(team.role + offer.role, 0, 2)];
    return choiceButton({
      id, selected: game.offer, group: "offer", name: offer.name,
      meta: `${offer.years} 年 · ${role} · ${formatWage(Math.round(team.wage * offer.pay / 5) * 5)}`,
      note: offer.note
    });
  });
  return `${heading("签约谈判", `与${clubs[game.club].name}谈合同`,
    "选一项你愿意签下的条款。战术地位影响预计出场，合同长度决定赛季结束时能否自由转会。")}
    <div class="pick-grid three">${choices.join("")}</div>
    <div class="deal-preview" aria-live="polite">
      <p class="note">待签条款</p>
      <p><strong>${deal.years} 年 · ${roles[deal.role]} · ${formatWage(deal.wage)}</strong></p>
    </div>
    <div class="bar">
      <button class="text-button" type="button" data-action="back">返回选队</button>
      <button class="primary" type="button" data-action="next">签约并开始赛季 →</button>
    </div>`;
}

function decisionStage() {
  const choices = Object.entries(decisions).map(([id, decision]) => choiceButton({
    id, selected: game.decision, group: "decision", name: decision.name, meta: decision.meta, note: decision.note
  }));
  return `${heading("赛季中段", "教练问你，下半程怎么踢？",
    "杯赛和联赛连续开打。教练给你留下了加练、争取上场和恢复的空间。接下来只能选一个重点。")}
    <div class="pick-grid three">${choices.join("")}</div>
    <div class="bar">
      <span class="note">赛季按你的合同与选择结算</span>
      <button class="primary" type="button" data-action="next">踢完赛季 →</button>
    </div>`;
}

function stat(label, value) {
  return `<div class="stat"><span>${label}</span><strong>${value}</strong></div>`;
}

function resultStage() {
  const result = seasonResult();
  const deal = contract();
  const next = nextOffer();
  const team = clubs[game.club];
  const news = result.prize ? "你随队赢得了联赛冠军。" : `${team.name}最终排名联赛第 ${result.rank}。`;
  const move = deal.years === 1
    ? `<button class="choice" type="button" data-action="move"><span class="choice-title">转投${next.team.name}</span>
      <span class="choice-meta">${roles[next.role]} · ${formatWage(next.wage)}</span>
      <span class="choice-note">合同期满，可以自由加盟。</span></button>`
    : `<div class="choice"><span class="choice-title">已收到${next.team.name}关注</span>
      <span class="choice-meta">现合同还剩 ${deal.years - 1} 年</span>
      <span class="choice-note">本次试玩中，长约到期后才可自由转会。</span></div>`;
  const workload = result.missed ? `体能负担影响了 ${result.missed} 场可用性。` : "你保持了足够体能，赛季没有因疲劳少踢比赛。";
  return `${heading("2026/27 赛季总结", `${playerName()}的第一个赛季`, news)}
    <div class="stats-grid">${stat("出场", result.appearances)}${stat("进球", result.goals)}
      ${stat("助攻", result.assists)}${stat("永久能力", `+${result.growth}`)}</div>
    <div class="news"><p><strong>${decisions[game.decision].name}</strong></p>
      <p class="note">${workload} 初始战术地位为${roles[deal.role]}。</p></div>
    <h2 class="section-title">决定下个赛季去哪</h2>
    <div class="pick-grid">
      <button class="choice" type="button" data-action="stay"><span class="choice-title">留在${team.name}</span>
        <span class="choice-meta">${deal.years === 1 ? "接受续约" : "履行现有合同"}</span>
        <span class="choice-note">用这个赛季积累的出场与表现争取更稳定的位置。</span></button>
      ${move}
    </div>`;
}

function endingStage() {
  const next = game.next === "move" ? nextOffer().team : clubs[game.club];
  const result = seasonResult();
  return `${heading("首赛季试玩完成", `下一站，${next.name}`,
    `${playerName()}以 ${result.appearances} 场、${result.goals} 球、${result.assists} 助攻结束职业生涯首季，带着 ${64 + result.growth} 的能力值进入 17 岁赛季。`)}
    <div class="news"><p><strong>${game.next === "move" ? "自由转会" : "留队继续成长"}</strong></p>
      <p class="note">第一份合同和赛季中段的选择决定了你的出场、发展以及转会机会。</p></div>
    <div class="bar"><button class="primary" type="button" data-action="again">再踢一条生涯路线</button></div>`;
}

const screens = [clubStage, negotiationStage, decisionStage, resultStage, endingStage];

function updateProfile() {
  const team = game.step === 4 && game.next === "move" ? nextOffer().team : clubs[game.club];
  const result = game.step >= 3 ? seasonResult() : null;
  const age = game.step === 4 ? 17 : 16;
  const role = game.step === 4 && game.next === "move" ? nextOffer().role : contract().role;
  profile.innerHTML = `<div class="pitch" aria-hidden="true">
      <div class="pitch-lines"><i class="box left"></i><i class="box right-box"></i></div>
      <div class="kit" style="--club:${team.color}">19</div>
    </div><div class="profile-inner">
      <p class="eyebrow">球员档案</p><p class="profile-name">${playerName()}</p>
      <p class="profile-small">${age} 岁 · 前锋</p>
      <dl class="profile-rows">
        <div><dt>${game.step < 2 ? "意向球队" : "俱乐部"}</dt><dd>${team.name}</dd></div>
        <div><dt>永久能力</dt><dd>${64 + (result?.growth || 0)}</dd></div>
        <div><dt>战术地位</dt><dd>${roles[role]}</dd></div>
      </dl>
    </div>`;
}

function render({ focusStage = false, focusChoice = null } = {}) {
  progress.innerHTML = steps.map((label, index) => {
    const status = index === Math.min(game.step, 3) ? ' aria-current="step"' : index < game.step ? ' class="done"' : "";
    return `<li${status}><span aria-hidden="true">0${index + 1}</span>${label}</li>`;
  }).join("");
  stage.innerHTML = screens[game.step]();
  updateProfile();
  if (focusStage) document.getElementById("stage-title").focus();
  if (focusChoice) stage.querySelector(focusChoice)?.focus({ preventScroll: true });
}

function transition(step) {
  game.step = step;
  save();
  render({ focusStage: true });
}

function restart() {
  game = freshGame();
  transition(0);
}

stage.addEventListener("input", event => {
  if (event.target.id !== "player-name") return;
  game.name = event.target.value.slice(0, 18);
  save();
  updateProfile();
});

stage.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { action, group, value } = button.dataset;
  if (group) {
    if (group === "club" && game.club !== value) game.offer = "standard";
    game[group] = value;
    save();
    render({ focusChoice: `[data-group="${group}"][data-value="${value}"]` });
  } else if (action === "next") {
    transition(game.step + 1);
  } else if (action === "back") {
    transition(0);
  } else if (action === "stay" || action === "move") {
    game.next = action;
    transition(4);
  } else if (action === "again") {
    restart();
  }
});

resetButton.addEventListener("click", () => {
  if (game.step === 0 || window.confirm("清空本次试玩进度并重新开始？")) restart();
});

render();
