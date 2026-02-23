export class Player {
    public x: number;
    public y: number;
    public vx: number = 0;
    public vy: number = 0;
    public radius: number = 20;
    public color: string = '#39ff14';
    private gravity: number = 0.5;
    private friction: number = 0.98;
    private recoilPower: number = 15;
    public angle: number = 0;

    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }

    public update(width: number, height: number, dt: number) {
        // Apply gravity (scaled by dt)
        this.vy += this.gravity * dt;

        // Apply velocity (scaled by dt)
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Apply friction (scaled by dt)
        const frictionScale = Math.pow(this.friction, dt);
        this.vx *= frictionScale;
        this.vy *= frictionScale;

        // Simple floor collision
        if (this.y + this.radius > height) {
            this.y = height - this.radius;
            this.vy *= -0.5;
        }

        // Simple wall collision
        if (this.x - this.radius < 0) {
            this.x = this.radius;
            this.vx *= -0.5;
        } else if (this.x + this.radius > width) {
            this.x = width - this.radius;
            this.vx *= -0.5;
        }
    }

    public shoot(targetX: number, targetY: number) {
        const dx = targetX - this.x;
        const dy = targetY - this.y;
        this.angle = Math.atan2(dy, dx);

        // Apply recoil in the opposite direction
        this.vx -= Math.cos(this.angle) * this.recoilPower;
        this.vy -= Math.sin(this.angle) * this.recoilPower;
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        // Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;

        // Draw ship body (Triangle/V shape)
        ctx.beginPath();
        ctx.moveTo(this.radius, 0);
        ctx.lineTo(-this.radius * 0.8, -this.radius * 0.8);
        ctx.lineTo(-this.radius * 0.4, 0);
        ctx.lineTo(-this.radius * 0.8, this.radius * 0.8);
        ctx.closePath();

        ctx.strokeStyle = this.color;
        ctx.lineWidth = 3;
        ctx.stroke();

        // Fill with toxic green transparency
        ctx.fillStyle = 'rgba(57, 255, 20, 0.2)';
        ctx.fill();

        // Engine core (toxic orange)
        ctx.beginPath();
        ctx.arc(-this.radius * 0.4, 0, 5, 0, Math.PI * 2);
        ctx.fillStyle = '#ff9900';
        ctx.fill();

        ctx.restore();
    }
}
