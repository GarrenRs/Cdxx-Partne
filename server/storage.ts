import {
  users,
  partners,
  projects,
  partnerApplications,
  profits,
  maintenanceLogs,
  userPerformanceStats,
  admins,
  visitorAnalytics,
  notifications,
  employees,
  partnerCredentials,
  type User,
  type UpsertUser,
  type Partner,
  type InsertPartner,
  type Project,
  type InsertProject,
  type PartnerApplication,
  type InsertPartnerApplication,
  type Profit,
  type InsertProfit,
  type MaintenanceLog,
  type InsertMaintenanceLog,
  type UserPerformanceStat,
  type InsertUserPerformanceStat,
  type Admin,
  type InsertAdmin,
  type VisitorAnalytic,
  type InsertVisitorAnalytic,
  type Notification,
  type InsertNotification,
  type Employee,
  type InsertEmployee,
  type PartnerCredential,
  type InsertPartnerCredential,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Partner operations
  getPartner(userId: string): Promise<Partner | undefined>;
  getPartnerById(id: string): Promise<Partner | undefined>;
  getAllPartners(): Promise<Partner[]>;
  createPartner(partner: InsertPartner): Promise<Partner>;
  updatePartner(
    id: string,
    updates: Partial<Partner>,
  ): Promise<Partner | undefined>;

  // Project operations
  getProject(id: string): Promise<Project | undefined>;
  getAllProjects(): Promise<Project[]>;
  createProject(project: InsertProject): Promise<Project>;
  updateProject(
    id: string,
    updates: Partial<Project>,
  ): Promise<Project | undefined>;
  deleteProject(id: string): Promise<void>;

  // Partner Application operations
  getApplication(id: string): Promise<PartnerApplication | undefined>;
  getUserApplications(userId: string): Promise<PartnerApplication[]>;
  getAllApplications(): Promise<PartnerApplication[]>;
  createApplication(
    application: InsertPartnerApplication,
  ): Promise<PartnerApplication>;
  updateApplication(
    id: string,
    updates: Partial<PartnerApplication>,
  ): Promise<PartnerApplication | undefined>;

  // Profit operations
  getPartnerProfits(partnerId: string): Promise<Profit[]>;
  createProfit(profit: InsertProfit): Promise<Profit>;

  // Maintenance Log operations
  getProjectMaintenanceLogs(projectId: string): Promise<MaintenanceLog[]>;
  createMaintenanceLog(log: InsertMaintenanceLog): Promise<MaintenanceLog>;

  // User Performance Stats operations
  getProjectStats(projectId: string): Promise<UserPerformanceStat | undefined>;
  upsertProjectStats(
    stats: InsertUserPerformanceStat,
  ): Promise<UserPerformanceStat>;

  // Admin operations
  getAdminByUsername(username: string): Promise<Admin | undefined>;
  createAdmin(admin: InsertAdmin): Promise<Admin>;

  // Visitor Analytics operations
  trackVisitor(visitor: InsertVisitorAnalytic): Promise<VisitorAnalytic>;
  getVisitorStats(): Promise<{ total: number; today: number }>;

  // Notification operations
  getUserNotifications(userId: string): Promise<Notification[]>;
  getAdminNotifications(adminId: string): Promise<Notification[]>;
  createNotification(notification: InsertNotification): Promise<Notification>;
  markNotificationAsRead(id: string): Promise<Notification | undefined>;
  markAllNotificationsAsRead(userId: string): Promise<void>;
  deleteNotification(id: string): Promise<void>;

  // Employee operations
  getEmployee(id: string): Promise<Employee | undefined>;
  getPartnerEmployees(partnerId: string): Promise<Employee[]>;
  getAllEmployees(): Promise<Employee[]>;
  createEmployee(employee: InsertEmployee): Promise<Employee>;
  updateEmployee(
    id: string,
    updates: Partial<Employee>,
  ): Promise<Employee | undefined>;
  deleteEmployee(id: string): Promise<void>;

  // Partner Credentials operations
  createPartnerCredentials(
    data: InsertPartnerCredential,
  ): Promise<PartnerCredential>;
  getPartnerCredentialsByUsername(
    username: string,
  ): Promise<PartnerCredential | undefined>;
  getPartnerCredentialsByPartnerId(
    partnerId: string,
  ): Promise<PartnerCredential | undefined>;
  updatePartnerCredentials(
    partnerId: string,
    data: Partial<InsertPartnerCredential>,
  ): Promise<PartnerCredential | undefined>;
  updatePartnerLastLogin(partnerId: string): Promise<void>;
  deletePartnerCredentials(partnerId: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Partner operations
  async getPartner(userId: string): Promise<Partner | undefined> {
    const [partner] = await db
      .select()
      .from(partners)
      .where(eq(partners.userId, userId));
    return partner;
  }

  async getPartnerById(id: string): Promise<Partner | undefined> {
    const [partner] = await db
      .select()
      .from(partners)
      .where(eq(partners.id, id));
    return partner;
  }

  async getAllPartners(): Promise<Partner[]> {
    return await db.select().from(partners).orderBy(desc(partners.joinedAt));
  }

  async createPartner(partnerData: InsertPartner): Promise<Partner> {
    const [partner] = await db
      .insert(partners)
      .values({
        ...partnerData,
        joinedAt: new Date(),
      })
      .returning();
    return partner;
  }

  async updatePartner(
    id: string,
    updates: Partial<Partner>,
  ): Promise<Partner | undefined> {
    const [partner] = await db
      .update(partners)
      .set(updates)
      .where(eq(partners.id, id))
      .returning();
    return partner;
  }

  // Project operations
  async getProject(id: string): Promise<Project | undefined> {
    const [project] = await db
      .select()
      .from(projects)
      .where(eq(projects.id, id));
    return project;
  }

  async getAllProjects(): Promise<Project[]> {
    return await db.select().from(projects).orderBy(desc(projects.createdAt));
  }

  async createProject(projectData: InsertProject): Promise<Project> {
    const [project] = await db.insert(projects).values(projectData).returning();
    return project;
  }

  async updateProject(
    id: string,
    updates: Partial<Project>,
  ): Promise<Project | undefined> {
    const [project] = await db
      .update(projects)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(projects.id, id))
      .returning();
    return project;
  }

  async deleteProject(id: string): Promise<void> {
    await db.delete(projects).where(eq(projects.id, id));
  }

  // Partner Application operations
  async getApplication(id: string): Promise<PartnerApplication | undefined> {
    const [application] = await db
      .select()
      .from(partnerApplications)
      .where(eq(partnerApplications.id, id));
    return application;
  }

  async getUserApplications(userId: string): Promise<PartnerApplication[]> {
    return await db
      .select()
      .from(partnerApplications)
      .where(eq(partnerApplications.userId, userId))
      .orderBy(desc(partnerApplications.submittedAt));
  }

  async getAllApplications(): Promise<PartnerApplication[]> {
    return await db
      .select()
      .from(partnerApplications)
      .orderBy(desc(partnerApplications.submittedAt));
  }

  async createApplication(
    applicationData: InsertPartnerApplication,
  ): Promise<PartnerApplication> {
    const [application] = await db
      .insert(partnerApplications)
      .values(applicationData)
      .returning();
    return application;
  }

  async updateApplication(
    id: string,
    updates: Partial<PartnerApplication>,
  ): Promise<PartnerApplication | undefined> {
    const [application] = await db
      .update(partnerApplications)
      .set(updates)
      .where(eq(partnerApplications.id, id))
      .returning();
    return application;
  }

  // Profit operations
  async getPartnerProfits(partnerId: string): Promise<Profit[]> {
    return await db
      .select()
      .from(profits)
      .where(eq(profits.partnerId, partnerId))
      .orderBy(desc(profits.createdAt));
  }

  async createProfit(profitData: InsertProfit): Promise<Profit> {
    const [profit] = await db.insert(profits).values(profitData).returning();
    return profit;
  }

  // Maintenance Log operations
  async getProjectMaintenanceLogs(
    projectId: string,
  ): Promise<MaintenanceLog[]> {
    return await db
      .select()
      .from(maintenanceLogs)
      .where(eq(maintenanceLogs.projectId, projectId))
      .orderBy(desc(maintenanceLogs.createdAt));
  }

  async createMaintenanceLog(
    logData: InsertMaintenanceLog,
  ): Promise<MaintenanceLog> {
    const [log] = await db.insert(maintenanceLogs).values(logData).returning();
    return log;
  }

  // User Performance Stats operations
  async getProjectStats(
    projectId: string,
  ): Promise<UserPerformanceStat | undefined> {
    const [stats] = await db
      .select()
      .from(userPerformanceStats)
      .where(eq(userPerformanceStats.projectId, projectId));
    return stats;
  }

  async upsertProjectStats(
    statsData: InsertUserPerformanceStat,
  ): Promise<UserPerformanceStat> {
    const existing = await this.getProjectStats(statsData.projectId!);

    if (existing) {
      const [updated] = await db
        .update(userPerformanceStats)
        .set({
          ...statsData,
          updatedAt: new Date(),
        })
        .where(eq(userPerformanceStats.projectId, statsData.projectId!))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(userPerformanceStats)
        .values(statsData)
        .returning();
      return created;
    }
  }

  // Admin operations
  async getAdminByUsername(username: string): Promise<Admin | undefined> {
    const [admin] = await db
      .select()
      .from(admins)
      .where(eq(admins.username, username));
    return admin;
  }

  async createAdmin(adminData: InsertAdmin): Promise<Admin> {
    const [admin] = await db.insert(admins).values(adminData).returning();
    return admin;
  }

  // Visitor Analytics operations
  async trackVisitor(
    visitorData: InsertVisitorAnalytic,
  ): Promise<VisitorAnalytic> {
    const [visitor] = await db
      .insert(visitorAnalytics)
      .values(visitorData)
      .returning();
    return visitor;
  }

  async getVisitorStats(): Promise<{ total: number; today: number }> {
    const allVisitors = await db.select().from(visitorAnalytics);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayVisitors = allVisitors.filter((v) => {
      const visitDate = new Date(v.visitDate!);
      return visitDate >= today;
    });

    return {
      total: allVisitors.length,
      today: todayVisitors.length,
    };
  }

  // Notification operations
  async getUserNotifications(userId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt));
  }

  async getAdminNotifications(adminId: string): Promise<Notification[]> {
    return await db
      .select()
      .from(notifications)
      .where(eq(notifications.adminId, adminId))
      .orderBy(desc(notifications.createdAt));
  }

  async createNotification(
    notificationData: InsertNotification,
  ): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(notificationData)
      .returning();
    return notification;
  }

  async markNotificationAsRead(id: string): Promise<Notification | undefined> {
    const [notification] = await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, id))
      .returning();
    return notification;
  }

  async markAllNotificationsAsRead(userId: string): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.userId, userId));
  }

  async deleteNotification(id: string): Promise<void> {
    await db.delete(notifications).where(eq(notifications.id, id));
  }

  // Employee operations
  async getEmployee(id: string): Promise<Employee | undefined> {
    const [employee] = await db
      .select()
      .from(employees)
      .where(eq(employees.id, id));
    return employee;
  }

  async getPartnerEmployees(partnerId: string): Promise<Employee[]> {
    return await db
      .select()
      .from(employees)
      .where(eq(employees.partnerId, partnerId))
      .orderBy(desc(employees.createdAt));
  }

  async getAllEmployees(): Promise<Employee[]> {
    return await db.select().from(employees).orderBy(desc(employees.createdAt));
  }

  async createEmployee(employeeData: InsertEmployee): Promise<Employee> {
    const [employee] = await db
      .insert(employees)
      .values(employeeData)
      .returning();
    return employee;
  }

  async updateEmployee(
    id: string,
    updates: Partial<Employee>,
  ): Promise<Employee | undefined> {
    const [employee] = await db
      .update(employees)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(employees.id, id))
      .returning();
    return employee;
  }

  async deleteEmployee(id: string): Promise<void> {
    await db.delete(employees).where(eq(employees.id, id));
  }

  // Partner Credentials
  async createPartnerCredentials(
    data: InsertPartnerCredential,
  ): Promise<PartnerCredential> {
    const [credential] = await db
      .insert(partnerCredentials)
      .values(data)
      .returning();
    return credential;
  }

  async getPartnerCredentialsByUsername(
    username: string,
  ): Promise<PartnerCredential | undefined> {
    const [credential] = await db
      .select()
      .from(partnerCredentials)
      .where(eq(partnerCredentials.username, username));
    return credential;
  }

  async getPartnerCredentialsByPartnerId(
    partnerId: string,
  ): Promise<PartnerCredential | undefined> {
    const [credential] = await db
      .select()
      .from(partnerCredentials)
      .where(eq(partnerCredentials.partnerId, partnerId));
    return credential;
  }

  async updatePartnerCredentials(
    partnerId: string,
    data: Partial<InsertPartnerCredential>,
  ): Promise<PartnerCredential | undefined> {
    const [credential] = await db
      .update(partnerCredentials)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(partnerCredentials.partnerId, partnerId))
      .returning();
    return credential;
  }

  async updatePartnerLastLogin(partnerId: string): Promise<void> {
    await db
      .update(partnerCredentials)
      .set({ lastLogin: new Date() })
      .where(eq(partnerCredentials.partnerId, partnerId));
  }

  async deletePartnerCredentials(partnerId: string): Promise<void> {
    await db
      .delete(partnerCredentials)
      .where(eq(partnerCredentials.partnerId, partnerId));
  }
}

export const storage = new DatabaseStorage();
