import Phaser from 'phaser';
import Laser from '../entities/Laser';

export default class LaserManager {
    private scene: Phaser.Scene;
    private lasers: Phaser.Physics.Arcade.Group;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;

        this.lasers = scene.physics.add.group({
            classType: Laser,
            maxSize: 50,
            runChildUpdate: true,
        });
    }

    // Single Lock-On Laser
    fireLockOnLaser(x: number, y: number, angle: number, length: number = 1200) {
        const laser = this.lasers.get(x, y);
        if (laser) {
            (laser as Laser).fire(x, y, angle, length);
        }
    }

    // Multi Laser (Fan)
    fireMultiLaser(x: number, y: number, baseAngle: number, count: number = 5, spread: number = 45, length: number = 1200) {
        if (count <= 1) {
            this.fireLockOnLaser(x, y, baseAngle, length);
            return;
        }

        const step = spread / (count - 1);
        const startParams = baseAngle - (spread / 2);

        for (let i = 0; i < count; i++) {
            const angle = startParams + (step * i);
            const laser = this.lasers.get(x, y);
            if (laser) {
                (laser as Laser).fire(x, y, Phaser.Math.DegToRad(angle), length); // Convert to Rad if fire takes Rad? 
                // Laser.fire takes Angle. Let's check Laser.ts.
                // this.setRotation(angle); -> Rotation uses Radians in Phaser.
                // So if we pass Degrees here, we must convert.
                // Wait, in previous step I used `this.setRotation(angle)`.
                // Phaser rotation is Radians.
            }
        }
    }

    getGroup() {
        return this.lasers;
    }
}
