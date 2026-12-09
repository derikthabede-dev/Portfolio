/** Used by `ng serve` (local development). */
export const environment = {
  production: false,
  /** C# API base URL (no trailing slash). */
  apiUrl: 'http://localhost:5080',
  /** Public snapshot the API writes after every change. */
  snapshotUrl: 'http://localhost:5080/snapshot/portfolio.json',
  /** Secret login route: http://localhost:4200/#/<adminPath> */
  adminPath: 'owner-console'
};