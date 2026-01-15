import Phaser from 'phaser';
import { StatsHelper } from '../data/StatsHelper';

export default class Player extends Phaser.GameObjects.Container {
    private speed: number = 400;
    private speedMultiplier: number = 1.0;
    private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
    private wasd!: {
        W: Phaser.Input.Keyboard.Key;
        A: Phaser.Input.Keyboard.Key;
        S: Phaser.Input.Keyboard.Key;
        D: Phaser.Input.Keyboard.Key;
    };
    private coreHitbox!: Phaser.GameObjects.Arc;
    private grazeHitbox!: Phaser.GameObjects.Arc;
    private heatGauge!: Phaser.GameObjects.Graphics;

    public grazeSensor!: Phaser.GameObjects.Zone;
    private lastFacing: Phaser.Math.Vector2 = new Phaser.Math.Vector2(0, -1);

    constructor(scene: Phaser.Scene, x: number, y: number) {
        super(scene, x, y);

        // Apply Stats
        this.speed = StatsHelper.getPlayerSpeed();
        const grazeRadius = StatsHelper.getGrazeRadius();

        // Create inputs
        if (scene.input.keyboard) {
            this.cursors = scene.input.keyboard.createCursorKeys();
            this.wasd = scene.input.keyboard.addKeys('W,A,S,D') as any;
        }

        // Visuals (Ship Graphics - Neon Triangle)
        const graphics = scene.add.graphics();

        // Glow effect (Multi-layered lines)
        graphics.lineStyle(2, 0x00ffff, 1); // Cyan Core
        graphics.fillStyle(0x000000, 1); // Black interior

        // Triangle Shape
        const p1 = { x: 0, y: -20 };
        const p2 = { x: 15, y: 15 };
        const p3 = { x: 0, y: 10 }; // Indent at bottom
        const p4 = { x: -15, y: 15 };

        graphics.beginPath();
        graphics.moveTo(p1.x, p1.y);
        graphics.lineTo(p2.x, p2.y);
        graphics.lineTo(p3.x, p3.y);
        graphics.lineTo(p4.x, p4.y);
        graphics.closePath();

        graphics.fillPath();
        graphics.strokePath();

        // Outer Glow (Simulated by wider transparent line)
        graphics.lineStyle(6, 0x00ffff, 0.3);
        graphics.strokePath();

        this.add(graphics);

        // Heat Gauge Arc
        this.heatGauge = scene.add.graphics();
        this.add(this.heatGauge);

        // Hitboxes (Visual Debug for Graze)
        this.grazeHitbox = scene.add.circle(0, 0, 40, 0xffff00, 0.2);
        this.grazeHitbox.setVisible(false); // Hide per user request
        this.add(this.grazeHitbox);

        // Core Hitbox (Visual Debug)
        this.coreHitbox = scene.add.circle(0, 0, 4, 0xff0000, 1);
        this.coreHitbox.setVisible(false); // Hide per user request
        this.add(this.coreHitbox);

        // Physics for CORE (Child of Container - works if we set size on container body)
        scene.physics.add.existing(this);
        const body = this.body as Phaser.Physics.Arcade.Body;
        const hitboxSize = StatsHelper.getPlayerHitboxSize();
        body.setSize(hitboxSize, hitboxSize);
        body.setOffset(-hitboxSize / 2, -hitboxSize / 2);
        body.setCollideWorldBounds(true);

        // Visual Scale
        this.setScale(StatsHelper.getPlayerVisualScale());

        scene.add.existing(this);

        // Graze Sensor (Separate Entity)
        this.grazeSensor = scene.add.zone(x, y, grazeRadius * 2, grazeRadius * 2);
        scene.physics.add.existing(this.grazeSensor);
        (this.grazeSensor.body as Phaser.Physics.Arcade.Body).setCircle(grazeRadius);
    }

    update(_time: number, _delta: number) {
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0);

        let dx = 0;
        let dy = 0;

        // Input Handling
        if (this.scene.input.keyboard) {
            // Keyboard
            if (this.cursors.left.isDown || this.wasd.A.isDown) dx = -1;
            else if (this.cursors.right.isDown || this.wasd.D.isDown) dx = 1;

            if (this.cursors.up.isDown || this.wasd.W.isDown) dy = -1;
            else if (this.cursors.down.isDown || this.wasd.S.isDown) dy = 1;
        }

        // Gamepad Handling
        if (this.scene.input.gamepad && this.scene.input.gamepad.total > 0) {
            const pad = this.scene.input.gamepad.getPad(0);
            if (pad) {
                // Analog Stick (with 0.1 deadzone)
                const deadzone = 0.1;
                if (Math.abs(pad.leftStick.x) > deadzone) {
                    dx = pad.leftStick.x;
                }
                if (Math.abs(pad.leftStick.y) > deadzone) {
                    dy = pad.leftStick.y;
                }

                // D-Pad Override (Binary)
                if (pad.left) dx = -1;
                if (pad.right) dx = 1;
                if (pad.up) dy = -1;
                if (pad.down) dy = 1;
            }
        }

