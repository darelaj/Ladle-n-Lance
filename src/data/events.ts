export type EventChoice = {
  label: string;
  desc: string;
  costCoins?: number;
  coins?: number;
  relic?: boolean;
  classPoints?: number;
  upgradeGear?: boolean;
  /** Smelling Salts, or coins when already carrying some. */
  salts?: boolean;
  /** Everyone standing gets over one injury, or coins when nobody is hurt. */
  treat?: boolean;
  /** Added to the run's Threat for good. */
  risk?: number;
  /** A random standing member of the party gets hurt. */
  injury?: boolean;
  gear?: boolean;
};

export type EventDef = {
  id: string;
  title: string;
  text: string;
  choices: EventChoice[];
};

export const EVENTS: EventDef[] = [
  {
    id: 'back_alley_tinker',
    title: 'Back-Alley Tinker',
    text: 'A soot-stained smith offers to sharpen one piece of gear on his portable anvil.',
    choices: [
      { label: 'Tune gear', desc: 'Pay 15 coins to upgrade a gear item (+1)', costCoins: 15, upgradeGear: true },
      { label: 'Trade scrap', desc: 'Sell spare bolts for 12 coins', coins: 12 },
    ],
  },
  {
    id: 'forgotten_shrine',
    title: 'Forgotten Shrine',
    text: 'An old kitchen bell hangs beside brass offerings in a quiet alcove.',
    choices: [
      { label: 'Take a Relic', desc: 'Claim a random run Relic (+1 Threat)', relic: true, risk: 1 },
      { label: 'Ring the bell', desc: 'Everyone gains +1 Class Point', classPoints: 1 },
      { label: 'Rest in the quiet', desc: 'Everyone injured heals one injury (or +10 coins if nobody is hurt)', treat: true },
    ],
  },
  {
    id: 'street_sparring',
    title: 'Street Sparring',
    text: 'Retired dockhands invite your crew for a quick tactical drill.',
    choices: [
      { label: 'Train together', desc: 'Everyone gains +1 Class Point', classPoints: 1 },
      { label: 'Place a friendly bet', desc: 'Pocket 18 coins', coins: 18 },
    ],
  },
  {
    id: 'scrap_peddler',
    title: 'Scrap Peddler',
    text: 'A cart rattler reveals locked curios and spare equipment under a tarp.',
    choices: [
      { label: 'Buy mystery Relic', desc: 'Pay 25 coins for a Relic', costCoins: 25, relic: true },
      { label: 'Rummage crate', desc: 'Take 1 random piece of gear for free', gear: true },
      { label: 'Move along', desc: 'Grab 8 loose coins on the road', coins: 8 },
    ],
  },
  {
    id: 'night_kitchen',
    title: 'Night Kitchen',
    text: 'Warm broth simmers behind a shuttered tavern door.',
    choices: [
      { label: 'Raid the medicine shelf', desc: 'Take Smelling Salts (or +10 coins if you carry some)', salts: true },
      { label: 'Take provisions', desc: 'Sell surplus rations for 15 coins', coins: 15 },
    ],
  },
  {
    id: 'smugglers_cache',
    title: "Smuggler's Cache",
    text: 'You spot a bolted iron chest tucked inside a storm drain.',
    choices: [
      { label: 'Pry open relic lock', desc: 'Gain a Relic and +10 coins, but someone gets injured (+2 Threat)', relic: true, coins: 10, injury: true, risk: 2 },
      { label: 'Take gear stash', desc: 'Find 1 piece of gear and +1 Class Point', gear: true, classPoints: 1 },
    ],
  },
];
