import type { Level } from '../types';
import { parseLevel } from './parseLevel';

// Temporary test layout (15x15 tiles of 32px). Replaced by real levels in a later step.
// Tile codes are listed in parseLevel.ts.
const rows = [
  '##...........##',
  '#11..11...11.1.',
  '.11..11...11.1.',
  '.........2.....',
  '..222......111.',
  '...........111.',
  '.1...11111.....',
  '.1.~~..2..~~.2.',
  '.1...11111.....',
  '...........11..',
  '..111..2...11..',
  '..1...##......1',
  '..1..11...11..1',
  '.....1.....1...',
  '.......P.......',
];

export const level: Level = parseLevel(rows);
