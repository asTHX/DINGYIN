import test from 'node:test';
import assert from 'node:assert/strict';
import { ARCHIVAL_REELS } from '../data/reels';
import {
  computeDevelopProgress,
  createInitialArchiveState,
  filterReels,
  getActiveExposureMoment,
  getExposurePhaseIndex,
  interpolateExposureTone,
  isDevelopThresholdMet,
  isSecretUnlocked,
  markReelDeveloped,
  parseStoredArchiveState,
  resolveAudioSlotForScreen,
  resolveVisualSrc,
  serializeArchiveState,
  toggleRedactionReveal,
  toggleReelSaved,
  unlockSecretDoor,
  updateReelNote,
} from './archiveLogic';

test('filterReels returns all 6 standard reels and narrows by new categories', () => {
  assert.equal(filterReels(ARCHIVAL_REELS, '全部').length, 6);
  const ferryOnly = filterReels(ARCHIVAL_REELS, '夜渡');
  assert.equal(ferryOnly.length, 1);
  assert.equal(ferryOnly[0].id, 'reel-02');

  const frostOnly = filterReels(ARCHIVAL_REELS, '极寒');
  assert.equal(frostOnly.length, 1);
  assert.equal(frostOnly[0].id, 'reel-05');

  const daylightOnly = filterReels(ARCHIVAL_REELS, '白昼');
  assert.equal(daylightOnly.length, 1);
  assert.equal(daylightOnly[0].id, 'reel-06');
});

test('darkroom wipe progress clamps cleanly and checks 60% completion threshold', () => {
  assert.equal(computeDevelopProgress(0, 100), 0);
  assert.equal(computeDevelopProgress(60, 100), 0.6);
  assert.equal(computeDevelopProgress(140, 100), 1);
  assert.equal(computeDevelopProgress(10, 0), 0);
  assert.equal(isDevelopThresholdMet(0.59), false);
  assert.equal(isDevelopThresholdMet(0.6), true);
});

test('exposure slider maps accurately to the 3 light phases and interpolates continuously', () => {
  assert.equal(getExposurePhaseIndex(-10), 0);
  assert.equal(getExposurePhaseIndex(20), 0);
  assert.equal(getExposurePhaseIndex(50), 1);
  assert.equal(getExposurePhaseIndex(85), 2);
  const moment = getActiveExposureMoment(ARCHIVAL_REELS[5], 90);
  assert.equal(moment.index, 2);
  assert.equal(moment.evLabel, '+1.6 EV');

  const mid = interpolateExposureTone(ARCHIVAL_REELS[0], 50);
  assert.equal(mid.evText, '0.0 EV');
  const low = interpolateExposureTone(ARCHIVAL_REELS[0], 0);
  assert.equal(low.evValue < 0, true);
  const high = interpolateExposureTone(ARCHIVAL_REELS[0], 100);
  assert.equal(high.evValue > 0, true);
  assert.equal(high.tone.exposure > low.tone.exposure, true);
});

test('secret epilogue unlocks after 3 developed reels or explicit darkroom knock', () => {
  let state = createInitialArchiveState();
  assert.equal(isSecretUnlocked(state), false);

  state = markReelDeveloped(state, 'reel-01');
  state = markReelDeveloped(state, 'reel-02');
  assert.equal(isSecretUnlocked(state), false);

  state = markReelDeveloped(state, 'reel-03');
  assert.equal(isSecretUnlocked(state), true);

  const manual = unlockSecretDoor(createInitialArchiveState());
  assert.equal(isSecretUnlocked(manual), true);
});

test('archive state transitions, redactions, and v1 backward compatibility persist safely', () => {
  let state = createInitialArchiveState();
  state = markReelDeveloped(state, 'reel-01');
  state = toggleReelSaved(state, 'reel-01');
  state = updateReelNote(state, 'reel-01', '记得七楼电梯的铜字。');
  state = toggleRedactionReveal(state, 'red-01');
  assert.deepEqual(state.revealedRedactions, ['red-01']);

  const raw = serializeArchiveState(state);
  const restored = parseStoredArchiveState(raw);
  assert.deepEqual(restored, state);

  // Backward compatibility with v1 storage payload lacking secret fields
  const v1Payload = JSON.stringify({
    developedIds: ['reel-01', 'reel-02', 'reel-05'],
    savedIds: ['reel-05'],
    notesByReelId: {},
  });
  const migrated = parseStoredArchiveState(v1Payload);
  assert.equal(migrated.secretUnlocked, true);
  assert.deepEqual(migrated.revealedRedactions, []);
  assert.deepEqual(parseStoredArchiveState('{bad json'), createInitialArchiveState());
});

test('resolveVisualSrc prioritizes imported local blob URL over static fallback', () => {
  const imported = {
    'reel-01': {
      slotId: 'reel-01',
      fileName: 'elevator.jpg',
      objectUrl: 'blob:http://localhost/abc',
    },
  };
  assert.equal(resolveVisualSrc('reel-01', imported, '/static.jpg'), 'blob:http://localhost/abc');
  assert.equal(resolveVisualSrc('reel-02', imported, '/static.jpg'), '/static.jpg');
  assert.equal(
    resolveVisualSrc('reel-02', imported, undefined),
    '/assets/aistudio/reel-02_d0f35f83.jpg'
  );
});

test('audio slot resolution and 8-slot Lyria prompt catalog integrity', async () => {
  const { AUDIO_TRACK_SLOTS, getAudioTrackSlot } = await import(
    '../data/audioTracks'
  );
  const { ALL_REELS_INCLUDING_SECRET } = await import('../data/reels');

  assert.equal(AUDIO_TRACK_SLOTS.length, 8);
  assert.equal(resolveAudioSlotForScreen('cover', null), 'cover');
  assert.equal(resolveAudioSlotForScreen('index', 'reel-01'), 'cover');
  assert.equal(resolveAudioSlotForScreen('specimen', 'reel-05'), 'reel-05');
  assert.equal(resolveAudioSlotForScreen('specimen', 'reel-06'), 'reel-06');
  assert.equal(resolveAudioSlotForScreen('specimen', 'reel-00x'), 'reel-00x');
  assert.equal(resolveAudioSlotForScreen('archive', 'reel-03'), 'cover');

  const slotIds = new Set(AUDIO_TRACK_SLOTS.map((s) => s.id));
  for (const reel of ALL_REELS_INCLUDING_SECRET) {
    assert.ok(
      slotIds.has(reel.audioSlotId),
      `Missing audio slot for ${reel.id}: ${reel.audioSlotId}`
    );
  }

  const uniqueSrcs = new Set<string>();
  for (const slot of AUDIO_TRACK_SLOTS) {
    assert.ok(slot.lyriaPrompt.includes('BPM'), `${slot.id} missing BPM`);
    assert.ok(
      slot.lyriaPrompt.toLowerCase().includes('instrumental only, no vocals'),
      `${slot.id} missing instrumental only, no vocals`
    );
    assert.ok(slot.src && slot.src.endsWith('.mp3'), `${slot.id} missing bundled mp3 src`);
    if (slot.src) {
      uniqueSrcs.add(slot.src);
    }
    assert.equal(getAudioTrackSlot(slot.id).id, slot.id);
  }
  assert.equal(uniqueSrcs.size, 8);
});

