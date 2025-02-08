import { relations, sql } from 'drizzle-orm';
import {
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  boolean,
} from 'drizzle-orm/pg-core';

export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  description: text('description'),
  departmentId: integer('department_id').references(() => departments.id),
  createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

export const skillFramework = pgTable('skill_framework', {
  id: serial('id').primaryKey(),
  departmentId: integer('department_id').references(() => departments.id).notNull(),
  roleId: integer('role_id').references(() => roles.id).notNull(),
  skillId: integer('skill_id').notNull(),
  skillName: text('skill_name').notNull(),
  proficiencyLevel: text('proficiency_level').notNull(),
  assessmentCriteria: text('assessment_criteria'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').default(sql`CURRENT_TIMESTAMP`),
  updatedAt: timestamp('updated_at').default(sql`CURRENT_TIMESTAMP`),
});

// Define relations
export const departmentRelations = relations(departments, ({ many }) => ({
  roles: many(roles),
  skillFramework: many(skillFramework),
}));

export const roleRelations = relations(roles, ({ one, many }) => ({
  department: one(departments, {
    fields: [roles.departmentId],
    references: [departments.id],
  }),
  skillFramework: many(skillFramework),
}));

export const skillFrameworkRelations = relations(skillFramework, ({ one }) => ({
  department: one(departments, {
    fields: [skillFramework.departmentId],
    references: [departments.id],
  }),
  role: one(roles, {
    fields: [skillFramework.roleId],
    references: [roles.id],
  }),
}));

// Re-export for consistency with routes.ts
export const skillFrameworkTable = skillFramework;