import { Express, Request, Response } from 'express';
import { db } from '../db';
import { eq, sql } from 'drizzle-orm';
import { noteTemplates, insertNoteTemplateSchema, updateNoteTemplateSchema } from '@shared/schema';

export function registerNoteTemplateRoutes(app: Express) {
  // Get all note templates
  app.get('/api/note-templates', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const { category, templateType, isActive } = req.query;
      
      let query = db.select().from(noteTemplates);
      
      // Apply filters
      const conditions = [];
      if (category) {
        conditions.push(eq(noteTemplates.category, category as string));
      }
      if (templateType) {
        conditions.push(eq(noteTemplates.templateType, templateType as string));
      }
      if (isActive !== undefined) {
        conditions.push(eq(noteTemplates.isActive, isActive === 'true'));
      }
      
      if (conditions.length > 0) {
        query = query.where(sql.and(...conditions));
      }
      
      const templates = await query.orderBy(noteTemplates.createdAt);
      
      res.json({ success: true, data: templates });
    } catch (error) {
      console.error('Error fetching note templates:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch note templates' });
    }
  });

  // Get a specific note template
  app.get('/api/note-templates/:id', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const { id } = req.params;
      
      const template = await db
        .select()
        .from(noteTemplates)
        .where(eq(noteTemplates.id, parseInt(id)))
        .limit(1);
      
      if (!template.length) {
        return res.status(404).json({ success: false, message: 'Template not found' });
      }
      
      res.json({ success: true, data: template[0] });
    } catch (error) {
      console.error('Error fetching note template:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch note template' });
    }
  });

  // Create a new note template
  app.post('/api/note-templates', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const validationResult = insertNoteTemplateSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request body',
          errors: validationResult.error.errors,
        });
      }

      const templateData = {
        ...validationResult.data,
        createdBy: req.user.id,
        createdAt: new Date(),
      };

      const [newTemplate] = await db
        .insert(noteTemplates)
        .values(templateData)
        .returning();
      
      res.status(201).json({ success: true, data: newTemplate });
    } catch (error) {
      console.error('Error creating note template:', error);
      res.status(500).json({ success: false, message: 'Failed to create note template' });
    }
  });

  // Update a note template
  app.put('/api/note-templates/:id', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const { id } = req.params;
      const validationResult = updateNoteTemplateSchema.safeParse(req.body);
      
      if (!validationResult.success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid request body',
          errors: validationResult.error.errors,
        });
      }

      const updateData = {
        ...validationResult.data,
        updatedAt: new Date(),
      };

      const [updatedTemplate] = await db
        .update(noteTemplates)
        .set(updateData)
        .where(eq(noteTemplates.id, parseInt(id)))
        .returning();
      
      if (!updatedTemplate) {
        return res.status(404).json({ success: false, message: 'Template not found' });
      }
      
      res.json({ success: true, data: updatedTemplate });
    } catch (error) {
      console.error('Error updating note template:', error);
      res.status(500).json({ success: false, message: 'Failed to update note template' });
    }
  });

  // Delete a note template
  app.delete('/api/note-templates/:id', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const { id } = req.params;
      
      const [deletedTemplate] = await db
        .delete(noteTemplates)
        .where(eq(noteTemplates.id, parseInt(id)))
        .returning();
      
      if (!deletedTemplate) {
        return res.status(404).json({ success: false, message: 'Template not found' });
      }
      
      res.json({ success: true, message: 'Template deleted successfully' });
    } catch (error) {
      console.error('Error deleting note template:', error);
      res.status(500).json({ success: false, message: 'Failed to delete note template' });
    }
  });

  // Increment usage count for a template
  app.post('/api/note-templates/:id/use', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const { id } = req.params;
      
      const [updatedTemplate] = await db
        .update(noteTemplates)
        .set({ 
          usageCount: sql`${noteTemplates.usageCount} + 1`,
          updatedAt: new Date(),
        })
        .where(eq(noteTemplates.id, parseInt(id)))
        .returning();
      
      if (!updatedTemplate) {
        return res.status(404).json({ success: false, message: 'Template not found' });
      }
      
      res.json({ success: true, data: updatedTemplate });
    } catch (error) {
      console.error('Error updating template usage:', error);
      res.status(500).json({ success: false, message: 'Failed to update template usage' });
    }
  });

  // Get template categories
  app.get('/api/note-templates/categories', async (req: Request, res: Response) => {
    try {
      // @ts-ignore - User is added by authentication middleware
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      const categories = [
        { value: 'coaching_summary', label: 'Coaching Summary' },
        { value: 'feedback_report', label: 'Feedback Report' },
        { value: 'action_plan', label: 'Action Plan' },
        { value: 'progress_review', label: 'Progress Review' },
        { value: 'custom', label: 'Custom' },
      ];
      
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Error fetching template categories:', error);
      res.status(500).json({ success: false, message: 'Failed to fetch template categories' });
    }
  });
}