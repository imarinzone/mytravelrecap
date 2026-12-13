import { desc, eq, ilike, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { leaderboardEntries, users } from './schema.ts';

export type LeaderboardSortKey =
  | 'distance'
  | 'countries'
  | 'states'
  | 'visits'
  | 'places'
  | 'trips'
  | 'co2';

export interface LeaderboardSubmissionInput {
  displayName: string;
  totalDistanceKm: number;
  countriesCount: number;
  statesCount: number;
  totalVisits: number;
  uniquePlaces: number;
  totalTrips: number;
  longestDriveKm: number;
  longestWalkKm: number;
  co2SavedKg: number;
  yearsSpan: number;
  countryCodes: string[];
}

export interface PublicLeaderboardRow {
  id: number;
  rank: number;
  displayName: string;
  totalDistanceKm: number;
  countriesCount: number;
  statesCount: number;
  totalVisits: number;
  uniquePlaces: number;
  totalTrips: number;
  longestDriveKm: number;
  longestWalkKm: number;
  co2SavedKg: number;
  yearsSpan: number;
  countryCodes: string[];
  updatedAt: string;
  isCurrentUser?: boolean;
}

function parseCodes(raw: string | null | undefined): string[] {
  if (!raw) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const part of raw.split(',')) {
    const code = part.trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}

function serializeCodes(codes: string[]): string {
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of codes) {
    const code = String(raw || '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(code) && !seen.has(code)) {
      seen.add(code);
      valid.push(code);
      if (valid.length >= 250) break;
    }
  }
  return valid.join(',');
}

function getSortColumn(sortBy: LeaderboardSortKey) {
  switch (sortBy) {
    case 'countries':
      return leaderboardEntries.countriesCount;
    case 'states':
      return leaderboardEntries.statesCount;
    case 'visits':
      return leaderboardEntries.totalVisits;
    case 'places':
      return leaderboardEntries.uniquePlaces;
    case 'trips':
      return leaderboardEntries.totalTrips;
    case 'co2':
      return leaderboardEntries.co2SavedKg;
    case 'distance':
    default:
      return leaderboardEntries.totalDistanceKm;
  }
}

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName: string,
) {
  try {
    const now = new Date();
    const result = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          displayName,
          updatedAt: now,
        },
      })
      .returning();
    return result[0];
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Database query failed. Please try again later.', {
      cause: error,
    });
  }
}

