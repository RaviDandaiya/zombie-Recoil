import './style.css'
import { Player } from './Player'
import { Bullet } from './Bullet'
import { Enemy } from './Enemy'
import { Particle } from './Particle'

enum GameMode {
    SURVIVAL,
    CHALLENGE,
    PVP
}

class Shockwave {
    public x: number;
    public y: number;
    public radius: number = 0;
    public maxRadius: number = 100;
    public alpha: number = 1;
    public color: string;
    public isDead: boolean = false;

    constructor(x: number, y: number, color: string) {
        this.x = x;
        this.y = y;
        this.color = color;
    }

    public update(dt: number) {
        this.radius += 5 * dt;
        this.alpha -= 0.02 * dt;
        if (this.alpha <= 0) this.isDead = true;
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.strokeStyle = this.color;
        ctx.globalAlpha = this.alpha;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }
}

class Mote {
    public x: number;
    public y: number;
    public vx: number;
    public vy: number;
    public radius: number;
    public alpha: number;

    constructor(width: number, height: number) {
        this.x = Math.random() * width;
        this.y = Math.random() * height;
        this.vx = (Math.random() - 0.5) * 0.5;
        this.vy = (Math.random() - 0.5) * 0.5;
        this.radius = Math.random() * 2;
        this.alpha = Math.random() * 0.5;
    }

    public update(width: number, height: number, dt: number) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.x < 0) this.x = width;
        if (this.x > width) this.x = 0;
        if (this.y < 0) this.y = height;
        if (this.y > height) this.y = 0;
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.fillStyle = 'rgba(0, 255, 255, ' + this.alpha + ')';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

class Game {
    private canvas: HTMLCanvasElement;
    private ctx: CanvasRenderingContext2D;
    private score: number = 0;
    private isRunning: boolean = false;
    private player: Player;
    private bullets: Bullet[] = [];
    private enemies: Enemy[] = [];
    private particles: Particle[] = [];
    private shockwaves: Shockwave[] = [];
    private motes: Mote[] = [];
    private wave: number = 0;
    private scoreElement: HTMLElement;
    private waveElement: HTMLElement;
    private fpsElement: HTMLElement;
    private shake: number = 0;
    private currentMode: GameMode = GameMode.SURVIVAL;
    private bulletCount: number = 0;
    private bulletLimit: number = 20; // For challenge mode
    private timeScale: number = 1;
    private targetTimeScale: number = 1;
    private lastTime: number = 0;
    private frameCount: number = 0;
    private lastFpsUpdate: number = 0;

    private offscreenCanvas: HTMLCanvasElement;
    private offscreenCtx: CanvasRenderingContext2D;

    private highScores: { name: string, score: number }[] = [];

    constructor() {
        this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
        this.scoreElement = document.getElementById('score')!;
        this.waveElement = document.getElementById('wave-display')!;
        this.fpsElement = document.getElementById('fps')!;
        this.ctx = this.canvas.getContext('2d')!;

        this.offscreenCanvas = document.createElement('canvas');
        this.offscreenCtx = this.offscreenCanvas.getContext('2d')!;

        this.loadLeaderboard();
        this.showLeaderboard();

        this.resize();

        this.player = new Player(this.canvas.width / 2, this.canvas.height / 2);

        window.addEventListener('resize', () => this.resize());

        document.getElementById('survival-btn')?.addEventListener('click', () => {
            document.getElementById('menu')?.classList.add('hidden');
            this.currentMode = GameMode.SURVIVAL;
            this.start();
        });

        document.getElementById('challenge-btn')?.addEventListener('click', () => {
            document.getElementById('menu')?.classList.add('hidden');
            this.currentMode = GameMode.CHALLENGE;
            this.start();
        });

        this.canvas.addEventListener('mousedown', (e) => {
            if (!this.isRunning) return;
            const pos = this.getMousePos(e);
            this.shoot(pos.x, pos.y);
        });

        this.canvas.addEventListener('touchstart', (e) => {
            if (!this.isRunning) return;
            e.preventDefault();
            const touch = e.touches[0];
            const pos = this.getMousePos(touch);
            this.shoot(pos.x, pos.y);
        }, { passive: false });
    }

