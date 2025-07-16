/**
 * Script to update the engagement_invoices table with enhanced invoice fields
 * This will add comprehensive business details, tax information, and payment details
 */

const { neon } = require("@neondatabase/serverless");
require("dotenv").config();

const sql = neon(process.env.DATABASE_URL);

async function updateInvoiceSchema() {
  console.log("Updating engagement_invoices table schema...");
  
  try {
    // Add business details columns
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS business_name TEXT,
      ADD COLUMN IF NOT EXISTS business_address JSONB,
      ADD COLUMN IF NOT EXISTS business_phone TEXT,
      ADD COLUMN IF NOT EXISTS business_email TEXT,
      ADD COLUMN IF NOT EXISTS business_website TEXT
    `;
    
    // Add service provider details
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS provider_name TEXT DEFAULT 'A3cend Learning Management',
      ADD COLUMN IF NOT EXISTS provider_address JSONB,
      ADD COLUMN IF NOT EXISTS provider_phone TEXT,
      ADD COLUMN IF NOT EXISTS provider_email TEXT,
      ADD COLUMN IF NOT EXISTS provider_website TEXT
    `;
    
    // Add payment details
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS payment_account_number TEXT,
      ADD COLUMN IF NOT EXISTS payment_account_name TEXT,
      ADD COLUMN IF NOT EXISTS payment_bank_name TEXT,
      ADD COLUMN IF NOT EXISTS payment_bank_code TEXT,
      ADD COLUMN IF NOT EXISTS payment_instructions TEXT
    `;
    
    // Add tax information
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS tax_rate INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS tax_amount INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS gst_number TEXT,
      ADD COLUMN IF NOT EXISTS tax_number TEXT
    `;
    
    // Add engagement and service details
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS engagement_title TEXT,
      ADD COLUMN IF NOT EXISTS engagement_type TEXT,
      ADD COLUMN IF NOT EXISTS service_description TEXT
    `;
    
    // Add enhanced totals and terms
    await sql`
      ALTER TABLE engagement_invoices 
      ADD COLUMN IF NOT EXISTS subtotal_amount INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS total_amount INTEGER DEFAULT 0,
      ADD COLUMN IF NOT EXISTS terms_and_conditions TEXT
    `;
    
    // Update existing invoices with default values
    await sql`
      UPDATE engagement_invoices 
      SET 
        business_name = COALESCE(business_name, recipient_name),
        provider_name = COALESCE(provider_name, 'A3cend Learning Management'),
        provider_email = COALESCE(provider_email, 'invoices@a3cend.com'),
        provider_address = COALESCE(provider_address, 
          '{"street": "123 Business Street", "city": "Business City", "state": "Business State", "zipCode": "12345", "country": "India"}'::jsonb),
        subtotal_amount = COALESCE(subtotal_amount, amount),
        total_amount = COALESCE(total_amount, amount),
        engagement_title = COALESCE(engagement_title, 'Professional Development Engagement'),
        engagement_type = COALESCE(engagement_type, 'coaching')
      WHERE business_name IS NULL OR subtotal_amount IS NULL OR total_amount IS NULL
    `;
    
    console.log("✅ Successfully updated engagement_invoices table schema");
    
  } catch (error) {
    console.error("❌ Error updating schema:", error);
  }
}

updateInvoiceSchema();