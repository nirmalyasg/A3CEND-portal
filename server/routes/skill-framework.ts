import { Router } from 'express';
import { db } from '../db';
import { roles } from '@shared/schema';
import { eq } from 'drizzle-orm';

const router = Router();

// Update the roles endpoint to properly handle department roles
router.get('/departments/:departmentId/roles', async (req, res) => {
  try {
    const { departmentId } = req.params;
    console.log('Fetching roles for department:', departmentId);

    const departmentRoles = await db.select({
      id: roles.id,
      name: roles.name,
      description: roles.description,
      departmentId: roles.departmentId,
    })
    .from(roles)
    .where(eq(roles.departmentId, parseInt(departmentId)));

    console.log('Found roles:', departmentRoles);
    res.json(departmentRoles);
  } catch (error) {
    console.error('Error fetching department roles:', error);
    res.status(500).json({ message: 'Failed to fetch roles' });
  }
});

export { router as skillFrameworkRouter };