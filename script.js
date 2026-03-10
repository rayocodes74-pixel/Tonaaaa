const PLACEHOLDER_BADGE = 'https://placehold.co/70x70/0e1f31/ffffff?text=%E2%9A%BD';

const createEmptyLeagueData = () => ({
  teams: [],
  fixtures: [],
  table: {},
  uploads: [],
  tournamentStyle: 'premier-league',
  tournamentRules: '',
  customGroups: {
    groupCount: 3,
    groups: {}
  },
  knockout: {
    quarterFinalists: [],
    semiFinalists: [],
    finalists: [],
    champion: null,
    eliminated: [],
    autoQualified: [],
    requiredSlots: 0,
    qualifierStage: 'Knockout Qualifier'
  }
});

const state = {
  leagues: {},
  currentLeagueId: null
};

const signupForm = document.getElementById('signup-form');
const loginForm = document.getElementById('login-form');
const authStatus = document.getElementById('auth-status');
const adminAuth = document.getElementById('admin-auth');
const dashboard = document.getElementById('dashboard');
const leagueStatus = document.getElementById('league-status');
const logoutBtn = document.getElementById('logout-btn');
const tournamentRulesInput = document.getElementById('tournament-rules');
const rulesStatus = document.getElementById('rules-status');

const leagueForm = document.getElementById('league-form');
const leagueNameInput = document.getElementById('league-name');
const leagueSelector = document.getElementById('league-selector');
const deleteLeagueBtn = document.getElementById('delete-league');

const teamForm = document.getElementById('team-form');
const teamPhoto = document.getElementById('team-photo');
const teamPreview = document.getElementById('team-preview');
const teamList = document.getElementById('team-list');

const fixturesList = document.getElementById('fixtures-list');
const standingsBody = document.querySelector('#standings-table tbody');
const overallStandingsWrap = document.getElementById('overall-standings-wrap');
const uclStandingsBoard = document.getElementById('ucl-standings-board');
const knockoutBracket = document.getElementById('knockout-bracket');
const fixtureStyleNote = document.getElementById('fixture-style-note');
const knockoutStatus = document.getElementById('knockout-status');
const customGroupsBuilder = document.getElementById('custom-groups-builder');
const groupCountInput = document.getElementById('group-count-input');
const customGroupsInputs = document.getElementById('custom-groups-inputs');
const saveCustomGroupsBtn = document.getElementById('save-custom-groups');
const clearCustomGroupsBtn = document.getElementById('clear-custom-groups');
const loadCurrentGroupsBtn = document.getElementById('load-current-groups');
const groupsStatus = document.getElementById('groups-status');

const tournamentStyleSelect = document.getElementById('tournament-style');
const generateFixturesBtn = document.getElementById('generate-fixtures');
const resetTournamentBtn = document.getElementById('reset-tournament');

const manualFixtureForm = document.getElementById('manual-fixture-form');
const manualHomeTeam = document.getElementById('manual-home-team');
const manualAwayTeam = document.getElementById('manual-away-team');
const manualStage = document.getElementById('manual-stage');

const uploadForm = document.getElementById('result-upload-form');
const resultScreenshot = document.getElementById('result-screenshot');
const ocrStatus = document.getElementById('ocr-status');
const resultGallery = document.getElementById('result-gallery');

const manualResultForm = document.getElementById('manual-result-form');
const homeTeam = document.getElementById('home-team');
const awayTeam = document.getElementById('away-team');

const emptyStats = () => ({ P: 0, W: 0, D: 0, L: 0, GF: 0, GA: 0, GD: 0, Pts: 0 });
const cleanName = (name) => name.replace(/[^a-z0-9\s]/gi, '').trim().toLowerCase();
const leagueData = () => state.leagues[state.currentLeagueId];
const emptyCustomGroups = () => ({ groupCount: 3, groups: {} });
const ACCOUNT_STORE_KEY = 'eliteX1Accounts';
const LEGACY_STATE_KEY = 'eliteX1State';
const SESSION_USER_KEY = 'eliteX1SessionUser';
let currentUsername = null;
const ALPHABET_LABELS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const clampGroupCount = (value) => {
  const number = Number(value);
  if (!Number.isInteger(number)) return 1;
  return Math.max(1, Math.min(ALPHABET_LABELS.length, number));
};

const getGroupLetters = (count) => ALPHABET_LABELS.slice(0, clampGroupCount(count));

const saveAccounts = (accounts) => localStorage.setItem(ACCOUNT_STORE_KEY, JSON.stringify(accounts));

const loadAccounts = () => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNT_STORE_KEY) || '{}');
  } catch {
    return {};
  }
};

const createAccountData = () => ({ leagues: {}, currentLeagueId: null });

const normalizeLeagueCustomGroups = (league) => {
  if (typeof league.tournamentRules !== 'string') league.tournamentRules = '';
  if (!league.customGroups) {
    league.customGroups = emptyCustomGroups();
    return;
  }

  if (!('groupCount' in league.customGroups) || !('groups' in league.customGroups)) {
    const oldGroups = league.customGroups;
    const labels = Object.keys(oldGroups).filter((label) => ALPHABET_LABELS.includes(label)).sort();
    const groups = {};
    labels.forEach((label) => {
      groups[label] = Array.isArray(oldGroups[label]) ? oldGroups[label] : [];
    });
    league.customGroups = {
      groupCount: clampGroupCount(labels.length || 3),
      groups
    };
  }

  league.customGroups.groupCount = clampGroupCount(league.customGroups.groupCount || 3);
  if (!league.customGroups.groups || typeof league.customGroups.groups !== 'object') league.customGroups.groups = {};
};

const applyState = (data) => {
  state.leagues = data?.leagues || {};
  Object.values(state.leagues).forEach((league) => normalizeLeagueCustomGroups(league));
  state.currentLeagueId = data?.currentLeagueId || null;
  ensureDefaultLeague();
};

const saveState = () => {
  if (!currentUsername) return;
  const accounts = loadAccounts();
  if (!accounts[currentUsername]) return;
  accounts[currentUsername].data = { leagues: state.leagues, currentLeagueId: state.currentLeagueId };
  saveAccounts(accounts);
};

