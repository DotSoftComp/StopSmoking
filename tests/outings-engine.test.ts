import { describe, expect, it } from 'vitest';
import {
  CARNET_PROMPTS,
  GROUNDING_STEPS,
  OUTING_LIBRARY,
  acquiredAt,
  afterOutingPhrase,
  attemptsOf,
  buildRungs,
  cleanKeywords,
  comfortLevel,
  insertionIndex,
  isCalm,
  isHard,
  isOuting,
  isLadderItem,
  isEpisode,
  isCarnetEntry,
  isCheckIn,
  ladderProgress,
  mergeWellbeing,
  pickPrompt,
  planOutingDay,
  sanitizeWellbeing,
  sortLadder,
  suggestOutings,
  timerPhrase,
  anticipationPhrase,
  addDays,
  DISCLAIMER,
  HELP_NUMBERS,
  homeCard,
  type Outing,
  type PlanOptions,
} from '../src/engine';
import { CUTOFF, TZ, acquire, at, checkin, episode, item, ladder5, outing, wellbeing } from './helpers/outings';

const TODAY = '2026-06-10';
const opts: PlanOptions = { cutoffMin: CUTOFF, tz: TZ, salt: 'salt-test' };
const plan = (ladder = ladder5(), outings: Outing[] = [], episodes = [] as ReturnType<typeof episode>[], ci = null as ReturnType<typeof checkin> | null, hhmm = '09:00', o = opts) =>
  planOutingDay(ladder, outings, episodes, ci, at(TODAY, hhmm), o);
const kinds = (p: ReturnType<typeof plan>) => p.suggestions.map((s) => `${s.kind}:${s.mode}`);
const day = (n: number) => addDays(TODAY, -n);