    private getMousePos(e: { clientX: number, clientY: number }) {
        const rect = this.canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (this.canvas.width / rect.width),
            y: (e.clientY - rect.top) * (this.canvas.height / rect.height)
        };
    }

    private resize() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.offscreenCanvas.width = this.canvas.width;
        this.offscreenCanvas.height = this.canvas.height;

        this.preRenderEffects();

        if (this.player) {
            this.player.x = Math.min(this.player.x, this.canvas.width);
            this.player.y = Math.min(this.player.y, this.canvas.height);
        }
    }

    private preRenderEffects() {
        const ctx = this.offscreenCtx;
        ctx.clearRect(0, 0, this.offscreenCanvas.width, this.offscreenCanvas.height);

        // Scanlines
        ctx.fillStyle = 'rgba(10, 10, 15, 0.1)';
        for (let i = 0; i < this.offscreenCanvas.height; i += 4) {
            ctx.fillRect(0, i, this.offscreenCanvas.width, 1);
        }

        // Vignette
        const grad = ctx.createRadialGradient(
            this.offscreenCanvas.width / 2, this.offscreenCanvas.height / 2, 0,
            this.offscreenCanvas.width / 2, this.offscreenCanvas.height / 2, this.offscreenCanvas.height
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.4)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, this.offscreenCanvas.width, this.offscreenCanvas.height);
    }

    private spawnWave() {
        this.wave++;
        if (this.currentMode === GameMode.CHALLENGE) {
            this.waveElement.innerText = `ROOM: ${this.wave}`;
        } else {
            this.waveElement.innerText = `WAVE: ${this.wave}`;
        }
        const enemyCount = 3 + this.wave * 2;
        for (let i = 0; i < enemyCount; i++) {
            const side = Math.floor(Math.random() * 4);
            let x, y;
            if (side === 0) { x = Math.random() * this.canvas.width; y = -50; }
            else if (side === 1) { x = this.canvas.width + 50; y = Math.random() * this.canvas.height; }
            else if (side === 2) { x = Math.random() * this.canvas.width; y = this.canvas.height + 50; }
            else { x = -50; y = Math.random() * this.canvas.height; }

            this.enemies.push(new Enemy(x, y, this.wave));
        }
    }

    private shoot(targetX: number, targetY: number) {
        if (this.currentMode === GameMode.CHALLENGE && this.bulletCount >= this.bulletLimit) {
            return;
        }

        const dx = targetX - this.player.x;
        const dy = targetY - this.player.y;
        const angle = Math.atan2(dy, dx);

        this.player.shoot(targetX, targetY);
        this.bullets.push(new Bullet(this.player.x, this.player.y, angle));

        this.bulletCount++;
        if (this.currentMode === GameMode.CHALLENGE) {
            this.scoreElement.innerText = `BULLETS: ${this.bulletLimit - this.bulletCount}`;
        }

        this.shake = 5;

        for (let i = 0; i < 5; i++) {
            this.particles.push(new Particle(this.player.x, this.player.y, '#39ff14'));
        }
    }

    public start() {
        this.isRunning = true;
        this.score = 0;
        this.wave = 0;
        this.bulletCount = 0;
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.shockwaves = [];
        this.shake = 0;
        this.timeScale = 1;
        this.targetTimeScale = 1;
        this.lastTime = performance.now();
        this.player.x = this.canvas.width / 2;
        this.player.y = this.canvas.height / 2;
        this.player.vx = 0;
        this.player.vy = 0;

        if (this.currentMode === GameMode.CHALLENGE) {
            this.scoreElement.innerText = `BULLETS: ${this.bulletLimit}`;
            this.waveElement.innerText = `ROOM: 1`;
        } else {
            this.scoreElement.innerText = `KILLS: 0`;
            this.waveElement.innerText = `WAVE: 1`;
        }

        this.spawnWave();
        for (let i = 0; i < 50; i++) {
            this.motes.push(new Mote(this.canvas.width, this.canvas.height));
        }
        this.loop(performance.now());
    }

    private update(dt: number) {
        if (!this.isRunning) return;

        // Smooth timescale transition
        this.timeScale += (this.targetTimeScale - this.timeScale) * 0.1;
        if (this.timeScale < 0.2) this.targetTimeScale = 1;

        // Effective delta time for simulation
        const simDt = dt * this.timeScale;

        this.player.update(this.canvas.width, this.canvas.height, simDt);

        // Spawn engine trails based on speed
        const speed = Math.sqrt(this.player.vx * this.player.vx + this.player.vy * this.player.vy);
        if (speed > 2 && Math.random() < 0.3) {
            const angle = Math.atan2(this.player.vy, this.player.vx);
            const p = new Particle(
                this.player.x - Math.cos(angle) * 15,
                this.player.y - Math.sin(angle) * 15,
                'rgba(0, 255, 255, 0.5)'
            );
            p.vx = -this.player.vx * 0.2 + (Math.random() - 0.5);
            p.vy = -this.player.vy * 0.2 + (Math.random() - 0.5);
            this.particles.push(p);
        }

        if (this.enemies.length === 0) {
            this.spawnWave();
        }

        // Update shockwaves
        for (let i = this.shockwaves.length - 1; i >= 0; i--) {
            this.shockwaves[i].update(simDt);
            if (this.shockwaves[i].isDead) this.shockwaves.splice(i, 1);
        }

        // Update motes
        this.motes.forEach(mote => mote.update(this.canvas.width, this.canvas.height, dt));

        // Update bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            bullet.update(this.canvas.width, this.canvas.height, simDt);
            if (bullet.isDead) {
                this.bullets.splice(i, 1);
            }
        }

        // Update enemies
        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            enemy.update(this.player.x, this.player.y, this.canvas.width, this.canvas.height, simDt);

            // Bullet vs Enemy
            for (let j = this.bullets.length - 1; j >= 0; j--) {
                const bullet = this.bullets[j];
                const bdx = bullet.x - enemy.x;
                const bdy = bullet.y - enemy.y;
                const bdist = Math.sqrt(bdx * bdx + bdy * bdy);

                if (bdist < bullet.radius + enemy.radius) {
                    this.score += 1; // 1 kill per enemy
                    this.scoreElement.innerText = `KILLS: ${this.score}`;
                    this.scoreElement.classList.add('pulse');
                    setTimeout(() => this.scoreElement.classList.remove('pulse'), 200);

                    this.explode(enemy.x, enemy.y, enemy.color);
                    this.shockwaves.push(new Shockwave(enemy.x, enemy.y, enemy.color));
                    this.shake = 10;
                    this.targetTimeScale = 0.1;
                    this.enemies.splice(i, 1);
                    this.bullets.splice(j, 1);
                    break;
                }
            }

            // Player vs Enemy
            const pdx = enemy.x - this.player.x;
            const pdy = enemy.y - this.player.y;
            const pDist = Math.sqrt(pdx * pdx + pdy * pdy);

            if (pDist < enemy.radius + this.player.radius) {
                this.gameOver();
            }
        }

        // Challenge Mode Fail Condition: Out of bullets and no enemies were cleared to progress
        if (this.currentMode === GameMode.CHALLENGE &&
            this.bulletCount >= this.bulletLimit &&
            this.bullets.length === 0 &&
            this.enemies.length > 0) {
            this.gameOver();
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(simDt);
            if (this.particles[i].isDead) this.particles.splice(i, 1);
        }

        if (this.shake > 0) this.shake *= 0.9;
    }

    private explode(x: number, y: number, color: string) {
        if (this.particles.length > 200) return; // Cap particles for performance
        for (let i = 0; i < 15; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    private gameOver() {
        if (!this.isRunning) return;
        this.isRunning = false;
        this.targetTimeScale = 1;
        this.timeScale = 1;
        this.explode(this.player.x, this.player.y, '#ffffff');
        this.shockwaves.push(new Shockwave(this.player.x, this.player.y, '#ffffff'));

        this.saveScore();
        this.showLeaderboard();

        const menu = document.getElementById('menu')!;
        menu.classList.remove('hidden');
        menu.querySelector('h1')!.innerText = 'YOU ARE EDIBLE';
    }

    private loadLeaderboard() {
        const saved = localStorage.getItem('neon-recoil-scores');
        if (saved) {
            this.highScores = JSON.parse(saved);
        }
    }

    private saveScore() {
        if (this.currentMode !== GameMode.SURVIVAL) return; // Only save survival scores for now

        this.highScores.push({ name: 'SURVIVOR', score: this.score });
        this.highScores.sort((a, b) => b.score - a.score);
        this.highScores = this.highScores.slice(0, 5);
        localStorage.setItem('neon-recoil-scores', JSON.stringify(this.highScores));
    }

    private showLeaderboard() {
        const list = document.getElementById('high-scores-list');
        if (!list) return;

        list.innerHTML = '<h3>TOP SURVIVORS</h3>';
        this.highScores.forEach((s, i) => {
            list.innerHTML += `<div style="color: ${i === 0 ? '#ffcc00' : '#bb0000'}; margin: 5px 0;">#${i + 1} : ${s.score} KILLS</div>`;
        });
    }

    private draw(timestamp: number) {
        // Clear background
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.4)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const drawPass = (offsetX: number) => {
            this.ctx.save();

            // Random glitch offset during high shake
            let glitchX = 0;
            if (this.shake > 8 && Math.random() < 0.2) {
                glitchX = (Math.random() - 0.5) * 20;
            }

            if (this.shake > 0) {
                this.ctx.translate(
                    Math.random() * this.shake - this.shake / 2 + offsetX + glitchX,
                    Math.random() * this.shake - this.shake / 2
                );
            } else if (offsetX !== 0 || glitchX !== 0) {
                this.ctx.translate(offsetX + glitchX, 0);
            }

            this.drawContent(timestamp);
            this.ctx.restore();
        };

        // Render main content
        drawPass(0);

        // Simulated Chromatic Aberration (much faster than filter)
        if (this.shake > 5) {
            this.ctx.globalCompositeOperation = 'screen';
            this.ctx.globalAlpha = 0.5;
            drawPass(2); // Offset pass
            this.ctx.globalAlpha = 1.0;
            this.ctx.globalCompositeOperation = 'source-over';
        }

        // Apply pre-rendered CRT effects from offscreen canvas
        this.ctx.drawImage(this.offscreenCanvas, 0, 0);
    }

    private drawContent(timestamp: number) {
        // Background Parallax Grid
        this.drawGrid(40, 'rgba(0, 255, 255, 0.02)', 0.5);
        // Foreground Grid
        this.drawGrid(80, 'rgba(0, 255, 255, 0.04)', 1.0);

        this.motes.forEach(mote => mote.draw(this.ctx));
        this.shockwaves.forEach(sw => sw.draw(this.ctx));
        this.particles.forEach(p => p.draw(this.ctx));
        this.player.draw(this.ctx);
        this.bullets.forEach(bullet => bullet.draw(this.ctx));
        this.enemies.forEach(enemy => enemy.draw(this.ctx, timestamp));
    }

    private drawGrid(size: number, color: string, speedMult: number) {
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = 1;

        // Offset based on player position for parallax
        const offsetX = (this.player.x * 0.1 * speedMult) % size;
        const offsetY = (this.player.y * 0.1 * speedMult) % size;

        for (let x = -offsetX; x < this.canvas.width; x += size) {
            this.ctx.beginPath();
            this.ctx.moveTo(x, 0);
            this.ctx.lineTo(x, this.canvas.height);
            this.ctx.stroke();
        }

        for (let y = -offsetY; y < this.canvas.height; y += size) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y);
            this.ctx.lineTo(this.canvas.width, y);
            this.ctx.stroke();
        }
    }

    private drawScanlines() {
        this.ctx.fillStyle = 'rgba(10, 10, 15, 0.1)';
        for (let i = 0; i < this.canvas.height; i += 4) {
            this.ctx.fillRect(0, i, this.canvas.width, 1);
        }

        // Vignette
        const grad = this.ctx.createRadialGradient(
            this.canvas.width / 2, this.canvas.height / 2, 0,
            this.canvas.width / 2, this.canvas.height / 2, this.canvas.height
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.4)');
        this.ctx.fillStyle = grad;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    private loop(timestamp: number) {
        if (!this.isRunning) return;

        // Calculate real delta time in seconds (normalized to 60fps ~ 1.0)
        const frameTime = (timestamp - this.lastTime) / (1000 / 60);
        this.lastTime = timestamp;

        // FPS tracking
        this.frameCount++;
        if (timestamp - this.lastFpsUpdate > 1000) {
            this.fpsElement.innerText = `FPS: ${Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate))}`;
            this.frameCount = 0;
            this.lastFpsUpdate = timestamp;
        }

        this.update(Math.min(frameTime, 2)); // Cap dt to avoid huge jumps
        this.draw(timestamp);

        requestAnimationFrame((t) => this.loop(t));
    }
}

new Game();