const setAuthenticatedUI = (isAuthenticated) => {
  if (isAuthenticated) {
    document.body.classList.remove('auth-only');
    adminAuth.classList.add('hidden');
    dashboard.classList.remove('hidden');
    logoutBtn.classList.remove('hidden');
    return;
  }

  document.body.classList.add('auth-only');
  adminAuth.classList.remove('hidden');
  dashboard.classList.add('hidden');
  logoutBtn.classList.add('hidden');
};

const logoutCurrentUser = (message = 'Logged out successfully.') => {
  currentUsername = null;
  localStorage.removeItem(SESSION_USER_KEY);
  setAuthenticatedUI(false);
  authStatus.textContent = message;
  authStatus.style.color = 'var(--text)';
};

const ensureDefaultLeague = () => {
  if (!state.currentLeagueId || !state.leagues[state.currentLeagueId]) {
    const id = `league-${Date.now()}`;
    state.leagues[id] = { name: 'Default League', ...createEmptyLeagueData() };
    normalizeLeagueCustomGroups(state.leagues[id]);
    state.currentLeagueId = id;
  }
};

const loadStateForCurrentUser = () => {
  const accounts = loadAccounts();
  const account = accounts[currentUsername];

  if (!account?.data) {
    const legacy = localStorage.getItem(LEGACY_STATE_KEY);
    if (legacy) {
      try {
        const parsed = JSON.parse(legacy);
        if (parsed.leagues) {
          applyState(parsed);
        } else {
          const id = `league-${Date.now()}`;
          applyState({
            leagues: {
              [id]: {
                name: 'Migrated League',
                ...createEmptyLeagueData(),
                teams: parsed.teams || [],
                fixtures: parsed.fixtures || [],
                table: parsed.table || {},
                uploads: parsed.uploads || [],
                tournamentStyle: parsed.tournamentStyle || 'premier-league',
                tournamentRules: parsed.tournamentRules || '',
                knockout: parsed.knockout || createEmptyLeagueData().knockout
              }
            },
            currentLeagueId: id
          });
        }
      } catch {
        applyState(createAccountData());
      }
    } else {
      applyState(createAccountData());
    }
    saveState();
    return;
  }

  applyState(account.data);
};

const getSortedRowsFromTable = (tableObject) =>
  Object.entries(tableObject)
    .map(([name, stats]) => ({ name, ...stats }))
    .sort((a, b) => b.Pts - a.Pts || b.GD - a.GD || b.GF - a.GF || a.name.localeCompare(b.name));

const applyResultToTable = (table, home, away, homeGoals, awayGoals) => {
  if (!table[home]) table[home] = emptyStats();
  if (!table[away]) table[away] = emptyStats();

  const h = table[home];
  const a = table[away];

  h.P += 1;
  a.P += 1;
  h.GF += homeGoals;
  h.GA += awayGoals;
  a.GF += awayGoals;
  a.GA += homeGoals;

  if (homeGoals > awayGoals) {
    h.W += 1;
    a.L += 1;
    h.Pts += 3;
  } else if (awayGoals > homeGoals) {
    a.W += 1;
    h.L += 1;
    a.Pts += 3;
  } else {
    h.D += 1;
    a.D += 1;
    h.Pts += 1;
    a.Pts += 1;
  }

  h.GD = h.GF - h.GA;
  a.GD = a.GF - a.GA;
};

const buildGroupTables = () => {
  const league = leagueData();
  const groups = {};

  league.fixtures
    .filter((fixture) => fixture.stage?.startsWith('Group '))
    .forEach((fixture) => {
      const key = fixture.group || fixture.stage.replace('Group ', '');
      if (!groups[key]) groups[key] = { teams: new Set(), fixtures: [] };
      groups[key].teams.add(fixture.home);
      groups[key].teams.add(fixture.away);
      groups[key].fixtures.push(fixture);
    });

  const tableByGroup = {};
  Object.entries(groups).forEach(([groupKey, data]) => {
    const base = {};
    [...data.teams].forEach((team) => {
      base[team] = emptyStats();
    });

    data.fixtures
      .filter((fixture) => typeof fixture.homeGoals === 'number' && typeof fixture.awayGoals === 'number')
      .forEach((fixture) => applyResultToTable(base, fixture.home, fixture.away, fixture.homeGoals, fixture.awayGoals));

    tableByGroup[groupKey] = base;
  });

  return tableByGroup;
};

const renderLeagueSelector = () => {
  leagueSelector.innerHTML = Object.entries(state.leagues)
    .map(([id, lg]) => `<option value="${id}" ${id === state.currentLeagueId ? 'selected' : ''}>${lg.name}</option>`)
    .join('');
};

const refreshTeamSelects = () => {
  const teams = leagueData().teams;
  const options = teams.map((team) => `<option>${team.name}</option>`).join('');
  homeTeam.innerHTML = `<option value="">Home</option>${options}`;
  awayTeam.innerHTML = `<option value="">Away</option>${options}`;
  manualHomeTeam.innerHTML = `<option value="">Home</option>${options}`;
  manualAwayTeam.innerHTML = `<option value="">Away</option>${options}`;
};

const renderTeams = () => {
  const league = leagueData();
  teamList.innerHTML = league.teams
    .map(
      (team) => `<article class="team-card" data-team="${team.name}">
        <label class="team-inline-photo" title="Tap to change image">
          <img src="${team.photo || PLACEHOLDER_BADGE}" alt="${team.name}" />
          <input class="team-image-input" type="file" accept="image/*" data-team="${team.name}" />
        </label>
        <div class="team-main">
          <strong>${team.name}</strong>
          <div class="team-actions">
            <button type="button" class="mini-btn danger" data-delete-team="${team.name}">🗑 Delete Team</button>
          </div>
        </div>
      </article>`
    )
    .join('');

  refreshTeamSelects();
};

const createTwoLegRound = (pairs, stage) =>
  pairs.flatMap(([home, away], index) => [
    { home, away, stage, tieId: `${stage}-${index + 1}`, leg: '1st Leg' },
    { home: away, away: home, stage, tieId: `${stage}-${index + 1}`, leg: '2nd Leg' }
  ]);

