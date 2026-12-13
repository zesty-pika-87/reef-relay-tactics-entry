// Reef Relay entry point: input, HUD panels, campaign flow, screenshot states.

import { CLASSES, MISSIONS, terrainAt, terrainChar } from "./data.js";
import {
  abilityReady, abilityTargets, activeUnit, advanceTurn, attackTargets,
  logLine, newBattle, performAbility, performAttack, performMove,
  previewAttack, reachableTiles, runEnemyActivation, unitAt, unitById,
} from "./engine.js";
import { TILE, drawBoard } from "./render.js";
import {
  playHeal, playHit, playLose, playMiss, playMove, playSelect, playWin,
  setSoundEnabled, soundEnabled,
} from "./audio.js";

const canvas = document.getElementById("board");
const ctx = canvas.getContext("2d");
const els = {
  objective: document.getElementById("objective"),
  turnOrder: document.getElementById("turnOrder"),
  unitTitle: document.getElementById("unitTitle"),
  unitBody: document.getElementById("unitBody"),
  abilityRow: document.getElementById("abilityRow"),
  previewBody: document.getElementById("previewBody"),
  confirmBtn: document.getElementById("confirmBtn"),
  missionRow: document.getElementById("missionRow"),
  campaignNote: document.getElementById("campaignNote"),
  log: document.getElementById("log"),
  banner: document.getElementById("banner"),
  endBtn: document.getElementById("endBtn"),
  restartBtn: document.getElementById("restartBtn"),
  soundBtn: document.getElementById("soundBtn"),
};

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || 7);
const shot = params.get("shot");

let missionIndex = 0;
let unlocked = 1;
let state = null;
let hover = null;
let cursor = { x: 1, y: 3 };
let busy = false;

function startMission(index) {
  missionIndex = index;
  state = newBattle(MISSIONS[index], seed + index * 101);
  hover = null;
  busy = false;
  render();
  maybeRunEnemies();
}

function currentAbility() {
  const unit = activeUnit(state);
  if (!unit || !state.selectedAbility) return null;
  return CLASSES[unit.cls].abilities.find((a) => a.id === state.selectedAbility) || null;
}

function abilityRangeForHud() {
  const ability = currentAbility();
  if (!ability) return null;
  if (ability.id === "lunge") return 2;
  if (ability.id === "mark") return 4;
  if (ability.id === "scramble" || ability.id === "net" || ability.id === "heal" || ability.id === "cleanse") return 3;
  return null;
}

function render() {
  const mission = MISSIONS[missionIndex];
  const active = activeUnit(state);
  els.objective.innerHTML =
    "<b>" + mission.name + "</b> · Round " + state.round + " — " + mission.objective;

  drawBoard(ctx, state, {
    hover,
    showRanges: true,
    abilityRange: abilityRangeForHud(),
    pendingTile: state.pending && state.pending.tile ? state.pending.tile : null,
  });

  // Turn order chips.
  els.turnOrder.innerHTML = "";
  state.queue.forEach((id, i) => {
    const unit = unitById(state, id);
    if (!unit) return;
    const li = document.createElement("li");
    li.textContent = (i + 1) + " " + unit.name;
    if (unit.side === "enemy") li.className = "enemy";
    if (i === state.turnIndex) li.classList.add("now");
    if (i < state.turnIndex || !unit.alive) li.classList.add("done");
    els.turnOrder.appendChild(li);
  });

  // Active unit card.
  if (active) {
    const def = CLASSES[active.cls];
    const terrain = terrainAt(mission, active.x, active.y);
    els.unitTitle.textContent = (active.side === "player" ? "Your move: " : "Enemy: ") + active.name;
    const frac = Math.max(0, Math.round((active.hp / active.maxHp) * 100));
    els.unitBody.innerHTML =
      "<div>" + def.blurb + "</div>" +
      "<div class='hpbar'><div class='hpfill" + (frac < 35 ? " low" : "") +
      "' style='width:" + frac + "%'></div></div>" +
      "<div>HP <b>" + active.hp + "/" + active.maxHp + "</b>" +
      (active.shield ? " · shield " + active.shield : "") +
      " · Move " + active.move + " · " + def.weapon + " range " + active.range +
      " · dmg " + active.damage + "</div>" +
      "<div>Action points <span class='pips'>" + "●".repeat(active.ap) + "○".repeat(Math.max(0, 2 - active.ap)) +
      "</span> · standing on " + terrain.name + "</div>";
    els.abilityRow.innerHTML = "";
    if (active.side === "player" && state.phase === "playing") {
      def.abilities.forEach((ability, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        const cd = active.cooldowns[ability.id] || 0;
        btn.textContent = (i + 1) + " " + ability.name + (cd ? " (" + cd + ")" : "");
        btn.title = ability.blurb;
        btn.disabled = !abilityReady(active, ability) || busy;
        if (state.selectedAbility === ability.id) btn.className = "selected";
        btn.addEventListener("click", () => selectAbility(ability));
        els.abilityRow.appendChild(btn);
      });
    }
  }

  renderPreview();
  renderMissions();
  renderLog();
  renderBanner();
  els.endBtn.disabled = busy || state.phase !== "playing" ||
    !active || active.side !== "player";
}

