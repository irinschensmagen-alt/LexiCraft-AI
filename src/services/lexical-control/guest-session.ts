import type {
  GuestSession,
  UsageStatisticsContract,
} from '../../domain/lexical-control/lexical-control.types';

export const LOCAL_GUEST_KEY = 'lexicraft:v4:guest';
export function createGuestSession(
  name: string,
  now = new Date(),
): GuestSession {
  const timestamp = now.toISOString();
  return {
    guestId: `guest-${crypto.randomUUID()}`,
    guestName: name.trim(),
    sessionId: `session-${crypto.randomUUID()}`,
    firstVisitAt: timestamp,
    lastVisitAt: timestamp,
    visitCount: 1,
    persistence: 'local',
  };
}
export function saveGuestSession(session: GuestSession) {
  localStorage.setItem(LOCAL_GUEST_KEY, JSON.stringify(session));
}
export const EMPTY_USAGE_STATISTICS: UsageStatisticsContract = {
  totalVisits: 0,
  uniqueVisitors: 0,
  returningVisitors: 0,
  guestLogins: 0,
  registeredLogins: 0,
  registrations: 0,
  constructorOpened: 0,
  lexicalSetCreated: 0,
  controlCreated: 0,
  controlStarted: 0,
  controlCompleted: 0,
  repeatCreators: 0,
  dataScope: 'backendRequired',
};
