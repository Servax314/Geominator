import { sqliteTable, text, integer, primaryKey, index } from 'drizzle-orm/sqlite-core';
export const reviewStates=sqliteTable('review_states',{
 userId:text('user_id').notNull(),itemId:text('item_id').notNull(),entityId:text('entity_id').notNull(),challenge:text('challenge').notNull(),cardJson:text('card_json').notNull(),due:text('due').notNull(),version:integer('version').notNull(),updatedAt:text('updated_at').notNull(),
},t=>[primaryKey({columns:[t.userId,t.itemId]}),index('review_states_user_due').on(t.userId,t.due)]);
export const reviewAttempts=sqliteTable('review_attempts',{
 userId:text('user_id').notNull(),attemptId:text('attempt_id').notNull(),itemId:text('item_id').notNull(),reviewedAt:text('reviewed_at').notNull(),recalled:integer('recalled').notNull(),hintUsed:integer('hint_used').notNull(),revealed:integer('revealed').notNull(),rating:text('rating').notNull(),playStyle:text('play_style').notNull(),answerJson:text('answer_json').notNull(),beforeJson:text('before_json').notNull(),afterJson:text('after_json').notNull(),responseJson:text('response_json').notNull(),payloadHash:text('payload_hash').notNull(),previousVersion:integer('previous_version').notNull(),algorithm:text('algorithm').notNull(),
},t=>[primaryKey({columns:[t.userId,t.attemptId]}),index('review_attempts_user_time').on(t.userId,t.reviewedAt)]);
export const reviewPreferences=sqliteTable('review_preferences',{
 userId:text('user_id').primaryKey().notNull(),preferencesJson:text('preferences_json').notNull(),updatedAt:text('updated_at').notNull(),
});
