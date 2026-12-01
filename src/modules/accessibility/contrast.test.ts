import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/app/globals.css', 'utf8');

function color(token: string) {
  const value = css.match(new RegExp(`--${token}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
  if (!value) throw new Error(`Missing CSS color token: ${token}`);
  return value;
}

function luminance(hex: string) {
  const channels = hex.slice(1).match(/.{2}/g)?.map((channel) => parseInt(channel, 16) / 255) ?? [];
  const [red = 0, green = 0, blue = 0] = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground: string, background: string) {
  const first = luminance(foreground);
  const second = luminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe('byphixel palette text contrast', () => {
  it('keeps text colors at WCAG AA normal-text contrast on ink and surface surfaces', () => {
    const foregroundTokens = ['paper', 'muted', 'accent', 'danger', 'success'];
    const backgroundTokens = ['ink', 'surface'];
    for (const foreground of foregroundTokens) {
      for (const background of backgroundTokens) {
        expect(contrast(color(foreground), color(background)), `${foreground} on ${background}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps ink text on the primary accent action color legible', () => {
    expect(contrast(color('ink'), color('accent'))).toBeGreaterThanOrEqual(4.5);
  });
});
