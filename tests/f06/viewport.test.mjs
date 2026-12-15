/**
 * F06 — 375 px structural checks and offline/no-network regression
 * (REQ-F06-6, AC-F06-6; "offline / 375 px" required coverage row).
 *
 * jsdom does not apply CSS, so these are structural proofs:
 *  - no fixed width above 320 px in the stub or Settings source (and across
 *    all production web source as an F03 regression),
 *  - the stub button renders no fixed width utility or inline pixel width,
 *  - the stub performs no network calls (probe spies) and adds no offline
 *    reliance on the health API.
 *
 * Run: node --test tests/f06/*.test.mjs
 */
import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';
import {
  BUTTON_LABEL,
  DEV_COMPONENT_PATH,
  SETTINGS_PAGE_PATH,
  fixedWidthFindings,
  readText,
  relativeToRepo,
  runF06Probe,
  sourceFiles,
  stripComments,
} from './helpers.mjs';

const MAX_FIXED_WIDTH_PX = 320;

let devProbe;

describe('F06 375 px structural rules (REQ-F06-6)', () => {
  before(() => {
    devProbe = runF06Probe({ dev: true });
  });

  it('the stub and Settings sources contain no fixed width above 320 px', () => {
    for (const [label, filePath] of [
      ['stub', DEV_COMPONENT_PATH],
      ['SettingsPage', SETTINGS_PAGE_PATH],
    ]) {
      const text = stripComments(readText(filePath));
      const findings = fixedWidthFindings(text, MAX_FIXED_WIDTH_PX);
      assert.deepEqual(
        findings,
        [],
        `${label} must be fluid; fixed widths above ${MAX_FIXED_WIDTH_PX}px: ${findings.join(', ')}`,
      );
    }
  });

  it('no production web source introduces a fixed width above 320 px (F03 regression)', () => {
    const files = sourceFiles();
    const findings = [];
    for (const file of files) {
      const text = stripComments(readText(file));
      for (const finding of fixedWidthFindings(text, MAX_FIXED_WIDTH_PX)) {
        findings.push(`${relativeToRepo(file)}: ${finding}`);
      }
    }
    assert.deepEqual(findings, [], `fixed widths above ${MAX_FIXED_WIDTH_PX}px found`);
  });

  it('the rendered stub button uses fluid classes and no inline pixel width', () => {
    const { initial, afterFirst } = devProbe.report.direct;
    for (const [label, facts] of [
      ['direct-initial', initial],
      ['direct-after', afterFirst],
      ['settings-initial', devProbe.report.settings.initial],
      ['settings-after', devProbe.report.settings.afterFirst],
    ]) {
      for (const button of facts.buttons) {
        const findings = fixedWidthFindings(button.className, MAX_FIXED_WIDTH_PX);
        assert.deepEqual(
          findings,
          [],
          `${label} button "${button.text}" has fixed width: ${findings.join(', ')}`,
        );
      }
      assert.deepEqual(facts.inlineWidths, [], `${label} rendered inline width styles`);
    }

    const stubButtons = devProbe.report.settings.initial.buttons.filter(
      (button) => button.text === BUTTON_LABEL,
    );
    assert.equal(stubButtons.length, 1);
  });

  it('offline: the stub flow performs zero network requests', () => {
    for (const [label, calls] of [
      ['direct', devProbe.report.direct.finalCalls],
      ['preloaded', devProbe.report.directPreloaded.finalCalls],
      ['storage-failure', devProbe.report.directStorageFailure.calls],
      ['settings', devProbe.report.settings.finalCalls],
    ]) {
      assert.deepEqual(calls.networkCalls, [], `${label} performed a network request`);
    }
  });
});
