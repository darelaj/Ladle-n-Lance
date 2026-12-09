import Phaser from 'phaser';
import { CombatScene } from './scenes/CombatScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 800,
  height: 520,
  backgroundColor: '#1b1e24',
  scene: [CombatScene],
});
