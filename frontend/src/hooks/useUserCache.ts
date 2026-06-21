import { useCallback, useRef } from 'react';
import { usersApi } from '../api';
import { User } from '../types';
import { useChatStore } from '../store/chat.store';

/**
 * Module-level cache so user profiles are fetched once and shared
 * across all components for the lifetime of the page.
 */
const userCache = new Map<string, User>();
const inflight = new Map<string, Promise<User | null>>();

export function useUserCache() {
  const { updateRoomMember } = useChatStore();

  /**
   * Fetch a user by ID. Returns from cache if available.
   * Also updates the chat store so room member names appear everywhere.
   */
  const getUser = useCallback(
    async (userId: string): Promise<User | null> => {
      if (userCache.has(userId)) return userCache.get(userId)!;

      // Deduplicate concurrent requests for same user
      if (inflight.has(userId)) return inflight.get(userId)!;

      const promise = usersApi
        .getById(userId)
        .then((user: User) => {
          userCache.set(userId, user);
          inflight.delete(userId);
          // Merge into chat store so all room member entries get user data
          updateRoomMember(userId, {
            displayName: user.displayName,
            username: user.username,
            avatarUrl: user.avatarUrl,
            status: user.status,
            isEmailVerified: user.isEmailVerified,
            email: user.email,
          });
          return user;
        })
        .catch(() => {
          inflight.delete(userId);
          return null;
        });

      inflight.set(userId, promise);
      return promise;
    },
    [updateRoomMember],
  );

  /**
   * Pre-fetch all missing users for a list of userIds.
   * Call this when a room loads to hydrate member display names.
   */
  const prefetchUsers = useCallback(
    async (userIds: string[]) => {
      const missing = userIds.filter(id => !userCache.has(id));
      await Promise.allSettled(missing.map(id => getUser(id)));
    },
    [getUser],
  );

  const getCached = useCallback((userId: string): User | null => {
    return userCache.get(userId) || null;
  }, []);

  return { getUser, prefetchUsers, getCached };
}
