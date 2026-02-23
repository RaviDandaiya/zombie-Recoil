export class Enemy {
    public x: number;
    public y: number;
    public vx: number = 0;
    public vy: number = 0;
    public radius: number = 15;
    public color: string = '#bb0000';
    public isDead: boolean = false;
    private speed: number = 2;

    constructor(x: number, y: number, wave: number = 1) {
        this.x = x;
        this.y = y;
        this.speed = 1.5 + (wave * 0.2); // Faster each round
    }

    public update(playerX: number, playerY: number, width: number, height: number, dt: number) {
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist > 0) {
            this.vx = (dx / dist) * this.speed;
            this.vy = (dy / dist) * this.speed;
        }

        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Simple bounds
        this.x = Math.max(this.radius, Math.min(width - this.radius, this.x));
        this.y = Math.max(this.radius, Math.min(height - this.radius, this.y));
    }

    public draw(ctx: CanvasRenderingContext2D, timestamp: number) {
        ctx.save();
        ctx.translate(this.x, this.y);

        // Pulsing glow
        const pulse = Math.sin(timestamp / 200) * 5 + 10;
        ctx.shadowBlur = pulse;
        ctx.shadowColor = this.color;

        // Draw diamond shape
        ctx.beginPath();
        ctx.moveTo(0, -this.radius);
        ctx.lineTo(this.radius, 0);
        ctx.lineTo(0, this.radius);
        ctx.lineTo(-this.radius, 0);
        ctx.closePath();

        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'rgba(187, 0, 0, 0.4)';
        ctx.fill();

        // Inner core (decayed eye)
        const corePulse = Math.sin(timestamp / 100) * 2 + 4;
        ctx.beginPath();
        ctx.arc(0, 0, corePulse, 0, Math.PI * 2);
        ctx.fillStyle = '#ffcc00'; // Yellowish decayed core
        ctx.fill();

        ctx.restore();
    }
}
