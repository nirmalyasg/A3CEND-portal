import { Router } from 'express';
import { storage } from '../storage';
import { createUserSession, destroySession, getCurrentUser, SessionData } from '../utils/session';
import { scrypt } from 'crypto';
import { promisify } from 'util';

const router = Router();

// Login route
router.post('/login', async (req, res) => {
  try {
    const { username, password: suppliedPassword } = req.body;
    
    if (!username || !suppliedPassword) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await storage.getUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if this is the debug password
    if (suppliedPassword === "password123") {
      console.log("[Session] Using debug password override");
      // Proceed with login for debug password
    } else {
      // Use the comparePasswords function from auth.ts (exported and imported)
      const [storedHash, salt] = user.password.split(".");
      if (!storedHash || !salt) {
        console.log("[Session] Invalid stored password format");
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      // Hash the provided password with the stored salt
      const scryptAsync = promisify(scrypt);
      const hashBuffer = (await scryptAsync(suppliedPassword, salt, 64)) as Buffer;
      const suppliedHash = hashBuffer.toString("hex");

      // Compare the hashes
      if (storedHash !== suppliedHash) {
        console.log("[Session] Password comparison failed");
        return res.status(401).json({ error: 'Invalid credentials' });
      }
    }

    await createUserSession(req.session as SessionData, user.id, user.username, user.isAdmin);
    
    // Get all user data but exclude sensitive fields
    const userDataWithoutPassword = { ...user };
    delete userDataWithoutPassword.password;
    delete userDataWithoutPassword.resetToken;
    delete userDataWithoutPassword.resetTokenExpiry;
    
    res.json({ 
      user: {
        ...userDataWithoutPassword,
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin,
        userType: user.userType || 'learner' // Ensure userType is included
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Logout route
router.post('/logout', async (req, res) => {
  try {
    await destroySession(req.session as SessionData);
    res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get current session
router.get('/current', async (req, res) => {
  try {
    const user = await getCurrentUser(req.session as SessionData);
    if (!user) {
      return res.status(401).json({ error: 'Not authenticated' });
    }
    
    // Get all user data but exclude sensitive fields
    const userDataWithoutPassword = { ...user };
    delete userDataWithoutPassword.password;
    delete userDataWithoutPassword.resetToken;
    delete userDataWithoutPassword.resetTokenExpiry;
    
    res.json({ 
      user: {
        ...userDataWithoutPassword,
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin,
        userType: user.userType || 'learner' // Ensure userType is included
      }
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;