export async function upsertHighestLeaderboardStats(
  uid: string,
  email: string,
  input: LeaderboardSubmissionInput,
): Promise<{
  entry: PublicLeaderboardRow;
  isNewRecord: boolean;
  improvedFields: string[];
}> {
  try {
    const user = await getOrCreateUser(uid, email, input.displayName);

    const existingRows = await db
      .select()
      .from(leaderboardEntries)
      .where(eq(leaderboardEntries.userId, user.id))
      .limit(1);
    const existing = existingRows[0] || null;

    const existingCodes = parseCodes(existing?.countryCodes);
    const mergedCodes = Array.from(new Set([...existingCodes, ...input.countryCodes])).slice(0, 250);
    const mergedCodesStr = serializeCodes(mergedCodes);
    const effectiveCountriesCount = Math.max(input.countriesCount, mergedCodes.length);

    const improvedFields: string[] = [];
    if (!existing) {
      improvedFields.push('initial_entry');
    } else {
      if (input.totalDistanceKm > existing.totalDistanceKm) improvedFields.push('totalDistanceKm');
      if (effectiveCountriesCount > existing.countriesCount) improvedFields.push('countriesCount');
      if (input.statesCount > existing.statesCount) improvedFields.push('statesCount');
      if (input.totalVisits > existing.totalVisits) improvedFields.push('totalVisits');
      if (input.uniquePlaces > existing.uniquePlaces) improvedFields.push('uniquePlaces');
      if (input.totalTrips > existing.totalTrips) improvedFields.push('totalTrips');
      if (input.longestDriveKm > existing.longestDriveKm) improvedFields.push('longestDriveKm');
      if (input.longestWalkKm > existing.longestWalkKm) improvedFields.push('longestWalkKm');
      if (input.co2SavedKg > existing.co2SavedKg) improvedFields.push('co2SavedKg');
      if (input.yearsSpan > existing.yearsSpan) improvedFields.push('yearsSpan');
    }

    const now = new Date();
    const upserted = await db
      .insert(leaderboardEntries)
      .values({
        userId: user.id,
        displayName: input.displayName,
        totalDistanceKm: input.totalDistanceKm,
        countriesCount: effectiveCountriesCount,
        statesCount: input.statesCount,
        totalVisits: input.totalVisits,
        uniquePlaces: input.uniquePlaces,
        totalTrips: input.totalTrips,
        longestDriveKm: input.longestDriveKm,
        longestWalkKm: input.longestWalkKm,
        co2SavedKg: input.co2SavedKg,
        yearsSpan: input.yearsSpan,
        countryCodes: mergedCodesStr,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: leaderboardEntries.userId,
        set: {
          displayName: input.displayName,
          totalDistanceKm: sql`GREATEST(${leaderboardEntries.totalDistanceKm}, ${input.totalDistanceKm})`,
          countriesCount: sql`GREATEST(${leaderboardEntries.countriesCount}, ${effectiveCountriesCount})`,
          statesCount: sql`GREATEST(${leaderboardEntries.statesCount}, ${input.statesCount})`,
          totalVisits: sql`GREATEST(${leaderboardEntries.totalVisits}, ${input.totalVisits})`,
          uniquePlaces: sql`GREATEST(${leaderboardEntries.uniquePlaces}, ${input.uniquePlaces})`,
          totalTrips: sql`GREATEST(${leaderboardEntries.totalTrips}, ${input.totalTrips})`,
          longestDriveKm: sql`GREATEST(${leaderboardEntries.longestDriveKm}, ${input.longestDriveKm})`,
          longestWalkKm: sql`GREATEST(${leaderboardEntries.longestWalkKm}, ${input.longestWalkKm})`,
          co2SavedKg: sql`GREATEST(${leaderboardEntries.co2SavedKg}, ${input.co2SavedKg})`,
          yearsSpan: sql`GREATEST(${leaderboardEntries.yearsSpan}, ${input.yearsSpan})`,
          countryCodes: mergedCodesStr,
          updatedAt: now,
        },
      })
      .returning();

    const saved = upserted[0];
    const rankRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leaderboardEntries)
      .where(sql`${leaderboardEntries.totalDistanceKm} > ${saved.totalDistanceKm}`);
    const rank = (rankRes[0]?.count ?? 0) + 1;

    return {
      entry: {
        id: saved.id,
        rank,
        displayName: saved.displayName,
        totalDistanceKm: Number(saved.totalDistanceKm) || 0,
        countriesCount: saved.countriesCount,
        statesCount: saved.statesCount,
        totalVisits: saved.totalVisits,
        uniquePlaces: saved.uniquePlaces,
        totalTrips: saved.totalTrips,
        longestDriveKm: Number(saved.longestDriveKm) || 0,
        longestWalkKm: Number(saved.longestWalkKm) || 0,
        co2SavedKg: Number(saved.co2SavedKg) || 0,
        yearsSpan: saved.yearsSpan,
        countryCodes: parseCodes(saved.countryCodes),
        updatedAt: saved.updatedAt.toISOString(),
        isCurrentUser: true,
      },
      isNewRecord: improvedFields.length > 0,
      improvedFields,
    };
  } catch (error) {
    console.error('Database leaderboard upsert failed:', error);
    throw new Error('Could not save leaderboard stats right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function getLeaderboardEntryById(
  entryId: number,
  sortBy: LeaderboardSortKey = 'distance',
  currentUid?: string,
): Promise<PublicLeaderboardRow | null> {
  if (!Number.isInteger(entryId) || entryId <= 0 || entryId > 2147483647) {
    return null;
  }
  try {
    const rows = await db
      .select({
        id: leaderboardEntries.id,
        uid: users.uid,
        displayName: leaderboardEntries.displayName,
        totalDistanceKm: leaderboardEntries.totalDistanceKm,
        countriesCount: leaderboardEntries.countriesCount,
        statesCount: leaderboardEntries.statesCount,
        totalVisits: leaderboardEntries.totalVisits,
        uniquePlaces: leaderboardEntries.uniquePlaces,
        totalTrips: leaderboardEntries.totalTrips,
        longestDriveKm: leaderboardEntries.longestDriveKm,
        longestWalkKm: leaderboardEntries.longestWalkKm,
        co2SavedKg: leaderboardEntries.co2SavedKg,
        yearsSpan: leaderboardEntries.yearsSpan,
        countryCodes: leaderboardEntries.countryCodes,
        updatedAt: leaderboardEntries.updatedAt,
      })
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id))
      .where(eq(leaderboardEntries.id, entryId))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    const sortCol = getSortColumn(sortBy);
    let metricValue: number;
    switch (sortBy) {
      case 'countries':
        metricValue = row.countriesCount;
        break;
      case 'states':
        metricValue = row.statesCount;
        break;
      case 'visits':
        metricValue = row.totalVisits;
        break;
      case 'places':
        metricValue = row.uniquePlaces;
        break;
      case 'trips':
        metricValue = row.totalTrips;
        break;
      case 'co2':
        metricValue = Number(row.co2SavedKg) || 0;
        break;
      case 'distance':
      default:
        metricValue = Number(row.totalDistanceKm) || 0;
        break;
    }

    const rankRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leaderboardEntries)
      .where(sql`${sortCol} > ${metricValue}`);
    const rank = (rankRes[0]?.count ?? 0) + 1;

    return {
      id: row.id,
      rank,
      displayName: row.displayName,
      totalDistanceKm: Number(row.totalDistanceKm) || 0,
      countriesCount: row.countriesCount,
      statesCount: row.statesCount,
      totalVisits: row.totalVisits,
      uniquePlaces: row.uniquePlaces,
      totalTrips: row.totalTrips,
      longestDriveKm: Number(row.longestDriveKm) || 0,
      longestWalkKm: Number(row.longestWalkKm) || 0,
      co2SavedKg: Number(row.co2SavedKg) || 0,
      yearsSpan: row.yearsSpan,
      countryCodes: parseCodes(row.countryCodes),
      updatedAt: row.updatedAt.toISOString(),
      isCurrentUser: Boolean(currentUid && row.uid === currentUid),
    };
  } catch (error) {
    console.error('Database leaderboard entry lookup by ID failed:', error);
    throw new Error('Could not load traveler profile right now.', {
      cause: error,
    });
  }
}

