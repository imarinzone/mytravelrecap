import { and, desc, eq, ilike, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  leaderboardEntries,
  leaderboardYearlyEntries,
  users,
} from './schema.ts';

export type LeaderboardSortKey =
  | 'distance'
  | 'countries'
  | 'states'
  | 'trips'
  | 'co2';

export interface LeaderboardDetailMetrics {
  flyingKm: number;
  drivingKm: number;
  transitKm: number;
  walkingKm: number;
  cyclingKm: number;
  flightsCount: number;
  topPlaceVisits: number;
  activeDays: number;
  tripDays: number;
  longestTripDays: number;
  longestTripKm: number;
  tripsDistanceKm: number;
  topStatesCountryCode: string;
  topCountryStates: number;
  statesByCountry: Record<string, number>;
}

export interface LeaderboardYearlySubmissionInput
  extends LeaderboardDetailMetrics {
  year: number;
  totalDistanceKm: number;
  countriesCount: number;
  statesCount: number;
  totalVisits: number;
  uniquePlaces: number;
  totalTrips: number;
  longestDriveKm: number;
  longestWalkKm: number;
  co2SavedKg: number;
  countryCodes: string[];
}

export interface LeaderboardSubmissionInput extends LeaderboardDetailMetrics {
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
  yearlyStats?: LeaderboardYearlySubmissionInput[];
}

export interface PublicLeaderboardRow extends LeaderboardDetailMetrics {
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
  year?: number | null;
  filteredCountry?: string | null;
  filteredCountryStatesCount?: number | null;
}

export function isValidLeaderboardYear(year: unknown): year is number {
  return (
    typeof year === 'number' &&
    Number.isInteger(year) &&
    year >= 1995 &&
    year <= 2100
  );
}

export function parseSingleCountryCode(
  raw: string | null | undefined,
): string | null {
  const code = String(raw || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) ? code : null;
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

function normalizeStatesByCountry(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out: Record<string, number> = {};
  let count = 0;
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const code = parseSingleCountryCode(key);
    if (!code) continue;
    const num = Math.round(Number(value));
    if (!Number.isFinite(num) || num <= 0) continue;
    out[code] = Math.min(500, num);
    count += 1;
    if (count >= 250) break;
  }
  return out;
}

function mergeStatesByCountry(
  existing: unknown,
  incoming: unknown,
): Record<string, number> {
  const a = normalizeStatesByCountry(existing);
  const b = normalizeStatesByCountry(incoming);
  const merged: Record<string, number> = { ...a };
  for (const [code, val] of Object.entries(b)) {
    merged[code] = Math.max(merged[code] || 0, val);
  }
  return merged;
}

function deriveTopCountryStates(
  mergedMap: Record<string, number>,
  fallbackCode: string | null | undefined,
  fallbackCount: number | null | undefined,
): { code: string; count: number } {
  let bestCode = '';
  let bestCount = 0;
  for (const [code, val] of Object.entries(mergedMap)) {
    if (val > bestCount) {
      bestCount = val;
      bestCode = code;
    }
  }
  const fbCount = Math.max(0, Math.round(Number(fallbackCount) || 0));
  const fbCode = parseSingleCountryCode(fallbackCode) || '';
  if (bestCount > 0) {
    return { code: bestCode, count: bestCount };
  }
  return { code: fbCode, count: fbCount };
}

interface RawLeaderboardQueryRow {
  id: number;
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
  flyingKm: number;
  drivingKm: number;
  transitKm: number;
  walkingKm: number;
  cyclingKm: number;
  flightsCount: number;
  topPlaceVisits: number;
  activeDays: number;
  tripDays: number;
  longestTripDays: number;
  longestTripKm: number;
  tripsDistanceKm: number;
  topStatesCountryCode: string;
  topCountryStates: number;
  statesByCountry: Record<string, number> | null;
  yearsSpan?: number;
  countryCodes: string;
  updatedAt: Date;
}

function mapRowToPublic(
  row: RawLeaderboardQueryRow,
  rank: number,
  isCurrentUser: boolean,
  year: number | null,
  filteredCountry: string | null = null,
): PublicLeaderboardRow {
  const statesByCountry = normalizeStatesByCountry(row.statesByCountry);
  const topDerived = deriveTopCountryStates(
    statesByCountry,
    row.topStatesCountryCode,
    row.topCountryStates,
  );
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
    flyingKm: Number(row.flyingKm) || 0,
    drivingKm: Number(row.drivingKm) || 0,
    transitKm: Number(row.transitKm) || 0,
    walkingKm: Number(row.walkingKm) || 0,
    cyclingKm: Number(row.cyclingKm) || 0,
    flightsCount: Number(row.flightsCount) || 0,
    topPlaceVisits: Number(row.topPlaceVisits) || 0,
    activeDays: Number(row.activeDays) || 0,
    tripDays: Number(row.tripDays) || 0,
    longestTripDays: Number(row.longestTripDays) || 0,
    longestTripKm: Number(row.longestTripKm) || 0,
    tripsDistanceKm: Number(row.tripsDistanceKm) || 0,
    topStatesCountryCode: topDerived.code,
    topCountryStates: topDerived.count,
    statesByCountry,
    yearsSpan: year !== null ? 1 : Number(row.yearsSpan) || 1,
    countryCodes: parseCodes(row.countryCodes),
    updatedAt: row.updatedAt.toISOString(),
    isCurrentUser,
    year,
    filteredCountry,
    filteredCountryStatesCount: filteredCountry
      ? statesByCountry[filteredCountry] || 0
      : null,
  };
}

