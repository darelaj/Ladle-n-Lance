import Phaser from 'phaser';

class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }
  create() {
    this.add.text(16, 16, 'Ladle & Lance', { color: '#ffffff' });
  }
}

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 800,
  height: 600,
  backgroundColor: '#222222',
  scene: [BootScene],
});
