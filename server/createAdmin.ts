
import { storage } from "./storage";
import bcrypt from "bcryptjs";

async function createAdmin() {
  try {
    const username = "admin";
    const password = "admin123"; // Change this password after first login
    
    // Check if admin already exists
    const existingAdmin = await storage.getAdminByUsername(username);
    if (existingAdmin) {
      console.log("Admin user already exists");
      return;
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create admin user
    await storage.createAdmin({
      username,
      password: hashedPassword,
    });

    console.log("Admin user created successfully!");
    console.log("Username:", username);
    console.log("Password:", password);
    console.log("Please change the password after first login");
  } catch (error) {
    console.error("Error creating admin:", error);
  }
  process.exit(0);
}

createAdmin();