const renderKnockoutBracket = () => {
  const league = leagueData();
  if (league.tournamentStyle !== 'champions-league') {
    knockoutBracket.style.display = 'none';
    knockoutBracket.innerHTML = '';
    return;
  }

  const renderForStage = (stage) => {
    const ties = {};
    league.fixtures.filter((f) => f.stage === stage).forEach((fixture) => {
      const key = fixture.tieId || `${stage}-single`;
      if (!ties[key]) ties[key] = [];
      ties[key].push(fixture);
    });

    return Object.values(ties).map((matches) => {
      const m1 = matches[0];
      const m2 = matches[1];
      const teamA = m1?.home || 'TBD';
      const teamB = m1?.away || 'TBD';
      let left = '—';
      let right = '—';
      let winner = null;

      if (
        m1 && m2
        && typeof m1.homeGoals === 'number' && typeof m1.awayGoals === 'number'
        && typeof m2.homeGoals === 'number' && typeof m2.awayGoals === 'number'
      ) {
        left = m1.homeGoals + m2.awayGoals;
        right = m1.awayGoals + m2.homeGoals;
        winner = left > right ? teamA : teamB;
      }

      return `<div class="bracket-match">
        <div class="bracket-team ${winner === teamA ? 'bracket-winner' : ''}"><span>${teamA}</span><b>${left}</b></div>
        <div class="bracket-team ${winner === teamB ? 'bracket-winner' : ''}"><span>${teamB}</span><b>${right}</b></div>
      </div>`;
    }).join('') || '<p class="hint">TBD</p>';
  };

  knockoutBracket.style.display = 'block';
  knockoutBracket.innerHTML = `<div class="knockout-shell">
    <h4 class="knockout-title">ROAD TO THE FINAL</h4>
    <div class="bracket-grid">
      <div class="bracket-col"><h5>Quarterfinals</h5>${renderForStage('Quarterfinal')}</div>
      <div class="bracket-col"><h5>Semifinals</h5>${renderForStage('Semifinal')}</div>
      <div class="bracket-col"><h5>Final</h5>${renderForStage('Final')}</div>
      <div class="bracket-col"><h5>Champion</h5><div class="bracket-match"><div class="bracket-team bracket-winner"><span>${league.knockout.champion || 'TBD'}</span><b>🏆</b></div></div></div>
    </div>
  </div>`;
};

const renderChampionsLeagueBoard = () => {
  const league = leagueData();
  if (league.tournamentStyle !== 'champions-league') {
    uclStandingsBoard.style.display = 'none';
    overallStandingsWrap.style.display = 'block';
    uclStandingsBoard.innerHTML = '';
    return;
  }

  const groupTables = buildGroupTables();
  const groupKeys = Object.keys(groupTables).sort();
  overallStandingsWrap.style.display = 'none';
  uclStandingsBoard.style.display = 'block';

  if (!groupKeys.length) {
    uclStandingsBoard.innerHTML = '<p class="hint">Generate Champions League fixtures to see group tables.</p>';
    return;
  }

  uclStandingsBoard.innerHTML = `<div class="ucl-board-shell">
    <div class="ucl-board-header"><p>UEFA CHAMPIONS LEAGUE</p><h4>GROUP STAGE TABLES</h4></div>
    <div class="ucl-groups-grid">
      ${groupKeys
        .map((groupKey) => {
          const rows = getSortedRowsFromTable(groupTables[groupKey]);
          const body = rows
            .map((row, index) => `<tr><td>${index + 1}</td><td>${row.name}</td><td>${row.P}</td><td>${row.W}</td><td>${row.D}</td><td>${row.L}</td><td>${row.GD}</td><td>${row.Pts}</td></tr>`)
            .join('');
          return `<article class="ucl-group-card"><h4>Group ${groupKey}</h4><div class="table-wrap"><table><thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>D</th><th>L</th><th>GD</th><th>Pts</th></tr></thead><tbody>${body}</tbody></table></div></article>`;
        })
        .join('')}
    </div>
  </div>`;
};

const renderStandings = () => {
  const league = leagueData();
  overallStandingsWrap.classList.toggle('epl-standings', league.tournamentStyle === 'premier-league');

  const rows = getSortedRowsFromTable(league.table)
    .map(
      (row, index) => `<tr>
        <td>${index + 1}</td><td>${row.name}</td><td>${row.P}</td><td>${row.W}</td><td>${row.D}</td><td>${row.L}</td><td>${row.GF}</td><td>${row.GA}</td><td>${row.GD}</td><td>${row.Pts}</td>
      </tr>`
    )
    .join('');

  standingsBody.innerHTML = rows;
  renderChampionsLeagueBoard();
  saveState();
};

const stageTitleOrder = ['Matchday', 'Knockout Qualifier', 'Quarterfinal', 'Semifinal', 'Final'];

