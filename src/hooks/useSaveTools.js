import { useEffect, useMemo, useState } from 'react';
import { useSaved } from './useSaved.js';
import { currentTalentRanks } from '../talentSave.js';
import {
  TALENT_LEVEL_KEY,
  TALENT_LEVEL_SOURCE_KEY,
  TALENT_MANUAL_KEY,
  TALENT_RANKS_KEY,
  TALENT_RESET_KEY,
  TALENT_SOURCE_KEY,
  TEAM_KEY,
  TEAM_MANUAL_KEY,
  TEAM_SOURCE_KEY,
  initialTalentLevelSource,
  initialTalentSource,
  initialTeamSource,
  sameTalentRanks,
  sameTeam,
  sanitizeKnownTalentRanks,
  sanitizeNullableBoolean,
  sanitizeSource,
  sanitizeStoredTeam,
  sanitizeTeamBackup,
  sanitizeTalentBackup,
  sanitizeTalentLevel,
  saveTeamIds,
} from '../saveTools.js';

/** Estado compartilhado pelas ferramentas; uma escolha manual nunca é sobrescrita pelo save. */
export function useSaveTools(saveResumo) {
  const [initialTeam] = useState(() => initialTeamSource());
  const [initialTalents] = useState(() => initialTalentSource());
  const [initialLevel] = useState(() => initialTalentLevelSource());
  const [team, setStoredTeam] = useSaved(TEAM_KEY, [], sanitizeStoredTeam);
  const [teamSource, setTeamSource] = useSaved(TEAM_SOURCE_KEY, initialTeam, (value) =>
    sanitizeSource(value, initialTeam),
  );
  const [manualTeam, setManualTeam] = useSaved(TEAM_MANUAL_KEY, null, sanitizeTeamBackup);
  const [storedRanks, setStoredRanks] = useSaved(TALENT_RANKS_KEY, {}, sanitizeKnownTalentRanks);
  const [talentSource, setTalentSource] = useSaved(TALENT_SOURCE_KEY, initialTalents, (value) =>
    sanitizeSource(value, initialTalents),
  );
  const [manualRanks, setManualRanks] = useSaved(TALENT_MANUAL_KEY, null, sanitizeTalentBackup);
  const [savedLevel, setSavedLevel] = useSaved(TALENT_LEVEL_KEY, '', sanitizeTalentLevel);
  const [levelSource, setLevelSource] = useSaved(TALENT_LEVEL_SOURCE_KEY, initialLevel, (value) =>
    value === 'manual' || value === 'auto' ? value : initialLevel,
  );
  const [manualReset, setManualReset] = useSaved(TALENT_RESET_KEY, null, sanitizeNullableBoolean);

  const saveIds = useMemo(() => saveTeamIds(saveResumo), [saveResumo]);
  const currentTalents = useMemo(() => currentTalentRanks(saveResumo), [saveResumo]);
  const saveReset = Number.isInteger(saveResumo?.talentos_resets)
    ? saveResumo.talentos_resets > 0
    : null;

  useEffect(() => {
    if (!saveResumo || teamSource === 'manual') return;
    if (!sameTeam(team, saveIds)) setStoredTeam(saveIds);
    if (teamSource === 'auto') setTeamSource('save');
  }, [saveResumo, teamSource, team, saveIds, setStoredTeam, setTeamSource]);

  useEffect(() => {
    if (!saveResumo || talentSource === 'manual') return;
    if (!sameTalentRanks(storedRanks, currentTalents.ranks)) setStoredRanks(currentTalents.ranks);
    if (talentSource === 'auto') setTalentSource('save');
  }, [saveResumo, talentSource, storedRanks, currentTalents, setStoredRanks, setTalentSource]);

  function setTeam(next) {
    setStoredTeam(sanitizeStoredTeam(next));
    setTeamSource('manual');
  }

  function applySaveTeam() {
    if (!saveResumo) return;
    if (teamSource === 'manual') setManualTeam(team);
    setStoredTeam(saveIds);
    setTeamSource('save');
  }

  function applyManualTeam() {
    setStoredTeam(manualTeam ?? []);
    setTeamSource('manual');
  }

  const ranks = talentSource === 'manual' || !saveResumo ? storedRanks : currentTalents.ranks;

  function setRanks(next) {
    const value = typeof next === 'function' ? next(ranks) : next;
    setStoredRanks(sanitizeKnownTalentRanks(value));
    setTalentSource('manual');
  }

  function applySaveRanks() {
    if (!saveResumo) return;
    if (talentSource === 'manual') setManualRanks(storedRanks);
    setStoredRanks(currentTalents.ranks);
    setTalentSource('save');
  }

  function applyManualRanks() {
    setStoredRanks(manualRanks ?? {});
    setTalentSource('manual');
  }

  function setLevel(value) {
    setSavedLevel(sanitizeTalentLevel(value));
    setLevelSource('manual');
  }

  return {
    team,
    setTeam,
    teamSource,
    applySaveTeam,
    applyManualTeam,
    manualTeam: manualTeam ?? [],
    hasManualTeam: manualTeam !== null,
    talentPlan: {
      ranks,
      setRanks,
      source: talentSource,
      current: currentTalents,
      applySaveRanks,
      applyManualRanks,
      manualRanks,
      level: levelSource === 'manual' ? savedLevel : saveResumo ? '' : savedLevel || '12',
      setLevel,
      alreadyReset: manualReset ?? saveReset ?? false,
      saveReset,
      resetFromSave: manualReset === null && saveReset !== null,
      setAlreadyReset: setManualReset,
      applySaveReset: () => setManualReset(null),
    },
  };
}