function getSortColumn(sortBy: LeaderboardSortKey) {
  switch (sortBy) {
    case 'countries':
      return leaderboardEntries.countriesCount;
    case 'states':
      return leaderboardEntries.statesCount;
    case 'trips':
      return leaderboardEntries.totalTrips;
    case 'co2':
      return leaderboardEntries.co2SavedKg;
    case 'distance':
    default:
      return leaderboardEntries.totalDistanceKm;
  }
}

function getYearlySortColumn(sortBy: LeaderboardSortKey) {
  switch (sortBy) {
    case 'countries':
      return leaderboardYearlyEntries.countriesCount;
    case 'states':
      return leaderboardYearlyEntries.statesCount;
    case 'trips':
      return leaderboardYearlyEntries.totalTrips;
    case 'co2':
      return leaderboardYearlyEntries.co2SavedKg;
    case 'distance':
    default:
      return leaderboardYearlyEntries.totalDistanceKm;
  }
}

function getMetricValue(
  row: {
    totalDistanceKm: number;
    countriesCount: number;
    statesCount: number;
    totalTrips: number;
    co2SavedKg: number;
  },
  sortBy: LeaderboardSortKey,
): number {
  switch (sortBy) {
    case 'countries':
      return row.countriesCount;
    case 'states':
      return row.statesCount;
    case 'trips':
      return row.totalTrips;
    case 'co2':
      return Number(row.co2SavedKg) || 0;
    case 'distance':
    default:
      return Number(row.totalDistanceKm) || 0;
  }
}

export async function getAvailableLeaderboardYears(): Promise<number[]> {
  try {
    const rows = await db
      .selectDistinct({ year: leaderboardYearlyEntries.year })
      .from(leaderboardYearlyEntries)
      .orderBy(desc(leaderboardYearlyEntries.year));
    return rows
      .map((r) => Number(r.year))
      .filter((y) => isValidLeaderboardYear(y));
  } catch (error) {
    console.error('Database available leaderboard years lookup failed:', error);
    return [];
  }
}

