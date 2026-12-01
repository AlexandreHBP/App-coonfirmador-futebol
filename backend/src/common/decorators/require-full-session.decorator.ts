/** Requires a session with a verified phone (scope 'full'). */
import { SetMetadata } from '@nestjs/common';

export const REQUIRE_FULL_SESSION_KEY = 'requireFullSession';
export const RequireFullSession = () =>
  SetMetadata(REQUIRE_FULL_SESSION_KEY, true);
