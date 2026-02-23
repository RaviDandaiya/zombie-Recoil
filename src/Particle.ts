export class Particle {
    public x: number;
    public y: number;
    public vx: number;
    public vy: number;
    public alpha: number = 1;
    public color: string;
    public isDead: boolean = false;

    constructor(x: number, y: number, color: string) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const force = Math.random() * 5 + 2;
        this.vx = Math.cos(angle) * force;
        this.vy = Math.sin(angle) * force;
    }

    public update(dt: number = 1) {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.alpha -= 0.02 * dt;
        if (this.alpha <= 0) {
            this.isDead = true;
        }
    }

    public draw(ctx: CanvasRenderingContext2D) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.globalCompositeOperation = 'lighter'; // Additive blending for glows

        const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
        const angle = Math.atan2(this.vy, this.vx);

        ctx.beginPath();
        ctx.strokeStyle = this.color;
        ctx.lineWidth = 2;
        ctx.moveTo(this.x, this.y);
        ctx.lineTo(this.x - Math.cos(angle) * speed, this.y - Math.sin(angle) * speed);
        ctx.stroke();

        ctx.restore();
    }
}
