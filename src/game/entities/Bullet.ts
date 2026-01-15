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
    public behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' = 'NORMAL';
    public speed: number = 0;
    private curveRate: number = 0; // Radians per second
    private fireTime: number = 0;
    private turnRate: number = 0.05;
    private homingDuration: number = 2000;

    fire(x: number, y: number, angle: number, speed: number, texture: string = 'bullet', tint: number = 0xffffff, behavior: 'NORMAL' | 'HOMING' | 'WAVE' | 'CURVE' = 'NORMAL', target: Phaser.GameObjects.Components.Transform | null = null, options?: { curveRate?: number, scale?: number, turnRate?: number, homingDuration?: number, bodySize?: { width: number, height: number }, hitbox?: { type: 'circle' | 'rectangle', width?: number, height?: number, radius?: number } }) {
        this.body!.reset(x, y);
        this.setActive(true);
        this.setVisible(true);
        this.grazed = false;

        this.behavior = behavior;
        this.target = target;
        this.speed = speed;
        this.curveRate = options?.curveRate || 0;
        this.turnRate = options?.turnRate || 0.05;
        this.homingDuration = options?.homingDuration || 2000;
        this.fireTime = this.scene.time.now;

        this.setTexture(texture);
        this.setTint(tint);
        this.setScale(options?.scale || 1);

        const radians = Phaser.Math.DegToRad(angle);
        this.setRotation(radians);

        tempVec.setToPolar(radians, speed * Bullet.SpeedMultiplier);
        this.setVelocity(tempVec.x, tempVec.y);

        // Reset default body size (circle 6) if not overridden
        if (options?.hitbox) {
            // MainScene usually handles setBody in manager, but here we just reset physics body? 
            // BulletManager.ts handles specific hitboxes usually. 
            // We won't override manager logic here generally, 
            // but let's ensure body is enabled.
        }
    }

    preUpdate(time: number, delta: number) {
        // Homing Logic
        const targetGO = this.target as unknown as Phaser.GameObjects.GameObject;
        if (this.behavior === 'HOMING' && targetGO && targetGO.active && (time - this.fireTime < this.homingDuration)) {
            // Desired angle
            const targetAngle = Phaser.Math.Angle.Between(this.x, this.y, (this.target as any).x, (this.target as any).y);

            // Current angle
            let currentAngle = this.rotation;

            // Lerp angle (Rotate towards target)
            const turnRate = this.turnRate * (delta / 16); // Scale by frame time
            this.rotation = Phaser.Math.Angle.RotateTo(currentAngle, targetAngle, turnRate);

            // Update velocity vector
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
        }
        else if (this.behavior === 'CURVE') {
            // Curve Logic
            this.rotation += this.curveRate * (delta / 1000);
            tempVec.setToPolar(this.rotation, this.speed * Bullet.SpeedMultiplier);
            this.setVelocity(tempVec.x, tempVec.y);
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
