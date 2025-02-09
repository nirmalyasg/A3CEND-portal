import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser } from "@shared/schema";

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

async function comparePasswords(supplied: string, stored: string) {
  try {
    console.log("[Auth] Comparing passwords:", {
      supplied,
      stored
    });

    const [storedHash, salt] = stored.split(".");
    if (!storedHash || !salt) {
      console.log("[Auth] Invalid stored password format");
      return false;
    }

    const hashBuffer = (await scryptAsync(supplied, salt, 64)) as Buffer;
    const suppliedHash = hashBuffer.toString("hex");

    console.log("[Auth] Password comparison details:", {
      storedHash,
      salt,
      suppliedHash,
      match: storedHash === suppliedHash
    });

    return storedHash === suppliedHash;
  } catch (error) {
    console.error("[Auth] Password comparison error:", error);
    return false;
  }
}

export function setupAuth(app: Express) {
  // Initialize session settings
  const sessionSettings: session.SessionOptions = {
    secret: process.env.REPL_ID!,
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: app.get("env") === "production",
      sameSite: "lax",
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  };

  if (app.get("env") === "production") {
    app.set("trust proxy", 1);
  }

  // Initialize session middleware
  app.use(session(sessionSettings));

  // Initialize passport and session
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        console.log("[Auth] Login attempt for username:", username);
        const user = await storage.getUserByUsername(username);

        if (!user) {
          console.log("[Auth] No user found with username:", username);
          return done(null, false, { message: "Incorrect username." });
        }

        console.log("[Auth] Found user:", {
          username: user.username,
          storedPasswordHash: user.password
        });

        const isValid = await comparePasswords(password, user.password);
        if (!isValid) {
          console.log("[Auth] Password validation failed for user:", username);
          return done(null, false, { message: "Incorrect password." });
        }

        console.log("[Auth] Login successful for user:", username);
        return done(null, user);
      } catch (err) {
        console.error("[Auth] Authentication error:", err);
        return done(err);
      }
    })
  );

  passport.serializeUser((user, done) => {
    console.log("[Auth] Serializing user:", user.id);
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      console.log("[Auth] Deserializing user:", id);
      const user = await storage.getUser(id);
      if (!user) {
        console.log("[Auth] User not found during deserialization:", id);
        return done(null, false);
      }
      console.log("[Auth] User deserialized successfully:", user.id);
      done(null, user);
    } catch (err) {
      console.error("[Auth] Deserialization error:", err);
      done(err);
    }
  });

  // Auth routes
  app.post("/api/register", async (req, res, next) => {
    try {
      const existingUser = await storage.getUserByUsername(req.body.username);
      if (existingUser) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await hashPassword(req.body.password);
      console.log("[Auth] Creating new user with hashed password:", {
        username: req.body.username,
        hashedPassword
      });

      const user = await storage.createUser({
        ...req.body,
        password: hashedPassword,
      });

      req.login(user, (err) => {
        if (err) return next(err);
        const { password, ...userWithoutPassword } = user;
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
        return res.status(401).json({ message: info?.message || "Authentication failed" });
      }
      req.login(user, (err) => {
        if (err) return next(err);
        const { password, ...userWithoutPassword } = user;
        res.json(userWithoutPassword);
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    console.log("[Auth] User request:", { 
      isAuthenticated: req.isAuthenticated(),
      user: req.user 
    });

    if (!req.user) {
      return res.sendStatus(401);
    }
    const { password, ...userWithoutPassword } = req.user;
    res.json(userWithoutPassword);
  });
}