export async function getLeaderboardList(options: {
  sortBy: LeaderboardSortKey;
  search?: string;
  userId?: number | null;
  limit?: number;
  currentUid?: string;
}): Promise<{
  entries: PublicLeaderboardRow[];
  totalTravelers: number;
  currentUserEntry: PublicLeaderboardRow | null;
  selectedUserEntry: PublicLeaderboardRow | null;
}> {
  try {
    const sortCol = getSortColumn(options.sortBy);
    const limit = Math.max(1, Math.min(200, options.limit ?? 100));
    const trimmedSearch = (options.search || '').trim();

    // Support direct #ID or id:ID search syntax in addition to ?userId=<id>
    let targetUserId =
      typeof options.userId === 'number' &&
      Number.isInteger(options.userId) &&
      options.userId > 0 &&
      options.userId <= 2147483647
        ? options.userId
        : null;

    if (!targetUserId && /^(?:#|id:?)(\d{1,9})$/i.test(trimmedSearch)) {
      const parsedId = Number(trimmedSearch.replace(/^(?:#|id:?)/i, ''));
      if (Number.isInteger(parsedId) && parsedId > 0 && parsedId <= 2147483647) {
        targetUserId = parsedId;
      }
    }

    const baseQuery = db
      .select({
        id: leaderboardEntries.id,
        uid: users.uid,
        displayName: leaderboardEntries.displayName,
        totalDistanceKm: leaderboardEntries.totalDistanceKm,
        countriesCount: leaderboardEntries.countriesCount,
        statesCount: leaderboardEntries.statesCount,
        totalVisits: leaderboardEntries.totalVisits,
        uniquePlaces: leaderboardEntries.uniquePlaces,
        totalTrips: leaderboardEntries.totalTrips,
        longestDriveKm: leaderboardEntries.longestDriveKm,
        longestWalkKm: leaderboardEntries.longestWalkKm,
        co2SavedKg: leaderboardEntries.co2SavedKg,
        yearsSpan: leaderboardEntries.yearsSpan,
        countryCodes: leaderboardEntries.countryCodes,
        updatedAt: leaderboardEntries.updatedAt,
      })
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id));

    const rows =
      targetUserId && !options.userId
        ? await baseQuery.where(eq(leaderboardEntries.id, targetUserId)).limit(1)
        : trimmedSearch
          ? await baseQuery
              .where(ilike(leaderboardEntries.displayName, `%${trimmedSearch}%`))
              .orderBy(desc(sortCol), desc(leaderboardEntries.totalDistanceKm), desc(leaderboardEntries.countriesCount))
              .limit(limit)
          : await baseQuery
              .orderBy(desc(sortCol), desc(leaderboardEntries.totalDistanceKm), desc(leaderboardEntries.countriesCount))
              .limit(limit);

    const totalRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leaderboardEntries);
    const totalTravelers = totalRes[0]?.count ?? 0;

    const entries: PublicLeaderboardRow[] = rows.map((row, idx) => ({
      id: row.id,
      rank: idx + 1,
      displayName: row.displayName,
      totalDistanceKm: Number(row.totalDistanceKm) || 0,
      countriesCount: row.countriesCount,
      statesCount: row.statesCount,
      totalVisits: row.totalVisits,
      uniquePlaces: row.uniquePlaces,
      totalTrips: row.totalTrips,
      longestDriveKm: Number(row.longestDriveKm) || 0,
      longestWalkKm: Number(row.longestWalkKm) || 0,
      co2SavedKg: Number(row.co2SavedKg) || 0,
      yearsSpan: row.yearsSpan,
      countryCodes: parseCodes(row.countryCodes),
      updatedAt: row.updatedAt.toISOString(),
      isCurrentUser: Boolean(options.currentUid && row.uid === options.currentUid),
    }));

    let currentUserEntry: PublicLeaderboardRow | null =
      entries.find((e) => e.isCurrentUser) || null;

    if (!currentUserEntry && options.currentUid) {
      currentUserEntry = await getUserLeaderboardEntry(options.currentUid, options.sortBy);
    }

    let selectedUserEntry: PublicLeaderboardRow | null = null;
    if (targetUserId) {
      selectedUserEntry = await getLeaderboardEntryById(
        targetUserId,
        options.sortBy,
        options.currentUid,
      );
      if (selectedUserEntry && targetUserId && !options.userId && entries.length === 1) {
        entries[0].rank = selectedUserEntry.rank;
      }
    }

    return { entries, totalTravelers, currentUserEntry, selectedUserEntry };
  } catch (error) {
    console.error('Database leaderboard fetch failed:', error);
    throw new Error('Could not load leaderboard right now. Please try again later.', {
      cause: error,
    });
  }
}

export async function getUserLeaderboardEntry(
  uid: string,
  sortBy: LeaderboardSortKey = 'distance',
): Promise<PublicLeaderboardRow | null> {
  try {
    const rows = await db
      .select({
        id: leaderboardEntries.id,
        displayName: leaderboardEntries.displayName,
        totalDistanceKm: leaderboardEntries.totalDistanceKm,
        countriesCount: leaderboardEntries.countriesCount,
        statesCount: leaderboardEntries.statesCount,
        totalVisits: leaderboardEntries.totalVisits,
        uniquePlaces: leaderboardEntries.uniquePlaces,
        totalTrips: leaderboardEntries.totalTrips,
        longestDriveKm: leaderboardEntries.longestDriveKm,
        longestWalkKm: leaderboardEntries.longestWalkKm,
        co2SavedKg: leaderboardEntries.co2SavedKg,
        yearsSpan: leaderboardEntries.yearsSpan,
        countryCodes: leaderboardEntries.countryCodes,
        updatedAt: leaderboardEntries.updatedAt,
      })
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id))
      .where(eq(users.uid, uid))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    const sortCol = getSortColumn(sortBy);
    let userMetricValue: number;
    switch (sortBy) {
      case 'countries':
        userMetricValue = row.countriesCount;
        break;
      case 'states':
        userMetricValue = row.statesCount;
        break;
      case 'visits':
        userMetricValue = row.totalVisits;
        break;
      case 'places':
        userMetricValue = row.uniquePlaces;
        break;
      case 'trips':
        userMetricValue = row.totalTrips;
        break;
      case 'co2':
        userMetricValue = Number(row.co2SavedKg) || 0;
        break;
      case 'distance':
      default:
        userMetricValue = Number(row.totalDistanceKm) || 0;
        break;
    }

    const rankRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leaderboardEntries)
      .where(sql`${sortCol} > ${userMetricValue}`);
    const rank = (rankRes[0]?.count ?? 0) + 1;

    return {
      id: row.id,
      rank,
      displayName: row.displayName,
      totalDistanceKm: Number(row.totalDistanceKm) || 0,
      countriesCount: row.countriesCount,
      statesCount: row.statesCount,
      totalVisits: row.totalVisits,
      uniquePlaces: row.uniquePlaces,
      totalTrips: row.totalTrips,
      longestDriveKm: Number(row.longestDriveKm) || 0,
      longestWalkKm: Number(row.longestWalkKm) || 0,
      co2SavedKg: Number(row.co2SavedKg) || 0,
      yearsSpan: row.yearsSpan,
      countryCodes: parseCodes(row.countryCodes),
      updatedAt: row.updatedAt.toISOString(),
      isCurrentUser: true,
    };
  } catch (error) {
    console.error('Database user leaderboard lookup failed:', error);
    throw new Error('Could not load your leaderboard profile right now.', {
      cause: error,
    });
  }
}

export async function deleteUserLeaderboardEntry(uid: string): Promise<boolean> {
  try {
    const userRows = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    const user = userRows[0];
    if (!user) return false;

    const deleted = await db
      .delete(leaderboardEntries)
      .where(eq(leaderboardEntries.userId, user.id))
      .returning({ id: leaderboardEntries.id });
    return deleted.length > 0;
  } catch (error) {
    console.error('Database user leaderboard delete failed:', error);
    throw new Error('Could not remove your leaderboard entry right now.', {
      cause: error,
    });
  }
}
