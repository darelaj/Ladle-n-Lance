/** One page of the story: the picture in assets/illustrations/<art>.png, a title and its paragraphs. */
export type StoryPage = { art: string; title: string; lines: string[] };

export const INTRO: StoryPage = {
  art: 'story_intro',
  title: 'The Hunger of Nyxthar',
  lines: [
    'Nyxthar, Swallower of Suns, has eaten the daylight. Only an ember of it still glows on the horizon.',
    'The palace sent feast after feast. None was enough. The palace calls this a delay.',
    'So now it sends the kitchen crew. Hunt the three great ingredients, and cook a meal worth a sun.',
    'Cauldra, the old turtle, carries the camp on her back.',
  ],
};

export const ENDINGS: Record<'feast' | 'eaten' | 'home', StoryPage> = {
  feast: {
    art: 'ending_feast',
    title: 'The Feast Is Served',
    lines: [
      'Golden Stock, Deep Pearl and Ember Pepper: one table, one enormous guest.',
      'Nyxthar eats, sighs, and gives the daylight back.',
    ],
  },
  /** How it goes on depends on the mode: `EATEN_CLASSIC` or `EATEN_CASUAL`. */
  eaten: { art: 'ending_eaten', title: 'Eaten', lines: ['Nyxthar swallowed the crew whole.'] },
  home: {
    art: 'ending_home',
    title: 'Safely Home',
    lines: [
      'The crew slipped away with whatever it could carry.',
      'Nyxthar is still hungry. The table can wait for another day.',
    ],
  },
};

export const EATEN_CLASSIC = 'It did not spit them back out.';
export const EATEN_CASUAL = 'It did not like the taste, and spat everyone back out.';
