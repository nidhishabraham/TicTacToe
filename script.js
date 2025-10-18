// Game state
let board = ['', '', '', '', '', '', '', '', ''];
let currentPlayer = 'X';
let gameActive = true;
let scores = {
    x: 0,
    o: 0,
    draw: 0
};

// Winning combinations
const winningConditions = [
    [0, 1, 2], // Top row
    [3, 4, 5], // Middle row
    [6, 7, 8], // Bottom row
    [0, 3, 6], // Left column
    [1, 4, 7], // Middle column
    [2, 5, 8], // Right column
    [0, 4, 8], // Diagonal top-left to bottom-right
    [2, 4, 6]  // Diagonal top-right to bottom-left
];

// DOM elements
const cells = document.querySelectorAll('.cell');
const messageElement = document.getElementById('message');
const currentPlayerDisplay = document.getElementById('currentPlayer');
const resetBtn = document.getElementById('resetBtn');
const resetScoreBtn = document.getElementById('resetScoreBtn');
const xScoreElement = document.getElementById('xScore');
const oScoreElement = document.getElementById('oScore');
const drawScoreElement = document.getElementById('drawScore');

// Initialize game
function init() {
    cells.forEach(cell => {
        cell.addEventListener('click', handleCellClick);
    });
    resetBtn.addEventListener('click', resetGame);
    resetScoreBtn.addEventListener('click', resetScore);
    updateScoreDisplay();
}

// Handle cell click
function handleCellClick(event) {
    const cell = event.target;
    const cellIndex = parseInt(cell.getAttribute('data-index'));

    // Check if cell is already taken or game is not active
    if (board[cellIndex] !== '' || !gameActive) {
        return;
    }

    // Make move
    makeMove(cell, cellIndex);
}

// Make a move
function makeMove(cell, index) {
    board[index] = currentPlayer;
    cell.classList.add(currentPlayer.toLowerCase());
    cell.classList.add('taken');
    
    // Add animation
    cell.style.animation = 'none';
    setTimeout(() => {
        cell.style.animation = '';
    }, 10);

    checkResult();
}

// Check game result
function checkResult() {
    let roundWon = false;
    let winningCombination = null;

    // Check for winner
    for (let i = 0; i < winningConditions.length; i++) {
        const condition = winningConditions[i];
        const a = board[condition[0]];
        const b = board[condition[1]];
        const c = board[condition[2]];

        if (a === '' || b === '' || c === '') {
            continue;
        }

        if (a === b && b === c) {
            roundWon = true;
            winningCombination = condition;
            break;
        }
    }

    if (roundWon) {
        announceWinner(currentPlayer, winningCombination);
        updateScore(currentPlayer);
        gameActive = false;
        return;
    }

    // Check for draw
    if (!board.includes('')) {
        announceDraw();
        updateScore('draw');
        gameActive = false;
        return;
    }

    // Switch player
    switchPlayer();
}

// Announce winner
function announceWinner(winner, combination) {
    messageElement.textContent = `Player ${winner} Wins! 🎉`;
    messageElement.className = 'message win';
    
    // Highlight winning cells
    combination.forEach(index => {
        cells[index].classList.add('winning');
    });
    
    // Play celebration animation
    celebrateWin();
}

// Announce draw
function announceDraw() {
    messageElement.textContent = "It's a Draw! 🤝";
    messageElement.className = 'message draw';
}

// Celebrate win with animation
function celebrateWin() {
    const container = document.querySelector('.container');
    container.style.animation = 'none';
    setTimeout(() => {
        container.style.animation = 'fadeIn 0.6s ease-out';
    }, 10);
}

// Switch player
function switchPlayer() {
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    currentPlayerDisplay.textContent = currentPlayer;
    currentPlayerDisplay.style.animation = 'none';
    setTimeout(() => {
        currentPlayerDisplay.style.animation = 'draw 0.3s ease-out';
    }, 10);
}

// Update score
function updateScore(result) {
    if (result === 'X') {
        scores.x++;
    } else if (result === 'O') {
        scores.o++;
    } else if (result === 'draw') {
        scores.draw++;
    }
    updateScoreDisplay();
}

// Update score display
function updateScoreDisplay() {
    xScoreElement.textContent = scores.x;
    oScoreElement.textContent = scores.o;
    drawScoreElement.textContent = scores.draw;
}

// Reset game
function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    currentPlayer = 'X';
    currentPlayerDisplay.textContent = currentPlayer;
    messageElement.textContent = '';
    messageElement.className = 'message';
    
    cells.forEach(cell => {
        cell.classList.remove('x', 'o', 'taken', 'winning');
        cell.style.animation = 'none';
        setTimeout(() => {
            cell.style.animation = '';
        }, 10);
    });
    
    // Add reset animation
    const gameBoard = document.getElementById('gameBoard');
    gameBoard.style.animation = 'none';
    setTimeout(() => {
        gameBoard.style.animation = 'fadeIn 0.4s ease-out';
    }, 10);
}

// Reset score
function resetScore() {
    scores = {
        x: 0,
        o: 0,
        draw: 0
    };
    updateScoreDisplay();
    
    // Add feedback animation
    const scoreBoard = document.querySelector('.score-board');
    scoreBoard.style.animation = 'none';
    setTimeout(() => {
        scoreBoard.style.animation = 'fadeIn 0.4s ease-out';
    }, 10);
}

// Initialize the game when DOM is loaded
document.addEventListener('DOMContentLoaded', init);
