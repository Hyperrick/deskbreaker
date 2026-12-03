import type { MessageKey } from '../i18n';
import type { Tool } from './types';

export interface WheelItem {
  id: string;
  label: MessageKey;
  icon: string;
  tool?: Tool;
  action?: 'settings';
}
/** The planned roster keeps a stable order as new tools become playable. */
export const wheelItems: readonly WheelItem[] = [
  { id: 'hammer', label: 'weapon.hammer', icon: '⚒', tool: 'hammer' },
  { id: 'chainsaw', label: 'weapon.chainsaw', icon: '⌁', tool: 'chainsaw' },
  {
    id: 'machinegun',
    label: 'weapon.machinegun',
    icon: '✹',
    tool: 'machinegun',
  },
  {
    id: 'flamethrower',
    label: 'weapon.flamethrower',
    icon: '♨',
    tool: 'flamethrower',
  },
  { id: 'paint', label: 'weapon.paint', icon: '✺', tool: 'paint' },
  { id: 'phaser', label: 'weapon.phaser', icon: 'ϟ', tool: 'phaser' },
  { id: 'stamp', label: 'weapon.stamp', icon: '▣', tool: 'stamp' },
  { id: 'termites', label: 'weapon.termites', icon: '✣', tool: 'termites' },
  { id: 'wash', label: 'weapon.wash', icon: '▰', tool: 'wash' },
  { id: 'settings', label: 'weapon.settings', icon: '⚙', action: 'settings' },
];

export const playableTools: readonly {
  tool: Tool;
  label: MessageKey;
  hint: MessageKey;
  message: MessageKey;
  icon: string;
  shortcut: string;
}[] = [
  {
    tool: 'hammer',
    label: 'weapon.hammer',
    hint: 'game.hammerHint',
    message: 'game.hammerMessage',
    icon: '⚒',
    shortcut: '1',
  },
  {
    tool: 'wash',
    label: 'weapon.wash',
    hint: 'game.washHint',
    message: 'game.washMessage',
    icon: '▰',
    shortcut: '2',
  },
  {
    tool: 'machinegun',
    label: 'weapon.machinegun',
    hint: 'game.machinegunHint',
    message: 'game.machinegunMessage',
    icon: '✹',
    shortcut: '3',
  },
  {
    tool: 'chainsaw',
    label: 'weapon.chainsaw',
    hint: 'game.chainsawHint',
    message: 'game.chainsawMessage',
    icon: '⌁',
    shortcut: '4',
  },
  {
    tool: 'flamethrower',
    label: 'weapon.flamethrower',
    hint: 'game.flamethrowerHint',
    message: 'game.flamethrowerMessage',
    icon: '♨',
    shortcut: '5',
  },
  {
    tool: 'paint',
    label: 'weapon.paint',
    hint: 'game.paintHint',
    message: 'game.paintMessage',
    icon: '✺',
    shortcut: '6',
  },
  {
    tool: 'phaser',
    label: 'weapon.phaser',
    hint: 'game.phaserHint',
    message: 'game.phaserMessage',
    icon: 'ϟ',
    shortcut: '7',
  },
  {
    tool: 'stamp',
    label: 'weapon.stamp',
    hint: 'game.stampHint',
    message: 'game.stampMessage',
    icon: '▣',
    shortcut: '8',
  },
  {
    tool: 'termites',
    label: 'weapon.termites',
    hint: 'game.termitesHint',
    message: 'game.termitesMessage',
    icon: '✣',
    shortcut: '9',
  },
];

/** Sector zero is at the top; positive angles proceed clockwise. */
export function wheelIndex(dx: number, dy: number, count: number): number {
  const angle =
    (Math.atan2(dy, dx) + Math.PI / 2 + 2 * Math.PI) % (2 * Math.PI);
  return Math.round(angle / ((2 * Math.PI) / count)) % count;
}
export function wheelPosition(index: number, count: number, radius: number) {
  const angle = (index * 2 * Math.PI) / count - Math.PI / 2;
  return {
    x: 160 + Math.cos(angle) * radius,
    y: 160 + Math.sin(angle) * radius,
  };
}
export function wheelSector(index: number, count: number) {
  const outer = 153,
    inner = 54,
    step = (2 * Math.PI) / count;
  const start = index * step - Math.PI / 2 - step / 2 + 0.012;
  const end = index * step - Math.PI / 2 + step / 2 - 0.012;
  const point = (radius: number, angle: number) =>
    `${160 + Math.cos(angle) * radius} ${160 + Math.sin(angle) * radius}`;
  return `M ${point(inner, start)} L ${point(outer, start)} A ${outer} ${outer} 0 0 1 ${point(outer, end)} L ${point(inner, end)} A ${inner} ${inner} 0 0 0 ${point(inner, start)} Z`;
}
