import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { 
  clientCompanies, 
  engagements, 
  engagementInvoices, 
  engagementCoachees 
} from './shared/schema.js';

// Create database connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

async function createSampleData() {
  try {
    console.log('Creating sample client company...');
    
    // Create a sample client company
    const [clientCompany] = await db
      .insert(clientCompanies)
      .values({
        name: 'Tech Innovations Inc.',
        description: 'Leading technology company specializing in AI and machine learning solutions',
        industry: 'Technology',
        website: 'https://techinnovations.com',
        status: 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    console.log('Created client company:', clientCompany);

    // Create a sample engagement
    const [engagement] = await db
      .insert(engagements)
      .values({
        coachId: 2, // Assuming coach ID 2 exists
        clientCompanyId: clientCompany.id,
        title: 'Executive Leadership Development Program',
        description: 'Comprehensive leadership coaching program for senior executives',
        type: 'Group Coaching',
        status: 'active',
        startDate: new Date('2025-01-01'),
        endDate: new Date('2025-06-30'),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    console.log('Created engagement:', engagement);

    // Create sample invoices
    const [invoice] = await db
      .insert(engagementInvoices)
      .values({
        engagementId: engagement.id,
        invoiceNumber: `INV-${Date.now()}`,
        description: 'Q1 Leadership Coaching Sessions',
        amount: 15000,
        currency: 'USD',
        status: 'sent',
        issueDate: new Date('2025-01-15'),
        dueDate: new Date('2025-02-15'),
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning();

    console.log('Created invoice:', invoice);

    // Create sample coachee
    const [coachee] = await db
      .insert(engagementCoachees)
      .values({
        engagementId: engagement.id,
        userId: 21, // Assuming user ID 21 exists
        assignedAt: new Date(),
      })
      .returning();

    console.log('Created coachee assignment:', coachee);

    console.log('✅ Sample data created successfully!');
    console.log('Now you can:');
    console.log('1. Go to Coach Dashboard');
    console.log('2. Click on "Engagements" tab');
    console.log('3. Look for "Executive Leadership Development Program"');
    console.log('4. Click the "View Details" button');
    console.log('5. Explore all the enhanced features!');

  } catch (error) {
    console.error('Error creating sample data:', error);
  } finally {
    await pool.end();
  }
}

createSampleData();