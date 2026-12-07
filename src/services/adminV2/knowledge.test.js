import { describe, expect, it } from 'vitest';
import { getStrategicRecord, getValidatedStrategicContent, listStrategicRecords } from './knowledge.js';

describe('registre stratégique Admin V2', () => {
  it('résout les sections depuis les Markdown sans recopier les contenus', () => {
    const vision = getStrategicRecord('strategy.vision');
    expect(vision.content).toContain('## Proposition');
    expect(vision.provenance.path).toBe('docs/strategy/VISION_AND_POSITIONING.md');
    expect(vision.sourceDate).toBe('2026-11-23');
    expect(listStrategicRecords().filter(record => record.provenance && !record.content)).toEqual([]);
  });

  it('signale les domaines manquants et ne valide aucun brouillon', () => {
    expect(getStrategicRecord('capital.structure').validationStatus).toBe('missing');
    expect(getStrategicRecord('funding.request').content).toBeNull();
    expect(getStrategicRecord('team.founders').sourceDate).toBe('2026-11-26');
    expect(getValidatedStrategicContent('impact.sdg')).toBeNull();
  });
});