describe('bibliothèque, invites et textes', () => {
  it('propose une trentaine de modèles classés, tous valides', () => {
    expect(OUTING_LIBRARY.length).toBeGreaterThanOrEqual(30);
    const ids = new Set(OUTING_LIBRARY.map((t) => t.id));
    expect(ids.size).toBe(OUTING_LIBRARY.length);
    for (const t of OUTING_LIBRARY) {
      expect(t.difficulty).toBeGreaterThanOrEqual(0);
      expect(t.difficulty).toBeLessThanOrEqual(10);
      expect(t.name.length).toBeGreaterThan(2);
    }
    // classés du plus doux au plus exigeant
    const d = OUTING_LIBRARY.map((t) => t.difficulty);
    expect(d).toEqual([...d].sort((a, b) => a - b));
    // les situations citées dans la demande existent
    const names = OUTING_LIBRARY.map((t) => t.name.toLowerCase()).join(' | ');
    for (const w of ['devant ma porte', 'tour de l', 'boîte aux lettres', 'boulangerie', 'marcher 10', 'supermarché à heure creuse', 'supermarché en journée', 'pharmacie', 'bus : un arrêt', 'bus : plusieurs', 'métro ou train', 'terrasse', 'à l\'intérieur', 'parc', 'restaurant', 'cinéma', 'marché', 'centre commercial', 'passager', 'au volant', 'coiffeur', 'grand magasin']) {
      expect(names, w).toContain(w);
    }
  });

  it('20 invites de Souffle variées, la première question demandée comprise', () => {
    expect(CARNET_PROMPTS).toHaveLength(20);
    expect(new Set(CARNET_PROMPTS.map((p) => p.id)).size).toBe(20);
    const texts = CARNET_PROMPTS.map((p) => p.text);
    expect(texts).toContain("Qu'est-ce qui t'a le plus pesé aujourd'hui ?");
    expect(texts).toContain("Qu'est-ce que ton corps t'a dit aujourd'hui ?");
    expect(texts).toContain('Une petite victoire, même minuscule ?');
    expect(texts).toContain("Qu'est-ce qui t'aiderait demain ?");
  });

  it('l’invite du jour est stable, et « une autre question » change', () => {
    const a = pickPrompt('s', TODAY);
    expect(pickPrompt('s', TODAY).id).toBe(a.id);
    expect(pickPrompt('s', TODAY, 1).id).not.toBe(a.id);
  });

  it('l’ancrage 5-4-3-2-1 a cinq étapes dans l’ordre', () => {
    expect(GROUNDING_STEPS.map((s) => s.count)).toEqual([5, 4, 3, 2, 1]);
  });

  it('le texte « carnet, pas soin » et les numéros d’aide sont là', () => {
    expect(DISCLAIMER).toBe("Ce carnet t'accompagne, il ne remplace pas un suivi. Un médecin ou un psychologue (par exemple en thérapie cognitivo-comportementale) peut t'aider à avancer à ton rythme.");
    const nums = HELP_NUMBERS.map((h) => h.tel);
    expect(nums).toEqual(expect.arrayContaining(['15', '3114', '3989']));
    expect(HELP_NUMBERS.some((h) => h.number.includes('112'))).toBe(true);
  });

  it('aucun texte du moteur ne culpabilise', () => {
    const banned = /\b(échec|échou\w*|raté|ratée|paresse|paresseux|faute|honte|nul|nulle|tu dois|il faut|insuffisant|retard|lâche|culpab\w*)\b/i;
    const texts: string[] = [
      ...CARNET_PROMPTS.map((p) => p.text),
      ...GROUNDING_STEPS.map((s) => s.text),
      ...(['faite', 'partielle', 'tentee', 'reportee'] as const).flatMap((o) => Array.from({ length: 12 }, (_, i) => afterOutingPhrase(o, `seed${i}`))),
      ...Array.from({ length: 8 }, (_, i) => timerPhrase(i * 130, 'x')),
      ...OUTING_LIBRARY.map((t) => `${t.name} ${t.detail}`),
      homeCard('breath').text,
      homeCard('grounding').text,
      homeCard('carnet').text,
    ];
    // tous les cas du moteur de suggestion
    const l = ladder5();
    const hard = outing(l[2], { day: day(1), peak: 9, outcome: 'partielle' });
    const scenarios = [
      plan(l, []),
      plan(l, [hard]),
      plan(l, [], [], checkin(TODAY, 1)),
      plan(l, [], [], checkin(TODAY, null, true)),
      plan(l, [outing(l[0], { day: day(20) })]),
      plan(l, [], [episode(day(0), 9)]),
      plan(l, [], [], null, '22:30'),
      plan(l, [outing(l[0], { day: TODAY })]),
      plan([], []),
    ];
    for (const p of scenarios) {
      texts.push(p.message, ...p.suggestions.flatMap((s) => [s.title, s.text, s.label]));
    }
    for (const t of texts) expect(t, t).not.toMatch(banned);
  });

  it('la phrase de Souffle valorise l’essai, pas la performance, et reste stable', () => {
    expect(afterOutingPhrase('tentee', 'a')).toBe(afterOutingPhrase('tentee', 'a'));
    expect(afterOutingPhrase('tentee', 'a').length).toBeGreaterThan(10);
    expect(anticipationPhrase(8, 4)).toMatch(/8 sur 10.*4/);
    expect(anticipationPhrase(5, 5)).toBeNull();
    expect(anticipationPhrase(null, 5)).toBeNull();
  });

  it('les mots-clés sont nettoyés', () => {
    expect(cleanKeywords([' #Peur ', 'peur', 'Marché', '', 3, 'x'.repeat(40)])).toEqual(['peur', 'marché', 'x'.repeat(24)]);
    expect(cleanKeywords('non')).toEqual([]);
  });
});

