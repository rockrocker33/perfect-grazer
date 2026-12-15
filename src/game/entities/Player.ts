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
    private shipGraphics!: Phaser.GameObjects.Graphics;
    private comboGlowGraphics!: Phaser.GameObjects.Graphics;
    private isComboGlowActive: boolean = false;
    private coreHitbox!: Phaser.GameObjects.Arc;
    private grazeHitbox!: Phaser.GameObjects.Arc;
    private heatGauge!: Phaser.GameObjects.Graphics;

    public grazeSensor!: Phaser.GameObjects.Zone;
    private lastFacing: Phaser.Math.Vector2 = new Phaser.Math.Vector2(0, -1);
    private moveVec: Phaser.Math.Vector2 = new Phaser.Math.Vector2(0, 0); // Reused per-frame to avoid GC
    private lastRenderedHeat: number = -1;
    private lastRenderedMaxHeat: number = -1;
    private _isDisabled: boolean = false; // Added for cutscenes
    private forceFaceTarget: Phaser.Math.Vector2 | null = null;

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
        this.shipGraphics = scene.add.graphics();
        this.add(this.shipGraphics);
        this.drawShip(false);

        // Golden Outer Frame Glow for Flash Combo Timing
        this.comboGlowGraphics = scene.add.graphics();
        this.comboGlowGraphics.setBlendMode(Phaser.BlendModes.ADD);
        this.add(this.comboGlowGraphics);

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

    public setOverloadVisuals(active: boolean) {
        this.drawShip(active);
    }

    public setFlashComboVisuals(active: boolean, pulse: number = 1.0) {
        if (!this.comboGlowGraphics) return;
        if (!active) {
            if (this.isComboGlowActive) {
                this.comboGlowGraphics.clear();
                this.isComboGlowActive = false;
            }
            return;
        }

        this.isComboGlowActive = true;
        const g = this.comboGlowGraphics;
        g.clear();

        // Ship outer silhouette expanded slightly to wrap the hull in luminous gold
        const drawScaledOutline = (scale: number) => {
            g.beginPath();
            g.moveTo(0 * scale, -20 * scale);
            g.lineTo(15 * scale, 15 * scale);
            g.lineTo(0 * scale, 10 * scale);
            g.lineTo(-15 * scale, 15 * scale);
            g.closePath();
            g.strokePath();
        };

        const clampedPulse = Phaser.Math.Clamp(pulse, 0.75, 1.3);

        // 1. Soft wide outer golden aura
        g.lineStyle(12 * clampedPulse, 0xFFAA00, 0.30);
        drawScaledOutline(1.22);

        // 2. Vivid mid gold wrap glow
        g.lineStyle(6 * clampedPulse, 0xFFD700, 0.78);
        drawScaledOutline(1.12);

        // 3. Crisp bright gold-white inner rim hugging the ship frame
        g.lineStyle(2.5, 0xFFF5B8, 0.98);
        drawScaledOutline(1.04);
    }

    private drawShip(isOverload: boolean) {
        this.shipGraphics.clear();

        const coreLine = isOverload ? 0xff0000 : 0x00ffff; // Brighter red instead of dark red
        const outerLine = isOverload ? 0xff2200 : 0x00ffff;
        
        const coreThickness = isOverload ? 3 : 2;
        const outerThickness = isOverload ? 14 : 6;
        const outerAlpha = isOverload ? 0.6 : 0.3;

        this.shipGraphics.lineStyle(coreThickness, coreLine, 1);
        this.shipGraphics.fillStyle(0x000000, 1);

        const p1 = { x: 0, y: -20 };
        const p2 = { x: 15, y: 15 };
        const p3 = { x: 0, y: 10 };
        const p4 = { x: -15, y: 15 };

        this.shipGraphics.beginPath();
        this.shipGraphics.moveTo(p1.x, p1.y);
        this.shipGraphics.lineTo(p2.x, p2.y);
        this.shipGraphics.lineTo(p3.x, p3.y);
        this.shipGraphics.lineTo(p4.x, p4.y);
        this.shipGraphics.closePath();

        this.shipGraphics.fillPath();
        this.shipGraphics.strokePath();

        this.shipGraphics.lineStyle(outerThickness, outerLine, outerAlpha);
        this.shipGraphics.strokePath();
    }

    update(_time: number, _delta: number) {
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0);

        let dx = 0;
        let dy = 0;

        // Input Handling
        if (!this._isDisabled && this.scene.input.keyboard) {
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

        if (this.forceFaceTarget) {
            // Override Facing - ALWAYS face target
            const targetDx = this.forceFaceTarget.x - this.x;
            const targetDy = this.forceFaceTarget.y - this.y;
            this.lastFacing.set(targetDx, targetDy).normalize();
            this.rotation = this.lastFacing.angle() + Math.PI / 2;
        } else if (dx !== 0 || dy !== 0) {
            // Physics (reuse moveVec to eliminate per-frame allocation)
            this.moveVec.set(dx, dy).normalize();
            body.setVelocity(
                this.moveVec.x * this.speed * this.speedMultiplier,
                this.moveVec.y * this.speed * this.speedMultiplier
            );

            // Track Facing
            this.lastFacing.copy(this.moveVec);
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
        const maxHeat = StatsHelper.getMaxHeat();
        const isOverloadUnlocked = StatsHelper.isOverloadUnlocked();

        // Define Thresholds
        // Standard Bar = 100
        // Overload is the LAST 100 (if unlocked)
        const overloadThreshold = isOverloadUnlocked ? Math.max(100, maxHeat - 100) : maxHeat;

        // Visual Pulse when High Heat (Near Max)
        if (heat > overloadThreshold * 0.9) {
            this.setScale(baseScale + Math.sin(this.scene.time.now / 50) * 0.1);
        } else {
            this.setScale(baseScale);
        }

        // Skip redrawing the Heat Gauge arc if rounded heat & maxHeat are unchanged
        const quantizedHeat = Math.round(heat * 2) / 2;
        const needsPulseAlpha = heat >= overloadThreshold && isOverloadUnlocked;
        if (!needsPulseAlpha && quantizedHeat === this.lastRenderedHeat && maxHeat === this.lastRenderedMaxHeat) {
            return;
        }
        this.lastRenderedHeat = quantizedHeat;
        this.lastRenderedMaxHeat = maxHeat;

        // --- HEAT GAUGE ARC (High Tech Design) ---
        this.heatGauge.clear();

        // Config
        const radius = 60;
        const innerRadius = 55;
        const startDeg = 135;
        const sweepDeg = 90;
        const startRad = Phaser.Math.DegToRad(startDeg);
        const sweepRad = Phaser.Math.DegToRad(sweepDeg);

        // LOGIC:
        // 1. First Bar (0-100): Show Ratio
        // 2. Intermediate (100 - OverloadStart): Show FULL (1.0), Color indicates heat
        // 3. Overload (OverloadStart - Max): Show Ratio of Overload Bar

        let displayRatio = 0;
        let mainColor = 0x00ffff; // Cyan Default
        let glowColor = 0x00ffff;

        if (heat < 100) {
            // PHASE 1: First Bar
            displayRatio = Phaser.Math.Clamp(heat / 100, 0, 1);
            // Color Gradient: Cyan -> Green
            mainColor = 0x00ffff;
            glowColor = 0x0088ff;
            this.heatGauge.alpha = 0.8;
        } else if (heat < overloadThreshold) {
            // PHASE 2: Intermediate Stacking
            displayRatio = 1.0; // Always Full

            // Dynamic Color based on how close to Overload
            // Range: 100 to Threshold
            // Map to 0-1 within this range
            const stackProgress = (heat - 100) / (overloadThreshold - 100);

            if (stackProgress < 0.5) {
                mainColor = 0xffff00; // Yellow
                glowColor = 0xffaa00;
            } else {
                mainColor = 0xff8800; // Orange
                glowColor = 0xff4400;
            }
            this.heatGauge.alpha = 0.9;
        } else {
            // PHASE 3: Overload (or Maxed)
            if (isOverloadUnlocked) {
                // Show Overload Bar Progress
                displayRatio = Phaser.Math.Clamp((heat - overloadThreshold) / 100, 0, 1);
                mainColor = 0xff00ff; // Magenta
                glowColor = 0xff0088; // Deep Pink
                // Pulse opacity
                this.heatGauge.alpha = 0.6 + Math.sin(this.scene.time.now / 100) * 0.2;
            } else {
                // Just Maxed
                displayRatio = 1.0;
                mainColor = 0xff0000;
                glowColor = 0xff0000;
            }
        }

        // DEBUG GAUGE
        if (Math.random() < 0.01) {
            // console.log(`[PlayerGauge] Heat: ${heat} | DispRatio: ${displayRatio.toFixed(2)} | OverloadThr: ${overloadThreshold}`);
        }

        // 1. Draw Background Track (Dark Rail)
        this.heatGauge.lineStyle(2, 0x000000, 0.2);
        this.heatGauge.beginPath();
        this.heatGauge.arc(0, 0, radius, startRad, startRad + sweepRad, false);
        this.heatGauge.strokePath();

        this.heatGauge.lineStyle(2, 0x000000, 0.2);
        this.heatGauge.beginPath();
        this.heatGauge.arc(0, 0, innerRadius, startRad, startRad + sweepRad, false);
        this.heatGauge.strokePath();

        // Connector Lines
        this.heatGauge.lineStyle(1, 0xaaaaaa, 0.2);
        let p1 = new Phaser.Math.Vector2().setToPolar(startRad, innerRadius);
        let p2 = new Phaser.Math.Vector2().setToPolar(startRad, radius);
        this.heatGauge.lineBetween(p1.x, p1.y, p2.x, p2.y);

        p1.setToPolar(startRad + sweepRad, innerRadius);
        p2.setToPolar(startRad + sweepRad, radius);
        this.heatGauge.lineBetween(p1.x, p1.y, p2.x, p2.y);

        // 2. Draw Fill
        if (displayRatio > 0) {
            const currentAngle = startRad + (sweepRad * displayRatio);

            // Glow Underlay
            this.heatGauge.lineStyle(8, glowColor, 0.2);
            this.heatGauge.beginPath();
            this.heatGauge.arc(0, 0, (radius + innerRadius) / 2, startRad, currentAngle, false);
            this.heatGauge.strokePath();

            // Main Solid Bar
            this.heatGauge.lineStyle(3, mainColor, 0.9);
            this.heatGauge.beginPath();
            this.heatGauge.arc(0, 0, (radius + innerRadius) / 2, startRad, currentAngle, false);
            this.heatGauge.strokePath();

            // 3. Leading Cursor
            const c1 = new Phaser.Math.Vector2().setToPolar(currentAngle, innerRadius - 2);
            const c2 = new Phaser.Math.Vector2().setToPolar(currentAngle, radius + 2);
            this.heatGauge.lineStyle(1, 0xffffff, 0.8);
            this.heatGauge.lineBetween(c1.x, c1.y, c2.x, c2.y);
        }
    }

    public setSpeedMultiplier(mult: number) {
        this.speedMultiplier = mult;
    }

    public getLastFacing(): Phaser.Math.Vector2 {
        return this.lastFacing.clone();
    }

    public setForceTarget(target: Phaser.Math.Vector2 | null) {
        this.forceFaceTarget = target;
    }

    public getTipPosition(): Phaser.Math.Vector2 {
        const distanceToTip = 20 * this.scale; // Base tip is at y=-20, apply scaling
        const tipX = this.x + this.lastFacing.x * distanceToTip;
        const tipY = this.y + this.lastFacing.y * distanceToTip;
        return new Phaser.Math.Vector2(tipX, tipY);
    }
}
