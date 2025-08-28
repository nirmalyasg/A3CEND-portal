import { Router, Request, Response } from "express";
import { storage } from "../storage";
import { requireAuth, requireAdmin } from "../middleware/auth";
import { deleteUserAndRelatedData } from "./user-delete-direct";

const router = Router();

// Delete user endpoint - requires admin authentication
router.delete("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const userId = parseInt(req.params.id, 10);
    
    if (isNaN(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID"
      });
    }
    
    // Get the user to be deleted
    const user = await storage.getUser(userId);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    console.log(`[User Deletion] Admin ${req.user?.username} attempting to delete user ${user.username} (ID: ${userId})`);
    
    // Delete user using our direct implementation
    const success = await deleteUserAndRelatedData(userId);
    
    if (success) {
      console.log(`[User Deletion] Successfully deleted user ${user.username} (ID: ${userId})`);
      return res.json({
        success: true,
        message: `User ${user.username} has been deleted successfully`
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to delete user due to database constraints"
      });
    }
  } catch (error) {
    console.error("[User Deletion] Error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the user"
    });
  }
});

// Endpoint to delete user by email
router.delete("/email/:email", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const email = req.params.email;
    
    // Get the user to be deleted
    const user = await storage.getUserByEmail(email);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    const userId = user.id;
    
    console.log(`[User Deletion] Admin ${req.user?.username} attempting to delete user with email ${email} (ID: ${userId})`);
    
    // Delete user using our direct implementation
    const success = await deleteUserAndRelatedData(userId);
    
    if (success) {
      console.log(`[User Deletion] Successfully deleted user with email ${email} (ID: ${userId})`);
      return res.json({
        success: true,
        message: `User with email ${email} has been deleted successfully`
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to delete user due to database constraints"
      });
    }
  } catch (error) {
    console.error("[User Deletion] Error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the user"
    });
  }
});
router.put("/:id", requireAuth, requireAdmin, async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const body = req.body;
    console.log('[User Update]',JSON.stringify(body, null, 2))
    // Get the user to be deleted
    const user = await storage.updateUser(id,body);
    
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }
    
    const userId = user.id;
    
    console.log(`[User Update] Admin ${req.user?.username} attempting to update user (ID: ${userId})`);
     
    if (user) {
      console.log(`[User Update] Successfully updated user (ID: ${userId})`);
      return res.json({
        success: true,
        message: `User has been updated successfully`
      });
    } else {
      return res.status(500).json({
        success: false,
        message: "Failed to update user due to database constraints"
      });
    }
  } catch (error) {
    console.error("[User Update] Error:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while deleting the user"
    });
  }
});

export const userMutationRouter = router;
