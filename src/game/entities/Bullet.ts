import Phaser from 'phaser';

// Reusable vector to avoid GC churn
const tempVec = new Phaser.Math.Vector2();

// Cached screen bounds — updated once on resize, read by thousands of bullets per frame
let cachedWidth = 1920;
let cachedHeight = 1080;

export default class Bullet extends Phaser.Physics.Arcade.Image {
    public static SpeedMultiplier: number = 1.0;
    public grazed: boolean = false;

    /** Call once from MainScene.create() and on resize to cache screen dimensions */
    static updateBounds(w: number, h: number) {
        cachedWidth = w;
        cachedHeight = h;
    }

    constructor(scene: Phaser.Scene) {
        super(scene, 0, 0, 'bullet'); // 'bullet' texture needs to be created or loaded
    }

    public target: Phaser.GameObjects.Components.Transform | null = null;
    public behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' | 'SPLIT' = 'NORMAL';
    public speed: number = 0;
    public isBonus: boolean = false;
    private curveRate: number = 0; // Radians per second
    private fireTime: number = 0;
    private turnRate: number = 0.05;
    private homingDuration: number = 2000;

    // Wave Props
    private baseRotation: number = 0;
    private waveFreq: number = 0;
    private waveAmp: number = 0;
    private wavePhase: number = 0;

    // Bounce Props
    private bounceCount: number = 0;

    // Split Props (Hexagonal Digital Crystal)
    private splitDelayMs: number = 950;
    private splitCount: number = 4;
    private splitChildSpeed: number = 190;
    private splitBaseScale: number = 1;
    private onSplitCallback?: (bullet: Bullet, count: number, childSpeed: number) => void;

    /** Properly deactivate bullet and free its physics body back to the pool */
    private kill() {
        this.setActive(false);
        this.setVisible(false);
        if (this.body) {
            (this.body as Phaser.Physics.Arcade.Body).stop(); // Zero velocity
            this.body.enable = false; // Remove from physics tree
        }
    }

    fire(
        x: number,
        y: number,
        angle: number,
        speed: number,
        texture: string = 'bullet',
        tint: number = 0xffffff,
        behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' | 'SPLIT' = 'NORMAL',
        target: Phaser.GameObjects.Components.Transform | null = null,
        options?: {
            curveRate?: number;
            scale?: number;
            turnRate?: number;
            homingDuration?: number;
            waveFreq?: number;
            waveAmp?: number;
            wavePhase?: number;
            bounceCount?: number;
            bodySize?: { width: number; height: number };
            hitbox?: { type: 'circle' | 'rectangle'; width?: number; height?: number; radius?: number };
            isBonus?: boolean;
            splitDelayMs?: number;
            splitCount?: number;
            splitChildSpeed?: number;
            onSplit?: (bullet: Bullet, count: number, childSpeed: number) => void;
        }
    ) {
        this.body!.reset(x, y);
        this.body!.enable = true; // Crucial fix for recycled bullets that had their bodies disabled
        this.setActive(true);
        this.setVisible(true);
        this.grazed = false;

        this.behavior = behavior;
        this.target = target;
        this.speed = speed;
        this.isBonus = !!options?.isBonus;
        this.curveRate = options?.curveRate || 0;
        this.turnRate = options?.turnRate || 0.05;
        this.homingDuration = options?.homingDuration || 2000;
        this.waveFreq = options?.waveFreq || 5;
        this.waveAmp = options?.waveAmp || 45; // Deg
        this.wavePhase = options?.wavePhase || 0; // Default 0
        this.bounceCount = options?.bounceCount || 0;
        this.splitDelayMs = options?.splitDelayMs || 950;
        this.splitCount = options?.splitCount || 4;
        this.splitChildSpeed = options?.splitChildSpeed || Math.max(150, speed * 0.92);
        this.splitBaseScale = options?.scale || 1;
        this.onSplitCallback = options?.onSplit;
        this.fireTime = this.scene.time.now;

        this.setTexture(texture);
        this.setTint(tint);
        this.setScale(this.splitBaseScale);

        const radians = Phaser.Math.DegToRad(angle);
        this.setRotation(this.isBonus ? 0 : radians);
        this.baseRotation = radians;

        tempVec.setToPolar(radians, speed * Bullet.SpeedMultiplier);
        this.setVelocity(tempVec.x, tempVec.y);
    }

