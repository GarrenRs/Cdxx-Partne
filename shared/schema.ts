import { sql } from 'drizzle-orm';
import { relations } from 'drizzle-orm';
import {
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
  decimal,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table (required for Replit Auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table (required for Replit Auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Projects table - Digital projects available for partnership
export const projectStatusEnum = pgEnum('project_status', ['available', 'assigned', 'archived']);

export const projects = pgTable("projects", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  nameEn: varchar("name_en", { length: 255 }).notNull(),
  nameAr: varchar("name_ar", { length: 255 }).notNull(),
  descriptionEn: text("description_en").notNull(),
  descriptionAr: text("description_ar").notNull(),
  thumbnailUrl: varchar("thumbnail_url"),
  techStack: text("tech_stack").array().notNull(),
  requirementsEn: text("requirements_en").notNull(),
  requirementsAr: text("requirements_ar").notNull(),
  status: projectStatusEnum("status").default('available').notNull(),
  assignedPartnerId: varchar("assigned_partner_id"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const projectsRelations = relations(projects, ({ one, many }) => ({
  assignedPartner: one(partners, {
    fields: [projects.assignedPartnerId],
    references: [partners.id],
  }),
  applications: many(partnerApplications),
  profits: many(profits),
  maintenanceLogs: many(maintenanceLogs),
}));

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

export const insertProjectSchema = createInsertSchema(projects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Partners table - Approved partners
export const partnerLevelEnum = pgEnum('partner_level', ['level_1', 'level_2', 'level_3']);

export const partners = pgTable("partners", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar("company_name", { length: 255 }),
  phoneNumber: varchar("phone_number", { length: 50 }),
  experienceYears: integer("experience_years"),
  level: partnerLevelEnum("level").default('level_1').notNull(),
  totalProfit: decimal("total_profit", { precision: 12, scale: 2 }).default('0').notNull(),
  activeProjects: integer("active_projects").default(0).notNull(),
  joinedAt: timestamp("joined_at").defaultNow(),
});

export const partnersRelations = relations(partners, ({ one, many }) => ({
  user: one(users, {
    fields: [partners.userId],
    references: [users.id],
  }),
  projects: many(projects),
  applications: many(partnerApplications),
  profits: many(profits),
}));

export type Partner = typeof partners.$inferSelect;
export type InsertPartner = typeof partners.$inferInsert;

export const insertPartnerSchema = createInsertSchema(partners).omit({
  id: true,
  joinedAt: true,
});

// Partner Applications table - Applications to become a partner or for specific projects
export const applicationStatusEnum = pgEnum('application_status', ['pending', 'approved', 'rejected']);

export const partnerApplications = pgTable("partner_applications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: varchar("project_id").references(() => projects.id, { onDelete: 'set null' }),
  companyName: varchar("company_name", { length: 255 }),
  phoneNumber: varchar("phone_number", { length: 50 }).notNull(),
  experienceYears: integer("experience_years").notNull(),
  messageEn: text("message_en"),
  messageAr: text("message_ar"),
  status: applicationStatusEnum("status").default('pending').notNull(),
  reviewNotes: text("review_notes"),
  submittedAt: timestamp("submitted_at").defaultNow(),
  reviewedAt: timestamp("reviewed_at"),
});

export const partnerApplicationsRelations = relations(partnerApplications, ({ one }) => ({
  user: one(users, {
    fields: [partnerApplications.userId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [partnerApplications.projectId],
    references: [projects.id],
  }),
}));

export type PartnerApplication = typeof partnerApplications.$inferSelect;
export type InsertPartnerApplication = typeof partnerApplications.$inferInsert;

export const insertPartnerApplicationSchema = createInsertSchema(partnerApplications).omit({
  id: true,
  status: true,
  reviewNotes: true,
  submittedAt: true,
  reviewedAt: true,
});

// Profits table - Track profit sharing for partners
export const profits = pgTable("profits", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull().references(() => partners.id, { onDelete: 'cascade' }),
  projectId: varchar("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  amount: decimal("amount", { precision: 12, scale: 2 }).notNull(),
  percentage: decimal("percentage", { precision: 5, scale: 2 }).notNull(),
  month: varchar("month", { length: 7 }).notNull(), // Format: YYYY-MM
  isPaid: boolean("is_paid").default(false).notNull(),
  paidAt: timestamp("paid_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const profitsRelations = relations(profits, ({ one }) => ({
  partner: one(partners, {
    fields: [profits.partnerId],
    references: [partners.id],
  }),
  project: one(projects, {
    fields: [profits.projectId],
    references: [projects.id],
  }),
}));

export type Profit = typeof profits.$inferSelect;
export type InsertProfit = typeof profits.$inferInsert;

export const insertProfitSchema = createInsertSchema(profits).omit({
  id: true,
  createdAt: true,
});

// Maintenance Logs table - Track project maintenance and updates
export const maintenanceTypeEnum = pgEnum('maintenance_type', ['update', 'bugfix', 'feature', 'security', 'performance']);

export const maintenanceLogs = pgTable("maintenance_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  titleEn: varchar("title_en", { length: 255 }).notNull(),
  titleAr: varchar("title_ar", { length: 255 }).notNull(),
  descriptionEn: text("description_en").notNull(),
  descriptionAr: text("description_ar").notNull(),
  type: maintenanceTypeEnum("type").notNull(),
  performedBy: varchar("performed_by", { length: 100 }),
  createdAt: timestamp("created_at").defaultNow(),
});

export const maintenanceLogsRelations = relations(maintenanceLogs, ({ one }) => ({
  project: one(projects, {
    fields: [maintenanceLogs.projectId],
    references: [projects.id],
  }),
}));

export type MaintenanceLog = typeof maintenanceLogs.$inferSelect;
export type InsertMaintenanceLog = typeof maintenanceLogs.$inferInsert;

export const insertMaintenanceLogSchema = createInsertSchema(maintenanceLogs).omit({
  id: true,
  createdAt: true,
});

// User Performance Stats - Aggregate stats for dashboard
export const userPerformanceStats = pgTable("user_performance_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  projectId: varchar("project_id").notNull().references(() => projects.id, { onDelete: 'cascade' }),
  totalUsers: integer("total_users").default(0).notNull(),
  activeUsers: integer("active_users").default(0).notNull(),
  newUsersThisMonth: integer("new_users_this_month").default(0).notNull(),
  monthlyGrowthPercentage: decimal("monthly_growth_percentage", { precision: 5, scale: 2 }).default('0'),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const userPerformanceStatsRelations = relations(userPerformanceStats, ({ one }) => ({
  project: one(projects, {
    fields: [userPerformanceStats.projectId],
    references: [projects.id],
  }),
}));

export type UserPerformanceStat = typeof userPerformanceStats.$inferSelect;
export type InsertUserPerformanceStat = typeof userPerformanceStats.$inferInsert;

// Admin table - Admin users for the admin panel
export const admins = pgTable("admins", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(), // hashed password
  createdAt: timestamp("created_at").defaultNow(),
});

export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = typeof admins.$inferInsert;

// Visitor Analytics table - Track website visitors
export const visitorAnalytics = pgTable("visitor_analytics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  ipAddress: varchar("ip_address", { length: 45 }),
  userAgent: text("user_agent"),
  page: varchar("page", { length: 255 }),
  referrer: varchar("referrer", { length: 500 }),
  visitDate: timestamp("visit_date").defaultNow(),
});

export type VisitorAnalytic = typeof visitorAnalytics.$inferSelect;
export type InsertVisitorAnalytic = typeof visitorAnalytics.$inferInsert;

// Notifications table - Real-time notifications for users and admins
export const notificationTypeEnum = pgEnum('notification_type', [
  'new_application',
  'application_approved',
  'application_rejected',
  'project_assigned',
  'new_profit',
  'maintenance_update',
  'system_message'
]);

export const notifications = pgTable("notifications", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: 'cascade' }),
  adminId: varchar("admin_id").references(() => admins.id, { onDelete: 'cascade' }),
  type: notificationTypeEnum("type").notNull(),
  titleEn: varchar("title_en", { length: 255 }).notNull(),
  titleAr: varchar("title_ar", { length: 255 }).notNull(),
  messageEn: text("message_en").notNull(),
  messageAr: text("message_ar").notNull(),
  actionUrl: varchar("action_url", { length: 500 }),
  isRead: boolean("is_read").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
  admin: one(admins, {
    fields: [notifications.adminId],
    references: [admins.id],
  }),
}));

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
});

