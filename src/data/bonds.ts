import type { BondAbility, BondRank } from '../core/bonds';

/** What a pair can learn at Rank A. */
export const ABILITIES: Record<BondAbility, { name: string; text: string }> = {
  trade: { name: 'Trade Places', text: 'Once a fight, swap tiles with each other. It costs no action.' },
  feet: { name: 'On Your Feet', text: 'Helping each other up costs no action and gives 60% HP.' },
  after: { name: 'After You', text: 'Once a fight, when one fells a foe, the other may move again.' },
};

/**
 * What someone with this trait says when two of the crew sit by the fire. C is small talk, B a confession, A a promise.
 * An opener never asks anything and a reply is about the speaker, so any reply fits after any opener.
 */
export const TALK: Record<string, Record<BondRank, { open: string; reply: string }>> = {
  'afraid of water': {
    C: { open: 'I checked the whole camp for puddles. We can sit down now.', reply: 'I wash with a damp cloth. One. At arm’s length.' },
    B: { open: 'I fell off a ferry when I was six. I still know where every shore is.', reply: 'I never learned to swim. I tell people I am saving it for later.' },
    A: { open: 'If you ever go under, I am coming in after you. Screaming, but coming in.', reply: 'I would cross a river for this crew. A narrow one. Twice.' },
  },
  glutton: {
    C: { open: 'I saved you the crispy bit. Half of it. It was a long walk over here.', reply: 'I listen best with my mouth full.' },
    B: { open: 'We had one pot for nine at home. I learned to eat fast and ask later.', reply: 'I still hide bread in my coat. Some winters stay with you.' },
    A: { open: 'From now on, the last bowl is yours. I have never said that to anyone.', reply: 'If Nyxthar swallows us both, I am eating our way out.' },
  },
  careless: {
    C: { open: 'I lost my spoon, found it, and sat on it. A good day, all told.', reply: 'I burned my sleeve again. At least the soup was fine.' },
    B: { open: 'I left a gate open once. We lost the whole herd. I still hear the bells.', reply: 'I laugh when I break things. It is easier than saying sorry.' },
    A: { open: 'I drop everything sooner or later. I will not drop you.', reply: 'I will forget my own boots before I forget tonight.' },
  },
  lazy: {
    C: { open: 'I found the warmest stone by the fire. I am not moving until dawn.', reply: 'I was going to stand up for this. Then I thought about it.' },
    B: { open: 'I used to work two kitchens a day. One morning my legs just said no.', reply: 'I sleep a lot. In my dreams my brother still does the cooking.' },
    A: { open: 'I would get up for you. In the middle of the night. Without a word.', reply: 'There are few people I would run for. The list just got longer.' },
  },
  brave: {
    C: { open: 'I took the first watch, and the second. The dark had nothing to say.', reply: 'I taste the stew before anyone else. Somebody has to.' },
    B: { open: 'My hands shake after every fight. I hold a ladle so nobody sees.', reply: 'I am scared all the time. I just walk a little faster than it does.' },
    A: { open: 'Whatever comes out of that dark, it goes through me first.', reply: 'I used to be brave alone. It was never much fun.' },
  },
  'easily bored': {
    C: { open: 'I counted the stars. There are fewer than last week. That was my evening.', reply: 'I sorted the spices by how loud they are. Pepper won.' },
    B: { open: 'I have left every town I ever lived in. Nobody asked me to stay.', reply: 'I keep moving. When I stop, I start to miss people.' },
    A: { open: 'I have been here for weeks and I do not want to leave. It is very strange.', reply: 'I always know where the door is. Tonight I forgot to look.' },
  },
  meticulous: {
    C: { open: 'I folded the tents by size. Then by smell. You are welcome.', reply: 'I salt in threes. Two is a guess and four is a mistake.' },
    B: { open: 'I write down everyone’s birthday. Nobody has ever written down mine.', reply: 'I measured wrong once, and a friend got sick. Now I measure twice.' },
    A: { open: 'I made a list of things I cannot replace. It is short. You are on it.', reply: 'I have checked this from every side. I am staying.' },
  },
};

export const CLOSING: Record<BondRank, string> = {
  C: 'The fire pops. Neither of them gets up to leave.',
  B: 'They say nothing for a while, and it is a good kind of nothing.',
  A: 'By morning the fire is ash. What was said beside it is not.',
};

/** The three lines of a talk, from the traits of who opens and who answers. */
export function talkLines(first: string, second: string, rank: BondRank): [string, string, string] {
  const of = (trait: string) => (TALK[trait] ?? TALK.brave)[rank];
  return [of(first).open, of(second).reply, CLOSING[rank]];
}
