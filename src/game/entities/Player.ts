import Phaser from 'phaser';
import { StatsHelper } from '../data/StatsHelper';
import { gamepadManager } from '../managers/GamepadManager';
import { useGameSaveStore } from '../managers/GameSaveStore';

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
    /** Physical KeyboardEvent.code tracker (immune to Chinese/Japanese IME keyCode=229 & canvas focus loss) */
    private heldCodes = new Set<string>();
    private onWindowKeyDown: (e: KeyboardEvent) => void;
    private onWindowKeyUp: (e: KeyboardEvent) => void;
    private onWindowBlur: () => void;
    private shipGraphics!: Phaser.GameObjects.Graphics;
    private grazeShipGlowGraphics!: Phaser.GameObjects.Graphics;
    private comboGlowGraphics!: Phaser.GameObjects.Graphics;
    private isComboGlowActive: boolean = false;
    private coreHitbox!: Phaser.GameObjects.Arc;
    private grazeHitbox!: Phaser.GameObjects.Arc;
    private hitboxOverlay!: Phaser.GameObjects.Graphics;
    private hitboxSpinAngle: number = 0;
    private grazeRingPulse: number = 0;
    private shipGrazePulse: number = 0;
    private wasShipGrazePulseDrawn: boolean = false;
    private grazeContactArcs: Array<{ angle: number; life: number; maxLife: number; isBonus: boolean }> = [];
    private cachedHitboxRadius: number = 4;
    private cachedGrazeRadius: number = 40;
    private heatGauge!: Phaser.GameObjects.Graphics;
    private heatGaugeHidden: boolean = false;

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

        // Physical KeyboardEvent.code listeners so WASD/Arrows work even when Chinese/Japanese IME is active
        const isEditableTarget = (target: EventTarget | null) => {
            if (!(target instanceof HTMLElement)) return false;
            const tag = target.tagName;
            return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
        };
        this.onWindowKeyDown = (e: KeyboardEvent) => {
            if (isEditableTarget(e.target)) return;
            if (
                e.code === 'KeyW' || e.code === 'KeyA' || e.code === 'KeyS' || e.code === 'KeyD' ||
                e.code === 'ArrowUp' || e.code === 'ArrowDown' || e.code === 'ArrowLeft' || e.code === 'ArrowRight'
            ) {
                this.heldCodes.add(e.code);
            }
        };
        this.onWindowKeyUp = (e: KeyboardEvent) => {
            this.heldCodes.delete(e.code);
        };
        this.onWindowBlur = () => {
            this.heldCodes.clear();
        };
        window.addEventListener('keydown', this.onWindowKeyDown, true);
        window.addEventListener('keyup', this.onWindowKeyUp, true);
        window.addEventListener('blur', this.onWindowBlur);

        // Visuals (Ship Graphics - Neon Triangle)
        this.shipGraphics = scene.add.graphics();
        this.add(this.shipGraphics);
        this.drawShip(false);

        // Subtle Additive Hull Brightness Pulse on Graze Instant
        this.grazeShipGlowGraphics = scene.add.graphics();
        this.grazeShipGlowGraphics.setBlendMode(Phaser.BlendModes.ADD);
        this.add(this.grazeShipGlowGraphics);

        // Golden Outer Frame Glow for Flash Combo Timing
        this.comboGlowGraphics = scene.add.graphics();
        this.comboGlowGraphics.setBlendMode(Phaser.BlendModes.ADD);
        this.add(this.comboGlowGraphics);

        // Heat Gauge Arc
        this.heatGauge = scene.add.graphics();
        this.add(this.heatGauge);

        // Hitboxes (Legacy placeholders kept hidden; actual Cyber-Touhou overlay drawn 1:1 in world space)
        this.grazeHitbox = scene.add.circle(0, 0, grazeRadius, 0x22d3ee, 0.15);
        this.grazeHitbox.setVisible(false);
        this.add(this.grazeHitbox);

        this.coreHitbox = scene.add.circle(0, 0, 4, 0xff2a6d, 1);
        this.coreHitbox.setVisible(false);
        this.add(this.coreHitbox);

        // Physics for CORE (Child of Container - works if we set size on container body)
        scene.physics.add.existing(this);
        const body = this.body as Phaser.Physics.Arcade.Body;
        const hitboxSize = StatsHelper.getPlayerHitboxSize();
        body.setSize(hitboxSize, hitboxSize);
        body.setOffset(-hitboxSize / 2, -hitboxSize / 2);
        body.setCollideWorldBounds(true);

        this.cachedHitboxRadius = hitboxSize / 2;
        this.cachedGrazeRadius = grazeRadius;

        // World-space Cyber-Touhou Core Hitbox & Graze Ring (1:1 true collision scale, screen-aligned)
        this.hitboxOverlay = scene.add.graphics().setDepth(120);

        // Visual Scale
        this.setScale(StatsHelper.getPlayerVisualScale());

        scene.add.existing(this);

        // Graze Sensor (Separate Entity)
        this.grazeSensor = scene.add.zone(x, y, grazeRadius * 2, grazeRadius * 2);
        scene.physics.add.existing(this.grazeSensor);
        (this.grazeSensor.body as Phaser.Physics.Arcade.Body).setCircle(grazeRadius);

        // Ensure world-space overlay and global listeners clean up if player is destroyed
        this.once(Phaser.GameObjects.Events.DESTROY, () => {
            window.removeEventListener('keydown', this.onWindowKeyDown, true);
            window.removeEventListener('keyup', this.onWindowKeyUp, true);
            window.removeEventListener('blur', this.onWindowBlur);
            this.heldCodes.clear();
            if (this.hitboxOverlay) {
                this.hitboxOverlay.destroy();
            }
        });
    }

    public pulseGrazeRing(contactAngle?: number, isBonus: boolean = false) {
        // Restrained global ring pulse so the localized contact arc stands out clearly
        this.grazeRingPulse = Math.max(this.grazeRingPulse, isBonus ? 0.9 : 0.65);
        this.shipGrazePulse = 1.0;

        if (contactAngle !== undefined && Number.isFinite(contactAngle)) {
            this.grazeContactArcs.push({
                angle: contactAngle,
                life: isBonus ? 0.30 : 0.23,
                maxLife: isBonus ? 0.30 : 0.23,
                isBonus,
            });
            if (this.grazeContactArcs.length > 5) {
                this.grazeContactArcs.shift();
            }
        }
    }

    public hideHitboxOverlay() {
        if (this.hitboxOverlay) {
            this.hitboxOverlay.clear();
        }
    }

    public setHeatGaugeVisible(visible: boolean) {
        this.heatGaugeHidden = !visible;
        if (this.heatGauge) {
            this.heatGauge.setVisible(visible);
            if (!visible) {
                this.heatGauge.clear();
            }
        }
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

    public getKeyboardMoveVector(): { dx: number; dy: number } {
        let dx = 0;
        let dy = 0;

        const leftDown = this.heldCodes.has('KeyA') || this.heldCodes.has('ArrowLeft') ||
            Boolean(this.cursors?.left?.isDown || this.wasd?.A?.isDown);
        const rightDown = this.heldCodes.has('KeyD') || this.heldCodes.has('ArrowRight') ||
            Boolean(this.cursors?.right?.isDown || this.wasd?.D?.isDown);
        const upDown = this.heldCodes.has('KeyW') || this.heldCodes.has('ArrowUp') ||
            Boolean(this.cursors?.up?.isDown || this.wasd?.W?.isDown);
        const downDown = this.heldCodes.has('KeyS') || this.heldCodes.has('ArrowDown') ||
            Boolean(this.cursors?.down?.isDown || this.wasd?.S?.isDown);

        if (leftDown && !rightDown) dx = -1;
        else if (rightDown && !leftDown) dx = 1;

        if (upDown && !downDown) dy = -1;
        else if (downDown && !upDown) dy = 1;

        return { dx, dy };
    }

    update(_time: number, _delta: number) {
        const body = this.body as Phaser.Physics.Arcade.Body;
        body.setVelocity(0);

        let dx = 0;
        let dy = 0;

        // Input Handling (Physical KeyboardEvent.code + Phaser fallback — works with any IME)
        if (!this._isDisabled) {
            const kb = this.getKeyboardMoveVector();
            dx = kb.dx;
            dy = kb.dy;
        }

        // Universal Gamepad Handling (PS5 DualSense, Xbox, Switch Pro, PS4, generic HID)
        if (!this._isDisabled) {
            const padMove = gamepadManager.getCombatMovement();
            if (Math.abs(padMove.x) > 0.01) dx = padMove.x;
            if (Math.abs(padMove.y) > 0.01) dy = padMove.y;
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

        // Render Cyber-Touhou Core Hitbox & Graze Ring (1:1 accurate world pixels)
        this.renderHitboxOverlay(_time, _delta);
    }

    private renderHitboxOverlay(time: number, delta: number) {
        if (!this.hitboxOverlay) return;
        const g = this.hitboxOverlay;
        g.clear();

        const enabled = useGameSaveStore.getState().settings.showHitbox !== false;
        if (!enabled || !this.visible || !this.active) return;

        const dtSec = Math.min(delta / 1000, 0.1);
        this.hitboxSpinAngle += dtSec * 0.55;
        if (this.grazeRingPulse > 0) {
            this.grazeRingPulse = Math.max(0, this.grazeRingPulse - dtSec * 6.2);
        }

        // Subtle hull brightness pulse on graze instant (~135ms)
        if (this.shipGrazePulse > 0) {
            this.shipGrazePulse = Math.max(0, this.shipGrazePulse - dtSec * 7.4);
            const sp = this.shipGrazePulse;
            const sg = this.grazeShipGlowGraphics;
            sg.clear();
            if (sp > 0.01) {
                this.wasShipGrazePulseDrawn = true;
                sg.fillStyle(0xe0f2fe, sp * 0.18);
                sg.lineStyle(3.2, 0x67e8f9, sp * 0.52);
                sg.beginPath();
                sg.moveTo(0, -20);
                sg.lineTo(15, 15);
                sg.lineTo(0, 10);
                sg.lineTo(-15, 15);
                sg.closePath();
                sg.fillPath();
                sg.strokePath();

                sg.lineStyle(1.5, 0xffffff, sp * 0.82);
                sg.strokePath();
            } else if (this.wasShipGrazePulseDrawn) {
                this.wasShipGrazePulseDrawn = false;
            }
        } else if (this.wasShipGrazePulseDrawn) {
            this.grazeShipGlowGraphics.clear();
            this.wasShipGrazePulseDrawn = false;
        }

        // Decay localized contact arcs
        if (this.grazeContactArcs.length > 0) {
            for (let i = this.grazeContactArcs.length - 1; i >= 0; i--) {
                this.grazeContactArcs[i].life -= dtSec;
                if (this.grazeContactArcs[i].life <= 0) {
                    this.grazeContactArcs.splice(i, 1);
                }
            }
        }

        const cx = this.x;
        const cy = this.y;
        const coreR = this.cachedHitboxRadius;
        const grazeR = this.cachedGrazeRadius;
        const pulse = this.grazeRingPulse;

        // 1. GRAZE SENSOR RING (Shown when Graze is unlocked)
        if (StatsHelper.isGrazeUnlocked()) {
            const segments = 12;
            const segArc = (Math.PI * 2) / segments;
            const dashArc = segArc * 0.62;
            const ringColor = pulse > 0.35 ? 0x67e8f9 : 0x22d3ee;

            // Soft holographic outer aura (kept restrained so localized contact arc pops)
            g.lineStyle(4.5, 0x06b6d4, 0.07 + pulse * 0.11);
            g.strokeCircle(cx, cy, grazeR);

            // Rotating cyber-dashed ring at exact grazeRadius
            g.lineStyle(1.4 + pulse * 0.55, ringColor, 0.32 + pulse * 0.34);
            for (let i = 0; i < segments; i++) {
                const a0 = this.hitboxSpinAngle + i * segArc;
                g.beginPath();
                g.arc(cx, cy, grazeR, a0, a0 + dashArc, false);
                g.strokePath();
            }

            // 4 subtle inward cardinal sensor ticks
            g.lineStyle(1.2, ringColor, 0.42 + pulse * 0.32);
            for (let i = 0; i < 4; i++) {
                const a = -this.hitboxSpinAngle * 1.4 + i * (Math.PI / 2);
                const cos = Math.cos(a);
                const sin = Math.sin(a);
                g.lineBetween(
                    cx + cos * (grazeR - 5),
                    cy + sin * (grazeR - 5),
                    cx + cos * (grazeR + 1.5),
                    cy + sin * (grazeR + 1.5)
                );
            }

            // Localized High-Contrast Contact Arc Highlight right where each bullet grazed the ring!
            for (let i = 0; i < this.grazeContactArcs.length; i++) {
                const arc = this.grazeContactArcs[i];
                const t = Phaser.Math.Clamp(arc.life / arc.maxLife, 0, 1);
                const span = 0.32 + (1 - t) * 0.24; // ~18° expanding gently to ~32°
                const outerCol = arc.isBonus ? 0xfacc15 : 0x38bdf8;
                const innerCol = arc.isBonus ? 0xfffbeb : 0xffffff;

                // Soft directional bloom along contact arc
                g.lineStyle(6.5, outerCol, t * 0.34);
                g.beginPath();
                g.arc(cx, cy, grazeR, arc.angle - span * 1.15, arc.angle + span * 1.15, false);
                g.strokePath();

                // Crisp bright core arc at contact point
                g.lineStyle(2.6 * t + 0.8, innerCol, t * 0.96);
                g.beginPath();
                g.arc(cx, cy, grazeR, arc.angle - span * 0.72, arc.angle + span * 0.72, false);
                g.strokePath();

                // Micro contact glint right on the graze perimeter
                const px = cx + Math.cos(arc.angle) * grazeR;
                const py = cy + Math.sin(arc.angle) * grazeR;
                g.fillStyle(innerCol, t * 0.95);
                g.fillCircle(px, py, 1.4 + t * 2.0);
            }
        }

        // 2. CORE HITBOX (Touhou-style high-contrast glowing core at exact hitboxSize/2)
        const breath = 0.5 + 0.5 * Math.sin(time / 160);

        // Soft neon crimson/magenta outer glow halo
        g.fillStyle(0xff2a6d, 0.22 + breath * 0.14);
        g.fillCircle(cx, cy, coreR + 4.5);

        // Counter-rotating micro diamond brackets around core
        const bracketR = coreR + 5.5;
        g.lineStyle(1.2, 0xff5599, 0.55 + breath * 0.25);
        for (let i = 0; i < 4; i++) {
            const a = -this.hitboxSpinAngle * 2.2 + i * (Math.PI / 2);
            const a1 = a - 0.28;
            const a2 = a + 0.28;
            g.beginPath();
            g.arc(cx, cy, bracketR, a1, a2, false);
            g.strokePath();
        }

        // Crisp high-contrast crimson rim right outside true hitbox
        g.lineStyle(1.8, 0xff1e56, 0.95);
        g.strokeCircle(cx, cy, coreR + 0.9);

        // Pure white center matching EXACT lethal hitbox radius
        g.fillStyle(0xffffff, 1.0);
        g.fillCircle(cx, cy, coreR);
    }

    setHeatVisuals(heat: number) {
        if (this.heatGaugeHidden) return;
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