// Partner Credentials table - Login credentials for partners
export const partnerCredentials = pgTable("partner_credentials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull().unique().references(() => partners.id, { onDelete: 'cascade' }),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: varchar("password", { length: 255 }).notNull(), // hashed password
  isActive: boolean("is_active").default(true).notNull(),
  lastLogin: timestamp("last_login"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const partnerCredentialsRelations = relations(partnerCredentials, ({ one }) => ({
  partner: one(partners, {
    fields: [partnerCredentials.partnerId],
    references: [partners.id],
  }),
}));

export type PartnerCredential = typeof partnerCredentials.$inferSelect;
export type InsertPartnerCredential = typeof partnerCredentials.$inferInsert;

export const insertPartnerCredentialSchema = createInsertSchema(partnerCredentials).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

// Employees table - Staff members managed by partners
export const employeeRoleEnum = pgEnum('employee_role', ['marketer', 'content_manager', 'blogger', 'developer', 'designer', 'support']);
export const employeeStatusEnum = pgEnum('employee_status', ['active', 'inactive', 'suspended']);

export const employees = pgTable("employees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  partnerId: varchar("partner_id").notNull().references(() => partners.id, { onDelete: 'cascade' }),
  nameEn: varchar("name_en", { length: 255 }).notNull(),
  nameAr: varchar("name_ar", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull(),
  phoneNumber: varchar("phone_number", { length: 50 }),
  role: employeeRoleEnum("role").notNull(),
  status: employeeStatusEnum("status").default('active').notNull(),
  permissions: jsonb("permissions").default('{}').notNull(), // {canEdit: boolean, canDelete: boolean, canView: boolean}
  salary: decimal("salary", { precision: 12, scale: 2 }),
  hireDate: timestamp("hire_date").defaultNow(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const employeesRelations = relations(employees, ({ one }) => ({
  partner: one(partners, {
    fields: [employees.partnerId],
    references: [partners.id],
  }),
}));

export type Employee = typeof employees.$inferSelect;
export type InsertEmployee = typeof employees.$inferInsert;

export const insertEmployeeSchema = createInsertSchema(employees).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
