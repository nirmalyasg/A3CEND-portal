import { db } from './server/db.ts';
import { clientCompanies, engagements, engagementCoachees, engagementInvoices } from './shared/schema.ts';

async function createSampleData() {
  console.log('Creating sample engagement data...');

  try {
    // Create sample client companies
    const companies = await db.insert(clientCompanies).values([
      {
        name: 'Tech Innovations Inc',
        description: 'Leading technology company specializing in AI and machine learning solutions',
        industry: 'Technology',
        website: 'https://techinnovations.com',
        address: {
          street: '123 Tech Street',
          city: 'San Francisco',
          state: 'CA',
          country: 'USA',
          zipCode: '94102'
        },
        contactInfo: {
          primaryContact: 'John Smith',
          email: 'john.smith@techinnovations.com',
          phone: '+1-555-123-4567'
        },
        status: 'active',
        createdAt: new Date(),
      },
      {
        name: 'Global Consulting Group',
        description: 'Strategic consulting firm helping organizations transform their operations',
        industry: 'Consulting',
        website: 'https://globalconsulting.com',
        address: {
          street: '456 Business Ave',
          city: 'New York',
          state: 'NY',
          country: 'USA',
          zipCode: '10001'
        },
        contactInfo: {
          primaryContact: 'Sarah Johnson',
          email: 'sarah.johnson@globalconsulting.com',
          phone: '+1-555-987-6543'
        },
        status: 'active',
        createdAt: new Date(),
      },
      {
        name: 'Healthcare Solutions Ltd',
        description: 'Healthcare technology company improving patient care through innovative solutions',
        industry: 'Healthcare',
        website: 'https://healthcaresolutions.com',
        address: {
          street: '789 Medical Way',
          city: 'Boston',
          state: 'MA',
          country: 'USA',
          zipCode: '02101'
        },
        contactInfo: {
          primaryContact: 'Dr. Michael Brown',
          email: 'michael.brown@healthcaresolutions.com',
          phone: '+1-555-456-7890'
        },
        status: 'active',
        createdAt: new Date(),
      }
    ]).returning();

    console.log('Created client companies:', companies);

    // Assuming coach ID 2 (Nirmalya Sengupta) exists
    const coachId = 2;
    
    // Create sample engagements
    const engagementData = await db.insert(engagements).values([
      {
        coachId: coachId,
        clientCompanyId: companies[0].id,
        title: 'Executive Leadership Development Program',
        description: 'Comprehensive leadership development program for C-suite executives',
        type: 'executive-coaching',
        status: 'active',
        startDate: new Date('2025-01-15'),
        endDate: new Date('2025-06-15'),
        contractDetails: {
          duration: '6 months',
          deliverables: ['Monthly coaching sessions', 'Leadership assessment', 'Development plan'],
          terms: 'Monthly coaching sessions with quarterly reviews'
        },
        financialInfo: {
          totalAmount: 50000,
          currency: 'USD',
          paymentTerms: 'Monthly payments of $8,333'
        },
        notes: 'Focus on strategic thinking and team leadership',
        createdAt: new Date(),
      },
      {
        coachId: coachId,
        clientCompanyId: companies[1].id,
        title: 'Team Performance Enhancement',
        description: 'Team coaching program to improve collaboration and performance',
        type: 'team-coaching',
        status: 'active',
        startDate: new Date('2025-02-01'),
        endDate: new Date('2025-07-31'),
        contractDetails: {
          duration: '6 months',
          deliverables: ['Bi-weekly team sessions', 'Individual coaching', 'Performance metrics'],
          terms: 'Bi-weekly team sessions with monthly individual coaching'
        },
        financialInfo: {
          totalAmount: 75000,
          currency: 'USD',
          paymentTerms: 'Quarterly payments of $25,000'
        },
        notes: 'Focus on communication and conflict resolution',
        createdAt: new Date(),
      },
      {
        coachId: coachId,
        clientCompanyId: companies[2].id,
        title: 'Healthcare Leadership Initiative',
        description: 'Specialized coaching for healthcare leaders during organizational transformation',
        type: 'leadership-development',
        status: 'active',
        startDate: new Date('2025-03-01'),
        endDate: new Date('2025-12-31'),
        contractDetails: {
          duration: '10 months',
          deliverables: ['Monthly leadership coaching', 'Change management support', 'Team workshops'],
          terms: 'Monthly coaching with quarterly workshops'
        },
        financialInfo: {
          totalAmount: 100000,
          currency: 'USD',
          paymentTerms: 'Monthly payments of $10,000'
        },
        notes: 'Focus on change management and healthcare-specific challenges',
        createdAt: new Date(),
      }
    ]).returning();

    console.log('Created engagements:', engagementData);

    // Create sample invoices
    const invoiceData = await db.insert(engagementInvoices).values([
      {
        engagementId: engagementData[0].id,
        invoiceNumber: 'INV-2025-001',
        description: 'Monthly coaching services - January 2025',
        amount: 8333,
        currency: 'USD',
        status: 'paid',
        issueDate: new Date('2025-01-31'),
        dueDate: new Date('2025-02-15'),
        paidDate: new Date('2025-02-10'),
        lineItems: [
          {
            description: 'Executive coaching sessions',
            quantity: 4,
            unitPrice: 2083.25,
            total: 8333
          }
        ],
        notes: 'Payment received on time',
        createdAt: new Date(),
      },
      {
        engagementId: engagementData[1].id,
        invoiceNumber: 'INV-2025-002',
        description: 'Quarterly team coaching services - Q1 2025',
        amount: 25000,
        currency: 'USD',
        status: 'sent',
        issueDate: new Date('2025-03-31'),
        dueDate: new Date('2025-04-30'),
        lineItems: [
          {
            description: 'Team coaching sessions',
            quantity: 12,
            unitPrice: 2083.33,
            total: 25000
          }
        ],
        notes: 'Awaiting payment',
        createdAt: new Date(),
      },
      {
        engagementId: engagementData[2].id,
        invoiceNumber: 'INV-2025-003',
        description: 'Monthly healthcare leadership coaching - March 2025',
        amount: 10000,
        currency: 'USD',
        status: 'draft',
        issueDate: new Date('2025-03-31'),
        dueDate: new Date('2025-04-15'),
        lineItems: [
          {
            description: 'Healthcare leadership coaching',
            quantity: 1,
            unitPrice: 10000,
            total: 10000
          }
        ],
        notes: 'Draft invoice - review before sending',
        createdAt: new Date(),
      }
    ]).returning();

    console.log('Created invoices:', invoiceData);

    console.log('\n✅ Sample engagement data created successfully!');
    console.log('\nSummary:');
    console.log(`- Created ${companies.length} client companies`);
    console.log(`- Created ${engagementData.length} engagements`);
    console.log(`- Created ${invoiceData.length} invoices`);

  } catch (error) {
    console.error('Error creating sample data:', error);
  }
}

createSampleData().then(() => {
  console.log('Script completed');
  process.exit(0);
}).catch(error => {
  console.error('Script failed:', error);
  process.exit(1);
});