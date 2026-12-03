/**
 * Security rules specification test cases for LinguaBridge AI ("Dirty Dozen" adversarial payloads).
 * Reference specification for @firebase/rules-unit-testing validation.
 */
export const DIRTY_DOZEN_CASES = [
  { name: 'Unauthenticated Profile Read', path: '/users/user_1', operation: 'get', expected: 'PERMISSION_DENIED' },
  { name: 'Unverified Email Spoof', path: '/users/user_1', operation: 'create', emailVerified: false, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-User PII Read', path: '/users/user_1', operation: 'get', actor: 'user_2', expected: 'PERMISSION_DENIED' },
  { name: 'Users Collection Scrape', path: '/users', operation: 'list', actor: 'user_1', expected: 'PERMISSION_DENIED' },
  { name: 'Shadow Field Injection', path: '/users/user_1', operation: 'create', payloadExtra: { isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Client Timestamp Forgery', path: '/users/user_1', operation: 'create', backdatedTimestamp: true, expected: 'PERMISSION_DENIED' },
  { name: 'ID Poisoning Attack', path: '/users/user_1/vocabulary/bad$id', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Vocabulary Ownership Spoofing', path: '/users/user_1/vocabulary/v1', operation: 'create', userId: 'user_2', expected: 'PERMISSION_DENIED' },
  { name: 'Immutable Field Mutation', path: '/users/user_1/vocabulary/v1', operation: 'update', mutateUserId: true, expected: 'PERMISSION_DENIED' },
  { name: 'Unbounded Array Exhaustion', path: '/users/user_1/translations/t1', operation: 'create', alternativesCount: 50, expected: 'PERMISSION_DENIED' },
  { name: 'Orphaned Message Creation', path: '/users/user_1/conversations/missing/messages/m1', operation: 'create', expected: 'PERMISSION_DENIED' },
  { name: 'Cross-User Subcollection List', path: '/users/user_1/vocabulary', operation: 'list', actor: 'user_2', expected: 'PERMISSION_DENIED' },
] as const;
