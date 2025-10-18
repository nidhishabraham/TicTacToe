const BOARD_SIZE = 3;
const BOARD_CELLS = BOARD_SIZE * BOARD_SIZE;

const boardEl = document.querySelector('.board');
const statusEl = document.getElementById('statusText');
const newGameBtn = document.getElementById('newGameBtn');
const undoBtn = document.getElementById('undoBtn');
const resetScoreBtn = document.getElementById('resetScoreBtn');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');
const themeToggle = document.getElementById('themeToggle');

let board = Array(BOARD_CELLS).fill(null);
let isXTurn = true;
let history = [];
let gameOver = false;
let scores = { X: 0, O: 0, D: 0 };

function loadScores(){
  try{
    const raw = localStorage.getItem('ttt-scores');
    if(raw){ scores = JSON.parse(raw); }
  }catch{ /* ignore */ }
}
function saveScores(){
  try{ localStorage.setItem('ttt-scores', JSON.stringify(scores)); }catch{ /* ignore */ }
}

function setThemeFromPref(){
  const prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
  const saved = localStorage.getItem('theme');
  const light = saved ? saved === 'light' : prefersLight;
  document.documentElement.classList.toggle('light', light);
  themeToggle.checked = light;
}
function toggleTheme(){
  const isLight = document.documentElement.classList.toggle('light');
  localStorage.setItem('theme', isLight ? 'light' : 'dark');
}

function init(){
  loadScores();
  setThemeFromPref();
  renderScore();
  createCells();
  updateStatus();

  newGameBtn.addEventListener('click', newGame);
  undoBtn.addEventListener('click', undoMove);
  resetScoreBtn.addEventListener('click', resetScore);
  themeToggle.addEventListener('change', toggleTheme);
}

function createCells(){
  boardEl.innerHTML = '';
  for(let i=0;i<board.length;i++){
    const cell = document.createElement('button');
    cell.className = 'cell';
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('aria-label', `Cell ${i+1}`);
    cell.dataset.index = i;
    cell.addEventListener('click', onCellClick);
    boardEl.appendChild(cell);
  }
}

function onCellClick(e){
  const index = Number(e.currentTarget.dataset.index);
  if(gameOver || board[index] !== null) return;

  board[index] = isXTurn ? 'X' : 'O';
  history.push(index);
  renderBoard();
  checkState();
}

function renderBoard(){
  const cells = boardEl.children;
  for(let i=0;i<board.length;i++){
    const cell = cells[i];
    const value = board[i];
    cell.innerHTML = '';
    cell.classList.toggle('filled', value !== null);
    cell.classList.remove('win');
    if(value){
      const mark = document.createElement('span');
      mark.className = `mark ${value.toLowerCase()}`;
      cell.appendChild(mark);
    }
  }
}

function renderScore(){
  scoreXEl.textContent = String(scores.X);
  scoreOEl.textContent = String(scores.O);
  scoreDrawEl.textContent = String(scores.D);
}

function updateStatus(text){
  if(text){ statusEl.textContent = text; return; }
  if(gameOver) return;
  statusEl.textContent = `${isXTurn ? 'X' : 'O'} to move`;
}

function checkState(){
  const win = getWinner(board);
  if(win){
    gameOver = true;
    highlightWin(win.line);
    scores[win.player]++;
    saveScores();
    renderScore();
    updateStatus(`${win.player} wins!`);
    undoBtn.disabled = history.length === 0;
    return;
  }
  if(board.every(Boolean)){
    gameOver = true;
    scores.D++;
    saveScores();
    renderScore();
    updateStatus('Draw');
    undoBtn.disabled = history.length === 0;
    return;
  }
  isXTurn = !isXTurn;
  undoBtn.disabled = history.length === 0;
  updateStatus();
}

function highlightWin(line){
  const cells = boardEl.children;
  line.forEach(i => cells[i].classList.add('win'));
}

function getWinner(b){
  const lines = [
    [0,1,2],[3,4,5],[6,7,8], // rows
    [0,3,6],[1,4,7],[2,5,8], // cols
    [0,4,8],[2,4,6] // diags
  ];
  for(const line of lines){
    const [a,b2,c] = line;
    if(b[a] && b[a] === b[b2] && b[a] === b[c]){
      return { player: b[a], line };
    }
  }
  return null;
}

function newGame(){
  board = Array(BOARD_CELLS).fill(null);
  isXTurn = true;
  history = [];
  gameOver = false;
  renderBoard();
  updateStatus();
  undoBtn.disabled = true;
}

function undoMove(){
  if(history.length === 0) return;
  const wasGameOver = gameOver;
  const last = history.pop();
  board[last] = null;
  gameOver = false;
  if(!wasGameOver){
    isXTurn = !isXTurn;
  }
  renderBoard();
  updateStatus();
  undoBtn.disabled = history.length === 0;
}

function resetScore(){
  scores = { X: 0, O: 0, D: 0 };
  saveScores();
  renderScore();
}

window.addEventListener('DOMContentLoaded', init);
