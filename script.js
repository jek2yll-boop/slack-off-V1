const board = document.querySelector("#board");
const gridSizeSelect = document.querySelector("#grid-size");
const restartButton = document.querySelector("#restart");
const leaderboardOpenButton = document.querySelector("#leaderboard-open");
const leaderboardCloseButton = document.querySelector("#leaderboard-close");
const leaderboardModal = document.querySelector("#leaderboard-modal");
const leaderboardList = document.querySelector("#leaderboard-list");
const leaderboardEmpty = document.querySelector("#leaderboard-empty");
const leaderboardSubtitle = document.querySelector("#leaderboard-subtitle");
const nextNumberLabel = document.querySelector("#next-number");
const timerLabel = document.querySelector("#timer");
const bestTimeLabel = document.querySelector("#best-time");
const message = document.querySelector("#message");

let gridSize = Number(gridSizeSelect.value);
let nextNumber = 1;
let startedAt = 0;
let timerId = 0;
let isRunning = false;

function shuffle(numbers) {
  const result = [...numbers];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

function formatTime(milliseconds) {
  return `${(milliseconds / 1000).toFixed(2)}s`;
}

function bestTimeKey() {
  return `schulte-best-${gridSize}`;
}

function leaderboardKey() {
  return `schulte-leaderboard-${gridSize}`;
}

function getLeaderboard() {
  const rawRecords = localStorage.getItem(leaderboardKey());

  if (!rawRecords) {
    return [];
  }

  try {
    const records = JSON.parse(rawRecords);
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

function saveLeaderboard(records) {
  localStorage.setItem(leaderboardKey(), JSON.stringify(records));
}

function loadBestTime() {
  const records = getLeaderboard();
  const best = records[0]?.time ?? localStorage.getItem(bestTimeKey());
  bestTimeLabel.textContent = best ? formatTime(Number(best)) : "--";
}

function updateTimer() {
  timerLabel.textContent = formatTime(performance.now() - startedAt);
}

function startTimer() {
  isRunning = true;
  startedAt = performance.now();
  timerId = window.setInterval(updateTimer, 30);
}

function stopTimer() {
  isRunning = false;
  window.clearInterval(timerId);
  updateTimer();
}

function saveBestTime(milliseconds) {
  const currentBest = localStorage.getItem(bestTimeKey());

  if (!currentBest || milliseconds < Number(currentBest)) {
    localStorage.setItem(bestTimeKey(), String(milliseconds));
    loadBestTime();
    return true;
  }

  return false;
}

function formatDate(isoDate) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoDate));
}

function addLeaderboardRecord(milliseconds) {
  const records = getLeaderboard();
  const nextRecords = [
    ...records,
    {
      time: Math.round(milliseconds),
      achievedAt: new Date().toISOString(),
      size: gridSize,
    },
  ]
    .sort((a, b) => a.time - b.time)
    .slice(0, 10);

  saveLeaderboard(nextRecords);
  loadBestTime();
}

function renderLeaderboard() {
  const records = getLeaderboard();

  leaderboardSubtitle.textContent = `当前难度：${gridSize} x ${gridSize}`;
  leaderboardList.innerHTML = "";
  leaderboardEmpty.classList.toggle("is-hidden", records.length > 0);

  records.forEach((record, index) => {
    const item = document.createElement("li");
    item.className = "leaderboard-row";
    item.innerHTML = `
      <span class="leaderboard-rank">${index + 1}</span>
      <span>
        <span class="leaderboard-time">${formatTime(record.time)}</span>
        <span class="leaderboard-date">${formatDate(record.achievedAt)}</span>
      </span>
      <span class="leaderboard-size">${record.size} x ${record.size}</span>
    `;
    leaderboardList.append(item);
  });
}

function openLeaderboard() {
  renderLeaderboard();
  leaderboardModal.classList.add("is-open");
  leaderboardModal.setAttribute("aria-hidden", "false");
  leaderboardCloseButton.focus();
}

function closeLeaderboard() {
  leaderboardModal.classList.remove("is-open");
  leaderboardModal.setAttribute("aria-hidden", "true");
  leaderboardOpenButton.focus();
}

function finishGame() {
  stopTimer();
  const finalTime = performance.now() - startedAt;
  const isRecord = saveBestTime(finalTime);
  addLeaderboardRecord(finalTime);
  message.textContent = isRecord
    ? `完成！${formatTime(finalTime)}，刷新最佳成绩。`
    : `完成！本次用时 ${formatTime(finalTime)}。`;
}

function handleCellClick(event) {
  const cell = event.currentTarget;
  const value = Number(cell.dataset.value);

  if (!isRunning && nextNumber === 1) {
    startTimer();
  }

  if (value !== nextNumber) {
    cell.classList.add("wrong");
    message.textContent = `请先点击 ${nextNumber}。`;
    window.setTimeout(() => cell.classList.remove("wrong"), 240);
    return;
  }

  cell.classList.add("done");
  nextNumber += 1;
  nextNumberLabel.textContent = nextNumber > gridSize * gridSize ? "完成" : nextNumber;
  message.textContent = nextNumber > gridSize * gridSize ? "太棒了！" : `继续寻找 ${nextNumber}。`;

  if (nextNumber > gridSize * gridSize) {
    finishGame();
  }
}

function renderBoard() {
  const total = gridSize * gridSize;
  const numbers = shuffle(Array.from({ length: total }, (_, index) => index + 1));

  board.innerHTML = "";
  board.style.gridTemplateColumns = `repeat(${gridSize}, minmax(0, 1fr))`;

  numbers.forEach((number) => {
    const cell = document.createElement("button");
    cell.className = "cell";
    cell.type = "button";
    cell.dataset.value = String(number);
    cell.textContent = number;
    cell.setAttribute("aria-label", `数字 ${number}`);
    cell.addEventListener("click", handleCellClick);
    board.append(cell);
  });
}

function resetGame() {
  window.clearInterval(timerId);
  gridSize = Number(gridSizeSelect.value);
  nextNumber = 1;
  startedAt = 0;
  isRunning = false;
  nextNumberLabel.textContent = "1";
  timerLabel.textContent = "00.00s";
  message.textContent = "点击 1 开始计时。";
  loadBestTime();
  renderBoard();
}

restartButton.addEventListener("click", resetGame);
gridSizeSelect.addEventListener("change", resetGame);
leaderboardOpenButton.addEventListener("click", openLeaderboard);
leaderboardCloseButton.addEventListener("click", closeLeaderboard);
leaderboardModal.addEventListener("click", (event) => {
  if (event.target.matches("[data-close-leaderboard]")) {
    closeLeaderboard();
  }
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && leaderboardModal.classList.contains("is-open")) {
    closeLeaderboard();
  }
});

resetGame();
