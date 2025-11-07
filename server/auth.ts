import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import {
  User as SelectUser,
  coaches,
  coachingCompanies,
  featureFlags,
  featureFlagControls,
  hrmsProfiles,
  companyCoaches,
} from "@shared/schema";
import {
  generateResetToken,
  validatePassword,
  isTokenValid,
} from "./utils/auth-utils";
import { requireAuth } from "./middleware/auth";
// Use the multi-provider email service with fallback capability
import { MultiProviderEmail } from "./utils/multi-provider-email";
import { db } from "./db";
import { eq, ne, and, or } from "drizzle-orm";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string) {
  try {
    const salt = randomBytes(16).toString("hex");
    const hash = (await scryptAsync(password, salt, 64)) as Buffer;
    const hashedPassword = hash.toString("hex");
    return `${hashedPassword}.${salt}`;
  } catch (error) {
    console.error("[Auth] Error hashing password:", error);
    throw error;
  }
}

/**
 * Assign default assessments to a user when they register
 * This function assigns assessments with IDs 11, 14, and 15 to all new learners
 */
async function assignDefaultAssessmentsToUser(userId: number) {
  try {
    // Define the default assessment IDs to assign
    const defaultAssessmentIds = [11, 14, 15];

    console.log(
      `[Auth] Assigning default assessments ${defaultAssessmentIds.join(", ")} to user ${userId}`,
    );

    // Loop through the default assessment IDs and assign each one
    for (const assessmentId of defaultAssessmentIds) {
      // Create the assignment data
      const assignmentData = {
        assessmentId,
        assignedToUserId: userId,
        assignedByUserId: 1, // System user (admin ID 1)
        status: "pending" as const,
        completedAt: null,
        expiresAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // Assign the assessment to the user
      const assignment = await storage.assignAssessmentToUser(assignmentData);
      console.log(
        `[Auth] Successfully assigned assessment ${assessmentId} to user ${userId}, assignment ID: ${assignment.id}`,
      );
    }

    console.log(
      `[Auth] Successfully assigned all default assessments to user ${userId}`,
    );
  } catch (error) {
    console.error(
      `[Auth] Error assigning default assessments to user ${userId}:`,
      error,
    );
    // Continue even if assessment assignment fails
  }
}

async function comparePasswords(supplied: string, stored: string) {
  try {
    // Normal password comparison logic
    const [storedHash, salt] = stored.split(".");
    if (!storedHash || !salt) {
      console.log("[Auth] Invalid stored password format");
      return false;
    }

    const hashBuffer = (await scryptAsync(supplied, salt, 64)) as Buffer;
    const suppliedHash = hashBuffer.toString("hex");

    console.log("[Auth] Password comparison complete");
    return storedHash === suppliedHash;
  } catch (error) {
    console.error("[Auth] Password comparison error:", error);
    return false;
  }
}

export function setupAuth(app: Express) {
  // Initialize passport
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log("[Auth] Login attempt for identifier:", username);

        // Try to find user by username first
        let user = await storage.getUserByUsername(username);

        // If not found by username, try by email
        if (!user) {
          console.log(
            "[Auth] No user found with username, trying email:",
            username,
          );
          user = await storage.getUserByEmail(username);
        }

        if (!user) {
          console.log("[Auth] No user found with username or email:", username);
          return done(null, false, {
            message: "Invalid username or password. Please try again.",
          });
        }

        console.log("[Auth] Found user:", {
          id: user.id,
          username: user.username,
        });

        const isValid = await comparePasswords(password, user.password);
        if (!isValid) {
          console.log("[Auth] Password validation failed for user:", username);
          return done(null, false, {
            message: "Invalid username or password. Please try again.",
          });
        }

        console.log("[Auth] Login successful for user:", username);
        return done(null, user);
      } catch (err) {
        console.error("[Auth] Authentication error:", err);
        return done(err);
      }
    }),
  );

  passport.serializeUser((user, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) {
        console.log("[Auth] User not found during deserialization:", id);
        return done(null, false);
      }
      done(null, user);
    } catch (err) {
      console.error("[Auth] Deserialization error:", err);
      done(err);
    }
  });

  // Auth routes
  app.post("/api/register", async (req, res, next) => {
    try {
      // Log the full registration request body (exclude password for security)
      const { password, ...safeData } = req.body;
      console.log("[Auth] Registration request:", JSON.stringify(safeData));

      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      // Validate email and user type
      if (!req.body.email) {
        return res.status(400).json({ message: "Email is required" });
      }

      if (
        !req.body.userType ||
        !["learner", "coach", "admin", "coaching_company"].includes(
          req.body.userType,
        )
      ) {
        return res.status(400).json({ message: "Valid user type is required" });
      }

      // Generate password reset token if password change is required
      let resetToken = null;
      let resetTokenExpiry = null;

      if (req.body.passwordChangeRequired) {
        const { token, expiresAt } = generateResetToken();
        resetToken = token;
        resetTokenExpiry = expiresAt;
      }

      const hashedPassword = await hashPassword(req.body.password);
      console.log("[Auth] Creating new user with username:", req.body.username);

      const user = await storage.createUser({
        ...req.body,
        password: hashedPassword,
        resetToken,
        resetTokenExpiry,
      });

      // Create HRMS profile and TMS profile for learners
      if (req.body.userType === "learner") {
        try {
          console.log("[Auth] Creating HRMS profile for learner:", user.id);

          // Create a unique employee ID based on username and timestamp
          const employeeId = `EMP-${req.body.username}-${Date.now()}`;

          // Create HRMS profile
          const firstName = req.body.displayName
            ? req.body.displayName.split(" ")[0]
            : req.body.username;
          const lastName =
            req.body.displayName && req.body.displayName.split(" ").length > 1
              ? req.body.displayName.split(" ").slice(1).join(" ")
              : "";

          // Log the incoming data
          console.log("[Auth] HRMS profile data:", {
            company: req.body.company,
            department: req.body.department,
            jobTitle: req.body.jobTitle,
          });
          const domain = req.body.email?.split?.("@")?.[1];
          const coachingCompany = await db
            .select()
            .from(coachingCompanies)
            .where(eq(coachingCompanies.domain, domain));
          console.log(
            "coachingCompany ",
            JSON.stringify(coachingCompany, null, 2),
          );
          const coachingCompanyId = coachingCompany[0]?.id;
          const hrmsProfile = await storage.createHrmsProfile({
            employeeId,
            firstName,
            lastName,
            email: req.body.email,
            phone: null,
            jobTitle: req.body.jobTitle || null,
            department: req.body.department || null,
            companyName: req.body.company || null,
            employmentStatus: "Active",
            hireDate: null,
            userId: user.id,
            extractedSkills: [],
            companyId: coachingCompanyId,
            createdAt: new Date(),
            updatedAt: new Date(),
          });

          // Create TMS profile linked to the HRMS profile
          console.log("[Auth] Creating TMS profile for learner:", employeeId);
          await storage.createTmsProfile({
            hrmsEmployeeId: employeeId,
            skills: [],
            careerAspirations: "",
            certifications: [],
            performanceRating: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          });

          // Assign default assessments to the new learner (IDs 11, 14, 15)
          // await assignDefaultAssessmentsToUser(user.id);

          console.log(
            "[Auth] Successfully created profiles for learner:",
            user.id,
          );
        } catch (profileError) {
          console.error(
            "[Auth] Error creating profiles for learner:",
            profileError,
          );
          // Continue even if profile creation fails
        }
      } else if (req.body.userType === "coach") {
        try {
          // Create a coach entry for this user
          console.log("[Auth] Creating coach profile for user:", user.id);

          // Check if a coach entry already exists
          const existingCoach = await db.query.coaches.findFirst({
            where: eq(coaches.userId, user.id),
          });

          if (!existingCoach) {
            // Create coach entry
            await storage.createCoach({
              userId: user.id,
              name: user.displayName || user.username,
              email: user.email,
              bio: `Coach profile for ${user.displayName || user.username}`,
              location: "Remote",
              expertiseAreas: ["Coaching", "Professional Development"],
              languages: ["English"],
              certifications: [],
              specializations: [],
              education: [],
              isActive: true,
              currency: "USD",
              availability: {
                availabilitySlots: [],
                recurringAvailability: [],
                generalAvailability: "Available upon request",
                timezone: "UTC",
              },
              createdAt: new Date(),
              updatedAt: new Date(),
            });

            console.log(
              "[Auth] Successfully created coach profile for user:",
              user.id,
            );
          } else {
            console.log(
              "[Auth] Coach profile already exists for user:",
              user.id,
            );
          }
        } catch (coachProfileError) {
          console.error(
            "[Auth] Error creating coach profile:",
            coachProfileError,
          );
          // Continue even if coach profile creation fails
        }
      }

      // Send registration email if password change is required
      if (req.body.passwordChangeRequired && resetToken) {
        try {
          console.log("[Auth] Sending registration email to", req.body.email);
          await MultiProviderEmail.sendRegistrationEmail(
            req.body.email,
            req.body.displayName || req.body.username,
            req.body.username,
            resetToken,
            req,
          );
          console.log(
            "[Auth] Registration email sent successfully to",
            req.body.email,
          );
        } catch (emailError) {
          console.error("[Auth] Error sending registration email:", emailError);
          // Continue even if the registration email fails
        }
      } else {
        // Send a welcome email if no password change is required
        try {
          console.log("[Auth] Sending welcome email to", req.body.email);
          await MultiProviderEmail.sendWelcomeEmail(
            req.body.email,
            req.body.displayName || req.body.username,
            req.body.username,
            req,
          );
          console.log("[Auth] Welcome email sent to", req.body.email);
        } catch (emailError) {
          console.error("[Auth] Error sending welcome email:", emailError);
          if (emailError instanceof Error) {
            console.error("[Auth] Error details:", emailError.message);
            console.error("[Auth] Error stack:", emailError.stack);
          }
          // Continue even if the welcome email fails
        }
      }

      req.login(user, (err) => {
        if (err) return next(err);
        const {
          password,
          resetToken,
          resetTokenExpiry,
          ...userWithoutPassword
        } = user;
        res.status(201).json(userWithoutPassword);
      });
    } catch (error) {
      console.error("[Auth] Registration error:", error);
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    passport.authenticate("local", (err, user, info) => {
      if (err) {
        console.error("[Auth] Login error:", err);
        return next(err);
      }
      if (!user) {
        return res
          .status(401)
          .json({ message: info?.message || "Authentication failed" });
      }
      const routePath = req.get("Referer") || "";
      console.log("routepath", routePath);
      // If user hit this endpoint from `/auth` page
      if (
        (user?.userType === "coach" || user?.userType === "coaching_company") &&
        routePath.includes("/auth")
      ) {
        return res
          .status(403)
          .json({ message: "Coaches cannot login from /auth" });
      }

      // If user hit this endpoint from `/coaching-company/register` page
      if (
        user?.userType === "learner" &&
        routePath.includes("/coaching-company/register")
      ) {
        return res.status(403).json({
          message: "Learners cannot login from /coaching-company/register",
        });
      }
      req.login(user, (err) => {
        if (err) return next(err);
        // Extract password and other sensitive data
        const {
          password,
          resetToken,
          resetTokenExpiry,
          ...userWithoutPassword
        } = user;

        // Add passwordChangeRequired flag to the response
        const passwordChangeRequired = user.passwordChangeRequired === true;

        res.json({
          ...userWithoutPassword,
          passwordChangeRequired,
          message: passwordChangeRequired
            ? "Please change your password to continue using the platform."
            : "Login successful",
        });
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    // Log the logout attempt
    console.log(
      "[Auth] Logout attempt for user:",
      req.user?.username || "unknown",
    );

    // Handle the case where there's no session or user
    if (!req.isAuthenticated() || !req.user) {
      console.log("[Auth] No authenticated user found during logout");
      return res
        .status(200)
        .json({ success: true, message: "No active session to logout" });
    }

    req.logout((err) => {
      if (err) {
        console.error("[Auth] Logout error:", err);
        return next(err);
      }
      console.log("[Auth] User successfully logged out");
      // Return a proper JSON response
      res.status(200).json({ success: true, message: "Logout successful" });
    });
  });

  // app.get("/api/user", async (req, res) => {
  //   if (!req.user) return res.sendStatus(401);

  //   const userId = req.user.id;

  //   try {
  //     // 1. Fetch all feature flags
  //     const allFeatures = await db.select().from(featureFlags);
  //     const profile = await db.select().from(hrmsProfiles).where(eq(hrmsProfiles.userId, userId))
  //     const companyId = profile[0]?.companyId

  //     // 2. Fetch feature flag controls for this user
  //     let userControls = []
  //     if(companyId){
  //       userControls = await db.select().from(featureFlagControls).where(eq(featureFlagControls.companyId, companyId))
  //     }else{

  //       userControls = await db
  //       .select()
  //       .from(featureFlagControls)
  //       .where(eq(featureFlagControls.userId, userId));
  //     }

  //     // 3. Build a features object with defaults
  //     const features: Record<string, boolean> = {};
  //     for (const feature of allFeatures) {
  //       const control = userControls.find(c => c.featureFlagId === feature.id);
  //       features[feature.name] = control ? control.isEnabled : true; // default true
  //     }

  //     // 4. Return user info + features
  //     const { password, resetToken, resetTokenExpiry, ...userWithoutPassword } = req.user;

  //     res.json({
  //       ...userWithoutPassword,
  //       features,
  //       passwordChangeRequired: req.user.passwordChangeRequired === true,
  //     });
  //   } catch (error) {
  //     console.error("[Auth] Error fetching user features:", error);
  //     res.status(500).json({ message: "Failed to fetch user features" });
  //   }
  // });
  app.get("/api/user", async (req, res) => {
    if (!req.user) return res.sendStatus(401);

    const userId = req.user.id;

    try {
      const userType = req.user?.userType;

      // 2️⃣ Determine companyId based on userType
      let companyId: number | null = null;

      if (userType === "learner") {
        const profile = await db
          .select({ companyId: hrmsProfiles.companyId })
          .from(hrmsProfiles)
          .where(eq(hrmsProfiles.userId, userId))
          .limit(1);
        companyId = profile[0]?.companyId ?? null;
      } else if (userType === "coach") {
        const coachCompany = await db
          .select({
            companyId: companyCoaches.companyId,
          })
          .from(coaches)
          .innerJoin(companyCoaches, eq(companyCoaches.coachId, coaches.id))
          .where(eq(coaches.userId, userId))
          .limit(1);

        companyId = coachCompany?.[0]?.companyId ?? null;
      } else if (userType === "coaching_company") {
        const coachingCompany = await db
          .select()
          .from(coachingCompanies)
          .where(eq(coachingCompanies.userId, userId))
          .limit(1);
        companyId = coachingCompany[0]?.id ?? null;
      }

      // 3️⃣ Fetch all available features
      const allFeatures = await db.select().from(featureFlags);

      // 4️⃣ Fetch company-level feature controls (higher precedence)
      let companyControls: (typeof featureFlagControls.$inferSelect)[] = [];
      if (companyId) {
        if (userType != "coaching_company") {
          companyControls = await db
            .select()
            .from(featureFlagControls)
            .where(
              and(
                eq(featureFlagControls.companyId, companyId),
                ne(featureFlagControls.userId, userId),
              ),
            );
        } else {
          companyControls = await db
            .select()
            .from(featureFlagControls)
            .where(eq(featureFlagControls.companyId, companyId));
        }
      }

      // 5️⃣ Fetch user-level feature controls (lower precedence)
      const userControls = await db
        .select()
        .from(featureFlagControls)
        .where(eq(featureFlagControls.userId, userId));

      // 6️⃣ Build merged features with precedence:
      //     company → user → default (true)
      const features: Record<string, boolean> = {};

      for (const feature of allFeatures) {
        const companyControl = companyControls.find(
          (c) => c.featureFlagId === feature.id,
        );
        const userControl = userControls.find(
          (c) => c.featureFlagId === feature.id,
        );

        if (companyControl) {
          features[feature.name] = companyControl.isEnabled;
        } else if (userControl) {
          features[feature.name] = userControl.isEnabled;
        } else {
          features[feature.name] = true; // default true
        }
      }

      // 7️⃣ Return user info + resolved feature flags
      const { password, resetToken, resetTokenExpiry, ...userWithoutPassword } =
        req.user;

      res.json({
        ...userWithoutPassword,
        companyId,
        features: userType === "admin" ? {} : features,
        passwordChangeRequired: req.user.passwordChangeRequired === true,
      });
    } catch (error) {
      console.error("[Auth] Error fetching user features:", error);
      res.status(500).json({ message: "Failed to fetch user features" });
    }
  });

  // Password reset request endpoint
  app.post("/api/request-password-reset", async (req, res) => {
    try {
      const { username, email } = req.body;

      if (!username && !email) {
        return res.status(400).json({
          success: false,
          message: "Either username or email is required",
        });
      }

      // Find user by username or email
      let user;
      if (username) {
        user = await storage.getUserByUsername(username);
      } else if (email) {
        user = await storage.getUserByEmail(email);
      }

      if (!user) {
        // For security reasons, don't reveal whether the user exists
        console.log(
          `[Auth] Password reset requested for non-existent user: ${username || email}`,
        );
        return res.json({
          success: true,
          message:
            "If an account exists with this information, a password reset link has been sent.",
        });
      }

      // Generate reset token
      const { token, expiresAt } = generateResetToken();

      // Update user with reset token
      await storage.updateUser(user.id, {
        resetToken: token,
        resetTokenExpiry: expiresAt,
      });

      // Log SMTP settings before sending email
      console.log(`[Auth] SMTP Configuration for password reset:
        Host: ${process.env.SMTP_HOST}
        Port: ${process.env.SMTP_PORT}
        User: ${process.env.SMTP_USER}
        Password Set: ${Boolean(process.env.SMTP_PASS)}
      `);

      // Send password reset email with request object for URL detection
      const emailResult = await MultiProviderEmail.sendPasswordResetEmail(
        user.email,
        user.displayName || user.username,
        user.username,
        token,
        req,
      );

      // Check if email was sent successfully
      if (!emailResult) {
        console.error(
          "[Auth] Failed to send password reset email to",
          user.email,
        );
        return res.status(500).json({
          success: false,
          message:
            "Failed to send password reset email. Please try again later or contact support.",
        });
      }

      // Email was sent successfully
      console.log(
        `[Auth] Password reset email sent successfully to ${user.email}`,
      );
      res.json({
        success: true,
        message: "Password reset email sent",
      });
    } catch (error) {
      console.error("[Auth] Password reset request error:", error);
      res.status(500).json({
        success: false,
        message: "An error occurred while processing your request",
      });
    }
  });

  // Password reset endpoint
  app.post("/api/reset-password", async (req, res) => {
    try {
      const { username, token, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({
          success: false,
          message: "Username and password are required",
        });
      }

      // Get user by username
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(400).json({
          success: false,
          message: "Invalid username",
        });
      }

      // Check if reset is from a required password change (first login)
      const isPasswordChangeRequired = user.passwordChangeRequired === true;

      // If this is not a required password change, validate the token
      if (!isPasswordChangeRequired) {
        // Validate token
        if (!token) {
          return res.status(400).json({
            success: false,
            message: "Reset token is required",
          });
        }

        if (user.resetToken !== token) {
          return res.status(400).json({
            success: false,
            message: "Invalid reset token",
          });
        }

        // Check if token is expired
        if (!isTokenValid(user.resetTokenExpiry)) {
          return res.status(400).json({
            success: false,
            message: "Reset token has expired",
          });
        }
      }

      // Validate password
      const passwordValidation = validatePassword(password);
      if (!passwordValidation.isValid) {
        return res.status(400).json({
          success: false,
          message: passwordValidation.message,
        });
      }

      // Hash new password
      const hashedPassword = await hashPassword(password);

      // Update user
      await storage.updateUser(user.id, {
        password: hashedPassword,
        resetToken: null,
        resetTokenExpiry: null,
        passwordChangeRequired: false,
      });

      res.json({
        success: true,
        message: "Password has been reset successfully",
      });
    } catch (error) {
      console.error("[Auth] Password reset error:", error);
      res.status(500).json({
        success: false,
        message: "An error occurred while resetting your password",
      });
    }
  });
  // app.use("/api", requireAuth);
}
