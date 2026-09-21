import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';
import LaserManager from '../managers/LaserManager';

export type PatternTier = 'BASIC' | 'ADVANCED' | 'BOSS';

export interface BulletPattern {
    id: string;
    tier: PatternTier;
    // time: Current song time / survival time
    spawn(scene: Phaser.Scene, bulletManager: BulletManager, intensity: number, difficulty: number, time: number, laserManager?: LaserManager): void;
}
