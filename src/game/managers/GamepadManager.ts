/**
 * Universal Gamepad Manager
 * Supports PS5 DualSense, PS4 DualShock, Xbox One/Series, Switch Pro, 8BitDo, and generic HID gamepads
 * via the W3C Standard Gamepad API (navigator.getGamepads()).
 */

export const GAMEPAD_BUTTON = {
    CROSS_A: 0,      // PS: ×  | Xbox: A  | Switch: B  -> Confirm / Flash
    CIRCLE_B: 1,     // PS: ○  | Xbox: B  | Switch: A  -> Cancel / Overload Buster
    SQUARE_X: 2,     // PS: □  | Xbox: X  | Switch: Y  -> Plasma
    TRIANGLE_Y: 3,   // PS: △  | Xbox: Y  | Switch: X  -> Freeze
    L1_LB: 4,        // L1 / LB -> Gear Down / Zoom Out
    R1_RB: 5,        // R1 / RB -> Gear Up / Zoom In
    L2_LT: 6,        // L2 / LT -> Freeze (or L2+R2 Overload Buster)
    R2_RT: 7,        // R2 / RT -> Flash (or L2+R2 Overload Buster)
    SHARE_BACK: 8,   // Share / View
    OPTIONS_START: 9,// Options / Menu / + -> Pause
    DPAD_UP: 12,
    DPAD_DOWN: 13,
    DPAD_LEFT: 14,
    DPAD_RIGHT: 15,
} as const;

export type GamepadMenuAction =
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'confirm'
    | 'cancel'
    | 'pause'
    | 'l1'
    | 'r1';

export interface GamepadMenuFrame {
    actions: GamepadMenuAction[];
    stickX: number;
    stickY: number;
    connected: boolean;
}

type MenuListener = (frame: GamepadMenuFrame) => void;

const STICK_DEADZONE = 0.2;
const MENU_STICK_PRESS = 0.62;    // Require deliberate stick push to trigger a menu step
const MENU_STICK_RELEASE = 0.35;  // Hysteresis release threshold to prevent jitter double-triggers
const TRIGGER_THRESHOLD = 0.35;
const REPEAT_INITIAL_DELAY_MS = 380;
const REPEAT_INTERVAL_MS = 150;
const MIN_DIR_COOLDOWN_MS = 140;  // Prevents analog stick snap-back rebound double-steps

class GamepadManager {
    // Combat polling state (polled by Phaser MainScene / Player)
    private combatPrevButtons: boolean[] = new Array(18).fill(false);
    private combatCurrButtons: boolean[] = new Array(18).fill(false);
    private combatMoveX = 0;
    private combatMoveY = 0;
    private combatLockUntil = 0;
    private lastCombatPollTime = -1;

    // Menu polling state (shared rAF for React screens)
    private menuListeners = new Set<MenuListener>();
    private menuRafId: number | null = null;
    private menuPrevButtons: boolean[] = new Array(18).fill(false);
    private menuPrevDir: 'up' | 'down' | 'left' | 'right' | null = null;
    private menuDirHeldSince = 0;
    private menuDirLastRepeat = 0;
    private menuLastDirActionAt = 0;
    private menuLoopStoppedAt = 0;

    private activePadIndex: number | null = null;

    constructor() {
        if (typeof window !== 'undefined') {
            window.addEventListener('gamepadconnected', (e: Event) => {
                const ge = e as GamepadEvent;
                this.activePadIndex = ge.gamepad.index;
                console.log(`[GamepadManager] Connected: ${ge.gamepad.id} (mapping: ${ge.gamepad.mapping})`);
            });
            window.addEventListener('gamepaddisconnected', (e: Event) => {
                const ge = e as GamepadEvent;
                if (this.activePadIndex === ge.gamepad.index) {
                    this.activePadIndex = null;
                }
                console.log(`[GamepadManager] Disconnected: ${ge.gamepad.id}`);
            });
        }
    }

