import Phaser from 'phaser';

// Reusable vector to avoid GC churn
const tempVec = new Phaser.Math.Vector2();

export default class Bullet extends Phaser.Physics.Arcade.Image {
    public static SpeedMultiplier: number = 1.0;
    public grazed: boolean = false;

    constructor(scene: Phaser.Scene) {
        super(scene, 0, 0, 'bullet'); // 'bullet' texture needs to be created or loaded
    }

    public target: Phaser.GameObjects.Components.Transform | null = null;
    public behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' = 'NORMAL';
    public speed: number = 0;
    private curveRate: number = 0; // Radians per second
    private fireTime: number = 0;
    private turnRate: number = 0.05;
    private homingDuration: number = 2000;

    // Wave Props
    private baseRotation: number = 0;
    private waveFreq: number = 0;
    private waveAmp: number = 0;
    private wavePhase: number = 0; // New

    // Bounce Props
    private bounceCount: number = 0;

    fire(x: number, y: number, angle: number, speed: number, texture: string = 'bullet', tint: number = 0xffffff, behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' | 'BOUNCE' = 'NORMAL', target: Phaser.GameObjects.Components.Transform | null = null, options?: { curveRate?: number, scale?: number, turnRate?: number, homingDuration?: number, waveFreq?: number, waveAmp?: number, wavePhase?: number, bounceCount?: number, bodySize?: { width: number, height: number }, hitbox?: { type: 'circle' | 'rectangle', width?: number, height?: number, radius?: number } }) {
        this.body!.reset(x, y);
        this.body!.enable = true; // Crucial fix for recycled bullets that had their bodies disabled
        this.setActive(true);
        this.setVisible(true);
        this.grazed = false;

        this.behavior = behavior;
        this.target = target;
        this.speed = speed;
        this.curveRate = options?.curveRate || 0;
        this.turnRate = options?.turnRate || 0.05;
        this.homingDuration = options?.homingDuration || 2000;
        this.waveFreq = options?.waveFreq || 5;
        this.waveAmp = options?.waveAmp || 45; // Deg
        this.wavePhase = options?.wavePhase || 0; // Default 0
        this.bounceCount = options?.bounceCount || 0;
        this.fireTime = this.scene.time.now;

        this.setTexture(texture);
        this.setTint(tint);
        this.setScale(options?.scale || 1);

        const radians = Phaser.Math.DegToRad(angle);
        this.setRotation(radians);
        this.baseRotation = radians;

        tempVec.setToPolar(radians, speed * Bullet.SpeedMultiplier);
        this.setVelocity(tempVec.x, tempVec.y);

        // Reset default body size (circle 6) if not overridden
        if (options?.hitbox) {
            // Handled by manager usually but body reset might need it? 
            // We rely on Manager's setSize logic if passed.
        }
    }

    preUpdate(time: number, delta: number) {
        // Homing Logic
        const targetGO = this.target as unknown as Phaser.GameObjects.GameObject;
        if (this.behavior === 'HOMING' && targetGO && targetGO.active && (time - this.fireTime < this.homingDuration)) {
            // ... existing homing ...
            const targetAngle = Phaser.Math.Angle.Between(this.x, this.y, (this.target as any).x, (this.target as any).y);
            const currentAngle = this.rotation;
            const turnRate = this.turnRate * (delta / 16);
            this.rotation = Phaser.Math.Angle.RotateTo(currentAngle, targetAngle, turnRate);
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }

        else if (this.behavior === 'CURVE') {
            // Curve Logic
            this.rotation += this.curveRate * (delta / 1000);
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }
        else if (this.behavior === 'WAVE') {
            // Sine Wave Logic (Rotate back and forth)
            const elapsed = (time - this.fireTime) / 1000;
            const offset = Math.sin(elapsed * this.waveFreq + this.wavePhase) * Phaser.Math.DegToRad(this.waveAmp);
            this.rotation = this.baseRotation + offset;
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }
        else if (this.behavior === 'BOUNCE') {
            // Velocity handles movement, but we check bounds to Reflect
            const { width, height } = this.scene.scale;
            const halfW = (this.width * this.scaleX) / 2;

            // Check Bounds (Inset slightly to bounce ON screen)
            if (this.bounceCount > 0) {
                let bounced = false;
                const v = this.body!.velocity;

                if (this.x < 10 && v.x < 0) {
                    v.x = -v.x; bounced = true;
                } else if (this.x > width - 10 && v.x > 0) {
                    v.x = -v.x; bounced = true;
                }

                if (this.y < 10 && v.y < 0) {
                    v.y = -v.y; bounced = true;
                } else if (this.y > height - 10 && v.y > 0) {
                    v.y = -v.y; bounced = true;
                }

                if (bounced) {
                    this.bounceCount--;
                    // Update rotation to match new velocity
                    this.rotation = v.angle();
                    this.baseRotation = this.rotation; // Support if we mixed with other logic (not recommended)
                    this.setVelocity(v.x, v.y);
                }
            }
        }

        // Determine if out of bounds
        // Optimization: Use cached world bounds if possible, but scene.scale is fast property access
        const { width, height } = this.scene.scale;

        // 100px buffer (Relaxed from 50px)
        if (this.y < -100 || this.y > height + 100 || this.x < -100 || this.x > width + 100) {
            this.setActive(false);
            this.setVisible(false);
        }
    }
}
