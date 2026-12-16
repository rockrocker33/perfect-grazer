import Phaser from 'phaser';

export const gameConfig: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,
    width: 1280,
    height: 720,
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { x: 0, y: 0 },
            debug: false, // Enable debug for hitbox visualization initially
        },
    },
    backgroundColor: '#000000', // Pure Black
    scale: {
        mode: Phaser.Scale.RESIZE,
        width: '100%',
        height: '100%'
    },
    pixelArt: false,
    input: {
        gamepad: true,
    },
};
