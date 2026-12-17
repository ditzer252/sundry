import { getSetting } from "./helpers.js";

export function setupPanToCombatant(active = false) {
  Hooks?.[active ? "on" : "off"]("combatTurnChange", panToCombatant);
}

// Empty space (in grid squares) kept around the framed tokens on every side
const PADDING_SQUARES = 1;

async function panToCombatant(_encounter, oldTurn, newTurn) {
  if (
    game.user.isGM &&
    !getSetting("highlight.pan-current-combatant.enabled-gm")
  )
    return;

  const currentToken = canvas.tokens.get(newTurn?.tokenId);
  if (!currentToken || currentToken?.visible === false) return;

  const ownTokens = canvas.tokens.controlled?.length
    ? canvas.tokens.controlled
    : canvas.tokens.placeables.filter(
        (t) => game.user.character?.uuid === t?.actor?.uuid && t.visible,
      );

  // De-duplicate: on your own turn, your token and the combatant are the same
  const tokens = [...new Set([...ownTokens, currentToken])];

  const positions = tokens.map((t) => [t.x, t.y, t.w, t.h]);
  panToFitPositions(positions);
}

// Code borrowed shamelessly from Aeris Cinematic Camera

const panToFitPositions = (positions, options) => {
  if (!positions.length) return;

  const gridSize = canvas.grid?.size || 100;
  const padding = PADDING_SQUARES * gridSize;
  const minView =
    (Number(getSetting("highlight.pan-current-combatant.min-view")) || 1) *
    gridSize;
  const maxZoom =
    Number(getSetting("highlight.pan-current-combatant.max-zoom")) || 1.5;

  const xs = positions.map((p) => p[0]),
    ys = positions.map((p) => p[1]),
    xEnds = positions.map((p) => p[0] + p[2]),
    yEnds = positions.map((p) => p[1] + p[3]);

  const minX = Math.min(...xs),
    maxX = Math.max(...xEnds);
  const minY = Math.min(...ys),
    maxY = Math.max(...yEnds);

  // Never frame an area smaller than the minimum view, so a lone token
  // (or tokens standing next to each other) doesn't fill the whole screen
  const groupW = Math.max(maxX - minX + padding * 2, minView),
    groupH = Math.max(maxY - minY + padding * 2, minView);

  const vis = getVisibleBoardRect();
  const scaleX = vis.width / groupW,
    scaleY = vis.height / groupH;
  const scale = Math.min(
    maxZoom,
    options?.targetScale ?? Math.min(scaleX, scaleY),
  );

  const centerX = (minX + maxX) / 2,
    centerY = (minY + maxY) / 2;

  canvas.animatePan({ x: centerX, y: centerY, scale, duration: 1500 });
};

function getVisibleBoardRect() {
  const board = document.getElementById("board");
  const bRect = board.getBoundingClientRect();

  const leftPanel = document.getElementById("controls");
  const rightPanel = document.getElementById("ui-right");
  const leftW = leftPanel?.offsetWidth || 0;
  const rightW = rightPanel?.offsetWidth || 0;

  return {
    x: bRect.left + leftW,
    y: bRect.top,
    width: bRect.width - leftW - rightW,
    height: bRect.height,
  };
}