    preUpdate(time: number, delta: number) {
        // Golden Star-Note Bonus Bullet: keep music note upright with gentle playful sway
        if (this.isBonus) {
            this.rotation = Math.sin((time - this.fireTime) * 0.005) * 0.22;
        }

        // NORMAL bullets: physics handles constant velocity, only check bounds
        if (this.behavior === 'NORMAL') {
            if (this.y < -100 || this.y > cachedHeight + 100 || this.x < -100 || this.x > cachedWidth + 100) {
                this.kill();
            }
            return;
        }

        // SPLIT Crystal Bullet: rotates gently, pulses before splitting into radial shards
        if (this.behavior === 'SPLIT') {
            this.rotation += delta * 0.003;
            const elapsed = time - this.fireTime;
            const warnStart = Math.max(0, this.splitDelayMs - 280);
            if (elapsed >= warnStart && elapsed < this.splitDelayMs) {
                const p = (elapsed - warnStart) / Math.max(1, this.splitDelayMs - warnStart);
                this.setScale(this.splitBaseScale * (1 + 0.26 * p));
            }
            if (elapsed >= this.splitDelayMs) {
                const insideArena = this.x > 36 && this.x < cachedWidth - 36 && this.y > 36 && this.y < cachedHeight - 36;
                if (insideArena && this.onSplitCallback) {
                    const cb = this.onSplitCallback;
                    this.onSplitCallback = undefined;
                    cb(this, this.splitCount, this.splitChildSpeed);
                }
                this.kill();
                return;
            }
        }

        // Homing Logic
        const targetGO = this.target as unknown as Phaser.GameObjects.GameObject;
        if (this.behavior === 'HOMING' && targetGO && targetGO.active && (time - this.fireTime < this.homingDuration)) {
            const targetAngle = Phaser.Math.Angle.Between(this.x, this.y, (this.target as any).x, (this.target as any).y);
            const currentAngle = this.rotation;
            const turnRate = this.turnRate * (delta / 16);
            this.rotation = Phaser.Math.Angle.RotateTo(currentAngle, targetAngle, turnRate);
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }

        else if (this.behavior === 'CURVE') {
            this.rotation += this.curveRate * (delta / 1000);
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }
        else if (this.behavior === 'WAVE') {
            const elapsed = (time - this.fireTime) / 1000;
            const offset = Math.sin(elapsed * this.waveFreq + this.wavePhase) * Phaser.Math.DegToRad(this.waveAmp);
            this.rotation = this.baseRotation + offset;
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }
        else if (this.behavior === 'BOUNCE') {
            if (this.bounceCount > 0) {
                let bounced = false;
                const v = this.body!.velocity;

                if (this.x < 10 && v.x < 0) {
                    v.x = -v.x; bounced = true;
                } else if (this.x > cachedWidth - 10 && v.x > 0) {
                    v.x = -v.x; bounced = true;
                }

                if (this.y < 10 && v.y < 0) {
                    v.y = -v.y; bounced = true;
                } else if (this.y > cachedHeight - 10 && v.y > 0) {
                    v.y = -v.y; bounced = true;
                }

                if (bounced) {
                    this.bounceCount--;
                    this.rotation = v.angle();
                    this.baseRotation = this.rotation;
                    this.setVelocity(v.x, v.y);
                }
            }
        }

        // Out of bounds check (using cached dimensions)
        if (this.y < -100 || this.y > cachedHeight + 100 || this.x < -100 || this.x > cachedWidth + 100) {
            this.kill();
        }
    }
}
