const directions = {
  up: { row: -1, col: 0 },
  right: { row: 0, col: 1 },
  down: { row: 1, col: 0 },
  left: { row: 0, col: -1 },
};

const levels = [
  {
    best: 2,
    source: { row: 5, col: 0, dir: "right" },
    target: { row: 2, col: 7 },
    blocks: [
      { row: 5, col: 5 },
      { row: 3, col: 6 },
      { row: 7, col: 2 },
      { row: 0, col: 9 },
    ],
    fixedMirrors: [],
    mirrors: [
      { row: 5, col: 3, shape: "\\" },
      { row: 2, col: 3, shape: "\\" },
    ],
  },
  {
    best: 3,
    source: { row: 8, col: 1, dir: "up" },
    target: { row: 8, col: 2 },
    blocks: [
      { row: 5, col: 3 },
      { row: 7, col: 7 },
      { row: 3, col: 1 },
      { row: 1, col: 8 },
    ],
    fixedMirrors: [],
    mirrors: [
      { row: 6, col: 1, shape: "\\" },
      { row: 6, col: 6, shape: "/" },
      { row: 8, col: 6, shape: "\\" },
    ],
  },
  {
    best: 3,
    source: { row: 9, col: 4, dir: "up" },
    target: { row: 5, col: 6 },
    blocks: [
      { row: 7, col: 5 },
      { row: 6, col: 2 },
      { row: 8, col: 8 },
      { row: 4, col: 4 },
    ],
    fixedMirrors: [{ row: 7, col: 1, shape: "/" }],
    mirrors: [
      { row: 7, col: 4, shape: "/" },
      { row: 8, col: 1, shape: "/" },
      { row: 8, col: 6, shape: "\\" },
    ],
  },
  {
    best: 4,
    source: { row: 1, col: 0, dir: "right" },
    target: { row: 6, col: 7 },
    blocks: [
      { row: 1, col: 5 },
      { row: 4, col: 5 },
      { row: 6, col: 2 },
      { row: 0, col: 8 },
      { row: 8, col: 8 },
    ],
    fixedMirrors: [{ row: 4, col: 0, shape: "\\" }],
    mirrors: [
      { row: 1, col: 2, shape: "/" },
      { row: 4, col: 2, shape: "\\" },
      { row: 2, col: 0, shape: "\\" },
      { row: 2, col: 7, shape: "/" },
    ],
  },
  {
    best: 5,
    source: { row: 0, col: 0, dir: "right" },
    target: { row: 7, col: 3 },
    blocks: [
      { row: 3, col: 3 },
      { row: 5, col: 5 },
      { row: 6, col: 6 },
      { row: 1, col: 7 },
    ],
    fixedMirrors: [{ row: 5, col: 1, shape: "\\" }],
    mirrors: [
      { row: 0, col: 4, shape: "/" },
      { row: 5, col: 4, shape: "\\" },
      { row: 2, col: 1, shape: "\\" },
      { row: 2, col: 8, shape: "/" },
      { row: 7, col: 8, shape: "\\" },
    ],
  },
  {
    best: 6,
    source: { row: 9, col: 0, dir: "right" },
    target: { row: 7, col: 7 },
    blocks: [
      { row: 9, col: 5 },
      { row: 5, col: 1 },
      { row: 3, col: 4 },
      { row: 8, col: 8 },
      { row: 1, col: 1 },
    ],
    fixedMirrors: [
      { row: 6, col: 0, shape: "/" },
      { row: 4, col: 5, shape: "\\" },
    ],
    mirrors: [
      { row: 9, col: 3, shape: "\\" },
      { row: 6, col: 3, shape: "/" },
      { row: 8, col: 0, shape: "/" },
      { row: 8, col: 5, shape: "\\" },
      { row: 4, col: 2, shape: "\\" },
      { row: 7, col: 2, shape: "/" },
    ],
  },
  {
    best: 6,
    source: { row: 0, col: 9, dir: "down" },
    target: { row: 8, col: 8 },
    blocks: [
      { row: 4, col: 4 },
      { row: 8, col: 1 },
      { row: 6, col: 6 },
      { row: 1, col: 8 },
      { row: 9, col: 0 },
    ],
    fixedMirrors: [
      { row: 0, col: 4, shape: "/" },
      { row: 5, col: 2, shape: "\\" },
    ],
    mirrors: [
      { row: 2, col: 9, shape: "\\" },
      { row: 2, col: 4, shape: "/" },
      { row: 0, col: 7, shape: "/" },
      { row: 5, col: 7, shape: "\\" },
      { row: 3, col: 2, shape: "\\" },
      { row: 3, col: 8, shape: "/" },
      { row: 7, col: 4, shape: "/" },
      { row: 1, col: 1, shape: "\\" },
    ],
  },
  {
    best: 7,
    source: { row: 5, col: 9, dir: "left" },
    target: { row: 6, col: 1 },
    blocks: [
      { row: 8, col: 4 },
      { row: 3, col: 9 },
      { row: 6, col: 4 },
      { row: 0, col: 2 },
      { row: 9, col: 9 },
    ],
    fixedMirrors: [
      { row: 8, col: 9, shape: "/" },
      { row: 7, col: 7, shape: "/" },
    ],
    mirrors: [
      { row: 5, col: 6, shape: "\\" },
      { row: 8, col: 6, shape: "/" },
      { row: 4, col: 9, shape: "/" },
      { row: 4, col: 3, shape: "\\" },
      { row: 7, col: 3, shape: "/" },
      { row: 2, col: 7, shape: "/" },
      { row: 2, col: 1, shape: "\\" },
      { row: 0, col: 0, shape: "/" },
    ],
  },
  {
    best: 8,
    source: { row: 9, col: 9, dir: "left" },
    target: { row: 0, col: 1 },
    blocks: [
      { row: 9, col: 4 },
      { row: 4, col: 1 },
      { row: 0, col: 7 },
      { row: 6, col: 4 },
      { row: 3, col: 0 },
    ],
    fixedMirrors: [
      { row: 5, col: 9, shape: "\\" },
      { row: 1, col: 8, shape: "\\" },
    ],
    mirrors: [
      { row: 9, col: 6, shape: "/" },
      { row: 5, col: 6, shape: "\\" },
      { row: 8, col: 9, shape: "\\" },
      { row: 8, col: 2, shape: "/" },
      { row: 1, col: 2, shape: "\\" },
      { row: 4, col: 8, shape: "\\" },
      { row: 4, col: 5, shape: "/" },
      { row: 0, col: 5, shape: "/" },
    ],
  },
  {
    best: 10,
    source: { row: 0, col: 0, dir: "down" },
    target: { row: 7, col: 2 },
    blocks: [
      { row: 5, col: 0 },
      { row: 9, col: 1 },
      { row: 3, col: 8 },
      { row: 9, col: 4 },
      { row: 9, col: 7 },
    ],
    fixedMirrors: [
      { row: 0, col: 8, shape: "\\" },
      { row: 8, col: 5, shape: "\\" },
    ],
    mirrors: [
      { row: 2, col: 0, shape: "/" },
      { row: 2, col: 8, shape: "\\" },
      { row: 0, col: 3, shape: "\\" },
      { row: 6, col: 3, shape: "/" },
      { row: 6, col: 9, shape: "\\" },
      { row: 1, col: 9, shape: "/" },
      { row: 1, col: 5, shape: "\\" },
      { row: 8, col: 8, shape: "\\" },
      { row: 4, col: 8, shape: "/" },
      { row: 4, col: 2, shape: "\\" },
    ],
  },
];