describe('sorties difficiles, calmes et acquisition d’une situation', () => {
  const l = ladder5();
  const a = l[0];

  it('sortie difficile : pic ≥ 8, retour anticipé, ou tentée sans aller au bout', () => {
    expect(isHard(outing(a, { day: day(1), peak: 8 }))).toBe(true);
    expect(isHard(outing(a, { day: day(1), peak: 7 }))).toBe(false);
    expect(isHard(outing(a, { day: day(1), outcome: 'partielle', peak: 3 }))).toBe(true);
    expect(isHard(outing(a, { day: day(1), outcome: 'tentee', peak: null }))).toBe(true);
  });

  it('sortie calme : faite avec un pic ≤ 5 (à défaut, anxiété finale ≤ 3)', () => {
    expect(isCalm(outing(a, { day: day(1), peak: 5 }))).toBe(true);
    expect(isCalm(outing(a, { day: day(1), peak: 6 }))).toBe(false);
    expect(isCalm(outing(a, { day: day(1), peak: null, end: 3 }))).toBe(true);
    expect(isCalm(outing(a, { day: day(1), peak: null, end: 6 }))).toBe(false);
    expect(isCalm(outing(a, { day: day(1), peak: 2, outcome: 'partielle' }))).toBe(false);
  });

  it('acquise après 2 sorties calmes', () => {
    const o1 = outing(a, { day: day(5), peak: 4 });
    expect(acquiredAt(a, attemptsOf([o1]))).toBeNull();
    const o2 = outing(a, { day: day(3), peak: 5 });
    expect(acquiredAt(a, attemptsOf([o1, o2]))).toBe(o2.startedAt);
  });

  it('pas acquise si le pic reste haut ou si une sortie a été écourtée', () => {
    expect(acquiredAt(a, attemptsOf([outing(a, { day: day(5), peak: 6 }), outing(a, { day: day(3), peak: 7 })]))).toBeNull();
    expect(acquiredAt(a, attemptsOf([outing(a, { day: day(5), peak: 3 }), outing(a, { day: day(3), peak: 3, outcome: 'partielle' })]))).toBeNull();
  });

  it('acquise aussi sur une baisse nette du pic (3 sorties faites, de 8 à 5)', () => {
    const outs = [8, 7, 5].map((p, i) => outing(a, { day: day(9 - i * 2), peak: p }));
    expect(acquiredAt(a, attemptsOf(outs))).toBe(outs[2].startedAt);
    // une baisse insuffisante n'acquiert rien
    const flat = [8, 8, 7].map((p, i) => outing(a, { day: day(9 - i * 2), peak: p }));
    expect(acquiredAt(a, attemptsOf(flat))).toBeNull();
  });

  it('une situation prévue seule ne s’acquiert pas en étant accompagnée (mais l’inverse oui)', () => {
    const withSomeone = [outing(a, { day: day(5), peak: 2, accompanied: true }), outing(a, { day: day(3), peak: 2, accompanied: true })];
    expect(acquiredAt(a, attemptsOf(withSomeone))).toBeNull();
    const together = { ...a, accompanied: true };
    expect(acquiredAt(together, attemptsOf(withSomeone))).not.toBeNull();
  });

  it('l’acquisition est durable : une sortie difficile ensuite ne l’annule pas', () => {
    const outs = [...acquire(a, day(8), day(6)), outing(a, { day: day(2), peak: 9 })];
    const rungs = buildRungs(l, outs);
    expect(rungs[0].state).toBe('acquise');
    expect(rungs[0].lastHard).toBe(true);
  });

  it('la remise à plus tard ne compte pour rien', () => {
    const o = outing(a, { day: day(2), outcome: 'reportee', peak: null });
    expect(attemptsOf([o])).toHaveLength(0);
    expect(buildRungs(l, [o])[0].attempts).toBe(0);
  });

  it('états de l’échelle : acquise, en cours (palier suivant), à venir, sautée ; niveau confortable', () => {
    const ladder = ladder5();
    ladder[3] = { ...ladder[3], status: 'skipped' };
    const rungs = buildRungs(ladder, acquire(ladder[0], day(8), day(7)));
    expect(rungs.map((r) => r.state)).toEqual(['acquise', 'en_cours', 'a_venir', 'sautee', 'a_venir']);
    expect(comfortLevel(rungs)).toBe(2);
    expect(ladderProgress(rungs)).toEqual({ acquired: 1, total: 4 });
    // déclarée à l'aise à la main
    const manual = buildRungs([{ ...ladder[0], status: 'mastered' }, ...ladder.slice(1)], []);
    expect(manual[0].state).toBe('acquise');
    expect(comfortLevel(buildRungs([], []))).toBeNull();
  });

  it('nouvelle situation insérée à sa place par difficulté', () => {
    const ladder = ladder5();
    expect(insertionIndex(ladder, 4)).toBe(3);
    expect(insertionIndex(ladder, 0)).toBe(0);
    expect(insertionIndex(ladder, 10)).toBe(5);
    expect(sortLadder([ladder[2], ladder[0]]).map((x) => x.order)).toEqual([0, 2]);
  });
});