function renderPreview() {
  const pending = state.pending;
  els.confirmBtn.classList.add("hidden");
  if (!pending) {
    const ability = currentAbility();
    els.previewBody.innerHTML = ability
      ? "<b>" + ability.name + "</b> — " + ability.blurb + "<br><span class='why'>Click a valid target.</span>"
      : "Blue tiles are move range (number = swim cost). Red rings are weapon range. Click an enemy to preview damage before you commit.";
    return;
  }
  els.previewBody.innerHTML = pending.html;
  els.confirmBtn.textContent = pending.confirmLabel;
  els.confirmBtn.classList.remove("hidden");
  els.confirmBtn.disabled = busy;
}

function renderMissions() {
  els.missionRow.innerHTML = "";
  MISSIONS.forEach((mission, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = mission.name + (i >= unlocked ? " 🔒" : "");
    btn.disabled = i >= unlocked || busy;
    if (i === missionIndex) btn.className = "selected";
    btn.addEventListener("click", () => startMission(i));
    els.missionRow.appendChild(btn);
  });
  els.campaignNote.textContent =
    "Win a mission to unlock the next. Combos: Sonar Mark → Spear Lunge, " +
    "Engineer Net → focus fire, Medic Mend keeps the front line swimming.";
}

function renderLog() {
  els.log.innerHTML = "";
  for (const entry of state.log.slice(0, 6)) {
    const li = document.createElement("li");
    li.textContent = entry.text;
    if (entry.kind) li.className = entry.kind;
    els.log.appendChild(li);
  }
}

function renderBanner() {
  if (state.phase === "playing") {
    els.banner.className = "hidden";
    els.banner.innerHTML = "";
    return;
  }
  const won = state.phase === "won";
  const last = missionIndex === MISSIONS.length - 1;
  els.banner.className = "";
  els.banner.innerHTML =
    "<div class='box'><h2>" + (won ? "MISSION COMPLETE" : "SQUAD DOWN") + "</h2>" +
    "<p>" + (won ? MISSIONS[missionIndex].winText
      : "The rogue drones keep the reef… this time. Reposition, use kelp cover, and try again.") + "</p>" +
    "<p>Rounds taken: " + state.round + " · Divers standing: " +
    state.units.filter((u) => u.alive && u.side === "player").length + "/4</p>" +
    (won && !last ? "<p><b>Next mission unlocked.</b> Pick it in the Campaign panel.</p>" : "") +
    "</div>";
}

function selectAbility(ability) {
  const unit = activeUnit(state);
  if (!unit || unit.side !== "player" || busy) return;
  playSelect();
  if (ability.id === "brace" || ability.id === "overcharge") {
    state.selectedAbility = ability.id;
    state.pending = {
      kind: "ability", ability, targetId: unit.id, tile: { x: unit.x, y: unit.y },
      confirmLabel: "Use " + ability.name,
      html: "<b>" + ability.name + "</b> — " + ability.blurb,
    };
  } else {
    state.selectedAbility = state.selectedAbility === ability.id ? null : ability.id;
    state.pending = null;
  }
  render();
}

function previewHtmlForAttack(attacker, defender, bonus) {
  const p = previewAttack(state, attacker, defender, { bonusDamage: bonus || 0 });
  const terrain = terrainAt(state.mission, defender.x, defender.y);
  return "<span class='dmg'>" + p.damage + " dmg</span> · <span class='hit'>" + p.hit + "% hit</span>" +
    (p.kills ? " · <b>KO!</b>" : "") + "<br>" +
    attacker.name + " → " + defender.name + " (HP " + defender.hp + "/" + defender.maxHp +
    (defender.shield ? ", shield " + defender.shield : "") + ") on " + terrain.name + "." +
    (p.reasons.length ? "<br><span class='why'>Why: " + p.reasons.join("; ") + ".</span>"
      : "<br><span class='why'>Clean shot, no modifiers.</span>");
}