export async function getAvailableStateCountries(
  year: number | null,
): Promise<string[]> {
  try {
    const activeYear = isValidLeaderboardYear(year) ? year : null;
    const rows =
      activeYear !== null
        ? await db.execute(
            sql`SELECT kv.key AS code, COUNT(*)::int AS cnt
                FROM leaderboard_yearly_entries e,
                     jsonb_each_text(e.states_by_country) AS kv(key, val)
                WHERE e.year = ${activeYear}
                  AND kv.val ~ '^[0-9]+$'
                  AND kv.val::int > 0
                GROUP BY kv.key
                ORDER BY cnt DESC, kv.key ASC`,
          )
        : await db.execute(
            sql`SELECT kv.key AS code, COUNT(*)::int AS cnt
                FROM leaderboard_entries e,
                     jsonb_each_text(e.states_by_country) AS kv(key, val)
                WHERE kv.val ~ '^[0-9]+$'
                  AND kv.val::int > 0
                GROUP BY kv.key
                ORDER BY cnt DESC, kv.key ASC`,
          );
    const out: string[] = [];
    for (const r of rows.rows as Array<{ code?: unknown }>) {
      const code = parseSingleCountryCode(String(r.code || ''));
      if (code) out.push(code);
    }
    return out;
  } catch (error) {
    console.error('Database available state countries lookup failed:', error);
    return [];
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
  yearsSaved: number;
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
    const mergedCodes = Array.from(
      new Set([...existingCodes, ...input.countryCodes]),
    ).slice(0, 250);
    const mergedCodesStr = serializeCodes(mergedCodes);
    const effectiveCountriesCount = Math.max(
      input.countriesCount,
      mergedCodes.length,
    );
    const mergedStatesByCountry = mergeStatesByCountry(
      existing?.statesByCountry,
      input.statesByCountry,
    );
    const sumStatesFromMap = Object.values(mergedStatesByCountry).reduce(
      (acc, v) => acc + v,
      0,
    );
    const effectiveStatesCount = Math.max(input.statesCount, sumStatesFromMap);
    const bestTopStates = deriveTopCountryStates(
      mergedStatesByCountry,
      input.topStatesCountryCode || existing?.topStatesCountryCode,
      Math.max(input.topCountryStates, existing?.topCountryStates ?? 0),
    );

    const improvedFields: string[] = [];
    if (!existing) {
      improvedFields.push('initial_entry');
    } else {
      if (input.totalDistanceKm > existing.totalDistanceKm)
        improvedFields.push('totalDistanceKm');
      if (effectiveCountriesCount > existing.countriesCount)
        improvedFields.push('countriesCount');
      if (effectiveStatesCount > existing.statesCount)
        improvedFields.push('statesCount');
      if (input.totalVisits > existing.totalVisits)
        improvedFields.push('totalVisits');
      if (input.uniquePlaces > existing.uniquePlaces)
        improvedFields.push('uniquePlaces');
      if (input.totalTrips > existing.totalTrips)
        improvedFields.push('totalTrips');
      if (input.longestDriveKm > existing.longestDriveKm)
        improvedFields.push('longestDriveKm');
      if (input.longestWalkKm > existing.longestWalkKm)
        improvedFields.push('longestWalkKm');
      if (input.co2SavedKg > existing.co2SavedKg)
        improvedFields.push('co2SavedKg');
      if (input.flyingKm > existing.flyingKm) improvedFields.push('flyingKm');
      if (input.drivingKm > existing.drivingKm)
        improvedFields.push('drivingKm');
      if (input.transitKm > existing.transitKm)
        improvedFields.push('transitKm');
      if (input.walkingKm > existing.walkingKm)
        improvedFields.push('walkingKm');
      if (input.cyclingKm > existing.cyclingKm)
        improvedFields.push('cyclingKm');
      if (input.flightsCount > existing.flightsCount)
        improvedFields.push('flightsCount');
      if (input.topPlaceVisits > existing.topPlaceVisits)
        improvedFields.push('topPlaceVisits');
      if (input.activeDays > existing.activeDays)
        improvedFields.push('activeDays');
      if (input.tripDays > existing.tripDays) improvedFields.push('tripDays');
      if (input.longestTripDays > existing.longestTripDays)
        improvedFields.push('longestTripDays');
      if (input.longestTripKm > existing.longestTripKm)
        improvedFields.push('longestTripKm');
      if (input.tripsDistanceKm > existing.tripsDistanceKm)
        improvedFields.push('tripsDistanceKm');
      if (bestTopStates.count > existing.topCountryStates)
        improvedFields.push('topCountryStates');
      if (input.yearsSpan > existing.yearsSpan)
        improvedFields.push('yearsSpan');
    }

    const now = new Date();
    const upserted = await db
      .insert(leaderboardEntries)
      .values({
        userId: user.id,
        displayName: input.displayName,
        totalDistanceKm: input.totalDistanceKm,
        countriesCount: effectiveCountriesCount,
        statesCount: effectiveStatesCount,
        totalVisits: input.totalVisits,
        uniquePlaces: input.uniquePlaces,
        totalTrips: input.totalTrips,
        longestDriveKm: input.longestDriveKm,
        longestWalkKm: input.longestWalkKm,
        co2SavedKg: input.co2SavedKg,
        flyingKm: input.flyingKm,
        drivingKm: input.drivingKm,
        transitKm: input.transitKm,
        walkingKm: input.walkingKm,
        cyclingKm: input.cyclingKm,
        flightsCount: input.flightsCount,
        topPlaceVisits: input.topPlaceVisits,
        activeDays: input.activeDays,
        tripDays: input.tripDays,
        longestTripDays: input.longestTripDays,
        longestTripKm: input.longestTripKm,
        tripsDistanceKm: input.tripsDistanceKm,
        topStatesCountryCode: bestTopStates.code,
        topCountryStates: bestTopStates.count,
        statesByCountry: mergedStatesByCountry,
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
          statesCount: sql`GREATEST(${leaderboardEntries.statesCount}, ${effectiveStatesCount})`,
          totalVisits: sql`GREATEST(${leaderboardEntries.totalVisits}, ${input.totalVisits})`,
          uniquePlaces: sql`GREATEST(${leaderboardEntries.uniquePlaces}, ${input.uniquePlaces})`,
          totalTrips: sql`GREATEST(${leaderboardEntries.totalTrips}, ${input.totalTrips})`,
          longestDriveKm: sql`GREATEST(${leaderboardEntries.longestDriveKm}, ${input.longestDriveKm})`,
          longestWalkKm: sql`GREATEST(${leaderboardEntries.longestWalkKm}, ${input.longestWalkKm})`,
          co2SavedKg: sql`GREATEST(${leaderboardEntries.co2SavedKg}, ${input.co2SavedKg})`,
          flyingKm: sql`GREATEST(${leaderboardEntries.flyingKm}, ${input.flyingKm})`,
          drivingKm: sql`GREATEST(${leaderboardEntries.drivingKm}, ${input.drivingKm})`,
          transitKm: sql`GREATEST(${leaderboardEntries.transitKm}, ${input.transitKm})`,
          walkingKm: sql`GREATEST(${leaderboardEntries.walkingKm}, ${input.walkingKm})`,
          cyclingKm: sql`GREATEST(${leaderboardEntries.cyclingKm}, ${input.cyclingKm})`,
          flightsCount: sql`GREATEST(${leaderboardEntries.flightsCount}, ${input.flightsCount})`,
          topPlaceVisits: sql`GREATEST(${leaderboardEntries.topPlaceVisits}, ${input.topPlaceVisits})`,
          activeDays: sql`GREATEST(${leaderboardEntries.activeDays}, ${input.activeDays})`,
          tripDays: sql`GREATEST(${leaderboardEntries.tripDays}, ${input.tripDays})`,
          longestTripDays: sql`GREATEST(${leaderboardEntries.longestTripDays}, ${input.longestTripDays})`,
          longestTripKm: sql`GREATEST(${leaderboardEntries.longestTripKm}, ${input.longestTripKm})`,
          tripsDistanceKm: sql`GREATEST(${leaderboardEntries.tripsDistanceKm}, ${input.tripsDistanceKm})`,
          topStatesCountryCode: bestTopStates.code,
          topCountryStates: sql`GREATEST(${leaderboardEntries.topCountryStates}, ${bestTopStates.count})`,
          statesByCountry: mergedStatesByCountry,
          yearsSpan: sql`GREATEST(${leaderboardEntries.yearsSpan}, ${input.yearsSpan})`,
          countryCodes: mergedCodesStr,
          updatedAt: now,
        },
      })
      .returning();

    // Sync display name across any previously saved yearly rows for this user
    await db
      .update(leaderboardYearlyEntries)
      .set({ displayName: input.displayName, updatedAt: now })
      .where(eq(leaderboardYearlyEntries.userId, user.id));

    let yearsSaved = 0;
    const yearlyList = Array.isArray(input.yearlyStats)
      ? input.yearlyStats
      : [];
    if (yearlyList.length > 0) {
      const existingYearlyRows = await db
        .select()
        .from(leaderboardYearlyEntries)
        .where(eq(leaderboardYearlyEntries.userId, user.id));
      const existingByYear = new Map(
        existingYearlyRows.map((row) => [row.year, row]),
      );

      for (const yStat of yearlyList) {
        if (!isValidLeaderboardYear(yStat.year)) continue;
        const prev = existingByYear.get(yStat.year) || null;
        const prevCodes = parseCodes(prev?.countryCodes);
        const yMergedCodes = Array.from(
          new Set([...prevCodes, ...yStat.countryCodes]),
        ).slice(0, 250);
        const yMergedCodesStr = serializeCodes(yMergedCodes);
        const yEffectiveCountries = Math.max(
          yStat.countriesCount,
          yMergedCodes.length,
        );
        const yMergedStatesMap = mergeStatesByCountry(
          prev?.statesByCountry,
          yStat.statesByCountry,
        );
        const ySumStates = Object.values(yMergedStatesMap).reduce(
          (acc, v) => acc + v,
          0,
        );
        const yEffectiveStates = Math.max(yStat.statesCount, ySumStates);
        const yBestTopStates = deriveTopCountryStates(
          yMergedStatesMap,
          yStat.topStatesCountryCode || prev?.topStatesCountryCode,
          Math.max(yStat.topCountryStates, prev?.topCountryStates ?? 0),
        );

        await db
          .insert(leaderboardYearlyEntries)
          .values({
            userId: user.id,
            year: yStat.year,
            displayName: input.displayName,
            totalDistanceKm: yStat.totalDistanceKm,
            countriesCount: yEffectiveCountries,
            statesCount: yEffectiveStates,
            totalVisits: yStat.totalVisits,
            uniquePlaces: yStat.uniquePlaces,
            totalTrips: yStat.totalTrips,
            longestDriveKm: yStat.longestDriveKm,
            longestWalkKm: yStat.longestWalkKm,
            co2SavedKg: yStat.co2SavedKg,
            flyingKm: yStat.flyingKm,
            drivingKm: yStat.drivingKm,
            transitKm: yStat.transitKm,
            walkingKm: yStat.walkingKm,
            cyclingKm: yStat.cyclingKm,
            flightsCount: yStat.flightsCount,
            topPlaceVisits: yStat.topPlaceVisits,
            activeDays: yStat.activeDays,
            tripDays: yStat.tripDays,
            longestTripDays: yStat.longestTripDays,
            longestTripKm: yStat.longestTripKm,
            tripsDistanceKm: yStat.tripsDistanceKm,
            topStatesCountryCode: yBestTopStates.code,
            topCountryStates: yBestTopStates.count,
            statesByCountry: yMergedStatesMap,
            countryCodes: yMergedCodesStr,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: [
              leaderboardYearlyEntries.userId,
              leaderboardYearlyEntries.year,
            ],
            set: {
              displayName: input.displayName,
              totalDistanceKm: sql`GREATEST(${leaderboardYearlyEntries.totalDistanceKm}, ${yStat.totalDistanceKm})`,
              countriesCount: sql`GREATEST(${leaderboardYearlyEntries.countriesCount}, ${yEffectiveCountries})`,
              statesCount: sql`GREATEST(${leaderboardYearlyEntries.statesCount}, ${yEffectiveStates})`,
              totalVisits: sql`GREATEST(${leaderboardYearlyEntries.totalVisits}, ${yStat.totalVisits})`,
              uniquePlaces: sql`GREATEST(${leaderboardYearlyEntries.uniquePlaces}, ${yStat.uniquePlaces})`,
              totalTrips: sql`GREATEST(${leaderboardYearlyEntries.totalTrips}, ${yStat.totalTrips})`,
              longestDriveKm: sql`GREATEST(${leaderboardYearlyEntries.longestDriveKm}, ${yStat.longestDriveKm})`,
              longestWalkKm: sql`GREATEST(${leaderboardYearlyEntries.longestWalkKm}, ${yStat.longestWalkKm})`,
              co2SavedKg: sql`GREATEST(${leaderboardYearlyEntries.co2SavedKg}, ${yStat.co2SavedKg})`,
              flyingKm: sql`GREATEST(${leaderboardYearlyEntries.flyingKm}, ${yStat.flyingKm})`,
              drivingKm: sql`GREATEST(${leaderboardYearlyEntries.drivingKm}, ${yStat.drivingKm})`,
              transitKm: sql`GREATEST(${leaderboardYearlyEntries.transitKm}, ${yStat.transitKm})`,
              walkingKm: sql`GREATEST(${leaderboardYearlyEntries.walkingKm}, ${yStat.walkingKm})`,
              cyclingKm: sql`GREATEST(${leaderboardYearlyEntries.cyclingKm}, ${yStat.cyclingKm})`,
              flightsCount: sql`GREATEST(${leaderboardYearlyEntries.flightsCount}, ${yStat.flightsCount})`,
              topPlaceVisits: sql`GREATEST(${leaderboardYearlyEntries.topPlaceVisits}, ${yStat.topPlaceVisits})`,
              activeDays: sql`GREATEST(${leaderboardYearlyEntries.activeDays}, ${yStat.activeDays})`,
              tripDays: sql`GREATEST(${leaderboardYearlyEntries.tripDays}, ${yStat.tripDays})`,
              longestTripDays: sql`GREATEST(${leaderboardYearlyEntries.longestTripDays}, ${yStat.longestTripDays})`,
              longestTripKm: sql`GREATEST(${leaderboardYearlyEntries.longestTripKm}, ${yStat.longestTripKm})`,
              tripsDistanceKm: sql`GREATEST(${leaderboardYearlyEntries.tripsDistanceKm}, ${yStat.tripsDistanceKm})`,
              topStatesCountryCode: yBestTopStates.code,
              topCountryStates: sql`GREATEST(${leaderboardYearlyEntries.topCountryStates}, ${yBestTopStates.count})`,
              statesByCountry: yMergedStatesMap,
              countryCodes: yMergedCodesStr,
              updatedAt: now,
            },
          });

        yearsSaved += 1;
      }
    }

    const saved = upserted[0];
    const rankRes = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leaderboardEntries)
      .where(
        sql`${leaderboardEntries.totalDistanceKm} > ${saved.totalDistanceKm}`,
      );
    const rank = (rankRes[0]?.count ?? 0) + 1;

    return {
      entry: mapRowToPublic(saved, rank, true, null, null),
      isNewRecord: improvedFields.length > 0,
      improvedFields,
      yearsSaved,
    };
  } catch (error) {
    console.error('Database leaderboard upsert failed:', error);
    throw new Error(
      'Could not save leaderboard stats right now. Please try again later.',
      {
        cause: error,
      },
    );
  }
}

