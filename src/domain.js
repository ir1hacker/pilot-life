export function freshData() {
  return {
    flights: [],
    deletedFlightIds: [],
    xp: 0,
    level: 1,
    rank: 'Student Pilot',
    balance: 1000,
    transactions: [
      { id: 'welcome', label: 'Welcome credits', amount: 1000, date: new Date().toISOString() },
    ],
    completed: [],
    attempts: [],
    xpHistory: [],
    claimedBonuses: [],
    displayName: '',
    homeAirport: '',
    bio: '',
    theme: 'dark',
  };
}

function safeNonNegativeInteger(value, fallback = 0, maximum = 100_000_000) {
  if (value === undefined || value === null || value === '') return fallback;
  const number = Number(value);
  return Number.isFinite(number)
    ? Math.max(0, Math.min(maximum, Math.floor(number)))
    : fallback;
}

export function normalizeData(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Backup data must be an object.');
  }

  const base = freshData();
  const sourceTransactions = Array.isArray(value.transactions) ? value.transactions : base.transactions;
  const isLegacyXpEntry = (transaction) => {
    const label = typeof transaction?.label === 'string' ? transaction.label : '';
    return /^(Flight completed:|Self-reported simulator flight:|Training assessment \(|Assessment improvement|Mission completed:|Reversed flight reward)/.test(label);
  };
  const validTransactions = (rows) => rows
    .filter((transaction) =>
      transaction &&
      typeof transaction === 'object' &&
      typeof transaction.label === 'string' &&
      Number.isFinite(Number(transaction.amount)),
    )
    .slice(0, 2000)
    .map((transaction, index) => ({
      id: typeof transaction.id === 'string' ? transaction.id : `imported-${index}-${Date.now()}`,
      label: transaction.label.slice(0, 120),
      amount: Number(transaction.amount),
      date: typeof transaction.date === 'string' ? transaction.date : new Date().toISOString(),
    }));
  const legacyXpHistory = sourceTransactions.filter(isLegacyXpEntry);
  const providedXpHistory = Array.isArray(value.xpHistory) ? value.xpHistory : legacyXpHistory;
  return {
    ...base,
    ...value,
    flights: Array.isArray(value.flights)
      ? value.flights
          .filter((flight) =>
            flight &&
            typeof flight === 'object' &&
            typeof flight.id === 'string' &&
            flight.id.length > 0 &&
            /^[A-Za-z]{4}$/.test(flight.departure || '') &&
            /^[A-Za-z]{4}$/.test(flight.arrival || '') &&
            flight.departure.toUpperCase() !== flight.arrival.toUpperCase(),
          )
          .slice(0, 5000)
          .map((flight) => {
            const status = ['completed', 'planned', 'cancelled'].includes(flight.status)
              ? flight.status
              : 'planned';
            const duration = safeNonNegativeInteger(flight.duration, 0, 2000);
            const inferredLegacyReward = status === 'completed' ? 100 + Math.floor(duration / 30) * 10 : 0;
            return {
              ...flight,
              flight_number: typeof flight.flight_number === 'string' ? flight.flight_number.slice(0, 16) : '',
              departure: flight.departure.toUpperCase(),
              arrival: flight.arrival.toUpperCase(),
              aircraft: typeof flight.aircraft === 'string' ? flight.aircraft.slice(0, 24) : 'A320',
              date: typeof flight.date === 'string' && !Number.isNaN(Date.parse(flight.date)) ? flight.date : new Date().toISOString().slice(0, 10),
              duration,
              status,
              notes: typeof flight.notes === 'string' ? flight.notes.slice(0, 240) : '',
              rewardXP: flight.rewardXP === undefined
                ? inferredLegacyReward
                : safeNonNegativeInteger(flight.rewardXP),
            };
          })
      : [],
    deletedFlightIds: Array.isArray(value.deletedFlightIds)
      ? [...new Set(value.deletedFlightIds.filter((item) => typeof item === 'string' && item.length > 0))].slice(-5000)
      : [],
    xp: safeNonNegativeInteger(value.xp),
    balance: safeNonNegativeInteger(value.balance, 1000),
    transactions: validTransactions(sourceTransactions.filter((transaction) => !isLegacyXpEntry(transaction))),
    xpHistory: validTransactions(providedXpHistory),
    completed: Array.isArray(value.completed)
      ? [...new Set(value.completed.filter((item) => typeof item === 'string'))]
      : [],
    attempts: Array.isArray(value.attempts)
      ? value.attempts
          .filter((attempt) =>
            attempt &&
            typeof attempt === 'object' &&
            Number.isFinite(Number(attempt.score)) &&
            Number.isFinite(Number(attempt.total)) &&
            Number(attempt.total) > 0 &&
            Number(attempt.score) >= 0 &&
            Number(attempt.score) <= Number(attempt.total),
          )
          .slice(0, 1000)
          .map((attempt, index) => ({
            ...attempt,
            id: typeof attempt.id === 'string' ? attempt.id : `attempt-${index}-${Date.now()}`,
            category: typeof attempt.category === 'string' ? attempt.category.slice(0, 40) : 'All',
            score: Number(attempt.score),
            total: Number(attempt.total),
            date: typeof attempt.date === 'string' ? attempt.date : new Date().toISOString(),
          }))
      : [],
    claimedBonuses: Array.isArray(value.claimedBonuses)
      ? [...new Set(value.claimedBonuses.filter((item) => typeof item === 'string'))]
      : [],
    displayName: typeof value.displayName === 'string' ? value.displayName.slice(0, 40) : '',
    homeAirport:
      typeof value.homeAirport === 'string' ? value.homeAirport.toUpperCase().slice(0, 4) : '',
    bio: typeof value.bio === 'string' ? value.bio.slice(0, 240) : '',
    theme: value.theme === 'light' ? 'light' : 'dark',
  };
}

