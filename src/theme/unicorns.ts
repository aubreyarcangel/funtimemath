/** Unicorns (Sparkle's theme). Original names; the world and creatures are drawn in unicorns-art.ts. */
import { unicornWorld } from './unicorns-art';
import type { Creature, Theme } from './types';

const c = (id: string, name: string, glyph: string, tint: string, badge?: string): Creature => ({
  id,
  name,
  art: badge === undefined ? { glyph, tint } : { glyph, tint, badge },
});

export const unicorns: Theme = {
  id: 'unicorns',
  avatar: '🦄',
  profileColour: '#2f5fc8',
  creaturesWord: 'unicorns',
  flavourWords: [
    { id: 'sparkly', text: 'Sparkly' },
    { id: 'magic', text: 'Magic' },
    { id: 'shimmer', text: 'Shimmer shine' },
  ],
  world: unicornWorld,
  egg: { glyph: '🥚', tint: '#efe3f6' },
  hatchlingFamilies: [
    {
      id: 'moonhooves',
      colours: { body: '#9fa8f0', belly: '#f1f4ff', accent: '#7c6cf0' },
      name: 'the Moonhooves',
      members: [
        c('glimmer', 'Glimmer the Moonhoof', '🦄', '#e3e4f7', '🌙'),
        c('frost', 'Frost the Moonhoof', '🦄', '#e6eef8', '❄️'),
        c('velvet', 'Velvet the Moonhoof', '🦄', '#e0dcf2', '🌌'),
        c('silver', 'Silver the Moonhoof', '🦄', '#e8e8ef', '🪐'),
      ],
    },
    {
      id: 'cloudmanes',
      colours: { body: '#a9dcf7', belly: '#f6fcff', accent: '#3fb4ee' },
      name: 'the Cloudmanes',
      members: [
        c('dewdrop', 'Dewdrop the Cloudmane', '🦄', '#e4f1f8', '☁️'),
        c('breeze', 'Breeze the Cloudmane', '🦄', '#e1eff4', '🌬️'),
        c('wisp', 'Wisp the Cloudmane', '🦄', '#eaf3f7', '🌫️'),
        c('puff', 'Puff the Cloudmane', '🦄', '#e6f0fa', '💨'),
      ],
    },
    {
      id: 'starhorns',
      colours: { body: '#fbe29a', belly: '#fffae6', accent: '#ffa24d' },
      name: 'the Starhorns',
      members: [
        c('comet', 'Comet the Starhorn', '🦄', '#f6efd2', '⭐'),
        c('lumen', 'Lumen the Starhorn', '🦄', '#f8f0d6', '🌟'),
        c('twinkle', 'Twinkle the Starhorn', '🦄', '#f4ecd0', '✨'),
        c('nova', 'Nova the Starhorn', '🦄', '#f7eccc', '💫'),
      ],
    },
    {
      id: 'petaltails',
      colours: { body: '#fbbfd9', belly: '#fff1f7', accent: '#ff6fae' },
      name: 'the Petaltails',
      members: [
        c('petal', 'Petal the Petaltail', '🦄', '#f7e1ea', '🌸'),
        c('rosie', 'Rosie the Petaltail', '🦄', '#f6dce3', '🌹'),
        c('clover', 'Clover the Petaltail', '🦄', '#e4f2dc', '🍀'),
        c('poppy', 'Poppy the Petaltail', '🦄', '#f9e0d8', '🌺'),
      ],
    },
  ],
  // Each a kind of its own, hatched after every family's members, in this order (owner's choice, issue #19).
  // Drawn in their own shapes (World.kinds), with no badge over them.
  newcomers: [
    c('button', 'Button the Daisyfoal', '🦄', '#ffe3f3'),
    c('feather', 'Feather the Skyhoof', '🦄', '#e3f4ff'),
    c('splish', 'Splish the Shellfin', '🦄', '#d9f7f3'),
    c('skip', 'Skip the Meadowhorn', '🦄', '#efe8ff'),
  ],
  masteryCreatures: [
    c('m-aurora', 'Aurora the Bright', '🦄', '#ffe08a', '👑'),
    c('m-skydancer', 'Skydancer', '🦄', '#ffe08a', '🪽'),
    c('m-crystalmane', 'Crystalmane', '🦄', '#ffe08a', '💎'),
    c('m-stardust', 'Stardust', '🦄', '#ffe08a', '🌟'),
    c('m-moonbeam', 'Moonbeam', '🦄', '#ffe08a', '🌙'),
    c('m-prism', 'Iris the Rainbow', '🦄', '#ffe08a', '🌈'),
    c('m-goldhoof', 'Goldhoof', '🦄', '#ffe08a', '🏆'),
    c('m-cometrider', 'Cometrider', '🦄', '#ffe08a', '☄️'),
    c('m-glowheart', 'Glowheart', '🦄', '#ffe08a', '✨'),
    c('m-dreamwing', 'Dreamwing', '🦄', '#ffe08a', '🦋'),
    c('m-opal', 'Opal the Shimmering', '🦄', '#ffe08a', '🔮'),
    c('m-harmony', 'Harmony', '🦄', '#ffe08a', '🎶'),
  ],
};