const renderFixtures = () => {
  const league = leagueData();
  const isChampionsLeague = league.tournamentStyle === 'champions-league';

  customGroupsBuilder.style.display = isChampionsLeague ? 'block' : 'none';
  if (isChampionsLeague) renderCustomGroupInputs();

  fixtureStyleNote.textContent =
    isChampionsLeague
      ? 'Champions League: choose 1-26 alphabet-named groups and generate fixtures for each group.'
      : 'English Premier League: double round-robin fixtures are generated automatically.';

  knockoutStatus.textContent =
    isChampionsLeague
      ? `Qualified: ${league.knockout.quarterFinalists.join(', ') || 'TBD'} | Eliminated: ${league.knockout.eliminated.join(', ') || 'TBD'}`
      : '';

  if (!league.fixtures.length) {
    fixturesList.innerHTML = '<p class="hint">No fixtures generated yet.</p>';
    renderKnockoutBracket();
    return;
  }

  const grouped = {};
  league.fixtures.forEach((fixture, fixtureIndex) => {
    const key = fixture.stage || 'League';
    if (!grouped[key]) grouped[key] = [];
    grouped[key].push({ fixture, fixtureIndex });
  });

  const orderedStages = Object.keys(grouped).sort((a, b) => {
    const matchday = (value) => value.match(/^Matchday\s+(\d+)/i);
    const aMd = matchday(a);
    const bMd = matchday(b);
    if (aMd && bMd) return Number(aMd[1]) - Number(bMd[1]);

    const ai = stageTitleOrder.indexOf(a);
    const bi = stageTitleOrder.indexOf(b);
    if (ai === -1 && bi === -1) return a.localeCompare(b);
    if (ai === -1) return 1;
    if (bi === -1) return -1;
    return ai - bi;
  });

  fixturesList.innerHTML = orderedStages
    .map((stage) => {
      const body = grouped[stage]
        .map(({ fixture, fixtureIndex }, index) => {
          const leg = fixture.leg ? ` | ${fixture.leg}` : '';
          const score = typeof fixture.homeGoals === 'number' ? `(<b>${fixture.homeGoals}-${fixture.awayGoals}</b>)` : '';
          const editResultBtn = typeof fixture.homeGoals === 'number'
            ? `<button type="button" class="mini-btn fixture-edit-btn" data-edit-result="${fixtureIndex}">⚽ Edit Result</button>`
            : '';
          return `<div class="fixture-item"><div class="fixture-content"><strong>${stage} Match ${index + 1}${leg}:</strong> ${fixture.home} vs ${fixture.away} ${score}</div>
            <div class="fixture-actions">${editResultBtn}<button type="button" class="mini-btn fixture-edit-btn" data-edit-fixture="${fixtureIndex}">✏️ Edit</button></div>
          </div>`;
        })
        .join('');
      return `<h4 class="fixture-stage">${stage}</h4>${body}`;
    })
    .join('');

  renderKnockoutBracket();
};

const renderUploads = () => {
  resultGallery.innerHTML = leagueData().uploads.map((src) => `<img src="${src}" alt="Uploaded result screenshot"/>`).join('');
};