const yearlySelectFields = {
  id: leaderboardEntries.id,
  uid: users.uid,
  displayName: leaderboardYearlyEntries.displayName,
  totalDistanceKm: leaderboardYearlyEntries.totalDistanceKm,
  countriesCount: leaderboardYearlyEntries.countriesCount,
  statesCount: leaderboardYearlyEntries.statesCount,
  totalVisits: leaderboardYearlyEntries.totalVisits,
  uniquePlaces: leaderboardYearlyEntries.uniquePlaces,
  totalTrips: leaderboardYearlyEntries.totalTrips,
  longestDriveKm: leaderboardYearlyEntries.longestDriveKm,
  longestWalkKm: leaderboardYearlyEntries.longestWalkKm,
  co2SavedKg: leaderboardYearlyEntries.co2SavedKg,
  flyingKm: leaderboardYearlyEntries.flyingKm,
  drivingKm: leaderboardYearlyEntries.drivingKm,
  transitKm: leaderboardYearlyEntries.transitKm,
  walkingKm: leaderboardYearlyEntries.walkingKm,
  cyclingKm: leaderboardYearlyEntries.cyclingKm,
  flightsCount: leaderboardYearlyEntries.flightsCount,
  topPlaceVisits: leaderboardYearlyEntries.topPlaceVisits,
  activeDays: leaderboardYearlyEntries.activeDays,
  tripDays: leaderboardYearlyEntries.tripDays,
  longestTripDays: leaderboardYearlyEntries.longestTripDays,
  longestTripKm: leaderboardYearlyEntries.longestTripKm,
  tripsDistanceKm: leaderboardYearlyEntries.tripsDistanceKm,
  topStatesCountryCode: leaderboardYearlyEntries.topStatesCountryCode,
  topCountryStates: leaderboardYearlyEntries.topCountryStates,
  statesByCountry: leaderboardYearlyEntries.statesByCountry,
  countryCodes: leaderboardYearlyEntries.countryCodes,
  updatedAt: leaderboardYearlyEntries.updatedAt,
};

