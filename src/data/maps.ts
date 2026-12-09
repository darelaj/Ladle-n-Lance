// Legend: # void, . floor, ~ water, = slick, , dirty, W well, P party spawn, E enemy spawn.
export type MapDef = { size: number; rows: string[] };

export const MAPS: Record<string, MapDef> = {
  alley7: {
    size: 7,
    rows: [
      '##.....',
      '#P..~~.',
      '.P..~..',
      '..#.=.E',
      '.,..==E',
      '..W..#.',
      '.....##',
    ],
  },
  yard9: {
    size: 9,
    rows: [
      '#.......#',
      '.P...#..E',
      '.P..~~~.E',
      '..#.~=~..',
      '...,=W=..',
      '.#..~~~#.',
      '..P.....E',
      '.......#.',
      '#.......#',
    ],
  },
  bossHall11: {
    size: 11,
    rows: [
      '##.......##',
      '#.........#',
      '.P.~~.~~..E',
      '.P.~~.~~.E.',
      '...==.==..E',
      '..#..W..#..',
      '.P.==.==...',
      '.P.~~.~~.E.',
      '..........E',
      '#.........#',
      '##.......##',
    ],
  },
};