        if (dx !== 0 || dy !== 0) {
            // Physics
            const vec = new Phaser.Math.Vector2(dx, dy).normalize().scale(this.speed * this.speedMultiplier);
            body.setVelocity(vec.x, vec.y);

            // Track Facing
            this.lastFacing.set(dx, dy).normalize();
            this.rotation = this.lastFacing.angle() + Math.PI / 2;
        }

        // Sync sensor
        if (this.grazeSensor && this.grazeSensor.body) {
            const r = (this.grazeSensor.body as Phaser.Physics.Arcade.Body).radius;
            this.grazeSensor.body.position.x = this.x - r;
            this.grazeSensor.body.position.y = this.y - r;
        }

        // Counter-rotate Heat Gauge to keep it screen-aligned
        if (this.heatGauge) {
            this.heatGauge.rotation = -this.rotation;
        }
    }

    setHeatVisuals(heat: number) {
        const baseScale = StatsHelper.getPlayerVisualScale();
        // Simple visual feedback: Pulse size when heat is high
        if (heat > 800) {
            this.setScale(baseScale + Math.sin(this.scene.time.now / 50) * 0.1);
        } else {
            this.setScale(baseScale);
        }

        // --- HEAT GAUGE ARC (High Tech Design) ---
        this.heatGauge.clear();

        // Config
        const radius = 60;
        const innerRadius = 55;
        const startDeg = 135;
        const sweepDeg = 90;
        const startRad = Phaser.Math.DegToRad(startDeg);
        const sweepRad = Phaser.Math.DegToRad(sweepDeg);

        let ratio = Phaser.Math.Clamp(heat / 100, 0, 1);

        // Colors
        let mainColor = 0xffff00; // Yellow
        let glowColor = 0xffff00;

        if (heat >= 100) {
            mainColor = 0xffaa00; // Orange
            glowColor = 0xff4400; // Red-Orange Glow
            // Pulse opacity
            this.heatGauge.alpha = 0.6 + Math.sin(this.scene.time.now / 100) * 0.1;
        } else {
            this.heatGauge.alpha = 0.4; // More transparent (was 0.8)
        }

        // 1. Draw Background Track (Dark Rail)
        this.heatGauge.lineStyle(2, 0x000000, 0.2); // Lower alpha (was 0.5)
        this.heatGauge.beginPath();
        this.heatGauge.arc(0, 0, radius, startRad, startRad + sweepRad, false);
        this.heatGauge.strokePath();

        this.heatGauge.lineStyle(2, 0x000000, 0.2); // Lower alpha (was 0.5)
        this.heatGauge.beginPath();
        this.heatGauge.arc(0, 0, innerRadius, startRad, startRad + sweepRad, false);
        this.heatGauge.strokePath();

        // Connector Lines (Start/End)
        this.heatGauge.lineStyle(1, 0xaaaaaa, 0.1); // Lower alpha (was 0.3)
        // Start Line
        let p1 = new Phaser.Math.Vector2().setToPolar(startRad, innerRadius);
        let p2 = new Phaser.Math.Vector2().setToPolar(startRad, radius);
        this.heatGauge.lineBetween(p1.x, p1.y, p2.x, p2.y);
        // End Line
        p1.setToPolar(startRad + sweepRad, innerRadius);
        p2.setToPolar(startRad + sweepRad, radius);
        this.heatGauge.lineBetween(p1.x, p1.y, p2.x, p2.y);

        // 2. Draw Fill (Segmented Tech Look)
        if (ratio > 0) {
            const currentAngle = startRad + (sweepRad * ratio);

            // Glow Underlay
            this.heatGauge.lineStyle(8, glowColor, 0.15); // Lower alpha (was 0.3)
            this.heatGauge.beginPath();
            this.heatGauge.arc(0, 0, (radius + innerRadius) / 2, startRad, currentAngle, false);
            this.heatGauge.strokePath();

            // Main Solid Bar
            this.heatGauge.lineStyle(3, mainColor, 0.8); // Bar itself keeps some punch but reduced
            this.heatGauge.beginPath();
            this.heatGauge.arc(0, 0, (radius + innerRadius) / 2, startRad, currentAngle, false);
            this.heatGauge.strokePath();

            // 3. Leading Cursor (Line Only)
            // Tech Decor line at cursor
            const c1 = new Phaser.Math.Vector2().setToPolar(currentAngle, innerRadius - 2);
            const c2 = new Phaser.Math.Vector2().setToPolar(currentAngle, radius + 2);
            this.heatGauge.lineStyle(1, 0xffffff, 0.5); // Subtle white line
            this.heatGauge.lineBetween(c1.x, c1.y, c2.x, c2.y);
        }
    }

    public setSpeedMultiplier(mult: number) {
        this.speedMultiplier = mult;
    }

    public getLastFacing(): Phaser.Math.Vector2 {
        return this.lastFacing.clone();
    }
}
