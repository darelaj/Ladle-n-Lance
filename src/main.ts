import Phaser from 'phaser';
import { CampScene } from './scenes/CampScene';
import { CombatScene } from './scenes/CombatScene';
import { addFullscreenButton } from './scenes/dom';
import { MapScene } from './scenes/MapScene';
import { TitleScene } from './scenes/TitleScene';
import './scenes/style.css';
import './scenes/book.css';

new Phaser.Game({
  type: Phaser.AUTO,
  pixelArt: true,
  backgroundColor: '#161210',
  // The canvas is as big as the window; the board camera does the (whole-number) zooming.
  scale: { parent: 'game', mode: Phaser.Scale.RESIZE },
  scene: [TitleScene, MapScene, CampScene, CombatScene],
});
addFullscreenButton();