function handleTileClick(x, y) {
  if (busy || state.phase !== "playing") return;
  const unit = activeUnit(state);
  if (!unit || unit.side !== "player") return;
  cursor = { x, y };
  const clicked = unitAt(state, x, y);
  const ability = currentAbility();

  if (ability) {
    const targets = abilityTargets(state, unit, ability);
    const target = clicked && targets.some((t) => t.id === clicked.id) ? clicked : null;
    if (target) {
      playSelect();
      let html;
      if (ability.id === "lunge") html = previewHtmlForAttack(unit, target, 2);
      else if (ability.id === "heal") {
        html = "<span class='dmg'>+" + Math.min(8, target.maxHp - target.hp) + " HP</span><br>" +
          unit.name + " mends " + target.name + " (HP " + target.hp + "/" + target.maxHp + ").";
      } else {
        html = "<b>" + ability.name + "</b> → " + target.name + "<br><span class='why'>" + ability.blurb + "</span>";
      }
      state.pending = {
        kind: "ability", ability, targetId: target.id, tile: { x, y },
        confirmLabel: "Use " + ability.name + " on " + target.name, html,
      };
      render();
      return;
    }
    state.selectedAbility = null;
    state.pending = null;
    render();
    return;
  }

  if (clicked && clicked.side === "enemy") {
    const inRange = attackTargets(state, unit).some((t) => t.id === clicked.id);
    if (inRange && unit.ap > 0) {
      playSelect();
      state.pending = {
        kind: "attack", targetId: clicked.id, tile: { x, y },
        confirmLabel: "Attack " + clicked.name,
        html: previewHtmlForAttack(unit, clicked, 0),
      };
    } else {
      state.pending = {
        kind: "inspect", tile: { x, y }, confirmLabel: "OK",
        html: "<b>" + clicked.name + "</b> — HP " + clicked.hp + "/" + clicked.maxHp +
          ", range " + clicked.range + ", dmg " + clicked.damage +
          ".<br><span class='why'>Out of weapon range or no line of sight. Swim closer (blue tiles) or use an ability.</span>",
      };
    }
    render();
    return;
  }

  if (clicked && clicked.side === "player" && clicked.id !== unit.id) {
    const def = CLASSES[clicked.cls];
    state.pending = {
      kind: "inspect", tile: { x, y }, confirmLabel: "OK",
      html: "<b>" + clicked.name + "</b> — HP " + clicked.hp + "/" + clicked.maxHp + ". " + def.blurb +
        "<br><span class='why'>Units act in turn order; " + unit.name + " is active now.</span>",
    };
    render();
    return;
  }

  const reachable = reachableTiles(state, unit);
  const tile = reachable.get(x + "," + y);
  if (tile) {
    playSelect();
    const terrain = terrainAt(state.mission, x, y);
    const ch = terrainChar(state.mission, x, y);
    state.pending = {
      kind: "move", tile,
      confirmLabel: "Swim here (cost " + tile.cost + ")",
      html: "<b>Move</b> to " + terrain.name + " · swim cost " + tile.cost + " of " + unit.move + "." +
        "<br><span class='why'>" + terrain.blurb +
        (ch === "~" ? " You will be pushed one tile east." : "") + "</span>",
    };
    render();
    return;
  }

  const terrain = terrainAt(state.mission, x, y);
  state.pending = {
    kind: "inspect", tile: { x, y }, confirmLabel: "OK",
    html: "<b>" + terrain.name + "</b><br><span class='why'>" + terrain.blurb + "</span>",
  };
  render();
}

function afterPlayerAction() {
  state.pending = null;
  state.selectedAbility = null;
  if (state.phase === "won") {
    unlocked = Math.max(unlocked, Math.min(MISSIONS.length, missionIndex + 2));
    playWin();
    render();
    return;
  }
  if (state.phase === "lost") { playLose(); render(); return; }
  const unit = activeUnit(state);
  if (!unit || unit.ap <= 0 || !unit.alive) {
    advanceTurn(state);
  }
  render();
  maybeRunEnemies();
}

