'use strict';

(function () {
  const canvas = document.getElementById('gameCanvas');
  const context = canvas.getContext('2d', { alpha: false });

  // Device pixel ratio scaling for crisp rendering on HiDPI screens
  function resizeCanvas() {
    const devicePixelRatio = Math.max(1, window.devicePixelRatio || 1);
    const displayWidth = Math.floor(canvas.clientWidth * devicePixelRatio);
    const displayHeight = Math.floor(canvas.clientHeight * devicePixelRatio);

    if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
      canvas.width = displayWidth;
      canvas.height = displayHeight;
      // Recompute layout dependent constants
      computeScale();
      if (gameState === GameState.playing) {
        // Restart on resize for simplicity; preserves high score
        enterReadyState();
      }
    }
  }

  window.addEventListener('resize', resizeCanvas);

  // Game constants (scaled with canvas size)
  const GameState = { ready: 'ready', playing: 'playing', gameOver: 'gameOver' };

  let scale = 1; // Relative to a base height
  const BASE_HEIGHT = 720; // Tuning anchor

  // Tunables (base values) that will be scaled by 'scale'
  const BASE = {
    gravity: 2000, // px/s^2
    flapImpulse: -600, // px/s
    pipeSpeed: 240, // px/s
    pipeGap: 200, // px
    pipeWidth: 100, // px
    spawnIntervalMs: 1450,
    birdRadius: 18,
    maxFallSpeed: 900,
    backgroundTop: '#87ceeb',
    backgroundBottom: '#e6fbff',
  };

  function computeScale() {
    scale = canvas.height / BASE_HEIGHT;
  }

  function s(value) {
    return Math.max(1, Math.round(value * scale));
  }

  // Game objects and state
  let gameState = GameState.ready;
  let highScore = Number(localStorage.getItem('fb_high_score') || '0');

  const bird = {
    x: 0,
    y: 0,
    radius: s(BASE.birdRadius),
    velocityY: 0,
    rotation: 0,
  };

  /** A pipe pair with a vertical gap */
  class PipePair {
    constructor(x, gapCenterY, gapHeight, width) {
      this.x = x;
      this.gapCenterY = gapCenterY;
      this.gapHeight = gapHeight;
      this.width = width;
      this.hasScored = false;
    }

    update(deltaSeconds) {
      this.x -= s(BASE.pipeSpeed) * deltaSeconds;
    }

    isOffscreen() {
      return this.x + this.width < 0;
    }
  }

  const pipes = [];
  let lastSpawnMs = 0;
  let score = 0;

  function resetGameState() {
    pipes.length = 0;
    score = 0;
    bird.radius = s(BASE.birdRadius);
    bird.x = Math.floor(canvas.width * 0.3);
    bird.y = Math.floor(canvas.height * 0.5);
    bird.velocityY = 0;
    bird.rotation = 0;
    lastSpawnMs = 0;
  }

  function enterReadyState() {
    resetGameState();
    gameState = GameState.ready;
  }

  function enterPlayingState() {
    resetGameState();
    gameState = GameState.playing;
  }

  function enterGameOverState() {
    gameState = GameState.gameOver;
    if (score > highScore) {
      highScore = score;
      try {
        localStorage.setItem('fb_high_score', String(highScore));
      } catch (_) {
        // Ignore storage failures (private mode, quota, etc.)
      }
    }
  }

  function flap() {
    bird.velocityY = s(BASE.flapImpulse);
  }

  function spawnPipePair() {
    const minGap = s(BASE.pipeGap) * 0.9;
    const maxGap = s(BASE.pipeGap) * 1.2;
    const gapHeight = Math.floor(minGap + Math.random() * (maxGap - minGap));
    const safeMargin = Math.max(s(80), Math.floor(canvas.height * 0.1));
    const gapCenterY = Math.floor(safeMargin + gapHeight / 2 + Math.random() * (canvas.height - 2 * safeMargin - gapHeight));
    const width = s(BASE.pipeWidth);
    const x = canvas.width + width; // start just offscreen
    pipes.push(new PipePair(x, gapCenterY, gapHeight, width));
  }

  // Input handling
  function isPrimaryActionKey(code) {
    return code === 'Space' || code === 'ArrowUp' || code === 'KeyW';
  }

  function onPrimaryAction() {
    if (gameState === GameState.ready) {
      enterPlayingState();
      flap();
      return;
    }
    if (gameState === GameState.playing) {
      flap();
      return;
    }
    if (gameState === GameState.gameOver) {
      enterReadyState();
      return;
    }
  }

  window.addEventListener('keydown', (e) => {
    if (isPrimaryActionKey(e.code)) {
      e.preventDefault();
      onPrimaryAction();
    }
  }, { passive: false });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onPrimaryAction();
  }, { passive: false });

  // Physics and update loop
  let lastTimestamp = 0;

  function update(deltaSeconds, nowMs) {
    if (gameState !== GameState.playing) return;

    // Apply gravity
    const gravity = s(BASE.gravity);
    bird.velocityY = Math.min(s(BASE.maxFallSpeed), bird.velocityY + gravity * deltaSeconds);
    bird.y += bird.velocityY * deltaSeconds;

    // Rotate bird based on vertical speed (visual flair)
    const targetRotation = Math.max(-0.4, Math.min(0.6, bird.velocityY / s(900)));
    bird.rotation += (targetRotation - bird.rotation) * Math.min(1, deltaSeconds * 10);

    // Spawn pipes
    lastSpawnMs += deltaSeconds * 1000;
    if (lastSpawnMs >= BASE.spawnIntervalMs) {
      lastSpawnMs = 0;
      spawnPipePair();
    }

    // Update pipes
    for (let i = pipes.length - 1; i >= 0; i -= 1) {
      const pipe = pipes[i];
      pipe.update(deltaSeconds);
      if (pipe.isOffscreen()) {
        pipes.splice(i, 1);
      }
    }

    // Collisions and scoring
    const birdLeft = bird.x - bird.radius;
    const birdRight = bird.x + bird.radius;
    const birdTop = bird.y - bird.radius;
    const birdBottom = bird.y + bird.radius;

    // Out-of-bounds
    if (birdTop <= 0 || birdBottom >= canvas.height) {
      enterGameOverState();
      return;
    }

    for (const pipe of pipes) {
      const topPipeRect = {
        x: pipe.x,
        y: 0,
        w: pipe.width,
        h: pipe.gapCenterY - pipe.gapHeight / 2,
      };
      const bottomPipeRect = {
        x: pipe.x,
        y: pipe.gapCenterY + pipe.gapHeight / 2,
        w: pipe.width,
        h: canvas.height - (pipe.gapCenterY + pipe.gapHeight / 2),
      };

      // Check collision with each rectangle
      if (circleIntersectsRect(bird.x, bird.y, bird.radius, topPipeRect) ||
          circleIntersectsRect(bird.x, bird.y, bird.radius, bottomPipeRect)) {
        enterGameOverState();
        return;
      }

      // Score when passing the pipe
      if (!pipe.hasScored && (pipe.x + pipe.width) < bird.x) {
        pipe.hasScored = true;
        score += 1;
      }
    }
  }

  // Circle-rectangle intersection check
  function circleIntersectsRect(cx, cy, r, rect) {
    const closestX = clamp(cx, rect.x, rect.x + rect.w);
    const closestY = clamp(cy, rect.y, rect.y + rect.h);
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) <= (r * r);
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // Rendering
  function drawBackground(ctx) {
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, BASE.backgroundTop);
    gradient.addColorStop(1, BASE.backgroundBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle ground band
    ctx.fillStyle = '#c7f9cc';
    const groundHeight = Math.max(s(20), Math.floor(canvas.height * 0.06));
    ctx.fillRect(0, canvas.height - groundHeight, canvas.width, groundHeight);
  }

  function drawBird(ctx) {
    ctx.save();
    ctx.translate(bird.x, bird.y);
    ctx.rotate(bird.rotation);

    // Body
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, 0, bird.radius, 0, Math.PI * 2);
    ctx.fill();

    // Beak
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(bird.radius * 0.2, -bird.radius * 0.2);
    ctx.lineTo(bird.radius * 1.1, 0);
    ctx.lineTo(bird.radius * 0.2, bird.radius * 0.2);
    ctx.closePath();
    ctx.fill();

    // Eye
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(-bird.radius * 0.25, -bird.radius * 0.25, bird.radius * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(-bird.radius * 0.2, -bird.radius * 0.25, bird.radius * 0.12, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawPipes(ctx) {
    ctx.fillStyle = '#16a34a';
    ctx.strokeStyle = '#065f46';
    ctx.lineWidth = Math.max(2, Math.floor(s(3)));

    for (const pipe of pipes) {
      const topPipeHeight = pipe.gapCenterY - pipe.gapHeight / 2;
      const bottomPipeY = pipe.gapCenterY + pipe.gapHeight / 2;
      const bottomPipeHeight = canvas.height - bottomPipeY;

      // Top pipe
      ctx.beginPath();
      ctx.rect(Math.floor(pipe.x), 0, pipe.width, Math.floor(topPipeHeight));
      ctx.fill();
      ctx.stroke();

      // Bottom pipe
      ctx.beginPath();
      ctx.rect(Math.floor(pipe.x), Math.floor(bottomPipeY), pipe.width, Math.floor(bottomPipeHeight));
      ctx.fill();
      ctx.stroke();
    }
  }

  function drawHUD(ctx) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.font = `${Math.max(24, s(28))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#0f172a';

    // Score centered at top
    const scoreText = String(score);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#0f172a';
    ctx.fillText(scoreText, Math.floor(canvas.width / 2), Math.floor(s(16)));

    // High score top-left
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillText(`Best: ${highScore}`, Math.floor(s(16)), Math.floor(s(16)));
  }

  function drawOverlay(ctx) {
    const centerX = Math.floor(canvas.width / 2);
    const centerY = Math.floor(canvas.height / 2);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (gameState === GameState.ready) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.font = `${Math.max(28, s(36))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.fillText('Flying Bird', centerX, centerY - s(20));
      ctx.font = `${Math.max(16, s(20))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.fillText('Tap / Click or Press Space to start', centerX, centerY + s(20));
      return;
    }

    if (gameState === GameState.gameOver) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.font = `${Math.max(28, s(36))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.fillText('Game Over', centerX, centerY - s(40));
      ctx.font = `${Math.max(18, s(22))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.fillText(`Score: ${score}`, centerX, centerY);
      ctx.fillText(`Best: ${highScore}`, centerX, centerY + s(28));
      ctx.font = `${Math.max(16, s(20))}px ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Arial`;
      ctx.fillText('Tap / Click or Press Space to restart', centerX, centerY + s(64));
    }
  }

  function render() {
    drawBackground(context);
    drawPipes(context);
    drawBird(context);
    drawHUD(context);
    drawOverlay(context);
  }

  function gameLoop(timestampMs) {
    if (!lastTimestamp) lastTimestamp = timestampMs;
    const deltaSeconds = Math.min(0.033, (timestampMs - lastTimestamp) / 1000);
    lastTimestamp = timestampMs;

    update(deltaSeconds, timestampMs);
    render();
    requestAnimationFrame(gameLoop);
  }

  // Initialize
  computeScale();
  resizeCanvas();
  enterReadyState();
  requestAnimationFrame(gameLoop);
})();
