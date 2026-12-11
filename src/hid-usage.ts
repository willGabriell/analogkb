import type { KeyCode } from './analog.ts';

/** USB HID Keyboard page (0x07) usage id -> KeyboardEvent.code. Shared by every HID profile. */
export const HID_USAGE_TO_CODE: Record<number, KeyCode> = {};

const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
for (let i = 0; i < 26; i++) HID_USAGE_TO_CODE[4 + i] = `Key${letters[i]}`;
for (let i = 0; i < 9; i++) HID_USAGE_TO_CODE[30 + i] = `Digit${i + 1}`;
HID_USAGE_TO_CODE[39] = 'Digit0';
for (let i = 0; i < 12; i++) HID_USAGE_TO_CODE[58 + i] = `F${i + 1}`;
for (let i = 0; i < 9; i++) HID_USAGE_TO_CODE[89 + i] = `Numpad${i + 1}`;

const rest: [number, KeyCode][] = [
  [40, 'Enter'], [41, 'Escape'], [42, 'Backspace'], [43, 'Tab'], [44, 'Space'], [45, 'Minus'], [46, 'Equal'],
  [47, 'BracketLeft'], [48, 'BracketRight'], [49, 'Backslash'], [50, 'IntlHash'], [51, 'Semicolon'], [52, 'Quote'],
  [53, 'Backquote'], [54, 'Comma'], [55, 'Period'], [56, 'Slash'], [57, 'CapsLock'],
  [70, 'PrintScreen'], [71, 'ScrollLock'], [72, 'Pause'], [73, 'Insert'], [74, 'Home'], [75, 'PageUp'],
  [76, 'Delete'], [77, 'End'], [78, 'PageDown'], [79, 'ArrowRight'], [80, 'ArrowLeft'], [81, 'ArrowDown'], [82, 'ArrowUp'],
  [83, 'NumLock'], [84, 'NumpadDivide'], [85, 'NumpadMultiply'], [86, 'NumpadSubtract'], [87, 'NumpadAdd'],
  [88, 'NumpadEnter'], [98, 'Numpad0'], [99, 'NumpadDecimal'], [100, 'IntlBackslash'], [101, 'ContextMenu'],
  [224, 'ControlLeft'], [225, 'ShiftLeft'], [226, 'AltLeft'], [227, 'MetaLeft'],
  [228, 'ControlRight'], [229, 'ShiftRight'], [230, 'AltRight'], [231, 'MetaRight'],
];
for (const [u, c] of rest) HID_USAGE_TO_CODE[u] = c;
