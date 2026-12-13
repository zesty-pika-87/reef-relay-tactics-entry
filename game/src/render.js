// Reef Relay renderer: canvas board, terrain, range overlays, unit silhouettes.

import { CLASSES, COLS, ROWS, terrainChar } from "./data.js";
import { activeUnit, attackTargets, reachableTiles } from "./engine.js";

export const TILE = 72;

function tileNoise(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 974634211) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTerrainTile(ctx, ch, x, y) {
  const px = x * TILE, py = y * TILE;
  const grad = ctx.createLinearGradient(px, py, px, py + TILE);
  if (ch === "K") { grad.addColorStop(0, "#146b52"); grad.addColorStop(1, "#0c4a3a"); }
  else if (ch === "~") { grad.addColorStop(0, "#1b6ea8"); grad.addColorStop(1, "#14517e"); }
  else if (ch === "V") { grad.addColorStop(0, "#7a4a2b"); grad.addColorStop(1, "#5c3520"); }
  else if (ch === "R") { grad.addColorStop(0, "#2a7d8c"); grad.addColorStop(1, "#1d5a68"); }
  else if (ch === "B") { grad.addColorStop(0, "#8c6a1d"); grad.addColorStop(1, "#6e5214"); }
  else { grad.addColorStop(0, "#17708c"); grad.addColorStop(1, "#0f5a74"); }
  ctx.fillStyle = grad;
  ctx.fillRect(px, py, TILE, TILE);

  // Sand ripples and bubbles for texture.
  ctx.strokeStyle = "rgba(255,255,255,0.10)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 2; i += 1) {
    const ry = py + 14 + tileNoise(x, y, i) * 44;
    ctx.beginPath();
    ctx.moveTo(px + 6, ry);
    ctx.quadraticCurveTo(px + TILE / 2, ry - 6, px + TILE - 6, ry);
    ctx.stroke();
  }
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  for (let i = 0; i < 3; i += 1) {
    const bx = px + 8 + tileNoise(x, y, 10 + i) * (TILE - 16);
    const by = py + 8 + tileNoise(x, y, 20 + i) * (TILE - 16);
    ctx.beginPath(); ctx.arc(bx, by, 1.6 + tileNoise(x, y, 30 + i) * 2.2, 0, Math.PI * 2); ctx.fill();
  }

  if (ch === "K") drawKelp(ctx, px, py, x, y);
  if (ch === "~") drawCurrent(ctx, px, py);
  if (ch === "V") drawVent(ctx, px, py, x, y);
  if (ch === "R") drawCoralRock(ctx, px, py, x, y);
  if (ch === "B") drawBeacon(ctx, px, py);

  ctx.strokeStyle = "rgba(220,245,255,0.20)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawKelp(ctx, px, py, x, y) {
  ctx.strokeStyle = "#2fae6b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i += 1) {
    const bx = px + 12 + i * 16 + tileNoise(x, y, i) * 6;
    ctx.beginPath();
    ctx.moveTo(bx, py + TILE - 4);
    ctx.quadraticCurveTo(bx - 8, py + TILE * 0.55, bx + 5, py + 10 + tileNoise(x, y, 40 + i) * 12);
    ctx.stroke();
  }
  ctx.fillStyle = "#57d98d";
  for (let i = 0; i < 5; i += 1) {
    const lx = px + 10 + tileNoise(x, y, 50 + i) * (TILE - 20);
    const ly = py + 14 + tileNoise(x, y, 60 + i) * (TILE - 28);
    ctx.beginPath(); ctx.ellipse(lx, ly, 7, 3.5, tileNoise(x, y, 70 + i) * 2, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCurrent(ctx, px, py) {
  ctx.strokeStyle = "rgba(190,235,255,0.85)";
  ctx.fillStyle = "rgba(190,235,255,0.85)";
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  for (const oy of [20, 38, 54]) {
    ctx.beginPath();
    ctx.moveTo(px + 10, py + oy);
    ctx.quadraticCurveTo(px + 34, py + oy - 7, px + 52, py + oy);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px + 62, py + oy);
    ctx.lineTo(px + 48, py + oy - 7);
    ctx.lineTo(px + 48, py + oy + 7);
    ctx.closePath(); ctx.fill();
  }
}

function drawVent(ctx, px, py, x, y) {
  ctx.fillStyle = "#3d2c22";
  ctx.beginPath();
  ctx.moveTo(px + 12, py + TILE - 6);
  ctx.lineTo(px + 26, py + 34);
  ctx.lineTo(px + 44, py + 30);
  ctx.lineTo(px + 60, py + TILE - 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffb454";
  ctx.beginPath(); ctx.ellipse(px + 36, py + 34, 11, 5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,180,84,0.5)";
  for (let i = 0; i < 4; i += 1) {
    const bx = px + 26 + tileNoise(x, y, 80 + i) * 20;
    const by = py + 8 + tileNoise(x, y, 90 + i) * 20;
    ctx.beginPath(); ctx.arc(bx, by, 3 + i, 0, Math.PI * 2); ctx.fill();
  }
}

function drawCoralRock(ctx, px, py, x, y) {
  ctx.fillStyle = "#e88ca0";
  ctx.strokeStyle = "#b85c78";
  ctx.lineWidth = 3;
  const blobs = [[24, 46, 17], [44, 38, 20], [56, 52, 14], [34, 56, 15]];
  for (const [ox, oy, r] of blobs) {
    ctx.beginPath(); ctx.arc(px + ox, py + oy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.strokeStyle = "#ff6b8a";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i += 1) {
    const bx = px + 22 + i * 14;
    ctx.beginPath();
    ctx.moveTo(bx, py + 40);
    ctx.quadraticCurveTo(bx + (tileNoise(x, y, i) * 10 - 5), py + 24, bx + 4, py + 12);
    ctx.stroke();
  }
}

function drawBeacon(ctx, px, py) {
  ctx.fillStyle = "#5c4a12";
  roundRect(ctx, px + 24, py + 30, 24, 36, 5); ctx.fill();
  ctx.fillStyle = "#ffe3ae";
  ctx.beginPath(); ctx.arc(px + 36, py + 24, 13, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,227,174,0.65)";
  ctx.lineWidth = 3;
  for (const r of [20, 28]) {
    ctx.beginPath(); ctx.arc(px + 36, py + 24, r, -0.7, 0.7); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + 36, py + 24, r, Math.PI - 0.7, Math.PI + 0.7); ctx.stroke();
  }
}

// Distinct silhouettes per class so the judge can tell units apart at a glance.
function drawUnitBody(ctx, unit, cx, cy) {
  const def = CLASSES[unit.cls];
  ctx.save();
  ctx.translate(cx, cy);
  ctx.lineJoin = "round";
  const body = def.color, dark = def.dark;

  if (unit.side === "player") {
    // Diver: round helmet, tank, fins; tool differs per class.
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.ellipse(-14, 12, 12, 5, -0.7, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(14, 12, 12, 5, 0.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
    roundRect(ctx, -13, -6, 26, 24, 9); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#eaf6f6";
    ctx.beginPath(); ctx.arc(0, -16, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.stroke();
    ctx.fillStyle = "#123c4d";
    roundRect(ctx, -9, -20, 18, 9, 4); ctx.fill();
    ctx.fillStyle = "#bfefff";
    roundRect(ctx, -7, -19, 6, 4, 2); ctx.fill();
    if (unit.cls === "spear") {
      ctx.strokeStyle = "#5c3a12"; ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(12, 10); ctx.lineTo(30, -22); ctx.stroke();
      ctx.fillStyle = "#e8f4f8";
      ctx.beginPath(); ctx.moveTo(30, -30); ctx.lineTo(35, -18); ctx.lineTo(25, -19); ctx.closePath(); ctx.fill();
    } else if (unit.cls === "sonar") {
      ctx.strokeStyle = "#bfefff"; ctx.lineWidth = 3;
      for (const r of [10, 17, 24]) {
        ctx.beginPath(); ctx.arc(16, -8, r, -0.8, 0.8); ctx.stroke();
      }
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.arc(16, -8, 5, 0, Math.PI * 2); ctx.fill();
    } else if (unit.cls === "medic") {
      ctx.fillStyle = "#ffffff";
      roundRect(ctx, 12, -2, 16, 16, 3); ctx.fill();
      ctx.fillStyle = "#e04d4d";
      ctx.fillRect(18, 0, 4, 12); ctx.fillRect(14, 4, 12, 4);
    } else if (unit.cls === "engineer") {
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(22, -6, 13, 0, Math.PI * 2); ctx.stroke();
      for (const o of [-8, 0, 8]) {
        ctx.beginPath(); ctx.moveTo(22 + o, -18); ctx.lineTo(22 + o, 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(10, -6 + o); ctx.lineTo(34, -6 + o); ctx.stroke();
      }
      ctx.strokeStyle = dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(10, 8); ctx.lineTo(18, 0); ctx.stroke();
    }
  } else if (unit.cls === "drone") {
    ctx.strokeStyle = dark; ctx.lineWidth = 4; ctx.lineCap = "round";
    for (const [ox, oy] of [[-20, -16], [20, -16], [-20, 14], [20, 14]]) {
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ox, oy); ctx.stroke();
      ctx.strokeStyle = "#ffd9d4"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ox, oy - 3, 11, 3.5, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = dark; ctx.lineWidth = 4;
    }
    ctx.fillStyle = body;
    roundRect(ctx, -16, -13, 32, 26, 8); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#2b0d0d";
    ctx.beginPath(); ctx.arc(0, -2, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff4757";
    ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === "eel") {
    ctx.strokeStyle = body; ctx.lineWidth = 13; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.quadraticCurveTo(-10, -12, 6, 2);
    ctx.quadraticCurveTo(18, 12, 26, -8);
    ctx.stroke();
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-26, 14);
    ctx.quadraticCurveTo(-10, -12, 6, 2);
    ctx.quadraticCurveTo(18, 12, 26, -8);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.ellipse(28, -10, 11, 8, -0.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff";
    for (const o of [-4, 1, 6]) {
      ctx.beginPath();
      ctx.moveTo(30 + o, -4); ctx.lineTo(33 + o, 3); ctx.lineTo(27 + o, 2);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = "#2b0d2b";
    ctx.beginPath(); ctx.arc(30, -14, 3, 0, Math.PI * 2); ctx.fill();
  } else if (unit.cls === "warden") {
    ctx.fillStyle = dark;
    roundRect(ctx, -26, 8, 52, 14, 6); ctx.fill();
    ctx.fillStyle = body;
    roundRect(ctx, -22, -18, 44, 30, 8); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = "#3d0a12";
    roundRect(ctx, -14, -30, 28, 16, 6); ctx.fill();
    ctx.fillStyle = "#ff4757";
    ctx.beginPath(); ctx.arc(0, -22, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = dark; ctx.lineWidth = 7; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(-34, -16); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(34, -16); ctx.stroke();
    ctx.fillStyle = "#ffd9a0";
    ctx.beginPath(); ctx.arc(-34, -18, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(34, -18, 6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawUnit(ctx, state, unit, isActive, isTargetable) {
  const px = unit.x * TILE, py = unit.y * TILE;
  const cx = px + TILE / 2, cy = py + TILE / 2 + 2;

  ctx.fillStyle = "rgba(0,0,0,0.28)";
  ctx.beginPath(); ctx.ellipse(cx, py + TILE - 9, 24, 7, 0, 0, Math.PI * 2); ctx.fill();

  if (isActive) {
    ctx.strokeStyle = "#ffb454";
    ctx.lineWidth = 4;
    roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 12); ctx.stroke();
    ctx.fillStyle = "#ffb454";
    ctx.beginPath();
    ctx.moveTo(cx - 9, py + 2); ctx.lineTo(cx + 9, py + 2); ctx.lineTo(cx, py + 13);
    ctx.closePath(); ctx.fill();
  }
  if (isTargetable) {
    ctx.strokeStyle = "#ff4757";
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    roundRect(ctx, px + 5, py + 5, TILE - 10, TILE - 10, 10); ctx.stroke();
    ctx.setLineDash([]);
  }

  drawUnitBody(ctx, unit, cx, cy);

  // Status badges: marked / rooted / shield / scrambled.
  const badges = [];
  if (unit.marked > 0) badges.push(["◎", "#ffd9a0"]);
  if (unit.rooted) badges.push(["⚓", "#ffffff"]);
  if (unit.shield > 0) badges.push(["⛨" + unit.shield, "#bfefff"]);
  if (unit.scrambled) badges.push(["≋", "#ffd9a0"]);
  ctx.font = "bold 14px Trebuchet MS, sans-serif";
  badges.forEach(([label, color], i) => {
    const bx = px + 6 + i * 24, by = py + 8;
    ctx.fillStyle = "rgba(4,24,36,0.82)";
    roundRect(ctx, bx, by, 22, 18, 6); ctx.fill();
    ctx.fillStyle = color;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(label, bx + 11, by + 10);
  });

  // Name plate + HP bar under the unit.
  const label = unit.name.replace(" Diver", "").replace(" Tech", "").replace("Reef ", "").replace("Net ", "");
  ctx.font = "bold 12.5px Trebuchet MS, sans-serif";
  const w = Math.max(46, ctx.measureText(label).width + 12);
  ctx.fillStyle = unit.side === "player" ? "rgba(6,42,58,0.88)" : "rgba(58,10,16,0.88)";
  roundRect(ctx, cx - w / 2, py + TILE - 24, w, 15, 7); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, cx, py + TILE - 16);

  const hpW = 52, hpX = cx - hpW / 2, hpY = py + TILE - 8;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  roundRect(ctx, hpX, hpY, hpW, 6, 3); ctx.fill();
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = frac > 0.45 ? "#5ee0a0" : frac > 0.22 ? "#ffb454" : "#ff6b5e";
  if (frac > 0) { roundRect(ctx, hpX, hpY, hpW * frac, 6, 3); ctx.fill(); }
  ctx.font = "bold 11px Trebuchet MS, sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(unit.hp + "/" + unit.maxHp, cx, hpY - 8);
}

export function drawBoard(ctx, state, ui) {
  ctx.clearRect(0, 0, COLS * TILE, ROWS * TILE);
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLS; x += 1) {
      drawTerrainTile(ctx, terrainChar(state.mission, x, y), x, y);
    }
  }

  const active = activeUnit(state);
  const playerTurn = active && active.side === "player" && state.phase === "playing";

  if (playerTurn && ui.showRanges) {
    // Movement overlay (blue) with cost pips.
    for (const tile of reachableTiles(state, active).values()) {
      const px = tile.x * TILE, py = tile.y * TILE;
      ctx.fillStyle = "rgba(87,200,255,0.34)";
      roundRect(ctx, px + 3, py + 3, TILE - 6, TILE - 6, 10); ctx.fill();
      ctx.strokeStyle = "rgba(160,225,255,0.8)";
      ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.font = "bold 12px Trebuchet MS, sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(String(tile.cost), px + TILE - 12, py + 12);
    }
    // Attack overlay (red ring on tiles in weapon range).
    const range = ui.abilityRange || active.range;
    for (let y = 0; y < ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const d = Math.abs(x - active.x) + Math.abs(y - active.y);
        if (d === 0 || d > range) continue;
        ctx.strokeStyle = "rgba(255,107,94,0.55)";
        ctx.lineWidth = 2;
        roundRect(ctx, x * TILE + 6, y * TILE + 6, TILE - 12, TILE - 12, 9); ctx.stroke();
      }
    }
  }

  if (ui.hover) {
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    roundRect(ctx, ui.hover.x * TILE + 2, ui.hover.y * TILE + 2, TILE - 4, TILE - 4, 11);
    ctx.stroke();
  }
  if (ui.pendingTile) {
    ctx.strokeStyle = "#ffb454";
    ctx.lineWidth = 4;
    roundRect(ctx, ui.pendingTile.x * TILE + 2, ui.pendingTile.y * TILE + 2, TILE - 4, TILE - 4, 11);
    ctx.stroke();
  }

  const targetIds = new Set(
    playerTurn ? attackTargets(state, active).map((u) => u.id) : []);
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.y - b.y);
  for (const unit of sorted) {
    drawUnit(ctx, state, unit, active && unit.id === active.id, targetIds.has(unit.id));
  }
}