const allTimeSelectFields = {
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
  flyingKm: leaderboardEntries.flyingKm,
  drivingKm: leaderboardEntries.drivingKm,
  transitKm: leaderboardEntries.transitKm,
  walkingKm: leaderboardEntries.walkingKm,
  cyclingKm: leaderboardEntries.cyclingKm,
  flightsCount: leaderboardEntries.flightsCount,
  topPlaceVisits: leaderboardEntries.topPlaceVisits,
  activeDays: leaderboardEntries.activeDays,
  tripDays: leaderboardEntries.tripDays,
  longestTripDays: leaderboardEntries.longestTripDays,
  longestTripKm: leaderboardEntries.longestTripKm,
  tripsDistanceKm: leaderboardEntries.tripsDistanceKm,
  topStatesCountryCode: leaderboardEntries.topStatesCountryCode,
  topCountryStates: leaderboardEntries.topCountryStates,
  statesByCountry: leaderboardEntries.statesByCountry,
  yearsSpan: leaderboardEntries.yearsSpan,
  countryCodes: leaderboardEntries.countryCodes,
  updatedAt: leaderboardEntries.updatedAt,
};

function statesCountForCountrySql(
  col: typeof leaderboardEntries.statesByCountry | typeof leaderboardYearlyEntries.statesByCountry,
  countryCode: string,
) {
  return sql<number>`COALESCE((${col} ->> ${countryCode})::int, 0)`;
}