const randomizeOrder = (items) => {
  const array = [...items];
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const generateRoundRobin = (teams, includeReverseLeg = false, stage = 'League') => {
  const pool = [...teams];
  const fixtures = [];
  if (pool.length % 2 !== 0) pool.push('BYE');

  const rounds = pool.length - 1;
  const half = pool.length / 2;

  for (let round = 0; round < rounds; round += 1) {
    for (let i = 0; i < half; i += 1) {
      const home = pool[i];
      const away = pool[pool.length - 1 - i];
      if (home !== 'BYE' && away !== 'BYE') fixtures.push({ home, away, stage });
    }
    pool.splice(1, 0, pool.pop());
  }

  if (includeReverseLeg) fixtures.push(...fixtures.map((f) => ({ home: f.away, away: f.home, stage })));
  return fixtures;
};

const generatePremierLeagueFixtures = (teamNames) => {
  if (teamNames.length < 2) {
    window.alert('Premier League mode requires at least 2 teams.');
    return [];
  }
  return generateRoundRobin(teamNames, true).map((f, i) => ({ ...f, stage: `Matchday ${Math.floor(i / Math.max(1, teamNames.length / 2)) + 1}` }));
};

const splitIntoAlphabetGroups = (teams, groupCount) => {
  const labels = getGroupLetters(groupCount);
  const groups = labels.map(() => []);
  const shuffled = randomizeOrder(teams);

  shuffled.forEach((team, index) => {
    groups[index % groups.length].push(team);
  });

  return labels.map((label, index) => ({ label, teams: groups[index] }));
};

const parseCustomGroupInput = (inputValue) =>
  inputValue
    .split(',')
    .map((name) => name.trim())
    .filter(Boolean);

const renderCustomGroupInputs = () => {
  const league = leagueData();
  normalizeLeagueCustomGroups(league);

  const labels = getGroupLetters(league.customGroups.groupCount);
  groupCountInput.value = labels.length;

  customGroupsInputs.innerHTML = labels
    .map((label) => `<input class="custom-group-input" data-group="${label}" type="text" placeholder="Group ${label}: Team1, Team2" value="${(league.customGroups.groups[label] || []).join(', ')}" />`)
    .join('');
};

const getValidatedCustomGroups = (teamNames, customGroups) => {
  if (!customGroups?.groups) return null;

  const labels = getGroupLetters(customGroups.groupCount);
  if (!labels.length || labels.length > ALPHABET_LABELS.length) return null;
  if (labels.length > teamNames.length) return null;

  const normalizedGroups = labels.map((label) => ({
    label,
    teams: (customGroups.groups[label] || []).map((name) => name.trim()).filter(Boolean)
  }));

  if (normalizedGroups.some((group) => !group.teams.length)) return null;

  const allGroupTeams = normalizedGroups.flatMap((group) => group.teams);
  const unique = new Set(allGroupTeams);
  const available = new Set(teamNames);

  if (allGroupTeams.length !== teamNames.length) return null;
  if (unique.size !== allGroupTeams.length) return null;
  if (teamNames.some((name) => !unique.has(name))) return null;
  if (allGroupTeams.some((name) => !available.has(name))) return null;

  return normalizedGroups;
};

const generateChampionsLeagueFixtures = (teamNames) => {
  if (teamNames.length < 2) {
    window.alert('Champions League mode requires at least 2 teams.');
    return [];
  }

  const desiredCount = clampGroupCount(leagueData().customGroups?.groupCount || 3);
  if (desiredCount > teamNames.length) {
    window.alert('Number of groups cannot exceed number of teams.');
    return [];
  }

  const customGroups = getValidatedCustomGroups(teamNames, leagueData().customGroups);
  const groups = customGroups || splitIntoAlphabetGroups(teamNames, desiredCount);
  const fixtures = [];

  groups.forEach(({ teams, label }) => {
    fixtures.push(
      ...generateRoundRobin(teams, false, `Group ${label}`).map((fixture, idx) => ({
        ...fixture,
        group: label,
        leg: `Round ${Math.floor(idx / Math.max(1, teams.length / 2)) + 1}`
      }))
    );
  });

  return fixtures;
};

const getAggregateWinners = (stageName) => {
  const fixtures = leagueData().fixtures.filter((f) => f.stage === stageName);
  const tieIds = [...new Set(fixtures.map((f) => f.tieId))].filter(Boolean);

  return tieIds
    .map((tieId) => {
      const [m1, m2] = fixtures.filter((fixture) => fixture.tieId === tieId);
      if (!m1 || !m2) return null;
      if ([m1, m2].some((m) => typeof m.homeGoals !== 'number' || typeof m.awayGoals !== 'number')) return null;
      const a = m1.homeGoals + m2.awayGoals;
      const b = m1.awayGoals + m2.homeGoals;
      return a > b ? m1.home : m1.away;
    })
    .filter(Boolean);
};

const isStageComplete = (stageName) => {
  const fixtures = leagueData().fixtures.filter((f) => f.stage === stageName);
  return !!fixtures.length && fixtures.every((f) => typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number');
};

const maybeAdvanceChampionsLeague = () => {
  const league = leagueData();
  if (league.tournamentStyle !== 'champions-league') return;

  const groupTables = buildGroupTables();
  const groups = Object.keys(groupTables).sort();
  const qualifierStage = league.knockout.qualifierStage || 'Knockout Qualifier';

  const buildKnockoutFromQualified = (qualified) => {
    const seeded = randomizeOrder([...qualified]);
    if (qualified.length === 8) {
      const pairs = [[seeded[0], seeded[7]], [seeded[1], seeded[6]], [seeded[2], seeded[5]], [seeded[3], seeded[4]]];
      league.knockout.quarterFinalists = qualified;
      league.fixtures.push(...createTwoLegRound(pairs, 'Quarterfinal'));
    } else if (qualified.length === 4) {
      league.knockout.semiFinalists = qualified;
      league.fixtures.push(...createTwoLegRound([[seeded[0], seeded[3]], [seeded[1], seeded[2]]], 'Semifinal'));
    } else if (qualified.length === 2) {
      league.knockout.finalists = qualified;
      league.fixtures.push({ home: seeded[0], away: seeded[1], stage: 'Final', tieId: 'Final-1' });
    }
  };

  if (groups.length >= 1 && !league.fixtures.some((f) => ['Quarterfinal', 'Semifinal', 'Final', qualifierStage].includes(f.stage))) {
    const groupComplete = groups.every((group) => {
      const fixtures = league.fixtures.filter((f) => f.group === group);
      return fixtures.length > 0 && fixtures.every((f) => typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number');
    });

    if (groupComplete) {
      const rankedRows = groups.flatMap((group) =>
        getSortedRowsFromTable(groupTables[group]).map((row, index) => ({ ...row, group, rank: index + 1 }))
      );

      const ordered = rankedRows
        .filter((row) => row.name)
        .sort(
          (a, b) =>
            a.rank - b.rank
            || b.Pts - a.Pts
            || b.GD - a.GD
            || b.GF - a.GF
            || a.name.localeCompare(b.name)
        );

      const maxKnockout = ordered.length >= 8 ? 8 : ordered.length >= 4 ? 4 : ordered.length >= 2 ? 2 : 0;
      if (!maxKnockout) return;

      const autoQualifiedRanked = ordered.filter((row) => row.rank <= 2).map((row) => row.name);
      const autoQualified = [...new Set(autoQualifiedRanked)].slice(0, maxKnockout);
      const gap = Math.max(0, maxKnockout - autoQualified.length);
      const thirdPlaced = ordered.filter((row) => row.rank === 3).map((row) => row.name);

      league.knockout.requiredSlots = maxKnockout;
      league.knockout.autoQualified = autoQualified;

      if (gap > 0 && thirdPlaced.length > 1) {
        league.fixtures.push(...generateRoundRobin(thirdPlaced, false, qualifierStage));
      } else {
        const fallbackPool = ordered.map((r) => r.name).filter((name) => !autoQualified.includes(name));
        const fillers = fallbackPool.slice(0, gap);
        const finalQualified = [...autoQualified, ...fillers].slice(0, maxKnockout);
        league.knockout.eliminated = ordered.map((r) => r.name).filter((name) => !finalQualified.includes(name));
        buildKnockoutFromQualified(finalQualified);
      }
    }
  }

  const qualifierFixtures = league.fixtures.filter((f) => f.stage === qualifierStage);
  if (qualifierFixtures.length && !league.fixtures.some((f) => ['Quarterfinal', 'Semifinal', 'Final'].includes(f.stage))) {
    const complete = qualifierFixtures.every((f) => typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number');
    if (complete) {
      const table = {};
      qualifierFixtures.forEach((f) => applyResultToTable(table, f.home, f.away, f.homeGoals, f.awayGoals));
      const ranked = getSortedRowsFromTable(table).map((r) => r.name);
      const needed = Math.max(0, (league.knockout.requiredSlots || 0) - (league.knockout.autoQualified || []).length);
      const promoted = ranked.slice(0, needed);
      const finalQualified = [...(league.knockout.autoQualified || []), ...promoted].slice(0, league.knockout.requiredSlots || 0);

      const groupPool = groups.flatMap((g) => getSortedRowsFromTable(groupTables[g]).map((r) => r.name));
      league.knockout.eliminated = [...new Set(groupPool)].filter((name) => !finalQualified.includes(name));
      buildKnockoutFromQualified(finalQualified);
    }
  }

  if (isStageComplete('Quarterfinal') && !league.fixtures.some((f) => f.stage === 'Semifinal')) {
    const winners = getAggregateWinners('Quarterfinal');
    if (winners.length === 4) {
      league.knockout.semiFinalists = winners;
      league.fixtures.push(...createTwoLegRound([[winners[0], winners[3]], [winners[1], winners[2]]], 'Semifinal'));
    }
  }

  if (isStageComplete('Semifinal') && !league.fixtures.some((f) => f.stage === 'Final')) {
    const winners = getAggregateWinners('Semifinal');
    if (winners.length === 2) {
      league.knockout.finalists = winners;
      league.fixtures.push({ home: winners[0], away: winners[1], stage: 'Final', tieId: 'Final-1' });
    }
  }

  if (isStageComplete('Final') && !league.knockout.champion) {
    const final = league.fixtures.find((f) => f.stage === 'Final');
    if (final) league.knockout.champion = final.homeGoals > final.awayGoals ? final.home : final.away;
  }
};

const rebuildTableFromResults = () => {
  const league = leagueData();
  const base = {};
  league.teams.forEach((team) => {
    base[team.name] = emptyStats();
  });

  const sourceFixtures =
    league.tournamentStyle === 'champions-league'
      ? league.fixtures.filter((f) => f.stage?.startsWith('Group '))
      : league.fixtures;

  sourceFixtures
    .filter((f) => typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number')
    .forEach((fixture) => applyResultToTable(base, fixture.home, fixture.away, fixture.homeGoals, fixture.awayGoals));

  league.table = base;
  maybeAdvanceChampionsLeague();
  renderStandings();
};

const findFixtureForResultEntry = (home, away) => {
  const fixtures = leagueData().fixtures;
  const isScored = (f) => typeof f.homeGoals === 'number' && typeof f.awayGoals === 'number';

  const exactUnplayed = fixtures.find((f) => f.home === home && f.away === away && !isScored(f));
  if (exactUnplayed) return exactUnplayed;

  const reverseUnplayed = fixtures.find((f) => f.home === away && f.away === home && !isScored(f));
  if (reverseUnplayed) return reverseUnplayed;

  const exactAny = fixtures.find((f) => f.home === home && f.away === away);
  if (exactAny) return exactAny;

  return fixtures.find((f) => f.home === away && f.away === home) || null;
};

const updateFixtureWithResult = (home, away, homeGoals, awayGoals) => {
  const fixture = findFixtureForResultEntry(home, away);
  if (!fixture) return false;

  if (fixture.home === home) {
    fixture.homeGoals = homeGoals;
    fixture.awayGoals = awayGoals;
  } else {
    fixture.homeGoals = awayGoals;
    fixture.awayGoals = homeGoals;
  }
  return true;
};

const parseResultsText = (text) => {
  const lines = text.replace(/\r/g, '\n').split('\n').map((line) => line.trim()).filter(Boolean);
  const teams = leagueData().teams;
  const results = [];

  lines.forEach((line) => {
    const match = line.match(/^(.+?)\s+(\d+)\s*[-:]\s*(\d+)\s+(.+)$/i);
    if (!match) return;

    const [, rawHome, homeGoals, awayGoals, rawAway] = match;
    const homeName = teams.find((team) => cleanName(team.name) === cleanName(rawHome))?.name;
    const awayName = teams.find((team) => cleanName(team.name) === cleanName(rawAway))?.name;

    if (homeName && awayName && homeName !== awayName) {
      results.push({ home: homeName, away: awayName, homeGoals: Number(homeGoals), awayGoals: Number(awayGoals) });
    }
  });

  return results;
};

const handleResultObjects = (resultObjects) => {
  if (!resultObjects.length) {
    ocrStatus.textContent = 'No valid result lines were detected. Use manual entry for this match.';
    ocrStatus.style.color = 'var(--danger)';
    return;
  }

  let updated = 0;
  resultObjects.forEach((result) => {
    if (updateFixtureWithResult(result.home, result.away, result.homeGoals, result.awayGoals)) updated += 1;
  });

  rebuildTableFromResults();
  renderFixtures();
  ocrStatus.textContent = `Processed ${updated} result line(s) and standings updated.`;
  ocrStatus.style.color = 'var(--accent)';
  saveState();
};

const switchLeague = (leagueId) => {
  if (!state.leagues[leagueId]) return;
  state.currentLeagueId = leagueId;
  const league = leagueData();
  normalizeLeagueCustomGroups(league);
  groupsStatus.textContent = '';
  renderCustomGroupInputs();
  tournamentStyleSelect.value = leagueData().tournamentStyle;
  tournamentRulesInput.value = league.tournamentRules || '';
  rulesStatus.textContent = '';
  renderLeagueSelector();
  renderTeams();
  renderFixtures();
  renderUploads();
  rebuildTableFromResults();
  saveState();
};

const isValidTeamName = (name) => leagueData().teams.some((team) => team.name === name);

const editFixtureByIndex = (fixtureIndex) => {
  const league = leagueData();
  const fixture = league.fixtures[fixtureIndex];
  if (!fixture) return;

  const home = window.prompt('Edit home team name:', fixture.home);
  if (home === null) return;
  const away = window.prompt('Edit away team name:', fixture.away);
  if (away === null) return;
  const stage = window.prompt('Edit stage name:', fixture.stage || 'League');
  if (stage === null) return;

  const cleanHome = home.trim();
  const cleanAway = away.trim();
  const cleanStage = stage.trim() || 'League';

  if (!cleanHome || !cleanAway || cleanHome === cleanAway) {
    window.alert('Home and away teams must be different and non-empty.');
    return;
  }

  if (!isValidTeamName(cleanHome) || !isValidTeamName(cleanAway)) {
    window.alert('Both teams must exist in your team list.');
    return;
  }

  fixture.home = cleanHome;
  fixture.away = cleanAway;
  fixture.stage = cleanStage;

  if (window.confirm('Clear existing score/result for this fixture?')) {
    delete fixture.homeGoals;
    delete fixture.awayGoals;
  }

  rebuildTableFromResults();
  renderFixtures();
  saveState();
};

const editFixtureResultByIndex = (fixtureIndex) => {
  const fixture = leagueData().fixtures[fixtureIndex];
  if (!fixture) return;

  const currentHome = typeof fixture.homeGoals === 'number' ? String(fixture.homeGoals) : '0';
  const currentAway = typeof fixture.awayGoals === 'number' ? String(fixture.awayGoals) : '0';

  const homeGoalsRaw = window.prompt(`Edit ${fixture.home} goals:`, currentHome);
  if (homeGoalsRaw === null) return;
  const awayGoalsRaw = window.prompt(`Edit ${fixture.away} goals:`, currentAway);
  if (awayGoalsRaw === null) return;

  const homeGoals = Number(homeGoalsRaw);
  const awayGoals = Number(awayGoalsRaw);
  if (Number.isNaN(homeGoals) || Number.isNaN(awayGoals) || homeGoals < 0 || awayGoals < 0) {
    window.alert('Goals must be valid non-negative numbers.');
    return;
  }

  fixture.homeGoals = homeGoals;
  fixture.awayGoals = awayGoals;
  rebuildTableFromResults();
  renderFixtures();
  saveState();
};

fixturesList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const resultButton = target.closest('[data-edit-result]');
  if (resultButton) {
    const resultIndex = Number(resultButton.getAttribute('data-edit-result'));
    if (Number.isNaN(resultIndex)) return;
    editFixtureResultByIndex(resultIndex);
    return;
  }

  const editButton = target.closest('[data-edit-fixture]');
  if (!editButton) return;
  const fixtureIndex = Number(editButton.getAttribute('data-edit-fixture'));
  if (Number.isNaN(fixtureIndex)) return;
  editFixtureByIndex(fixtureIndex);
});

signupForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const username = document.getElementById('signup-username').value.trim();
  const password = document.getElementById('signup-password').value;
  if (!username || !password) return;

  const accounts = loadAccounts();
  if (accounts[username]) {
    authStatus.textContent = 'Username already exists. Please choose another.';
    authStatus.style.color = 'var(--danger)';
    return;
  }

  accounts[username] = { password, data: createAccountData() };
  saveAccounts(accounts);
  currentUsername = username;
  localStorage.setItem(SESSION_USER_KEY, username);
  loadStateForCurrentUser();
  authStatus.textContent = `Account created. Logged in as ${username}.`;
  authStatus.style.color = 'var(--accent)';
  setAuthenticatedUI(true);
  signupForm.reset();
  loginForm.reset();
  renderLeagueSelector();
  switchLeague(state.currentLeagueId);
});

loginForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  if (!username || !password) return;

  const accounts = loadAccounts();

  if (!accounts[username] || accounts[username].password !== password) {
    authStatus.textContent = 'Invalid username or password.';
    authStatus.style.color = 'var(--danger)';
    return;
  }

  currentUsername = username;
  localStorage.setItem(SESSION_USER_KEY, username);
  loadStateForCurrentUser();
  authStatus.textContent = `Login successful. Welcome, ${username}!`;
  authStatus.style.color = 'var(--accent)';
  setAuthenticatedUI(true);
  renderLeagueSelector();
  switchLeague(state.currentLeagueId);
});

