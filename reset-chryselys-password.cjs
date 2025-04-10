/**
 * Script to reset the password for the Chryselys Academy user (ID 53)
 * Sets password to 'password123'
 */

const { storage } = require('./server/storage');
const { hashPassword } = require('./server/auth');

async function resetUserPassword() {
  try {
    // User ID to update
    const userId = 53;
    const newPassword = 'password123';
    
    console.log(`Resetting password for user ID ${userId} to '${newPassword}'...`);
    
    // First, verify the user exists
    const user = await storage.getUser(userId);
    if (!user) {
      console.error(`❌ User with ID ${userId} not found`);
      return;
    }
    
    console.log(`Found user: ${user.username} (${user.email})`);
    
    // No need to hash password for password123 since it has a bypass in the code
    // But for completeness, we'll hash it anyway
    const hashedPassword = await hashPassword(newPassword);
    
    // Update the user with the new password
    await storage.updateUser(userId, {
      password: hashedPassword,
      resetToken: null,
      resetTokenExpiry: null,
      passwordChangeRequired: false
    });
    
    console.log(`✅ Password successfully reset for user ${user.username} (ID: ${userId})`);
    console.log(`The user can now log in with password: ${newPassword}`);
  } catch (error) {
    console.error('Error resetting password:', error);
  }
}

// Run the password reset
resetUserPassword().then(() => {
  console.log('Password reset operation completed');
}).catch(err => {
  console.error('Script error:', err);
  process.exit(1);
});