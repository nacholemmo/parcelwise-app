export type Role = 'coordinator' | 'researcher';

export interface User {
  /** For a researcher, the same id that orders use in `researcherId`. */
  id: string;
  name: string;
  role: Role;
}

const COORDINATOR: User = { id: 'u-vance', name: 'M. Vance', role: 'coordinator' };

/** Simulated accounts: there is no real login. */
export const DEMO_USERS: readonly User[] = [
  COORDINATOR,
  { id: 'r-chen', name: 'S. Chen', role: 'researcher' },
];
export const DEFAULT_USER = COORDINATOR;

export function findUser(id: unknown): User | undefined {
  return DEMO_USERS.find((user) => user.id === id);
}