    /** Locate the best active connected gamepad (works for PS5 DualSense, Xbox, Switch Pro, etc.) */
    public getActiveGamepad(): Gamepad | null {
        if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
        const pads = navigator.getGamepads();
        if (!pads) return null;

        // First check preferred activePadIndex if still valid
        if (this.activePadIndex !== null) {
            const preferred = pads[this.activePadIndex];
            if (preferred && preferred.connected && preferred.buttons.length >= 10) {
                return preferred;
            }
        }

        // Otherwise prefer any gamepad with active input or standard mapping
        let fallback: Gamepad | null = null;
        for (let i = 0; i < pads.length; i++) {
            const gp = pads[i];
            if (!gp || !gp.connected || gp.buttons.length < 10) continue;

            // If user is actively pressing anything on this pad, promote it
            const hasActivity = gp.buttons.some(b => b && (b.pressed || b.value > 0.5)) ||
                (gp.axes.length >= 2 && (Math.abs(gp.axes[0]) > 0.35 || Math.abs(gp.axes[1]) > 0.35));
            if (hasActivity) {
                this.activePadIndex = gp.index;
                return gp;
            }

            if (!fallback || (gp.mapping === 'standard' && fallback.mapping !== 'standard')) {
                fallback = gp;
            }
        }

        if (fallback) {
            this.activePadIndex = fallback.index;
        }
        return fallback;
    }

    public isConnected(): boolean {
        return this.getActiveGamepad() !== null;
    }

    public getControllerName(): string | null {
        return this.getActiveGamepad()?.id || null;
    }

    /** Prevent button carryover when transitioning from React overlay -> Phaser combat */
    public lockCombatBriefly(durationMs = 240): void {
        this.combatLockUntil = performance.now() + durationMs;
        // Sync current buttons as "already pressed" so held buttons don't fire justPressed
        const gp = this.getActiveGamepad();
        if (gp) {
            const snap = this.readButtons(gp);
            this.combatPrevButtons = [...snap];
            this.combatCurrButtons = [...snap];
        }
    }

    /** Read normalized button states (indices 0..15) including analog triggers & hat-switch D-pad fallback */
    private readButtons(gp: Gamepad): boolean[] {
        const states = new Array<boolean>(18).fill(false);
        const len = Math.min(gp.buttons.length, 18);

        for (let i = 0; i < len; i++) {
            const b = gp.buttons[i];
            if (!b) continue;
            if (i === GAMEPAD_BUTTON.L2_LT || i === GAMEPAD_BUTTON.R2_RT) {
                states[i] = b.pressed || b.value > TRIGGER_THRESHOLD;
            } else {
                states[i] = b.pressed || b.value > 0.5;
            }
        }

        // Non-standard HID hat-switch fallback (some Firefox/DirectInput DualSense profiles use axis 9)
        if (gp.mapping !== 'standard' && gp.axes.length > 9) {
            const hat = gp.axes[9];
            if (hat >= -1.05 && hat <= 1.05) {
                // Standard HID hat values: N=-1, NE=-0.71, E=-0.43, SE=-0.14, S=0.14, SW=0.43, W=0.71, NW=1.0
                if (hat < -0.6 || hat > 0.85) states[GAMEPAD_BUTTON.DPAD_UP] = true;
                if (hat > -0.1 && hat < 0.55) states[GAMEPAD_BUTTON.DPAD_DOWN] = true;
                if (hat > 0.3 && hat <= 1.05) states[GAMEPAD_BUTTON.DPAD_LEFT] = true;
                if (hat > -0.85 && hat < 0.0) states[GAMEPAD_BUTTON.DPAD_RIGHT] = true;
            }
        }

        return states;
    }

