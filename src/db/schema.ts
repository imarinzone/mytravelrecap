import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const leaderboardEntries = pgTable('leaderboard_entries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  displayName: text('display_name').notNull(),
  totalDistanceKm: doublePrecision('total_distance_km').notNull().default(0),
  countriesCount: integer('countries_count').notNull().default(0),
  statesCount: integer('states_count').notNull().default(0),
  totalVisits: integer('total_visits').notNull().default(0),
  uniquePlaces: integer('unique_places').notNull().default(0),
  totalTrips: integer('total_trips').notNull().default(0),
  longestDriveKm: doublePrecision('longest_drive_km').notNull().default(0),
  longestWalkKm: doublePrecision('longest_walk_km').notNull().default(0),
  co2SavedKg: doublePrecision('co2_saved_kg').notNull().default(0),
  flyingKm: doublePrecision('flying_km').notNull().default(0),
  drivingKm: doublePrecision('driving_km').notNull().default(0),
  transitKm: doublePrecision('transit_km').notNull().default(0),
  walkingKm: doublePrecision('walking_km').notNull().default(0),
  cyclingKm: doublePrecision('cycling_km').notNull().default(0),
  flightsCount: integer('flights_count').notNull().default(0),
  topPlaceVisits: integer('top_place_visits').notNull().default(0),
  activeDays: integer('active_days').notNull().default(0),
  tripDays: integer('trip_days').notNull().default(0),
  longestTripDays: integer('longest_trip_days').notNull().default(0),
  longestTripKm: doublePrecision('longest_trip_km').notNull().default(0),
  tripsDistanceKm: doublePrecision('trips_distance_km').notNull().default(0),
  topStatesCountryCode: text('top_states_country_code').notNull().default(''),
  topCountryStates: integer('top_country_states').notNull().default(0),
  statesByCountry: jsonb('states_by_country')
    .$type<Record<string, number>>()
    .notNull()
    .default({}),
  yearsSpan: integer('years_span').notNull().default(1),
  countryCodes: text('country_codes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const leaderboardYearlyEntries = pgTable(
  'leaderboard_yearly_entries',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    year: integer('year').notNull(),
    displayName: text('display_name').notNull(),
    totalDistanceKm: doublePrecision('total_distance_km').notNull().default(0),
    countriesCount: integer('countries_count').notNull().default(0),
    statesCount: integer('states_count').notNull().default(0),
    totalVisits: integer('total_visits').notNull().default(0),
    uniquePlaces: integer('unique_places').notNull().default(0),
    totalTrips: integer('total_trips').notNull().default(0),
    longestDriveKm: doublePrecision('longest_drive_km').notNull().default(0),
    longestWalkKm: doublePrecision('longest_walk_km').notNull().default(0),
    co2SavedKg: doublePrecision('co2_saved_kg').notNull().default(0),
    flyingKm: doublePrecision('flying_km').notNull().default(0),
    drivingKm: doublePrecision('driving_km').notNull().default(0),
    transitKm: doublePrecision('transit_km').notNull().default(0),
    walkingKm: doublePrecision('walking_km').notNull().default(0),
    cyclingKm: doublePrecision('cycling_km').notNull().default(0),
    flightsCount: integer('flights_count').notNull().default(0),
    topPlaceVisits: integer('top_place_visits').notNull().default(0),
    activeDays: integer('active_days').notNull().default(0),
    tripDays: integer('trip_days').notNull().default(0),
    longestTripDays: integer('longest_trip_days').notNull().default(0),
    longestTripKm: doublePrecision('longest_trip_km').notNull().default(0),
    tripsDistanceKm: doublePrecision('trips_distance_km').notNull().default(0),
    topStatesCountryCode: text('top_states_country_code').notNull().default(''),
    topCountryStates: integer('top_country_states').notNull().default(0),
    statesByCountry: jsonb('states_by_country')
      .$type<Record<string, number>>()
      .notNull()
      .default({}),
    countryCodes: text('country_codes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('leaderboard_yearly_user_year_idx').on(table.userId, table.year),
    index('leaderboard_yearly_year_idx').on(table.year),
  ],
);

export const usersRelations = relations(users, ({ one, many }) => ({
  leaderboardEntry: one(leaderboardEntries, {
    fields: [users.id],
    references: [leaderboardEntries.userId],
  }),
  yearlyLeaderboardEntries: many(leaderboardYearlyEntries),
}));

export const leaderboardEntriesRelations = relations(
  leaderboardEntries,
  ({ one }) => ({
    user: one(users, {
      fields: [leaderboardEntries.userId],
      references: [users.id],
    }),
  }),
);

export const leaderboardYearlyEntriesRelations = relations(
  leaderboardYearlyEntries,
  ({ one }) => ({
    user: one(users, {
      fields: [leaderboardYearlyEntries.userId],
      references: [users.id],
    }),
  }),
);
