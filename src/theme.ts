/** Flat paper UI from the design handoff. No wood, no yellow field, no red frame. */
export const BOARD = {
  ink: '#2B2A33',
  muted: '#5A5560',
  faint: '#6B6570',
  page: '#FFFCF7',
  field: '#F7F1E6',
  surface: '#FFFFFF',
  label: '#2B2A33',
  labelHalo: '#F7F1E6',
  pieceInk: '#2B2A33',
  highlight: '#1A8AD0',
  dest: '#1A8AD0',
  capture: '#1A8AD0',
  forbid: '#2B2A33',
} as const

/** One bright ring color per pawn when several moves are legal. */
export const CHOICE = ['#1A8AD0', '#BE185D', '#15803D', '#7C3AED'] as const

export function choiceColor(pawn: number): string {
  return CHOICE[pawn % CHOICE.length]
}

/**
 * Cat, bear, dog, rabbit. Hues stay off the classic red/yellow/green/blue set
 * and apart under deuteranopia and protanopia.
 * Marks stay as a second non-color cue beside the animal silhouette.
 */
export const PAINT = [
  { id: 'cat', animal: 'cat', fill: '#FF8C42', home: '#FFE3CF', text: '#A2470B', glyph: '#2B2A33', dark: '#A2470B', mark: '▲' },
  { id: 'bear', animal: 'bear', fill: '#7466EA', home: '#E2DEFB', text: '#3C2F9E', glyph: '#F7F4FF', dark: '#3C2F9E', mark: '■' },
  { id: 'dog', animal: 'dog', fill: '#2EC4B6', home: '#D5F3F0', text: '#0E6B62', glyph: '#083F3B', dark: '#0E6B62', mark: '○' },
  { id: 'rabbit', animal: 'rabbit', fill: '#E0457B', home: '#F9D3E1', text: '#8E2348', glyph: '#FFF7FA', dark: '#8E2348', mark: '◆' },
] as const

export type Animal = (typeof PAINT)[number]['animal']
