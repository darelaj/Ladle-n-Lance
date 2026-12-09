import Phaser from 'phaser';
import { CampScene } from './scenes/CampScene';
import { CombatScene } from './scenes/CombatScene';
import { MapScene } from './scenes/MapScene';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 800,
  height: 520,
  backgroundColor: '#1b1e24',
  scene: [MapScene, CampScene, CombatScene],
});
