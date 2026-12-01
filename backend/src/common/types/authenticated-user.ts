/**
 * Shape of req.user after JwtStrategy validation.
 * scope 'full' = phone verified session; 'group' = quick access limited to one group.
 */
export type SessionScope = 'full' | 'group';

export interface AuthenticatedUser {
  userId: number;
  scope: SessionScope;
  groupId?: number;
  memberId?: number;
}