    /** Read normalized analog stick vector with smooth deadzone */
    private readStick(gp: Gamepad): { x: number; y: number } {
        const rawX = gp.axes[0] ?? 0;
        const rawY = gp.axes[1] ?? 0;
        const mag = Math.hypot(rawX, rawY);
        if (mag < STICK_DEADZONE) return { x: 0, y: 0 };
        const clamped = Math.min(1, mag);
        const scaled = (clamped - STICK_DEADZONE) / (1 - STICK_DEADZONE);
        return {
            x: (rawX / mag) * scaled,
            y: (rawY / mag) * scaled,
        };
    }

    /**
     * Poll once per Phaser frame (MainScene.update).
     * Safe to call multiple times in the same timestamp (deduplicated).
     */
    public pollCombat(frameTime?: number): void {
        const now = frameTime ?? performance.now();
        if (this.lastCombatPollTime === now) return;
        this.lastCombatPollTime = now;

        const gp = this.getActiveGamepad();
        if (!gp) {
            this.combatMoveX = 0;
            this.combatMoveY = 0;
            this.combatPrevButtons.fill(false);
            this.combatCurrButtons.fill(false);
            return;
        }

        const nextButtons = this.readButtons(gp);
        this.combatPrevButtons = this.combatCurrButtons;
        this.combatCurrButtons = nextButtons;

        const stick = this.readStick(gp);
        let mx = stick.x;
        let my = stick.y;

        if (nextButtons[GAMEPAD_BUTTON.DPAD_LEFT]) mx = -1;
        else if (nextButtons[GAMEPAD_BUTTON.DPAD_RIGHT]) mx = 1;
        if (nextButtons[GAMEPAD_BUTTON.DPAD_UP]) my = -1;
        else if (nextButtons[GAMEPAD_BUTTON.DPAD_DOWN]) my = 1;

        this.combatMoveX = mx;
        this.combatMoveY = my;
    }

    public getCombatMovement(): { x: number; y: number } {
        return { x: this.combatMoveX, y: this.combatMoveY };
    }

    public isCombatButtonDown(buttonIndex: number): boolean {
        if (performance.now() < this.combatLockUntil) return false;
        return !!this.combatCurrButtons[buttonIndex];
    }

    public isCombatButtonJustPressed(buttonIndex: number): boolean {
        if (performance.now() < this.combatLockUntil) return false;
        return !!this.combatCurrButtons[buttonIndex] && !this.combatPrevButtons[buttonIndex];
    }

    /** Read discrete menu direction with analog stick hysteresis */
    private readMenuDirection(
        currButtons: boolean[],
        stick: { x: number; y: number },
        prevDir: 'up' | 'down' | 'left' | 'right' | null
    ): 'up' | 'down' | 'left' | 'right' | null {
        // D-Pad takes priority (clean digital switches)
        if (currButtons[GAMEPAD_BUTTON.DPAD_UP]) return 'up';
        if (currButtons[GAMEPAD_BUTTON.DPAD_DOWN]) return 'down';
        if (currButtons[GAMEPAD_BUTTON.DPAD_LEFT]) return 'left';
        if (currButtons[GAMEPAD_BUTTON.DPAD_RIGHT]) return 'right';

        // Left Stick with hysteresis (harder to engage, stays engaged until released below 0.35)
        const absX = Math.abs(stick.x);
        const absY = Math.abs(stick.y);
        if (prevDir === 'up' && stick.y < -MENU_STICK_RELEASE && absY >= absX * 0.7) return 'up';
        if (prevDir === 'down' && stick.y > MENU_STICK_RELEASE && absY >= absX * 0.7) return 'down';
        if (prevDir === 'left' && stick.x < -MENU_STICK_RELEASE && absX >= absY * 0.7) return 'left';
        if (prevDir === 'right' && stick.x > MENU_STICK_RELEASE && absX >= absY * 0.7) return 'right';

        if (absY >= absX) {
            if (stick.y < -MENU_STICK_PRESS) return 'up';
            if (stick.y > MENU_STICK_PRESS) return 'down';
        } else {
            if (stick.x < -MENU_STICK_PRESS) return 'left';
            if (stick.x > MENU_STICK_PRESS) return 'right';
        }

        return null;
    }

