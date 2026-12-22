// Les sports et les plans HIIT proposés.

export const SPORTS = ['course', 'velo', 'hiit'];
export const SPORT_NAMES = {course: 'course', velo: 'vélo', hiit: 'HIIT'};

// Chaque séance HIIT porte sa partie (W1, W2…) ; sans partie = la première.
export const HIIT_PLANS = {'90d': {nom: '90 days full workout', parties: ['W1', 'W2', 'W3']}};
export const DEFAULT_HIIT_PLAN = '90d';
export const partOf = seance => seance.partie || 'W1';