const boardSize = 10;
const board = document.querySelector("#board");
const levelLabel = document.querySelector("#levelLabel");
const moveLabel = document.querySelector("#moveLabel");
const bestLabel = document.querySelector("#bestLabel");
const message = document.querySelector("#message");
const resetButton = document.querySelector("#resetButton");
const nextButton = document.querySelector("#nextButton");

let levelIndex = 0;
let moves = 0;
let mirrors = [];
let solved = false;

function samePosition(a, b) {
  return a.row === b.row && a.col === b.col;
}

function findMirror(row, col) {
  return mirrors.find((mirror) => mirror.row === row && mirror.col === col);
}

function findFixedMirror(row, col) {
  return levels[levelIndex].fixedMirrors.some((mirror) => mirror.row === row && mirror.col === col);
}

function getFixedMirror(row, col) {
  return levels[levelIndex].fixedMirrors.find((mirror) => mirror.row === row && mirror.col === col);
}

function findBlock(row, col) {
  return levels[levelIndex].blocks.some((block) => block.row === row && block.col === col);
}

function cloneMirrors() {
  return levels[levelIndex].mirrors.map((mirror) => ({ ...mirror }));
}

function sourceSymbol(dir) {
  return {
    up: "▲",
    right: "▶",
    down: "▼",
    left: "◀",
  }[dir];
}