export function shuffled(items, random = Math.random) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}


export function prepareAssessment(questions, count = 10, random = Math.random) {
  return shuffled(questions, random)
    .slice(0, count)
    .map((question) => {
      const originalOptions = Array.isArray(question?.[2]) ? question[2] : [];
      const correctIndex = question?.[3];
      const reordered = shuffled(
        originalOptions.map((text, originalIndex) => ({ text, originalIndex })),
        random,
      );
      const newCorrectIndex = reordered.findIndex((option) => option.originalIndex === correctIndex);
      return [
        question[0],
        question[1],
        reordered.map((option) => option.text),
        newCorrectIndex,
        ...question.slice(4),
      ];
    });
}

export function scoreAssessment(questions, answers) {
  if (!Array.isArray(questions) || !answers || typeof answers !== 'object') return 0;
  return questions.reduce((score, question, index) => {
    const correctIndex = question?.[3];
    const options = question?.[2];
    const validQuestion =
      Array.isArray(options) &&
      Number.isInteger(correctIndex) &&
      correctIndex >= 0 &&
      correctIndex < options.length;
    return score + (validQuestion && answers[index] === correctIndex ? 1 : 0);
  }, 0);
}

export function improvementReward(attempts, category, score, total) {
  if (!Array.isArray(attempts) || !Number.isFinite(score) || !Number.isFinite(total) || total <= 0) {
    return 0;
  }
  const previousBest = attempts.reduce((best, attempt) => {
    if (attempt?.category !== category || !(Number(attempt.total) > 0)) return best;
    const percentage = (Number(attempt.score) / Number(attempt.total)) * 100;
    return Number.isFinite(percentage) ? Math.max(best, percentage) : best;
  }, 0);
  const currentPercentage = (score / total) * 100;
  if (!Number.isFinite(currentPercentage)) return 0;
  return Math.max(0, Math.round(currentPercentage) - Math.round(previousBest));
}

export function hasPassedCategory(attempts, category, minimumPercentage = 70) {
  if (!Array.isArray(attempts)) return false;
  return attempts.some((attempt) => {
    if (category !== 'All' && attempt?.category !== category) return false;
    const score = Number(attempt?.score);
    const total = Number(attempt?.total);
    return total > 0 && score >= 0 && score <= total && (score / total) * 100 >= minimumPercentage;
  });
}


export function mergeData(localValue, remoteValue) {
  const local = normalizeData(localValue);
  const remote = normalizeData(remoteValue);
  const mergeById = (first, second) => {
    const items = new Map();
    [...first, ...second].forEach((item, index) => {
      const id = typeof item?.id === 'string' ? item.id : `row-${index}`;
      items.set(id, item);
    });
    return [...items.values()].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  };

  const transactions = mergeById(remote.transactions, local.transactions);
  const xpHistory = mergeById(remote.xpHistory, local.xpHistory);
  const remoteTransactionIds = new Set(remote.transactions.map((item) => item.id));
  const remoteXpEventIds = new Set(remote.xpHistory.map((item) => item.id));
  // Treat the remote scalar balances as the shared baseline, then apply only
  // append-only local events the remote copy has not seen yet.
  const localWalletDelta = local.transactions
    .filter((item) => !remoteTransactionIds.has(item.id))
    .reduce((total, item) => total + Number(item.amount || 0), 0);
  const localXpDelta = local.xpHistory
    .filter((item) => !remoteXpEventIds.has(item.id))
    .reduce((total, item) => total + Number(item.amount || 0), 0);

  const deletedFlightIds = [...new Set([...(remote.deletedFlightIds || []), ...(local.deletedFlightIds || [])])].slice(-5000);
  return normalizeData({
    ...remote,
    ...local,
    deletedFlightIds,
    flights: mergeById(remote.flights, local.flights).filter((flight) => !deletedFlightIds.includes(flight.id)),
    transactions,
    xpHistory,
    attempts: mergeById(remote.attempts, local.attempts),
    completed: [...new Set([...remote.completed, ...local.completed])],
    claimedBonuses: [...new Set([...remote.claimedBonuses, ...local.claimedBonuses])],
    balance: Math.max(0, remote.balance + localWalletDelta),
    xp: Math.max(0, remote.xp + localXpDelta, local.xp),
    displayName: local.displayName || remote.displayName,
    homeAirport: local.homeAirport || remote.homeAirport,
    bio: local.bio || remote.bio,
    theme: local.theme || remote.theme,
  });
}
