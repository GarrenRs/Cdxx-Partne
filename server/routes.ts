import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { insertPartnerApplicationSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";
import session from "express-session";
import crypto from 'crypto'; // Import crypto for UUID generation
import { eq } from 'drizzle-orm';
import { db } from './db';
import { partners } from '@shared/schema';

// Extend session type
declare module 'express-session' {
  interface SessionData {
    adminId?: string;
    partnerId?: string;
  }
}

// Admin authentication middleware
const isAdmin = (req: any, res: any, next: any) => {
  if (req.session && req.session.adminId) {
    return next();
  }
  return res.status(401).json({ message: "Unauthorized" });
};

// Middleware to ensure request is from an admin
const requireAdmin = (req: any, res: any, next: any) => {
  console.log('Admin check - Session ID:', req.sessionID);
  console.log('Admin check - Admin ID:', req.session?.adminId);
  
  if (!req.session || !req.session.adminId) {
    console.error('Admin access denied - no session or adminId');
    return res.status(401).json({ message: 'Unauthorized. Admin access required.' });
  }
  next();
};

// Middleware to ensure request is from a partner
const requirePartner = (req: any, res: any, next: any) => {
  console.log('Partner check - Session ID:', req.sessionID);
  console.log('Partner check - Partner ID:', req.session?.partnerId);
  
  if (!req.session || !req.session.partnerId) {
    console.error('Partner access denied - no session or partnerId');
    return res.status(401).json({ message: 'Unauthorized. Partner access required.' });
  }
  next();
};

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware (includes session setup for Repl Auth)
  await setupAuth(app);

  // Visitor tracking middleware
  app.use(async (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.includes('.')) {
      return next();
    }

    try {
      await storage.trackVisitor({
        ipAddress: req.ip || req.connection.remoteAddress || null,
        userAgent: req.get('user-agent') || null,
        page: req.path,
        referrer: req.get('referrer') || null,
      });
    } catch (error) {
      console.error('Error tracking visitor:', error);
    }
    next();
  });

  // Admin routes
  app.post('/api/admin/login', async (req, res) => {
    try {
      const { username, password } = req.body;

      const admin = await storage.getAdminByUsername(username);
      if (!admin) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isValidPassword = await bcrypt.compare(password, admin.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      req.session.adminId = admin.id;
      
      // Save session explicitly
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ message: 'Failed to save session' });
        }
        console.log('Admin logged in successfully:', admin.id);
        console.log('Session ID:', req.sessionID);
        res.json({ success: true, admin: { id: admin.id, username: admin.username } });
      });
    } catch (error) {
      console.error('Admin login error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/admin/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "Logout successful" });
    });
  });

  // Partner authentication routes
  app.post('/api/partner/login', async (req, res) => {
    try {
      const { username, password } = req.body;

      const credential = await storage.getPartnerCredentialsByUsername(username);
      if (!credential || !credential.isActive) {
        return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' });
      }

      const isValidPassword = await bcrypt.compare(password, credential.password);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'بيانات الدخول غير صحيحة' });
      }

      // Update last login
      await storage.updatePartnerLastLogin(credential.partnerId);

      // Get partner data
      const partner = await storage.getPartnerById(credential.partnerId);
      if (!partner) {
        return res.status(404).json({ message: 'Partner not found' });
      }

      const user = await storage.getUser(partner.userId);

      req.session.partnerId = credential.partnerId;
      
      // Save session explicitly
      req.session.save((err) => {
        if (err) {
          console.error('Session save error:', err);
          return res.status(500).json({ message: 'فشل في حفظ الجلسة' });
        }
        console.log('Partner logged in successfully:', credential.partnerId);
        console.log('Session ID:', req.sessionID);
        res.json({ 
          success: true, 
          partner: { 
            id: partner.id, 
            userId: partner.userId,
            username: credential.username,
            user 
          } 
        });
      });
    } catch (error) {
      console.error('Partner login error:', error);
      res.status(500).json({ message: 'خطأ في النظام' });
    }
  });

  app.post('/api/partner/logout', (req, res) => {
    req.session.destroy(() => {
      res.json({ message: "تم تسجيل الخروج بنجاح" });
    });
  });

  // Create or get user (Admin only)
  app.post('/api/admin/users', requireAdmin, async (req, res) => {
    try {
      const { email, firstName, lastName } = req.body;

      if (!email || !firstName || !lastName) {
        return res.status(400).json({ message: 'Email, first name, and last name are required' });
      }

      // Check if user exists
      let user = await storage.getUserByEmail(email);

      if (!user) {
        // Create new user
        user = await storage.upsertUser({
          id: undefined,
          email,
          firstName,
          lastName,
          profileImageUrl: null,
        });
      }

      res.json(user);
    } catch (error) {
      console.error('Create user error:', error);
      res.status(500).json({ message: 'Failed to create user' });
    }
  });

  // Update user (Admin only)
  app.patch('/api/admin/users/:userId', requireAdmin, async (req, res) => {
    try {
      const { userId } = req.params;
      const { email, firstName, lastName } = req.body;

      const user = await storage.upsertUser({
        id: userId,
        email,
        firstName,
        lastName,
      });

      res.json(user);
    } catch (error) {
      console.error('Update user error:', error);
      res.status(500).json({ message: 'Failed to update user' });
    }
  });

  // Create partner (Admin only)
  app.post('/api/admin/partners', requireAdmin, async (req, res) => {
    try {
      const { userId, companyName, phoneNumber, experienceYears, level } = req.body;

      if (!userId || !phoneNumber) {
        return res.status(400).json({ message: 'User ID and phone number are required' });
      }

      // Check if partner already exists for this user
      const existingPartner = await storage.getPartner(userId);
      if (existingPartner) {
        return res.status(400).json({ message: 'Partner already exists for this user' });
      }

      const partner = await storage.createPartner({
        userId,
        companyName: companyName || null,
        phoneNumber,
        experienceYears: experienceYears || 0,
        level: level || 'level_1',
        totalProfit: '0',
        activeProjects: 0,
      });

      res.json(partner);
    } catch (error: any) {
      console.error('Create partner error:', error);
      res.status(500).json({ message: error.message || 'Failed to create partner' });
    }
  });

  // Update partner (Admin only)
  app.patch('/api/admin/partners/:partnerId', requireAdmin, async (req, res) => {
    try {
      const { partnerId } = req.params;
      const updates = req.body;

      const partner = await storage.updatePartner(partnerId, updates);

      if (!partner) {
        return res.status(404).json({ message: 'Partner not found' });
      }

      res.json(partner);
    } catch (error) {
      console.error('Update partner error:', error);
      res.status(500).json({ message: 'Failed to update partner' });
    }
  });

  // Delete partner (Admin only)
  app.delete('/api/admin/partners/:partnerId', requireAdmin, async (req, res) => {
    try {
      const { partnerId } = req.params;

      const partner = await storage.getPartnerById(partnerId);
      if (!partner) {
        return res.status(404).json({ message: 'Partner not found' });
      }

      // Delete partner (will cascade delete related records)
      await db.delete(partners).where(eq(partners.id, partnerId));

      res.json({ success: true });
    } catch (error) {
      console.error('Delete partner error:', error);
      res.status(500).json({ message: 'Failed to delete partner' });
    }
  });

  // Create partner credentials (Admin only)
  app.post('/api/admin/partners/:partnerId/credentials', requireAdmin, async (req, res) => {
    try {
      const { partnerId } = req.params;
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ message: 'اسم المستخدم وكلمة المرور مطلوبان' });
      }

      // Check if partner exists
      const partner = await storage.getPartnerById(partnerId);
      if (!partner) {
        return res.status(404).json({ message: 'Partner not found' });
      }

      // Check if credentials already exist
      const existingCredential = await storage.getPartnerCredentialsByPartnerId(partnerId);
      if (existingCredential) {
        return res.status(400).json({ message: 'بيانات الدخول موجودة بالفعل لهذا الشريك' });
      }

      // Check if username is taken
      const existingUsername = await storage.getPartnerCredentialsByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: 'اسم المستخدم مستخدم بالفعل' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create credentials
      const credential = await storage.createPartnerCredentials({
        partnerId,
        username,
        password: hashedPassword,
        isActive: true,
      });

      res.json({ 
        success: true, 
        credential: { 
          id: credential.id, 
          username: credential.username,
          partnerId: credential.partnerId,
          isActive: credential.isActive 
        } 
      });
    } catch (error) {
      console.error('Create partner credentials error:', error);
      res.status(500).json({ message: 'فشل في إنشاء بيانات الدخول' });
    }
  });

  // Get partner credentials (Admin only)
  app.get('/api/admin/partners/:partnerId/credentials', requireAdmin, async (req, res) => {
    try {
      const { partnerId } = req.params;

      const credential = await storage.getPartnerCredentialsByPartnerId(partnerId);
      if (!credential) {
        return res.status(404).json({ message: 'لا توجد بيانات دخول لهذا الشريك' });
      }

      res.json({ 
        id: credential.id, 
        username: credential.username,
        partnerId: credential.partnerId,
        isActive: credential.isActive,
        lastLogin: credential.lastLogin,
        createdAt: credential.createdAt
      });
    } catch (error) {
      console.error('Get partner credentials error:', error);
      res.status(500).json({ message: 'فشل في جلب بيانات الدخول' });
    }
  });

  // Update partner credentials (Admin only)
  app.patch('/api/admin/partners/:partnerId/credentials', requireAdmin, async (req, res) => {
    try {
      const { partnerId } = req.params;
      const { username, password, isActive } = req.body;

      const updates: any = {};
      if (username) updates.username = username;
      if (password) updates.password = await bcrypt.hash(password, 10);
      if (typeof isActive !== 'undefined') updates.isActive = isActive;

      const credential = await storage.updatePartnerCredentials(partnerId, updates);
      if (!credential) {
        return res.status(404).json({ message: 'لا توجد بيانات دخول لهذا الشريك' });
      }

      res.json({ 
        success: true, 
        credential: { 
          id: credential.id, 
          username: credential.username,
          isActive: credential.isActive 
        } 
      });
    } catch (error) {
      console.error('Update partner credentials error:', error);
      res.status(500).json({ message: 'فشل في تحديث بيانات الدخول' });
    }
  });

  // Get all partners with user data (Admin only)
  app.get('/api/admin/partners', requireAdmin, async (req, res) => {
    try {
      const partners = await storage.getAllPartners();

      // Fetch user data for each partner
      const partnersWithUsers = await Promise.all(
        partners.map(async (partner) => {
          const user = await storage.getUser(partner.userId);
          return {
            ...partner,
            user,
          };
        })
      );

      res.json(partnersWithUsers);
    } catch (error) {
      console.error('Get partners error:', error);
      res.status(500).json({ message: 'Failed to fetch partners' });
    }
  });

  app.get('/api/admin/stats', isAdmin, async (req, res) => {
    try {
      const visitorStats = await storage.getVisitorStats();
      const allApplications = await storage.getAllApplications();
      const pendingApplications = allApplications.filter(app => app.status === 'pending');
      const projects = await storage.getAllProjects();

      res.json({
        totalVisitors: visitorStats.total,
        todayVisitors: visitorStats.today,
        totalApplications: allApplications.length,
        pendingApplications: pendingApplications.length,
        totalProjects: projects.length,
      });
    } catch (error) {
      console.error("Error fetching admin stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  app.get('/api/admin/applications', isAdmin, async (req, res) => {
    try {
      const applications = await storage.getAllApplications();
      res.json(applications);
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  app.patch('/api/admin/applications/:id', isAdmin, async (req, res) => {
    try {
      const { status, reviewNotes } = req.body;
      const application = await storage.updateApplication(req.params.id, {
        status,
        reviewNotes,
        reviewedAt: new Date()
      });

      if (!application) {
        return res.status(404).json({ message: "Application not found" });
      }

      // Create notification based on status
      if (status === 'approved') {
        await storage.createNotification({
          userId: application.userId,
          adminId: null,
          type: 'application_approved',
          titleEn: 'Application Approved!',
          titleAr: 'تم قبول طلبك!',
          messageEn: 'Congratulations! Your partnership application has been approved.',
          messageAr: 'مبروك! تم قبول طلب الشراكة الخاص بك.',
          actionUrl: '/dashboard',
          isRead: false
        });

        // Create partner record
        const partner = await storage.getPartner(application.userId);
        if (!partner) {
          await storage.createPartner({
            userId: application.userId,
            companyName: application.companyName || null,
            phoneNumber: application.phoneNumber,
            experienceYears: application.experienceYears,
            level: 'level_1',
            totalProfit: '0',
            activeProjects: 0
          });
        }
      } else if (status === 'rejected') {
        await storage.createNotification({
          userId: application.userId,
          adminId: null,
          type: 'application_rejected',
          titleEn: 'Application Status Update',
          titleAr: 'تحديث حالة الطلب',
          messageEn: 'Thank you for your interest. Unfortunately, your application was not approved at this time.',
          messageAr: 'شكراً لاهتمامك. للأسف، لم يتم قبول طلبك في هذا الوقت.',
          actionUrl: '/applications',
          isRead: false
        });
      }

      // Notify admin about new application
      if (req.session.adminId) {
        await storage.createNotification({
          userId: null,
          adminId: req.session.adminId,
          type: 'new_application',
          titleEn: 'Application Processed',
          titleAr: 'تمت معالجة الطلب',
          messageEn: `Application #${application.id} has been ${status}.`,
          messageAr: `تم ${status === 'approved' ? 'قبول' : 'رفض'} الطلب #${application.id}.`,
          actionUrl: `/admin/applications/${application.id}`,
          isRead: false
        });
      }

      res.json(application);
    } catch (error) {
      console.error("Error updating application:", error);
      res.status(500).json({ message: "Failed to update application" });
    }
  });

  app.get('/api/admin/projects', isAdmin, async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.post('/api/admin/projects', isAdmin, async (req, res) => {
    try {
      const project = await storage.createProject(req.body);
      res.status(201).json(project);
    } catch (error) {
      console.error("Error creating project:", error);
      res.status(500).json({ message: "Failed to create project" });
    }
  });

  app.patch('/api/admin/projects/:id', isAdmin, async (req, res) => {
    try {
      const project = await storage.updateProject(req.params.id, req.body);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("Error updating project:", error);
      res.status(500).json({ message: "Failed to update project" });
    }
  });

  app.delete('/api/admin/projects/:id', isAdmin, async (req, res) => {
    try {
      await storage.deleteProject(req.params.id);
      res.json({ message: "Project deleted successfully" });
    } catch (error) {
      console.error("Error deleting project:", error);
      res.status(500).json({ message: "Failed to delete project" });
    }
  });

  app.patch('/api/admin/projects/:id/assign', isAdmin, async (req, res) => {
    try {
      const { partnerId } = req.body;
      const project = await storage.updateProject(req.params.id, {
        assignedPartnerId: partnerId,
        status: 'assigned'
      });

      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }

      const partner = await storage.getPartnerById(partnerId);
      if (partner) {
        await storage.createNotification({
          userId: partner.userId,
          adminId: null,
          type: 'project_assigned',
          titleEn: 'New Project Assigned',
          titleAr: 'تم تعيين مشروع جديد',
          messageEn: `You have been assigned to project: ${project.nameEn}`,
          messageAr: `تم تعيينك في المشروع: ${project.nameAr}`,
          actionUrl: `/projects/${project.id}`,
          isRead: false
        });
      }

      res.json(project);
    } catch (error) {
      console.error("Error assigning project:", error);
      res.status(500).json({ message: "Failed to assign project" });
    }
  });

  // Project routes
  app.get('/api/projects', async (req, res) => {
    try {
      const projects = await storage.getAllProjects();
      res.json(projects);
    } catch (error) {
      console.error("Error fetching projects:", error);
      res.status(500).json({ message: "Failed to fetch projects" });
    }
  });

  app.get('/api/projects/:id', async (req, res) => {
    try {
      const project = await storage.getProject(req.params.id);
      if (!project) {
        return res.status(404).json({ message: "Project not found" });
      }
      res.json(project);
    } catch (error) {
      console.error("Error fetching project:", error);
      res.status(500).json({ message: "Failed to fetch project" });
    }
  });

  // Partners routes
  app.get('/api/partners', async (req, res) => {
    try {
      const partners = await storage.getAllPartners();

      // Fetch user data for each partner
      const partnersWithUsers = await Promise.all(
        partners.map(async (partner) => {
          const user = await storage.getUser(partner.userId);
          return {
            ...partner,
            user,
          };
        })
      );

      res.json(partnersWithUsers);
    } catch (error) {
      console.error("Error fetching partners:", error);
      res.status(500).json({ message: "Failed to fetch partners" });
    }
  });

  // Partner Application routes
  app.post('/api/applications/public', async (req, res) => {
    try {
      const { email, firstName, lastName, ...rest } = req.body;

      if (!email || !firstName || !lastName) {
        return res.status(400).json({ message: "Email, first name, and last name are required" });
      }

      // Check if user exists, create if not
      let user = await storage.getUserByEmail(email);
      if (!user) {
        user = await storage.upsertUser({
          id: undefined,
          email,
          firstName,
          lastName,
          profileImageUrl: null,
        });
      }

      // Validate and create application
      const validatedData = insertPartnerApplicationSchema.parse({
        ...rest,
        userId: user.id,
      });

      const application = await storage.createApplication(validatedData);
      res.status(201).json(application);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Error creating application:", error);
      res.status(500).json({ message: "Failed to create application" });
    }
  });

  app.post('/api/applications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      // Validate request body
      const validatedData = insertPartnerApplicationSchema.parse({
        ...req.body,
        userId,
      });

      const application = await storage.createApplication(validatedData);
      res.status(201).json(application);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid request data", errors: error.errors });
      }
      console.error("Error creating application:", error);
      res.status(500).json({ message: "Failed to create application" });
    }
  });

  app.get('/api/applications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const applications = await storage.getUserApplications(userId);
      res.json(applications);
    } catch (error) {
      console.error("Error fetching applications:", error);
      res.status(500).json({ message: "Failed to fetch applications" });
    }
  });

  // Dashboard route
  app.get('/api/dashboard', requirePartner, async (req: any, res) => {
    try {
      const partnerId = req.session.partnerId;

      // Get partner data
      const partner = await storage.getPartnerById(partnerId);
      if (!partner) {
        return res.status(404).json({ message: "Partner not found" });
      }

      const user = await storage.getUser(partner.userId);

      // Get profits
      const profits = await storage.getPartnerProfits(partner.id);

      // Get projects assigned to this partner
      const allProjects = await storage.getAllProjects();
      const assignedProjects = allProjects.filter(p => p.assignedPartnerId === partner.id);

      // Get maintenance logs for assigned projects
      const maintenanceLogs = [];
      for (const project of assignedProjects) {
        const logs = await storage.getProjectMaintenanceLogs(project.id);
        maintenanceLogs.push(...logs);
      }

      // Sort maintenance logs by date
      maintenanceLogs.sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA;
      });

      // Get user performance stats for assigned projects
      const stats = [];
      for (const project of assignedProjects) {
        const projectStats = await storage.getProjectStats(project.id);
        if (projectStats) {
          stats.push(projectStats);
        }
      }

      res.json({
        partner: {
          ...partner,
          user
        },
        stats: {
          totalProfit: partner.totalProfit,
          paidProfit: profits.filter(p => p.isPaid).reduce((sum, p) => sum + parseFloat(p.amount), 0).toString(),
          pendingProfit: profits.filter(p => !p.isPaid).reduce((sum, p) => sum + parseFloat(p.amount), 0).toString(),
          totalEmployees: (await storage.getPartnerEmployees(partner.id)).length
        },
        projects: assignedProjects.map(project => {
          const projectStat = stats.find(s => s.projectId === project.id);
          return {
            ...project,
            performanceStats: projectStat || null
          };
        }),
        maintenanceLogs: maintenanceLogs.slice(0, 10).map(log => {
          const project = assignedProjects.find(p => p.id === log.projectId);
          return {
            ...log,
            project: project ? { nameEn: project.nameEn, nameAr: project.nameAr } : null
          };
        }),
        profits,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
      res.status(500).json({ message: "Failed to fetch dashboard data" });
    }
  });

  // Notification routes
  app.get('/api/notifications', requirePartner, async (req: any, res) => {
    try {
      const partnerId = req.session.partnerId;
      const partner = await storage.getPartnerById(partnerId);
      if (!partner) {
        return res.status(404).json({ message: "Partner not found" });
      }

      const notifications = await storage.getUserNotifications(partner.userId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  app.patch('/api/notifications/:id/read', requirePartner, async (req, res) => {
    try {
      const notification = await storage.markNotificationAsRead(req.params.id);
      if (!notification) {
        return res.status(404).json({ message: "Notification not found" });
      }
      res.json(notification);
    } catch (error) {
      console.error("Error marking notification as read:", error);
      res.status(500).json({ message: "Failed to update notification" });
    }
  });

  app.patch('/api/notifications/read-all', requirePartner, async (req: any, res) => {
    try {
      const partnerId = req.session.partnerId;
      const partner = await storage.getPartnerById(partnerId);
      if (!partner) {
        return res.status(404).json({ message: "Partner not found" });
      }

      await storage.markAllNotificationsAsRead(partner.userId);
      res.json({ message: "All notifications marked as read" });
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      res.status(500).json({ message: "Failed to update notifications" });
    }
  });

  app.delete('/api/notifications/:id', requirePartner, async (req, res) => {
    try {
      await storage.deleteNotification(req.params.id);
      res.json({ message: "Notification deleted successfully" });
    } catch (error) {
      console.error("Error deleting notification:", error);
      res.status(500).json({ message: "Failed to delete notification" });
    }
  });

  app.get('/api/admin/notifications', isAdmin, async (req, res) => {
    try {
      const adminId = req.session.adminId!;
      const notifications = await storage.getAdminNotifications(adminId);
      res.json(notifications);
    } catch (error) {
      console.error("Error fetching admin notifications:", error);
      res.status(500).json({ message: "Failed to fetch notifications" });
    }
  });

  // Employee routes
  app.get('/api/employees', requirePartner, async (req: any, res) => {
    try {
      const partnerId = req.session.partnerId;

      const employees = await storage.getPartnerEmployees(partnerId);
      res.json(employees);
    } catch (error) {
      console.error("Error fetching employees:", error);
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  app.post('/api/employees', requirePartner, async (req: any, res) => {
    try {
      const partnerId = req.session.partnerId;

      const employee = await storage.createEmployee({
        ...req.body,
        partnerId,
      });
      res.status(201).json(employee);
    } catch (error) {
      console.error("Error creating employee:", error);
      res.status(500).json({ message: "Failed to create employee" });
    }
  });

  app.patch('/api/employees/:id', requirePartner, async (req, res) => {
    try {
      const employee = await storage.updateEmployee(req.params.id, req.body);
      if (!employee) {
        return res.status(404).json({ message: "Employee not found" });
      }
      res.json(employee);
    } catch (error) {
      console.error("Error updating employee:", error);
      res.status(500).json({ message: "Failed to update employee" });
    }
  });

  app.delete('/api/employees/:id', requirePartner, async (req, res) => {
    try {
      await storage.deleteEmployee(req.params.id);
      res.json({ message: "Employee deleted successfully" });
    } catch (error) {
      console.error("Error deleting employee:", error);
      res.status(500).json({ message: "Failed to delete employee" });
    }
  });

  app.get('/api/admin/employees', isAdmin, async (req, res) => {
    try {
      const employees = await storage.getAllEmployees();
      res.json(employees);
    } catch (error) {
      console.error("Error fetching all employees:", error);
      res.status(500).json({ message: "Failed to fetch employees" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}