logoutBtn.addEventListener('click', () => {
  logoutCurrentUser();
});

tournamentRulesInput.addEventListener('input', () => {
  const league = leagueData();
  if (!league) return;
  league.tournamentRules = tournamentRulesInput.value;
  rulesStatus.textContent = 'Rules saved for this league.';
  rulesStatus.style.color = 'var(--accent)';
  saveState();
});

leagueForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const name = leagueNameInput.value.trim();
  if (!name) return;
  const id = `league-${Date.now()}`;
  state.leagues[id] = { name, ...createEmptyLeagueData() };
  leagueNameInput.value = '';
  switchLeague(id);
});

leagueSelector.addEventListener('change', () => switchLeague(leagueSelector.value));

deleteLeagueBtn.addEventListener('click', () => {
  if (Object.keys(state.leagues).length <= 1) {
    leagueStatus.textContent = 'At least one league must remain.';
    leagueStatus.style.color = 'var(--danger)';
    return;
  }
  if (!window.confirm('Delete selected league?')) return;
  delete state.leagues[state.currentLeagueId];
  switchLeague(Object.keys(state.leagues)[0]);
});

teamPhoto.addEventListener('change', () => {
  const file = teamPhoto.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    teamPreview.src = reader.result;
    teamPreview.style.display = 'block';
  };
  reader.readAsDataURL(file);
});

teamForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const league = leagueData();
  const name = document.getElementById('team-name').value.trim();
  if (!name || league.teams.some((team) => team.name.toLowerCase() === name.toLowerCase())) return;

  league.teams.push({ name, photo: teamPreview.src || '' });
  teamForm.reset();
  teamPreview.style.display = 'none';
  teamPreview.src = '';
  renderTeams();
  rebuildTableFromResults();
  saveState();
});

teamList.addEventListener('change', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.classList.contains('team-image-input')) return;
  const teamName = target.dataset.team;
  const file = target.files?.[0];
  if (!teamName || !file) return;

  const reader = new FileReader();
  reader.onload = () => {
    const team = leagueData().teams.find((entry) => entry.name === teamName);
    if (!team) return;
    team.photo = reader.result;
    renderTeams();
    saveState();
  };
  reader.readAsDataURL(file);
});

teamList.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;
  const deleteButton = target.closest('[data-delete-team]');
  if (!deleteButton) return;
  const teamName = deleteButton.getAttribute('data-delete-team');
  if (!teamName) return;

  if (window.confirm(`Delete ${teamName}? This removes related fixtures/results.`)) {
    const league = leagueData();
    league.teams = league.teams.filter((team) => team.name !== teamName);
    league.fixtures = league.fixtures.filter((fixture) => fixture.home !== teamName && fixture.away !== teamName);
    renderTeams();
    rebuildTableFromResults();
    renderFixtures();
    saveState();
  }
});

manualFixtureForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const league = leagueData();
  const home = manualHomeTeam.value;
  const away = manualAwayTeam.value;
  const stage = manualStage.value.trim() || (league.tournamentStyle === 'champions-league' ? 'Group A' : 'Matchday Manual');
  if (!home || !away || home === away) return;

  league.fixtures.push({ home, away, stage });
  manualFixtureForm.reset();
  renderFixtures();
  saveState();
});

generateFixturesBtn.addEventListener('click', () => {
  const league = leagueData();
  league.tournamentStyle = tournamentStyleSelect.value;
  league.knockout = createEmptyLeagueData().knockout;

  league.fixtures =
    league.tournamentStyle === 'champions-league'
      ? generateChampionsLeagueFixtures(league.teams.map((team) => team.name))
      : generatePremierLeagueFixtures(league.teams.map((team) => team.name));

  rebuildTableFromResults();
  renderFixtures();
  saveState();
});