export async function getLeaderboardEntryById(
  entryId: number,
  sortBy: LeaderboardSortKey = 'distance',
  currentUid?: string,
  year?: number | null,
  country?: string | null,
): Promise<PublicLeaderboardRow | null> {
  if (!Number.isInteger(entryId) || entryId <= 0 || entryId > 2147483647) {
    return null;
  }
  const activeYear = isValidLeaderboardYear(year) ? year : null;
  const activeCountry =
    sortBy === 'states' ? parseSingleCountryCode(country) : null;

  try {
    if (activeYear !== null) {
      const rows = await db
        .select(yearlySelectFields)
        .from(leaderboardYearlyEntries)
        .innerJoin(
          leaderboardEntries,
          eq(leaderboardYearlyEntries.userId, leaderboardEntries.userId),
        )
        .innerJoin(users, eq(leaderboardYearlyEntries.userId, users.id))
        .where(
          and(
            eq(leaderboardEntries.id, entryId),
            eq(leaderboardYearlyEntries.year, activeYear),
          ),
        )
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      let rank = 1;
      if (activeCountry) {
        const sMap = normalizeStatesByCountry(row.statesByCountry);
        const cCount = sMap[activeCountry] || 0;
        const cExpr = statesCountForCountrySql(
          leaderboardYearlyEntries.statesByCountry,
          activeCountry,
        );
        const rankRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(leaderboardYearlyEntries)
          .where(
            and(
              eq(leaderboardYearlyEntries.year, activeYear),
              sql`${cExpr} > ${cCount}`,
            ),
          );
        rank = (rankRes[0]?.count ?? 0) + 1;
      } else {
        const sortCol = getYearlySortColumn(sortBy);
        const metricValue = getMetricValue(row, sortBy);
        const rankRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(leaderboardYearlyEntries)
          .where(
            and(
              eq(leaderboardYearlyEntries.year, activeYear),
              sql`${sortCol} > ${metricValue}`,
            ),
          );
        rank = (rankRes[0]?.count ?? 0) + 1;
      }

      return mapRowToPublic(
        row,
        rank,
        Boolean(currentUid && row.uid === currentUid),
        activeYear,
        activeCountry,
      );
    }

    const rows = await db
      .select(allTimeSelectFields)
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id))
      .where(eq(leaderboardEntries.id, entryId))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    let rank = 1;
    if (activeCountry) {
      const sMap = normalizeStatesByCountry(row.statesByCountry);
      const cCount = sMap[activeCountry] || 0;
      const cExpr = statesCountForCountrySql(
        leaderboardEntries.statesByCountry,
        activeCountry,
      );
      const rankRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaderboardEntries)
        .where(sql`${cExpr} > ${cCount}`);
      rank = (rankRes[0]?.count ?? 0) + 1;
    } else {
      const sortCol = getSortColumn(sortBy);
      const metricValue = getMetricValue(row, sortBy);
      const rankRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaderboardEntries)
        .where(sql`${sortCol} > ${metricValue}`);
      rank = (rankRes[0]?.count ?? 0) + 1;
    }

    return mapRowToPublic(
      row,
      rank,
      Boolean(currentUid && row.uid === currentUid),
      null,
      activeCountry,
    );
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
  year?: number | null;
  country?: string | null;
  limit?: number;
  currentUid?: string;
}): Promise<{
  entries: PublicLeaderboardRow[];
  totalTravelers: number;
  currentUserEntry: PublicLeaderboardRow | null;
  selectedUserEntry: PublicLeaderboardRow | null;
  year: number | null;
  availableYears: number[];
  country: string | null;
  availableCountries: string[];
}> {
  try {
    const limit = Math.max(1, Math.min(200, options.limit ?? 100));
    const trimmedSearch = (options.search || '').trim();
    const activeYear = isValidLeaderboardYear(options.year)
      ? options.year
      : null;
    const activeCountry =
      options.sortBy === 'states'
        ? parseSingleCountryCode(options.country)
        : null;

    const [availableYears, availableCountries] = await Promise.all([
      getAvailableLeaderboardYears(),
      getAvailableStateCountries(activeYear),
    ]);

    let targetUserId =
      typeof options.userId === 'number' &&
      Number.isInteger(options.userId) &&
      options.userId > 0 &&
      options.userId <= 2147483647
        ? options.userId
        : null;

    if (!targetUserId && /^(?:#|id:?)(\d{1,9})$/i.test(trimmedSearch)) {
      const parsedId = Number(trimmedSearch.replace(/^(?:#|id:?)/i, ''));
      if (
        Number.isInteger(parsedId) &&
        parsedId > 0 &&
        parsedId <= 2147483647
      ) {
        targetUserId = parsedId;
      }
    }

    if (activeYear !== null) {
      const yearlyCountryExpr = activeCountry
        ? statesCountForCountrySql(
            leaderboardYearlyEntries.statesByCountry,
            activeCountry,
          )
        : null;
      const yearlySortExpr = yearlyCountryExpr || getYearlySortColumn(options.sortBy);

      const baseConditions = [eq(leaderboardYearlyEntries.year, activeYear)];
      if (yearlyCountryExpr) {
        baseConditions.push(sql`${yearlyCountryExpr} > 0`);
      }

      const baseYearlyQuery = db
        .select(yearlySelectFields)
        .from(leaderboardYearlyEntries)
        .innerJoin(
          leaderboardEntries,
          eq(leaderboardYearlyEntries.userId, leaderboardEntries.userId),
        )
        .innerJoin(users, eq(leaderboardYearlyEntries.userId, users.id));

      const rows =
        targetUserId && !options.userId
          ? await baseYearlyQuery
              .where(
                and(...baseConditions, eq(leaderboardEntries.id, targetUserId)),
              )
              .limit(1)
          : trimmedSearch
            ? await baseYearlyQuery
                .where(
                  and(
                    ...baseConditions,
                    ilike(
                      leaderboardYearlyEntries.displayName,
                      `%${trimmedSearch}%`,
                    ),
                  ),
                )
                .orderBy(
                  desc(yearlySortExpr),
                  desc(leaderboardYearlyEntries.statesCount),
                  desc(leaderboardYearlyEntries.totalDistanceKm),
                )
                .limit(limit)
            : await baseYearlyQuery
                .where(and(...baseConditions))
                .orderBy(
                  desc(yearlySortExpr),
                  desc(leaderboardYearlyEntries.statesCount),
                  desc(leaderboardYearlyEntries.totalDistanceKm),
                )
                .limit(limit);

      const totalRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaderboardYearlyEntries)
        .where(and(...baseConditions));
      const totalTravelers = totalRes[0]?.count ?? 0;

      const entries: PublicLeaderboardRow[] = rows.map((row, idx) =>
        mapRowToPublic(
          row,
          idx + 1,
          Boolean(options.currentUid && row.uid === options.currentUid),
          activeYear,
          activeCountry,
        ),
      );

      let currentUserEntry: PublicLeaderboardRow | null =
        entries.find((e) => e.isCurrentUser) || null;
      if (!currentUserEntry && options.currentUid) {
        const fetchedMe = await getUserLeaderboardEntry(
          options.currentUid,
          options.sortBy,
          activeYear,
          activeCountry,
        );
        if (
          fetchedMe &&
          (!activeCountry || (fetchedMe.filteredCountryStatesCount || 0) > 0)
        ) {
          currentUserEntry = fetchedMe;
        }
      }

      let selectedUserEntry: PublicLeaderboardRow | null = null;
      if (targetUserId) {
        selectedUserEntry = await getLeaderboardEntryById(
          targetUserId,
          options.sortBy,
          options.currentUid,
          activeYear,
          activeCountry,
        );
        if (
          selectedUserEntry &&
          targetUserId &&
          !options.userId &&
          entries.length === 1
        ) {
          entries[0].rank = selectedUserEntry.rank;
        }
      }

      return {
        entries,
        totalTravelers,
        currentUserEntry,
        selectedUserEntry,
        year: activeYear,
        availableYears,
        country: activeCountry,
        availableCountries,
      };
    }

    const countryExpr = activeCountry
      ? statesCountForCountrySql(
          leaderboardEntries.statesByCountry,
          activeCountry,
        )
      : null;
    const sortExpr = countryExpr || getSortColumn(options.sortBy);

    const baseQuery = db
      .select(allTimeSelectFields)
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id));

    const whereConditions = [];
    if (countryExpr) {
      whereConditions.push(sql`${countryExpr} > 0`);
    }

    const rows =
      targetUserId && !options.userId
        ? await baseQuery
            .where(
              and(...whereConditions, eq(leaderboardEntries.id, targetUserId)),
            )
            .limit(1)
        : trimmedSearch
          ? await baseQuery
              .where(
                and(
                  ...whereConditions,
                  ilike(leaderboardEntries.displayName, `%${trimmedSearch}%`),
                ),
              )
              .orderBy(
                desc(sortExpr),
                desc(leaderboardEntries.statesCount),
                desc(leaderboardEntries.totalDistanceKm),
              )
              .limit(limit)
          : whereConditions.length > 0
            ? await baseQuery
                .where(and(...whereConditions))
                .orderBy(
                  desc(sortExpr),
                  desc(leaderboardEntries.statesCount),
                  desc(leaderboardEntries.totalDistanceKm),
                )
                .limit(limit)
            : await baseQuery
                .orderBy(
                  desc(sortExpr),
                  desc(leaderboardEntries.totalDistanceKm),
                  desc(leaderboardEntries.countriesCount),
                )
                .limit(limit);

    const totalRes =
      whereConditions.length > 0
        ? await db
            .select({ count: sql<number>`count(*)::int` })
            .from(leaderboardEntries)
            .where(and(...whereConditions))
        : await db
            .select({ count: sql<number>`count(*)::int` })
            .from(leaderboardEntries);
    const totalTravelers = totalRes[0]?.count ?? 0;

    const entries: PublicLeaderboardRow[] = rows.map((row, idx) =>
      mapRowToPublic(
        row,
        idx + 1,
        Boolean(options.currentUid && row.uid === options.currentUid),
        null,
        activeCountry,
      ),
    );

    let currentUserEntry: PublicLeaderboardRow | null =
      entries.find((e) => e.isCurrentUser) || null;

    if (!currentUserEntry && options.currentUid) {
      const fetchedMe = await getUserLeaderboardEntry(
        options.currentUid,
        options.sortBy,
        null,
        activeCountry,
      );
      if (
        fetchedMe &&
        (!activeCountry || (fetchedMe.filteredCountryStatesCount || 0) > 0)
      ) {
        currentUserEntry = fetchedMe;
      }
    }

    let selectedUserEntry: PublicLeaderboardRow | null = null;
    if (targetUserId) {
      selectedUserEntry = await getLeaderboardEntryById(
        targetUserId,
        options.sortBy,
        options.currentUid,
        null,
        activeCountry,
      );
      if (
        selectedUserEntry &&
        targetUserId &&
        !options.userId &&
        entries.length === 1
      ) {
        entries[0].rank = selectedUserEntry.rank;
      }
    }

    return {
      entries,
      totalTravelers,
      currentUserEntry,
      selectedUserEntry,
      year: null,
      availableYears,
      country: activeCountry,
      availableCountries,
    };
  } catch (error) {
    console.error('Database leaderboard fetch failed:', error);
    throw new Error(
      'Could not load leaderboard right now. Please try again later.',
      {
        cause: error,
      },
    );
  }
}

export async function getUserLeaderboardEntry(
  uid: string,
  sortBy: LeaderboardSortKey = 'distance',
  year?: number | null,
  country?: string | null,
): Promise<PublicLeaderboardRow | null> {
  const activeYear = isValidLeaderboardYear(year) ? year : null;
  const activeCountry =
    sortBy === 'states' ? parseSingleCountryCode(country) : null;

  try {
    if (activeYear !== null) {
      const rows = await db
        .select(yearlySelectFields)
        .from(leaderboardYearlyEntries)
        .innerJoin(
          leaderboardEntries,
          eq(leaderboardYearlyEntries.userId, leaderboardEntries.userId),
        )
        .innerJoin(users, eq(leaderboardYearlyEntries.userId, users.id))
        .where(
          and(
            eq(users.uid, uid),
            eq(leaderboardYearlyEntries.year, activeYear),
          ),
        )
        .limit(1);

      const row = rows[0];
      if (!row) return null;

      let rank = 1;
      if (activeCountry) {
        const sMap = normalizeStatesByCountry(row.statesByCountry);
        const cCount = sMap[activeCountry] || 0;
        const cExpr = statesCountForCountrySql(
          leaderboardYearlyEntries.statesByCountry,
          activeCountry,
        );
        const rankRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(leaderboardYearlyEntries)
          .where(
            and(
              eq(leaderboardYearlyEntries.year, activeYear),
              sql`${cExpr} > ${cCount}`,
            ),
          );
        rank = (rankRes[0]?.count ?? 0) + 1;
      } else {
        const sortCol = getYearlySortColumn(sortBy);
        const userMetricValue = getMetricValue(row, sortBy);
        const rankRes = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(leaderboardYearlyEntries)
          .where(
            and(
              eq(leaderboardYearlyEntries.year, activeYear),
              sql`${sortCol} > ${userMetricValue}`,
            ),
          );
        rank = (rankRes[0]?.count ?? 0) + 1;
      }

      return mapRowToPublic(row, rank, true, activeYear, activeCountry);
    }

    const rows = await db
      .select(allTimeSelectFields)
      .from(leaderboardEntries)
      .innerJoin(users, eq(leaderboardEntries.userId, users.id))
      .where(eq(users.uid, uid))
      .limit(1);

    const row = rows[0];
    if (!row) return null;

    let rank = 1;
    if (activeCountry) {
      const sMap = normalizeStatesByCountry(row.statesByCountry);
      const cCount = sMap[activeCountry] || 0;
      const cExpr = statesCountForCountrySql(
        leaderboardEntries.statesByCountry,
        activeCountry,
      );
      const rankRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaderboardEntries)
        .where(sql`${cExpr} > ${cCount}`);
      rank = (rankRes[0]?.count ?? 0) + 1;
    } else {
      const sortCol = getSortColumn(sortBy);
      const userMetricValue = getMetricValue(row, sortBy);
      const rankRes = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(leaderboardEntries)
        .where(sql`${sortCol} > ${userMetricValue}`);
      rank = (rankRes[0]?.count ?? 0) + 1;
    }

    return mapRowToPublic(row, rank, true, null, activeCountry);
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

    const deletedYearly = await db
      .delete(leaderboardYearlyEntries)
      .where(eq(leaderboardYearlyEntries.userId, user.id))
      .returning({ id: leaderboardYearlyEntries.id });

    const deletedAllTime = await db
      .delete(leaderboardEntries)
      .where(eq(leaderboardEntries.userId, user.id))
      .returning({ id: leaderboardEntries.id });

    return deletedAllTime.length > 0 || deletedYearly.length > 0;
  } catch (error) {
    console.error('Database user leaderboard delete failed:', error);
    throw new Error('Could not remove your leaderboard entry right now.', {
      cause: error,
    });
  }
}
