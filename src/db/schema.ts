import { relations } from 'drizzle-orm';
import {
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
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
  yearsSpan: integer('years_span').notNull().default(1),
  countryCodes: text('country_codes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ one }) => ({
  leaderboardEntry: one(leaderboardEntries, {
    fields: [users.id],
    references: [leaderboardEntries.userId],
  }),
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