saveCustomGroupsBtn.addEventListener('click', () => {
  const league = leagueData();
  const teamNames = league.teams.map((team) => team.name);
  const groupCount = clampGroupCount(groupCountInput.value || 1);
  const labels = getGroupLetters(groupCount);

  const groups = {};
  labels.forEach((label) => {
    const input = customGroupsInputs.querySelector(`[data-group="${label}"]`);
    groups[label] = parseCustomGroupInput(input?.value || '');
  });

  const customGroups = { groupCount, groups };
  const validated = getValidatedCustomGroups(teamNames, customGroups);
  if (!validated) {
    groupsStatus.textContent = 'Invalid groups. Use all existing teams exactly once across alphabet groups.';
    groupsStatus.style.color = 'var(--danger)';
    return;
  }

  league.customGroups = {
    groupCount,
    groups: Object.fromEntries(validated.map((entry) => [entry.label, [...entry.teams]]))
  };
  renderCustomGroupInputs();
  groupsStatus.textContent = 'Custom groups saved. Fixture generation will use these alphabet groups.';
  groupsStatus.style.color = 'var(--accent)';
  saveState();
});

clearCustomGroupsBtn.addEventListener('click', () => {
  const league = leagueData();
  league.customGroups = emptyCustomGroups();
  renderCustomGroupInputs();
  groupsStatus.textContent = 'Custom groups cleared. Random alphabet grouping will be used.';
  groupsStatus.style.color = 'var(--text)';
  saveState();
});

loadCurrentGroupsBtn.addEventListener('click', () => {
  const league = leagueData();
  const groupMap = {};

  league.fixtures
    .filter((fixture) => fixture.stage?.startsWith('Group '))
    .forEach((fixture) => {
      const label = fixture.group || fixture.stage.replace('Group ', '').trim();
      if (!label) return;
      if (!groupMap[label]) groupMap[label] = new Set();
      groupMap[label].add(fixture.home);
      groupMap[label].add(fixture.away);
    });

  const labels = Object.keys(groupMap).sort();
  if (!labels.length) {
    groupsStatus.textContent = 'No generated group fixtures found to load.';
    groupsStatus.style.color = 'var(--danger)';
    return;
  }

  league.customGroups.groupCount = clampGroupCount(labels.length);
  league.customGroups.groups = {};
  labels.forEach((label) => {
    league.customGroups.groups[label] = [...groupMap[label]];
  });

  renderCustomGroupInputs();
  groupsStatus.textContent = 'Loaded current fixture groups. You can now edit and save them.';
  groupsStatus.style.color = 'var(--accent)';
  saveState();
});

groupCountInput.addEventListener('change', () => {
  const league = leagueData();
  normalizeLeagueCustomGroups(league);
  league.customGroups.groupCount = clampGroupCount(groupCountInput.value || 1);
  renderCustomGroupInputs();
  saveState();
});

resetTournamentBtn.addEventListener('click', () => {
  if (!window.confirm('Reset selected league fixtures/results?')) return;
  const league = leagueData();
  league.fixtures = [];
  league.table = {};
  league.uploads = [];
  league.knockout = createEmptyLeagueData().knockout;
  rebuildTableFromResults();
  renderUploads();
  renderFixtures();
  saveState();
});

tournamentStyleSelect.addEventListener('change', () => {
  leagueData().tournamentStyle = tournamentStyleSelect.value;
  renderStandings();
  renderFixtures();
  saveState();
});

uploadForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = resultScreenshot.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    const imageData = reader.result;
    leagueData().uploads.unshift(imageData);
    renderUploads();

    if (!window.Tesseract) {
      ocrStatus.textContent = 'OCR library not available. Screenshot saved; use manual result entry.';
      ocrStatus.style.color = 'var(--danger)';
      saveState();
      return;
    }

    try {
      ocrStatus.textContent = 'Reading screenshot and extracting score lines...';
      ocrStatus.style.color = 'var(--text)';
      const result = await window.Tesseract.recognize(imageData, 'eng');
      handleResultObjects(parseResultsText(result.data.text || ''));
    } catch {
      ocrStatus.textContent = 'OCR failed. Screenshot saved; use manual entry for now.';
      ocrStatus.style.color = 'var(--danger)';
    }

    uploadForm.reset();
    saveState();
  };
  reader.readAsDataURL(file);
});

manualResultForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const home = homeTeam.value;
  const away = awayTeam.value;
  const homeGoals = Number(document.getElementById('home-goals').value);
  const awayGoals = Number(document.getElementById('away-goals').value);
  if (!home || !away || home === away || Number.isNaN(homeGoals) || Number.isNaN(awayGoals)) return;

  const matched = findFixtureForResultEntry(home, away);
  if (matched) {
    if (matched.home === home) {
      matched.homeGoals = homeGoals;
      matched.awayGoals = awayGoals;
    } else {
      matched.homeGoals = awayGoals;
      matched.awayGoals = homeGoals;
    }
  } else {
    updateFixtureWithResult(home, away, homeGoals, awayGoals);
  }
  rebuildTableFromResults();
  renderFixtures();
  manualResultForm.reset();
  saveState();
});

document.querySelectorAll('.tab-btn').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((tabButton) => tabButton.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((panel) => panel.classList.remove('active'));
    button.classList.add('active');
    document.getElementById(`${button.dataset.tab}-panel`).classList.add('active');
  });
});

const rememberedUser = localStorage.getItem(SESSION_USER_KEY);
const knownAccounts = loadAccounts();
if (rememberedUser && knownAccounts[rememberedUser]) {
  currentUsername = rememberedUser;
  loadStateForCurrentUser();
  setAuthenticatedUI(true);
  authStatus.textContent = `Welcome back, ${rememberedUser}.`;
  authStatus.style.color = 'var(--accent)';
  renderLeagueSelector();
  switchLeague(state.currentLeagueId);
} else {
  setAuthenticatedUI(false);
  authStatus.textContent = 'Sign up for a new account or login to access your tournaments.';
  authStatus.style.color = 'var(--text)';
}
