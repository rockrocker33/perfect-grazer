import Phaser from 'phaser';

export default class Laser extends Phaser.Physics.Arcade.Sprite {
    private warningTime: number = 1000;
    private fireDuration: number = 500;
    private laserState: 'WARNING' | 'FIRING' | 'DONE' = 'WARNING';
    private stateTimer: number = 0;
    private targetAngle: number = 0;

    // Config
    private initialWidth: number = 50;
    private finalWidth: number = 20;
    private warningColor: number = 0xff0000;
    private fireColor: number = 0xaa00ff; // Purple

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y, 'bullet'); // Re-using 'bullet' (1x1 white pixel preferred) or graphics
        // We'll scale this sprite to make lines
    }

    fire(x: number, y: number, angle: number, length: number) {
        this.reset(x, y);
        this.setActive(true);
        this.setVisible(true);

        this.setPosition(x, y);
        this.setRotation(angle);
        this.setOrigin(0, 0.5); // Origin at start, centered vertically

        this.state = 'WARNING';
        this.stateTimer = 0;

        // Visual Init
        this.setTint(this.warningColor);
        this.setAlpha(0.5);
        this.setScale(length, this.initialWidth); // Stretch X to length, Y to width

        // Physics Warning: disable body
        if (this.body) {
            this.body.enable = false;
        }

        this.targetAngle = angle;
    }

    reset(x: number, y: number) {
        this.setPosition(x, y);
        this.state = 'WARNING';
        this.stateTimer = 0;
        if (this.body) this.body.enable = false;
    }

    preUpdate(time: number, delta: number) {
        // Need to check if super.preUpdate exists on generic Sprite or if we just manually update?
        // Arcade Sprite has preUpdate.
        super.preUpdate(time, delta);

        this.stateTimer += delta;

        if (this.laserState === 'WARNING') {
            // Shrink Width: 50 -> 0
            const progress = this.stateTimer / this.warningTime;
            const currentWidth = Phaser.Math.Linear(this.initialWidth, 0, progress); // Shrink to 0 line
            this.scaleY = Math.max(0.05, currentWidth); // Keep visible line

            // Aim Update? User said "aims at player direction *at time of spawn*" usually. 
            // "出現時會往玩家機體當時方向" -> Fixed aim at spawn. So no update needed.

            if (this.stateTimer >= this.warningTime) {
                this.enterFiringState();
            }
        } else if (this.laserState === 'FIRING') {
            if (this.stateTimer >= this.fireDuration) {
                this.setActive(false);
                this.setVisible(false);
                if (this.body) this.body.enable = false;
            }
        }
    }

    private enterFiringState() {
        this.laserState = 'FIRING';
        this.stateTimer = 0;

        // FIRING Visuals
        this.setTint(this.fireColor);
        this.setAlpha(1.0);
        this.scaleY = this.finalWidth; // Pop to full beam width

        // Enable Physics
        if (this.body) {
            // We enable body but the collision check is manual effectively for rotation validity
            this.body.enable = true;
        }
    }

    public checkCollision(targetX: number, targetY: number, targetRadius: number): boolean {
        if (this.laserState !== 'FIRING') return false;

        const start = new Phaser.Math.Vector2(this.x, this.y);
        const direction = new Phaser.Math.Vector2(Math.cos(this.rotation), Math.sin(this.rotation));
        const length = this.displayWidth; // Actual length in pixels

        const end = start.clone().add(direction.scale(length));

        // Line Segment vs Circle
        const line = new Phaser.Geom.Line(start.x, start.y, end.x, end.y);
        const circle = new Phaser.Geom.Circle(targetX, targetY, targetRadius);

        return Phaser.Geom.Intersects.LineToCircle(line, circle);
    }
}
