// Canvas setup
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Game state
let gameState = 'start'; // 'start', 'playing', 'gameOver'
let score = 0;
let highScore = localStorage.getItem('highScore') || 0;
document.getElementById('highScore').textContent = highScore;

// Bird properties
const bird = {
    x: 80,
    y: canvas.height / 2,
    width: 40,
    height: 40,
    velocity: 0,
    gravity: 0.5,
    jump: -9,
    rotation: 0
};

// Pipe properties
const pipes = [];
const pipeWidth = 60;
const pipeGap = 180;
const pipeSpeed = 2.5;
let frameCount = 0;

// Colors
const birdColor = '#FFD700';
const pipeColor = '#2ECC71';
const pipeBorderColor = '#27AE60';

// Event listeners
document.addEventListener('keydown', handleInput);
canvas.addEventListener('click', handleInput);
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', restartGame);

function handleInput(e) {
    if (e.type === 'keydown' && e.code !== 'Space') return;
    
    if (gameState === 'start') {
        startGame();
    } else if (gameState === 'playing') {
        bird.velocity = bird.jump;
    }
}

function startGame() {
    gameState = 'playing';
    document.getElementById('instructions').style.display = 'none';
    score = 0;
    bird.y = canvas.height / 2;
    bird.velocity = 0;
    pipes.length = 0;
    frameCount = 0;
    updateScore();
    gameLoop();
}

function restartGame() {
    document.getElementById('gameOver').style.display = 'none';
    startGame();
}

function updateScore() {
    document.getElementById('score').textContent = score;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem('highScore', highScore);
        document.getElementById('highScore').textContent = highScore;
    }
}

function drawBird() {
    ctx.save();
    ctx.translate(bird.x + bird.width / 2, bird.y + bird.height / 2);
    
    // Rotate bird based on velocity
    bird.rotation = Math.min(Math.max(bird.velocity * 3, -30), 90) * Math.PI / 180;
    ctx.rotate(bird.rotation);
    
    // Draw bird body
    ctx.fillStyle = birdColor;
    ctx.beginPath();
    ctx.arc(0, 0, bird.width / 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw wing
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.ellipse(-5, 5, 15, 8, -Math.PI / 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(8, -5, 6, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(10, -5, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw beak
    ctx.fillStyle = '#FF6347';
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(25, -3);
    ctx.lineTo(25, 3);
    ctx.closePath();
    ctx.fill();
    
    ctx.restore();
}

function createPipe() {
    const minHeight = 50;
    const maxHeight = canvas.height - pipeGap - minHeight;
    const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;
    
    pipes.push({
        x: canvas.width,
        topHeight: topHeight,
        bottomY: topHeight + pipeGap,
        scored: false
    });
}

function drawPipes() {
    pipes.forEach(pipe => {
        // Draw top pipe
        ctx.fillStyle = pipeColor;
        ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight);
        ctx.strokeStyle = pipeBorderColor;
        ctx.lineWidth = 3;
        ctx.strokeRect(pipe.x, 0, pipeWidth, pipe.topHeight);
        
        // Draw pipe cap (top)
        ctx.fillRect(pipe.x - 5, pipe.topHeight - 20, pipeWidth + 10, 20);
        ctx.strokeRect(pipe.x - 5, pipe.topHeight - 20, pipeWidth + 10, 20);
        
        // Draw bottom pipe
        ctx.fillStyle = pipeColor;
        ctx.fillRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
        ctx.strokeRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
        
        // Draw pipe cap (bottom)
        ctx.fillRect(pipe.x - 5, pipe.bottomY, pipeWidth + 10, 20);
        ctx.strokeRect(pipe.x - 5, pipe.bottomY, pipeWidth + 10, 20);
    });
}

function updatePipes() {
    // Create new pipes
    if (frameCount % 90 === 0) {
        createPipe();
    }
    
    // Move pipes and check for scoring
    pipes.forEach((pipe, index) => {
        pipe.x -= pipeSpeed;
        
        // Score when bird passes pipe
        if (!pipe.scored && pipe.x + pipeWidth < bird.x) {
            pipe.scored = true;
            score++;
            updateScore();
        }
        
        // Remove off-screen pipes
        if (pipe.x + pipeWidth < 0) {
            pipes.splice(index, 1);
        }
    });
}

function checkCollision() {
    // Check ground and ceiling collision
    if (bird.y + bird.height > canvas.height || bird.y < 0) {
        return true;
    }
    
    // Check pipe collision
    for (let pipe of pipes) {
        if (bird.x + bird.width > pipe.x && bird.x < pipe.x + pipeWidth) {
            if (bird.y < pipe.topHeight || bird.y + bird.height > pipe.bottomY) {
                return true;
            }
        }
    }
    
    return false;
}

function drawBackground() {
    // Sky gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB');
    gradient.addColorStop(1, '#E0F6FF');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    drawCloud(100, 80);
    drawCloud(250, 120);
    drawCloud(350, 60);
    
    // Ground
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, canvas.height - 50, canvas.width, 50);
    ctx.fillStyle = '#228B22';
    ctx.fillRect(0, canvas.height - 60, canvas.width, 10);
}

function drawCloud(x, y) {
    ctx.beginPath();
    ctx.arc(x, y, 20, 0, Math.PI * 2);
    ctx.arc(x + 20, y - 5, 25, 0, Math.PI * 2);
    ctx.arc(x + 40, y, 20, 0, Math.PI * 2);
    ctx.fill();
}

function gameLoop() {
    if (gameState !== 'playing') return;
    
    // Clear canvas
    drawBackground();
    
    // Update bird physics
    bird.velocity += bird.gravity;
    bird.y += bird.velocity;
    
    // Update and draw pipes
    updatePipes();
    drawPipes();
    
    // Draw bird
    drawBird();
    
    // Check collisions
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    frameCount++;
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameState = 'gameOver';
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'block';
}

// Initial draw
drawBackground();
drawBird();
