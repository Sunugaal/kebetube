import { describe, expect, it } from 'vitest';
import { readPlayerMessage, TIKTOK_ORIGIN } from './tiktok-player';

const msg = (type: string, value?: unknown) => ({ 'x-tiktok-player': true, type, value });

describe('readPlayerMessage', () => {
  it('lit les signaux documentés', () => {
    expect(readPlayerMessage(TIKTOK_ORIGIN, msg('onPlayerReady'))).toBe('ready');
    expect(readPlayerMessage(TIKTOK_ORIGIN, msg('onPlayerError', { errorCode: 1001, errorType: 'INVALID_VIDEO' }))).toBe('missing');
  });

  it('ne condamne pas sur une autre erreur', () => {
    for (const errorCode of [2001, 3001, 3002]) {
      expect(readPlayerMessage(TIKTOK_ORIGIN, msg('onPlayerError', { errorCode }))).toBeNull();
    }
    expect(readPlayerMessage(TIKTOK_ORIGIN, msg('onPlayerError'))).toBeNull();
    expect(readPlayerMessage(TIKTOK_ORIGIN, msg('onStateChange', 1))).toBeNull();
  });

  it('ignore les autres sources', () => {
    expect(readPlayerMessage('https://evil.example', msg('onPlayerReady'))).toBeNull();
    expect(readPlayerMessage(TIKTOK_ORIGIN, { type: 'onPlayerReady' })).toBeNull();
    for (const data of [null, 'x', 3, undefined]) expect(readPlayerMessage(TIKTOK_ORIGIN, data)).toBeNull();
  });
});
