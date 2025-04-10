import { Router } from 'express';
import { storage } from '../storage';
import { hashPassword } from '../auth';
import { createUserSession, destroySession, getCurrentUser, SessionData } from '../utils/session';

const router = Router();

// Login route
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const user = await storage.getUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const hashedPassword = await hashPassword(password);
    if (hashedPassword !== user.password) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await createUserSession(req.session as SessionData, user.id, user.username, user.isAdmin);
    
    res.json({ 
      user: {
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin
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
    
    res.json({ 
      user: {
        id: user.id,
        username: user.username,
        isAdmin: user.isAdmin
      }
    });
  } catch (error) {
    console.error('Get session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