describe('suggestOutings : la sortie du jour', () => {
  it('sans rien d’acquis : la première marche, pas de palier suivant, et la maison', () => {
    const l = ladder5();
    const p = plan(l);
    expect(p.suggestions[0]).toMatchObject({ kind: 'gentle', mode: 'start', itemId: l[0].id });
    expect(kinds(p)[1]).toMatch(/^home:/);
    expect(p.suggestions.some((s) => s.kind === 'step')).toBe(false);
    expect(p.level).toBeNull();
  });

  it('avec la première marche acquise : douce + palier suivant + maison', () => {
    const l = ladder5();
    const p = plan(l, acquire(l[0], day(6), day(5)));
    expect(p.suggestions).toHaveLength(3);
    const [g, s, h] = p.suggestions;
    expect(g).toMatchObject({ kind: 'gentle', mode: 'maintain', itemId: l[0].id });
    expect(s).toMatchObject({ kind: 'step', mode: 'stretch', itemId: l[1].id });
    expect(h.kind).toBe('home');
    expect(p.level).toBe(2);
    expect(p.ambition).toBe(3);
  });

  it('le palier suivant n’est proposé que si le précédent est acquis', () => {
    const l = ladder5();
    // seulement la 2e marche acquise sans la 1re : le palier suivant reste la 1re (la première non acquise de l'échelle)
    const p = plan(l, acquire(l[1], day(6), day(5)));
    const step = p.suggestions.find((s) => s.kind === 'step');
    expect(step?.itemId).toBe(l[0].id);
    // jamais la marche 4 ou 5 tant que les précédentes ne sont pas acquises
    expect(p.suggestions.map((s) => s.itemId)).not.toContain(l[4].id);
  });

  it('un trop grand pas n’est pas proposé : on suggère d’ajouter une étape', () => {
    const ladder = [item('Porte', 1, 0), item('Concert', 9, 1)];
    const p = plan(ladder, acquire(ladder[0], day(6), day(5)));
    expect(p.suggestions.some((s) => s.kind === 'step')).toBe(false);
    expect(p.notes).toContain('big_gap');
    expect(p.message).toMatch(/étape intermédiaire/);
  });

  it('toutes les situations acquises : pas de palier suivant, un mot gentil', () => {
    const l = [item('A', 1, 0), item('B', 2, 1)];
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5))];
    const p = plan(l, outs);
    expect(p.notes).toContain('all_acquired');
    expect(p.suggestions.some((s) => s.kind === 'step')).toBe(false);
    expect(p.suggestions[0].kind).toBe('gentle');
  });

  it('après une sortie difficile : pas de palier suivant, on propose de redescendre et de la refaire', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5)), outing(l[2], { day: day(1), peak: 9 })];
    const p = plan(l, outs);
    expect(p.notes).toContain('hard_last');
    expect(p.suggestions.map((s) => s.mode)).toEqual(expect.arrayContaining(['down', 'repeat']));
    expect(p.suggestions.some((s) => s.mode === 'stretch')).toBe(false);
    const down = p.suggestions.find((s) => s.mode === 'down')!;
    expect(down.difficulty).toBeLessThan(l[2].difficulty);
    const repeat = p.suggestions.find((s) => s.mode === 'repeat')!;
    expect(repeat.itemId).toBe(l[2].id);
    expect(p.message).toMatch(/Rien à prouver/);
  });

  it('après un retour anticipé : même chose, sans reproche', () => {
    const l = ladder5();
    const p = plan(l, [outing(l[0], { day: day(2), outcome: 'partielle', peak: 6 })]);
    expect(p.notes).toContain('hard_last');
    expect(p.suggestions.some((s) => s.mode === 'repeat')).toBe(true);
    expect(p.suggestions.some((s) => s.mode === 'stretch')).toBe(false);
  });

  it('une sortie difficile de plus de 8 jours ne bloque plus rien', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(30), day(29)), outing(l[1], { day: day(9), peak: 9 })];
    const p = plan(l, outs);
    expect(p.notes).not.toContain('hard_last');
  });

  it('check-in bas : 2 = très doux et sans palier, 1 = la maison seulement, 3 = sans palier, 4-5 = normal', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5)), ...acquire(l[2], day(4), day(3))];
    const normal = plan(l, outs, [], checkin(TODAY, 4));
    expect(normal.suggestions.some((s) => s.kind === 'step')).toBe(true);
    expect(plan(l, outs, [], checkin(TODAY, 5)).suggestions.some((s) => s.kind === 'step')).toBe(true);

    const mid = plan(l, outs, [], checkin(TODAY, 3));
    expect(mid.suggestions.some((s) => s.kind === 'step')).toBe(false);
    expect(mid.suggestions.some((s) => s.kind === 'gentle')).toBe(true);

    const low = plan(l, outs, [], checkin(TODAY, 2));
    expect(low.ambition).toBe(1);
    expect(low.suggestions.some((s) => s.kind === 'step')).toBe(false);
    const gentle = low.suggestions.find((s) => s.kind === 'gentle')!;
    expect(gentle.difficulty!).toBeLessThanOrEqual(2); // niveau confortable 4, moins 2
    expect(low.notes).toContain('low_mood');

    const lowest = plan(l, outs, [], checkin(TODAY, 1));
    expect(lowest.ambition).toBe(0);
    expect(lowest.suggestions.every((s) => s.kind === 'home')).toBe(true);
    expect(lowest.suggestions.length).toBeGreaterThanOrEqual(1);
  });

  it('un check-in d’un autre jour est ignoré', () => {
    const l = ladder5();
    const outs = acquire(l[0], day(8), day(7));
    const p = plan(l, outs, [], checkin(day(1), 1));
    expect(p.ambition).toBe(3);
  });

  it('« Pas aujourd’hui » : aucune sortie proposée, que de la douceur à la maison', () => {
    const l = ladder5();
    const outs = acquire(l[0], day(8), day(7));
    const p = plan(l, outs, [], checkin(TODAY, 5, true));
    expect(p.notes).toContain('bad_day');
    expect(p.suggestions.every((s) => s.kind === 'home')).toBe(true);
    expect(p.suggestions.length).toBeGreaterThanOrEqual(1);
    expect(p.message).toMatch(/Pas aujourd'hui/);
    // sans pénalité : demain, tout repart normalement
    const tomorrow = planOutingDay(l, outs, [], checkin(TODAY, 5, true), at(addDays(TODAY, 1)), opts);
    expect(tomorrow.suggestions.some((s) => s.kind === 'gentle')).toBe(true);
  });

  it('reprise après une pause : 7 jours = sans palier, 14 jours = très doux, jamais de reproche', () => {
    const l = ladder5();
    const base = [...acquire(l[0], day(40), day(39)), ...acquire(l[1], day(38), day(37)), ...acquire(l[2], day(36), day(35))];
    const week = plan(l, [...base, outing(l[2], { day: day(8), peak: 3 })]);
    expect(week.notes).toContain('pause');
    expect(week.suggestions.some((s) => s.kind === 'step')).toBe(false);
    expect(week.message).toMatch(/Content de te retrouver/);

    const long = plan(l, [...base, outing(l[2], { day: day(20), peak: 3 })]);
    expect(long.notes).toContain('long_pause');
    expect(long.ambition).toBe(1);
    const g = long.suggestions.find((s) => s.kind === 'gentle')!;
    expect(g.difficulty!).toBeLessThanOrEqual(2);

    const recent = plan(l, [...base, outing(l[2], { day: day(2), peak: 3 })]);
    expect(recent.notes).not.toContain('pause');
    expect(recent.notes).not.toContain('long_pause');
  });

  it('épisode récent et intense : propositions plus douces', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5))];
    const strong = plan(l, outs, [episode(day(1), 9)]);
    expect(strong.ambition).toBe(1);
    expect(strong.suggestions.some((s) => s.kind === 'step')).toBe(false);
    const mid = plan(l, outs, [episode(day(2), 7)]);
    expect(mid.ambition).toBe(2);
    expect(mid.suggestions.some((s) => s.kind === 'step')).toBe(false);
    const old = plan(l, outs, [episode(day(6), 10)]);
    expect(old.ambition).toBe(3);
    // un épisode léger ne change rien
    expect(plan(l, outs, [episode(day(0), 4)]).ambition).toBe(3);
    // grounding mis en avant
    expect(strong.suggestions.find((s) => s.kind === 'home')?.homeId).toBe('grounding');
  });

  it('la nuit tombée : on garde les sorties pour demain', () => {
    const l = ladder5();
    const outs = acquire(l[0], day(8), day(7));
    expect(plan(l, outs, [], null, '22:00').suggestions.every((s) => s.kind === 'home')).toBe(true);
    expect(plan(l, outs, [], null, '22:00').notes).toContain('late');
    expect(plan(l, outs, [], null, '05:00').suggestions.every((s) => s.kind === 'home')).toBe(true);
    expect(plan(l, outs, [], null, '20:00').suggestions.some((s) => s.kind === 'gentle')).toBe(true);
  });

  it('déjà une sortie tentée aujourd’hui : on félicite et on laisse le reste de la journée', () => {
    const l = ladder5();
    const outs = [outing(l[0], { day: TODAY, hhmm: '08:30', outcome: 'tentee', peak: null })];
    const p = plan(l, outs);
    expect(p.notes).toContain('done_today');
    expect(p.suggestions.every((s) => s.kind === 'home')).toBe(true);
  });

  it('échelle vide : seulement la maison, et un mot pour la construire', () => {
    const p = plan([], []);
    expect(p.notes).toContain('empty_ladder');
    expect(p.suggestions.length).toBeGreaterThanOrEqual(1);
    expect(p.suggestions.every((s) => s.kind === 'home')).toBe(true);
  });

  it('les situations sautées ne sont jamais proposées', () => {
    const l = ladder5();
    const skip = l.map((x, i) => (i === 1 ? { ...x, status: 'skipped' as const } : x));
    const outs = acquire(l[0], day(8), day(7));
    const p = plan(skip, outs);
    const step = p.suggestions.find((s) => s.kind === 'step');
    expect(step?.itemId).toBe(l[2].id);
    expect(p.suggestions.map((s) => s.itemId)).not.toContain(l[1].id);
  });

  it('stable toute la journée : mêmes propositions à 7 h, midi et 20 h', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5))];
    const morning = plan(l, outs, [], null, '07:00').suggestions;
    expect(plan(l, outs, [], null, '12:30').suggestions).toEqual(morning);
    expect(plan(l, outs, [], null, '20:00').suggestions).toEqual(morning);
    // et déterministe d'un appel à l'autre
    expect(plan(l, outs, [], null, '07:00').suggestions).toEqual(morning);
    // la sortie « suggestOutings » renvoie les mêmes propositions que le plan
    expect(suggestOutings(l, outs, [], null, at(TODAY, '07:00'), opts)).toEqual(morning);
  });

  it('« Autre idée » avance dans la liste du jour, sans jamais sortir des règles, puis revient', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5)), ...acquire(l[2], day(4), day(3))];
    const seen = new Set<string>();
    const first = plan(l, outs, [], null, '09:00', { ...opts, ideas: { gentle: 0 } }).suggestions.find((s) => s.kind === 'gentle')!;
    seen.add(first.itemId!);
    for (let k = 1; k < 6; k++) {
      const g = plan(l, outs, [], null, '09:00', { ...opts, ideas: { gentle: k } }).suggestions.find((s) => s.kind === 'gentle')!;
      seen.add(g.itemId!);
      expect(g.difficulty!).toBeLessThanOrEqual(4); // jamais au-dessus du niveau confortable
    }
    expect(seen.size).toBeGreaterThan(1);
    expect(first.alternatives).toBeGreaterThan(0);
    // le cycle revient au point de départ
    const n = first.alternatives + 1;
    const again = plan(l, outs, [], null, '09:00', { ...opts, ideas: { gentle: n } }).suggestions.find((s) => s.kind === 'gentle')!;
    expect(again.itemId).toBe(first.itemId);
    // la maison aussi propose d'autres idées
    const homes = new Set([0, 1, 2].map((k) => plan(l, outs, [], null, '09:00', { ...opts, ideas: { home: k } }).suggestions.find((s) => s.kind === 'home')!.homeId));
    expect(homes.size).toBe(3);
  });

  it('un autre jour, un autre tirage ; une autre personne (sel), un autre tirage possible', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(20), day(19)), ...acquire(l[1], day(18), day(17)), ...acquire(l[2], day(16), day(15))];
    void outs;
    const ids = new Set<string>();
    for (let d = 0; d < 12; d++) {
      // l'historique suit les jours : la dernière sortie a toujours eu lieu la veille
      const rel = [...acquire(l[0], addDays(TODAY, d - 8), addDays(TODAY, d - 7)), ...acquire(l[1], addDays(TODAY, d - 6), addDays(TODAY, d - 5)), ...acquire(l[2], addDays(TODAY, d - 4), addDays(TODAY, d - 1))];
      const p = planOutingDay(l, rel, [], null, at(addDays(TODAY, d)), opts);
      const g = p.suggestions.find((s) => s.kind === 'gentle');
      if (g) ids.add(g.itemId!);
    }
    expect(ids.size).toBeGreaterThan(1);
  });

  it('pas deux fois de suite la même situation douce quand on a le choix', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5)), outing(l[1], { day: day(1), peak: 3 })];
    for (let d = 0; d < 6; d++) {
      const p = planOutingDay(l, outs, [], null, at(addDays(TODAY, d), '09:00'), { ...opts, salt: `s${d}` });
      const g = p.suggestions.find((s) => s.kind === 'gentle' && s.mode === 'maintain');
      if (g) expect(g.itemId).not.toBe(l[1].id);
    }
  });

  it('1 à 3 propositions dans tous les cas', () => {
    const l = ladder5();
    const outs = [...acquire(l[0], day(8), day(7)), ...acquire(l[1], day(6), day(5))];
    const cases = [plan(l, outs), plan(l, []), plan([], []), plan(l, outs, [], checkin(TODAY, 1)), plan(l, outs, [episode(TODAY, 10)]), plan(l, outs, [], null, '23:00')];
    for (const p of cases) {
      expect(p.suggestions.length).toBeGreaterThanOrEqual(1);
      expect(p.suggestions.length).toBeLessThanOrEqual(3);
      expect(p.suggestions.some((s) => s.kind === 'home')).toBe(true);
    }
  });
});