function reflect(dir, mirrorShape) {
  const slash = {
    up: "right",
    right: "up",
    down: "left",
    left: "down",
  };
  const backslash = {
    up: "left",
    left: "up",
    down: "right",
    right: "down",
  };

  return mirrorShape === "/" ? slash[dir] : backslash[dir];
}

function traceLight(level) {
  const path = [];
  let row = level.source.row;
  let col = level.source.col;
  let dir = level.source.dir;
  let guard = 0;

  while (guard < 300) {
    guard += 1;
    row += directions[dir].row;
    col += directions[dir].col;

    if (row < 0 || row >= boardSize || col < 0 || col >= boardSize) {
      return { path, hitTarget: false };
    }

    const position = { row, col };
    path.push(position);

    if (samePosition(level.target, position)) {
      return { path, hitTarget: true };
    }

    if (findBlock(row, col)) {
      return { path, hitTarget: false };
    }

    const mirror = findMirror(row, col) || getFixedMirror(row, col);
    if (mirror) {
      dir = reflect(dir, mirror.shape);
    }
  }

  return { path, hitTarget: false };
}

function render() {
  const level = levels[levelIndex];
  const pathResult = traceLight(level);

  board.innerHTML = "";
  board.style.setProperty("--board-size", boardSize);
  levelLabel.textContent = `关卡 ${levelIndex + 1} / ${levels.length}`;
  moveLabel.textContent = `步数 ${moves}`;
  bestLabel.textContent = `最佳 ${level.best}`;
  nextButton.disabled = !solved;

  for (let row = 0; row < boardSize; row += 1) {
    for (let col = 0; col < boardSize; col += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "cell";
      cell.setAttribute("aria-label", `第 ${row + 1} 行，第 ${col + 1} 列`);

      const position = { row, col };
      const mirror = findMirror(row, col);
      const fixedMirror = getFixedMirror(row, col);
      const isLit = pathResult.path.some((spot) => samePosition(spot, position));

      if (samePosition(level.source, position)) {
        cell.classList.add("source");
        cell.textContent = sourceSymbol(level.source.dir);
      } else if (samePosition(level.target, position)) {
        cell.classList.add("target");
        cell.textContent = "◎";
      } else if (findBlock(row, col)) {
        cell.classList.add("block");
        cell.textContent = "■";
      } else if (fixedMirror) {
        cell.classList.add("fixed-mirror");
        cell.textContent = fixedMirror.shape;
      } else if (mirror) {
        cell.classList.add("mirror");
        cell.textContent = mirror.shape;
        cell.addEventListener("click", () => rotateMirror(mirror));
      }

      if (isLit) {
        cell.classList.add("lit");
      }
      if (samePosition(level.target, position) && pathResult.hitTarget) {
        cell.classList.add("hit");
      }

      board.appendChild(cell);
    }
  }

  solved = pathResult.hitTarget;
  nextButton.disabled = !solved;
  message.textContent = solved ? "通关！可以进入下一关。" : "点击镜子改变光路，让光照到目标。";
}

function rotateMirror(mirror) {
  if (solved) {
    return;
  }
  mirror.shape = mirror.shape === "/" ? "\\" : "/";
  moves += 1;
  render();
}

function loadLevel(index) {
  levelIndex = index;
  moves = 0;
  solved = false;
  mirrors = cloneMirrors();
  render();
}

resetButton.addEventListener("click", () => {
  loadLevel(levelIndex);
});

nextButton.addEventListener("click", () => {
  if (levelIndex < levels.length - 1) {
    loadLevel(levelIndex + 1);
  } else {
    message.textContent = "全部关卡完成！";
  }
});

loadLevel(0);
