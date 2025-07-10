/**
 * Simple test script to verify engagement system functionality
 * This tests both company and engagement creation via API
 */

const testCompanyData = {
  name: "Test Company Ltd",
  description: "A test company for engagement testing",
  industry: "Technology",
  website: "https://testcompany.com",
  status: "active"
};

const testEngagementData = {
  coachId: 2,
  clientCompanyId: 1, // Will be updated after company creation
  title: "Executive Leadership Program",
  description: "Comprehensive leadership development engagement",
  type: "individual",
  status: "active",
  startDate: "2025-07-15",
  endDate: "2025-12-15",
  notes: "Initial test engagement"
};

async function testEngagementSystem() {
  const baseUrl = 'http://localhost:5000';
  
  console.log('🧪 Testing Engagement Management System...\n');
  
  try {
    // Test 1: Create Company
    console.log('📦 Creating test company...');
    const companyResponse = await fetch(`${baseUrl}/api/engagement/client-companies`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(testCompanyData)
    });
    
    if (!companyResponse.ok) {
      const error = await companyResponse.text();
      console.error('❌ Company creation failed:', error);
      return;
    }
    
    const newCompany = await companyResponse.json();
    console.log('✅ Company created successfully:', newCompany.name);
    
    // Test 2: Create Engagement
    console.log('\n🤝 Creating test engagement...');
    const engagementData = {
      ...testEngagementData,
      clientCompanyId: newCompany.id
    };
    
    const engagementResponse = await fetch(`${baseUrl}/api/engagement/engagements`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(engagementData)
    });
    
    if (!engagementResponse.ok) {
      const error = await engagementResponse.text();
      console.error('❌ Engagement creation failed:', error);
      return;
    }
    
    const newEngagement = await engagementResponse.json();
    console.log('✅ Engagement created successfully:', newEngagement.title);
    
    // Test 3: Fetch all companies
    console.log('\n📋 Fetching all companies...');
    const companiesResponse = await fetch(`${baseUrl}/api/engagement/client-companies`);
    const companies = await companiesResponse.json();
    console.log(`✅ Found ${companies.length} companies`);
    
    // Test 4: Fetch all engagements
    console.log('\n📋 Fetching all engagements...');
    const engagementsResponse = await fetch(`${baseUrl}/api/engagement/engagements`);
    const engagements = await engagementsResponse.json();
    console.log(`✅ Found ${engagements.length} engagements`);
    
    console.log('\n🎉 All tests passed! Engagement system is working correctly.');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

// Only run if called directly
if (require.main === module) {
  testEngagementSystem();
}

module.exports = testEngagementSystem;