    /** Subscribe to React menu/overlay gamepad navigation events */
    public subscribeMenu(listener: MenuListener): () => void {
        this.menuListeners.add(listener);
        if (this.menuRafId === null) {
            const now = performance.now();
            const isReactResubscribe = (now - this.menuLoopStoppedAt) < 120;
            if (!isReactResubscribe) {
                // Fresh screen mount: prime current held buttons & direction so already-held inputs don't fire immediately
                const gp = this.getActiveGamepad();
                if (gp) {
                    const snap = this.readButtons(gp);
                    this.menuPrevButtons = snap;
                    this.menuPrevDir = this.readMenuDirection(snap, this.readStick(gp), null);
                } else {
                    this.menuPrevButtons = new Array(18).fill(false);
                    this.menuPrevDir = null;
                }
                this.menuDirHeldSince = now;
                this.menuDirLastRepeat = now;
            }
            this.startMenuLoop();
        }

        return () => {
            this.menuListeners.delete(listener);
            if (this.menuListeners.size === 0 && this.menuRafId !== null) {
                cancelAnimationFrame(this.menuRafId);
                this.menuRafId = null;
                this.menuLoopStoppedAt = performance.now();
            }
        };
    }

    private startMenuLoop(): void {
        const tick = () => {
            this.menuRafId = requestAnimationFrame(tick);
            const gp = this.getActiveGamepad();
            if (!gp) {
                this.menuPrevButtons.fill(false);
                this.menuPrevDir = null;
                return;
            }

            const now = performance.now();
            const curr = this.readButtons(gp);
            const stick = this.readStick(gp);
            const actions: GamepadMenuAction[] = [];

            const justPressed = (idx: number) => curr[idx] && !this.menuPrevButtons[idx];

            // Discrete Buttons
            if (justPressed(GAMEPAD_BUTTON.CROSS_A)) actions.push('confirm');
            if (justPressed(GAMEPAD_BUTTON.CIRCLE_B)) actions.push('cancel');
            if (justPressed(GAMEPAD_BUTTON.OPTIONS_START)) actions.push('pause');
            if (justPressed(GAMEPAD_BUTTON.L1_LB)) actions.push('l1');
            if (justPressed(GAMEPAD_BUTTON.R1_RB)) actions.push('r1');

            // Directional Navigation (D-pad or Left Stick with hysteresis + rebound cooldown)
            const dir = this.readMenuDirection(curr, stick, this.menuPrevDir);

            if (dir !== null) {
                if (dir !== this.menuPrevDir) {
                    if (now - this.menuLastDirActionAt >= MIN_DIR_COOLDOWN_MS) {
                        actions.push(dir);
                        this.menuLastDirActionAt = now;
                    }
                    this.menuPrevDir = dir;
                    this.menuDirHeldSince = now;
                    this.menuDirLastRepeat = now;
                } else if (
                    now - this.menuDirHeldSince >= REPEAT_INITIAL_DELAY_MS &&
                    now - this.menuDirLastRepeat >= REPEAT_INTERVAL_MS
                ) {
                    actions.push(dir);
                    this.menuDirLastRepeat = now;
                    this.menuLastDirActionAt = now;
                }
            } else {
                this.menuPrevDir = null;
            }

            this.menuPrevButtons = curr;

            if (actions.length > 0 || Math.abs(stick.x) > 0.05 || Math.abs(stick.y) > 0.05) {
                const frame: GamepadMenuFrame = {
                    actions,
                    stickX: stick.x,
                    stickY: stick.y,
                    connected: true,
                };
                this.menuListeners.forEach(fn => fn(frame));
            }
        };

        this.menuRafId = requestAnimationFrame(tick);
    }
}

export const gamepadManager = new GamepadManager();
