import Phaser from 'phaser';
import BulletManager from '../managers/BulletManager';

export type PatternTier = 'BASIC' | 'ADVANCED' | 'BOSS';

export interface BulletPattern {
    id: string;
    tier: PatternTier;
    // time: Current song time / survival time
    spawn(scene: Phaser.Scene, manager: BulletManager, intensity: number, difficulty: number, time: number): void;
}