describe('validation et fusion des données', () => {
  const l = ladder5()[0];
  const o = outing(l, { day: TODAY });

  it('les gardes acceptent des lignes valides et refusent les lignes abîmées', () => {
    expect(isLadderItem(l)).toBe(true);
    expect(isLadderItem({ ...l, difficulty: 11 })).toBe(false);
    expect(isLadderItem({ ...l, place: 'lune' })).toBe(false);
    expect(isOuting(o)).toBe(true);
    expect(isOuting({ ...o, outcome: 'bof' })).toBe(false);
    expect(isOuting({ ...o, peak: 12 })).toBe(false);
    expect(isOuting({ ...o, helped: ['magie'] })).toBe(false);
    const e = episode(TODAY, 6);
    expect(isEpisode(e)).toBe(true);
    expect(isEpisode({ ...e, symptoms: ['rage'] })).toBe(false);
    const c = { id: 'c', dayKey: TODAY, ts: 1, mood: 3, text: 'bonjour', keywords: ['a'], updatedAt: 1 };
    expect(isCarnetEntry(c)).toBe(true);
    expect(isCarnetEntry({ ...c, mood: 9 })).toBe(false);
    expect(isCheckIn(checkin(TODAY, 3))).toBe(true);
    expect(isCheckIn({ dayKey: TODAY, feeling: 7, badDay: false, ts: 1 })).toBe(false);
  });

  it('la lecture défensive écarte l’illisible sans planter', () => {
    const { wellbeing: w, dropped } = sanitizeWellbeing({ ladder: [l, { nope: 1 } as never], outings: [o], episodes: 'x' as never, settings: { introSeenAt: 5, cardHidden: 'oui' } as never });
    expect(w.ladder).toHaveLength(1);
    expect(w.episodes).toEqual([]);
    expect(w.settings).toEqual({ introSeenAt: 5 });
    expect(dropped).toBe(1);
    expect(sanitizeWellbeing(null).wellbeing.ladder).toEqual([]);
  });

  it('la fusion garde tout et ne duplique rien', () => {
    const a = wellbeing({ ladder: [l], outings: [o], checkins: [checkin(TODAY, 2)], settings: { introSeenAt: 50, cardHidden: true } });
    const b = wellbeing({ ladder: [l, ladder5()[1]], outings: [o, outing(l, { day: day(1) })], checkins: [{ ...checkin(TODAY, 4), ts: at(TODAY, '09:00') }], settings: { introSeenAt: 20 } });
    const m = mergeWellbeing(a, b);
    expect(m.ladder).toHaveLength(2);
    expect(m.outings).toHaveLength(2);
    expect(m.checkins).toHaveLength(1);
    expect(m.checkins[0].feeling).toBe(4); // le plus récent
    expect(m.settings.introSeenAt).toBe(20);
    expect(m.settings.cardHidden).toBe(true);
  });
});
