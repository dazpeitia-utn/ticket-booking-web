import { api, unwrap } from '@/shared/api';

/** The backend has no endpoint to check a key, so this asks for one failed message. */
export async function verifyAdminKey(adminKey: string): Promise<void> {
  await unwrap(
    api.GET('/v1/admin/dead-letters', {
      params: { query: { limit: 1 } },
      headers: { 'X-Admin-Key': adminKey },
    }),
  );
}
