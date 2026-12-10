import Phaser from 'phaser';
import { CampScene } from './scenes/CampScene';
import { CombatScene } from './scenes/CombatScene';
import { MapScene } from './scenes/MapScene';
import { TitleScene } from './scenes/TitleScene';

const fit = Math.min(window.innerWidth / 960, window.innerHeight / 540);

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: 960,
  height: 540,
  pixelArt: true,
  // Whole-number scaling so pixels stay square; windows smaller than the game shrink it to fit.
  scale: { zoom: fit < 1 ? fit : Math.floor(fit) },
  backgroundColor: '#1b1e24',
  scene: [TitleScene, MapScene, CampScene, CombatScene],
});