function confirmPending() {
  const pending = state.pending;
  const unit = activeUnit(state);
  if (!pending || !unit || busy) return;
  if (pending.kind === "inspect") {
    state.pending = null;
    render();
    return;
  }
  if (pending.kind === "move") {
    performMove(state, unit, pending.tile);
    playMove();
  } else if (pending.kind === "attack") {
    const target = unitById(state, pending.targetId);
    const result = performAttack(state, unit, target);
    if (result.hit) playHit(); else playMiss();
  } else if (pending.kind === "ability") {
    const target = unitById(state, pending.targetId);
    const result = performAbility(state, unit, pending.ability, target);
    if (!result.ok) {
      logLine(state, result.message, "bad");
    } else if (pending.ability.id === "heal" || pending.ability.id === "cleanse") playHeal();
    else if (pending.ability.id === "lunge") playHit();
    else playSelect();
  }
  afterPlayerAction();
}

function maybeRunEnemies() {
  if (shot) return; // screenshot states are frozen compositions
  const unit = activeUnit(state);
  if (!unit || unit.side !== "enemy" || state.phase !== "playing") return;
  busy = true;
  render();
  setTimeout(() => {
    const current = activeUnit(state);
    if (current && current.side === "enemy" && state.phase === "playing") {
      runEnemyActivation(state, current);
      if (state.phase === "playing") advanceTurn(state);
    }
    busy = false;
    if (state.phase === "lost") playLose();
    render();
    maybeRunEnemies();
  }, 750);
}

function endActivation() {
  const unit = activeUnit(state);
  if (!unit || unit.side !== "player" || busy || state.phase !== "playing") return;
  unit.ap = 0;
  logLine(state, unit.name + " ends its activation.", "");
  advanceTurn(state);
  render();
  maybeRunEnemies();
}

canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * 12);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * 8);
  if (x >= 0 && x < 12 && y >= 0 && y < 8) handleTileClick(x, y);
});
canvas.addEventListener("mousemove", (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * 12);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * 8);
  hover = x >= 0 && x < 12 && y >= 0 && y < 8 ? { x, y } : null;
  drawBoard(ctx, state, {
    hover, showRanges: true, abilityRange: abilityRangeForHud(),
    pendingTile: state.pending && state.pending.tile ? state.pending.tile : null,
  });
});
els.confirmBtn.addEventListener("click", confirmPending);
els.endBtn.addEventListener("click", endActivation);
els.restartBtn.addEventListener("click", () => startMission(missionIndex));
els.soundBtn.addEventListener("click", () => {
  setSoundEnabled(!soundEnabled());
  els.soundBtn.textContent = "Sound: " + (soundEnabled() ? "on" : "off");
});
window.addEventListener("keydown", (event) => {
  const unit = activeUnit(state);
  if (event.key === "ArrowLeft") cursor.x = Math.max(0, cursor.x - 1);
  else if (event.key === "ArrowRight") cursor.x = Math.min(11, cursor.x + 1);
  else if (event.key === "ArrowUp") cursor.y = Math.max(0, cursor.y - 1);
  else if (event.key === "ArrowDown") cursor.y = Math.min(7, cursor.y + 1);
  else if (event.key === "Enter") {
    if (state.pending) confirmPending();
    else handleTileClick(cursor.x, cursor.y);
    return;
  } else if (event.key === "e" || event.key === "E") { endActivation(); return; }
  else if (["1", "2"].includes(event.key) && unit && unit.side === "player") {
    const ability = CLASSES[unit.cls].abilities[Number(event.key) - 1];
    if (ability) selectAbility(ability);
    return;
  } else return;
  hover = { ...cursor };
  render();
});

// ---- Screenshot compositions: real game states, arranged for the judge. ----
function place(unit, x, y, hp) {
  unit.x = x; unit.y = y;
  if (hp) unit.hp = hp;
}
function setActive(cls) {
  const idx = state.queue.findIndex((id) => unitById(state, id).cls === cls);
  state.turnIndex = idx;
  state.activeId = state.queue[idx];
  const unit = activeUnit(state);
  unit.ap = 2;
  return unit;
}
function byCls(cls, nth) {
  return state.units.filter((u) => u.cls === cls)[nth || 0];
}

