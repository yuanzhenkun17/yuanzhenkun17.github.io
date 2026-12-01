const fs = require("fs");
const vm = require("vm");
const path = require("path");

// ── 1. Mock DOM environment ──────────────────────────────────────────
function createMockElement() {
  return {
    addEventListener() {},
    setAttribute() {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    style: { setProperty() {} },
    textContent: "",
    innerHTML: "",
    appendChild() {},
    disabled: false,
    type: "",
    className: "",
  };
}

const mockContext = {
  document: {
    querySelector: () => createMockElement(),
    createElement: () => createMockElement(),
  },
  console,
};

// ── 2. Load game.js into vm with bridge functions ────────────────────
//    const/let in vm scripts are script-scoped (NOT on the context object).
//    Function declarations ARE on the global object, so we append bridge
//    helpers that close over the live script-scoped variables.
const gameCode =
  fs.readFileSync(path.join(__dirname, "../../public/games/light-path/game.js"), "utf-8") +
  `
// --- bridge helpers (closures over script scope) ---
function _getLevels()        { return levels; }
function _loadLevel(i)       { loadLevel(i); }
function _getMirrors()       { return mirrors; }
function _setShape(j, s)     { mirrors[j].shape = s; }
function _traceHit()         { return traceLight(levels[levelIndex]).hitTarget; }
`;

vm.createContext(mockContext);
vm.runInContext(gameCode, mockContext);

// ── 3. Grab bridge helpers ────────────────────────────────────────────
const { _getLevels, _loadLevel, _getMirrors, _setShape, _traceHit } =
  mockContext;

// ── 4. Exhaustive verification ────────────────────────────────────────
const levels = _getLevels();
let allPassed = true;

for (let i = 0; i < levels.length; i++) {
  _loadLevel(i);

  const level = levels[i];
  const best = level.best;
  const mirrors = _getMirrors();
  const n = mirrors.length;
  const total = 1 << n;

  // Snapshot the initial shape of every rotatable mirror
  const initialShapes = [];
  for (let j = 0; j < n; j++) initialShapes[j] = mirrors[j].shape;

  let shortest = Infinity;

  for (let combo = 0; combo < total; combo++) {
    // Set each mirror to "/" or "\" according to bit j of combo
    for (let j = 0; j < n; j++) {
      _setShape(j, (combo >> j) & 1 ? "\\" : "/");
    }

    if (_traceHit()) {
      // Count how many mirrors differ from the initial state (= flips)
      let flips = 0;
      for (let j = 0; j < n; j++) {
        const shape = (combo >> j) & 1 ? "\\" : "/";
        if (shape !== initialShapes[j]) flips++;
      }
      if (flips < shortest) shortest = flips;
    }
  }

  const pass = shortest === best;
  if (!pass) allPassed = false;

  const label = shortest === Infinity ? "UNSOLVABLE" : `shortest=${shortest}`;
  console.log(`Level ${i + 1}: best=${best} ${label} ${pass ? "PASS" : "FAIL"}`);
}

if (allPassed) {
  console.log(`All ${levels.length} levels verified.`);
} else {
  process.exit(1);
}
