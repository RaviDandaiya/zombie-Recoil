export class Bullet {
    public x: number;
    public y: number;
    public vx: number;
    public vy: number;
    public radius: number = 5;
    public color: string = '#ff0044';
    public isDead: boolean = false;

    constructor(x: number, y: number, angle: number) {
        this.x = x;
        this.y = y;
        const speed = 20;
        this.vx = Math.cos(angle) * speed;
        this.vy = Math.sin(angle) * speed;
    }

    public update(width: number, height: number, dt: number) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        if (this.x < 0 || this.x > width || this.y < 0 || this.y > height) {
            this.isDead = true;
        }
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.beginPath();

        // Draw as a streak based on velocity
        const angle = Math.atan2(this.vy, this.vx);
        const length = 15;

        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.strokeStyle = this.color;

        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - Math.cos(angle) * length, this.y - Math.sin(angle) * length);
        ctx.stroke();

        // Inner bright streak
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - Math.cos(angle) * (length * 0.8), this.y - Math.sin(angle) * (length * 0.8));
        ctx.stroke();

        ctx.restore();
    }
}
