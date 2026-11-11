/** Dinosaurs (Rex's theme). Original names; the world and creatures are drawn in dinosaurs-art.ts. */
import { dinosaurWorld } from './dinosaurs-art';
import type { Creature, Theme } from './types';

const c = (id: string, name: string, glyph: string, tint: string, badge?: string): Creature => ({
  id,
  name,
  art: badge === undefined ? { glyph, tint } : { glyph, tint, badge },
});

export const dinosaurs: Theme = {
  id: 'dinosaurs',
  avatar: '🦖',
  profileColour: '#c8322f',
  creaturesWord: 'dinosaurs',
  flavourWords: [
    { id: 'roar', text: 'Roar' },
    { id: 'stomp', text: 'Stomp stomp' },
    { id: 'dino-mite', text: 'Dino-mite' },
  ],
  world: dinosaurWorld,
  egg: { glyph: '🥚', tint: '#f3e6c8' },
  hatchlingFamilies: [
    {
      id: 'leafbacks',
      colours: { body: '#a9d95a', belly: '#fff3c9', accent: '#4fae5a' },
      name: 'the Leafbacks',
      members: [
        c('pip', 'Pip the Leafback', '🦕', '#cfe8c4', '🌿'),
        c('fern', 'Fern the Leafback', '🦕', '#bfe0d0', '🍃'),
        c('basil', 'Basil the Leafback', '🦕', '#dbeec0', '🌱'),
        c('juniper', 'Juniper the Leafback', '🦕', '#c4e3b8', '🍀'),
      ],
    },
    {
      id: 'stompers',
      colours: { body: '#e3a877', belly: '#fff0d8', accent: '#c96a4f' },
      name: 'the Stompers',
      members: [
        c('boulder', 'Boulder the Stomper', '🦖', '#e6d5c3', '🪨'),
        c('cobble', 'Cobble the Stomper', '🦖', '#ead9c8', '⛰️'),
        c('clay', 'Clay the Stomper', '🦖', '#efd2bd', '🏜️'),
        c('rumble', 'Rumble the Stomper', '🦖', '#e2d0c0', '🌋'),
      ],
    },
    {
      id: 'puddlewaders',
      colours: { body: '#7fbfe8', belly: '#eefaff', accent: '#5f88f0' },
      name: 'the Puddlewaders',
      members: [
        c('reed', 'Reed the Puddlewader', '🦕', '#c9e2f0', '💧'),
        c('ripple', 'Ripple the Puddlewader', '🦕', '#bfdcee', '🌊'),
        c('splash', 'Splash the Puddlewader', '🦕', '#d0e6f2', '🐚'),
        c('drizzle', 'Drizzle the Puddlewader', '🦕', '#c5dfeb', '☔'),
      ],
    },
    {
      id: 'sunbaskers',
      colours: { body: '#f5c95a', belly: '#fff6d8', accent: '#ff8552' },
      name: 'the Sunbaskers',
      members: [
        c('sunny', 'Sunny the Sunbasker', '🦖', '#f6e6a8', '☀️'),
        c('marigold', 'Marigold the Sunbasker', '🦖', '#f8dfa0', '🌼'),
        c('ember', 'Ember the Sunbasker', '🦖', '#f6d3a4', '🔥'),
        c('honey', 'Honey the Sunbasker', '🦖', '#f3e2b0', '🍯'),
      ],
    },
  ],
  // Each a kind of its own, hatched after every family's members, in this order (owner's choice, issue #19).
  // Drawn in their own shapes (World.kinds), with no badge over them.
  newcomers: [
    c('bramble', 'Bramble the Thornfrill', '🦖', '#ffe6cc'),
    c('maple', 'Maple the Treetopper', '🦕', '#d9efff'),
    c('kite', 'Kite the Cliffswooper', '🦖', '#ffe0e8'),
    c('clonk', 'Clonk the Acorntail', '🦖', '#ece2ff'),
  ],
  masteryCreatures: [
    c('m-thunderfoot', 'Thunderfoot the Great', '🦖', '#ffe08a', '👑'),
    c('m-skysail', 'Skysail the Glider', '🦕', '#ffe08a', '🪽'),
    c('m-crystalback', 'Crystalback', '🦕', '#ffe08a', '💎'),
    c('m-starclaw', 'Starclaw', '🦖', '#ffe08a', '🌟'),
    c('m-moonstride', 'Moonstride', '🦕', '#ffe08a', '🌙'),
    c('m-rainbowhorn', 'Rainbowhorn', '🦖', '#ffe08a', '🌈'),
    c('m-goldcrest', 'Goldcrest', '🦕', '#ffe08a', '🏆'),
    c('m-cometail', 'Cometail', '🦖', '#ffe08a', '☄️'),
    c('m-auroraneck', 'Auroraneck', '🦕', '#ffe08a', '✨'),
    c('m-volcanoheart', 'Volcanoheart', '🦖', '#ffe08a', '🌋'),
    c('m-glimmerscale', 'Glimmerscale', '🦕', '#ffe08a', '🔮'),
    c('m-echoroar', 'Echoroar', '🦖', '#ffe08a', '🎺'),
  ],
};