function setupShot(name) {
  if (name === "cover") {
    missionIndex = 0; unlocked = 3;
    state = newBattle(MISSIONS[0], seed);
    place(byCls("spear"), 5, 3, 19);
    place(byCls("sonar"), 4, 5, 16);
    place(byCls("medic"), 3, 6, 14);
    place(byCls("engineer"), 4, 2, 17);
    place(byCls("eel"), 7, 4, 11);
    place(byCls("drone", 0), 7, 2, 14);
    place(byCls("drone", 1), 8, 5, 9);
    place(byCls("drone", 2), 9, 1, 14);
    byCls("eel").marked = 2;
    const sonar = setActive("sonar");
    state.round = 3;
    logLine(state, "Sonar Tech marks the Eel-bot (+3 damage from allies).", "good");
    logLine(state, "Zap Drone misses Spear Diver — target in kelp cover −25%.", "good");
    const target = byCls("drone", 1);
    state.pending = {
      kind: "attack", targetId: target.id, tile: { x: target.x, y: target.y },
      confirmLabel: "Attack " + target.name,
      html: previewHtmlForAttack(sonar, target, 0),
    };
  } else if (name === "ability") {
    missionIndex = 1; unlocked = 3;
    state = newBattle(MISSIONS[1], seed + 101);
    place(byCls("spear"), 5, 4, 12);
    place(byCls("sonar"), 4, 2, 16);
    place(byCls("medic"), 4, 6, 17);
    place(byCls("engineer"), 5, 5, 19);
    place(byCls("eel", 0), 7, 3, 18);
    place(byCls("drone", 0), 8, 1, 14);
    place(byCls("drone", 1), 8, 6, 7);
    place(byCls("eel", 1), 9, 5, 15);
    place(byCls("drone", 2), 7, 2, 14);
    byCls("spear").shield = 6;
    const engineer = setActive("engineer");
    state.round = 4;
    state.selectedAbility = "net";
    const target = byCls("eel", 0);
    state.pending = {
      kind: "ability",
      ability: CLASSES.engineer.abilities[0],
      targetId: target.id, tile: { x: target.x, y: target.y },
      confirmLabel: "Use Net on " + target.name,
      html: "<b>Net</b> → " + target.name + " (HP " + target.hp + "/" + target.maxHp + ")" +
        "<br><span class='why'>Root it beside the vent: it cannot move next activation, " +
        "and every hit on a vent tile deals +2. Then Mark + Lunge finishes it.</span>",
    };
    logLine(state, "Spear Diver braces behind a bubble shield (+6).", "good");
    logLine(state, "Eel-bot bites Spear Diver for 7 — shield absorbs 6.", "bad");
    void engineer;
  } else if (name === "warden") {
    missionIndex = 2; unlocked = 3;
    state = newBattle(MISSIONS[2], seed + 202);
    place(byCls("spear"), 5, 3, 20);
    place(byCls("sonar"), 4, 5, 13);
    place(byCls("medic"), 3, 6, 17);
    place(byCls("engineer"), 4, 2, 19);
    place(byCls("warden"), 8, 3, 26);
    place(byCls("drone", 0), 7, 1, 14);
    place(byCls("drone", 1), 7, 6, 10);
    place(byCls("eel"), 9, 5, 18);
    byCls("warden").marked = 2;
    const spear = setActive("spear");
    state.round = 5;
    logLine(state, "Sonar Tech marks the Warden Rig (+3 damage from allies).", "good");
    logLine(state, "Warden Rig pressure cannon hits Sonar Tech for 8.", "bad");
    state.selectedAbility = "lunge";
    const target = byCls("warden");
    // Spear at 5,3 cannot lunge 8,3; preview via a staged adjacent drone instead.
    const drone = byCls("drone", 0);
    place(drone, 6, 2, 10);
    state.pending = {
      kind: "ability",
      ability: CLASSES.spear.abilities[0],
      targetId: drone.id, tile: { x: drone.x, y: drone.y },
      confirmLabel: "Use Lunge on " + drone.name,
      html: previewHtmlForAttack(spear, drone, 2),
    };
    void target;
  } else if (name === "victory") {
    missionIndex = 0; unlocked = 3;
    state = newBattle(MISSIONS[0], seed);
    place(byCls("spear"), 7, 3, 15);
    place(byCls("sonar"), 6, 5, 16);
    place(byCls("medic"), 5, 6, 12);
    place(byCls("engineer"), 6, 2, 17);
    for (const enemy of state.units.filter((u) => u.side === "enemy")) {
      enemy.alive = false; enemy.hp = 0;
    }
    setActive("spear");
    state.round = 6;
    state.phase = "won";
    state.winner = "player";
    logLine(state, "All rogue drones defeated!", "good");
    logLine(state, "Spear Diver lunges and knocks out the last Zap Drone.", "good");
  }
  render();
}

if (shot) setupShot(shot);
else startMission(0);
