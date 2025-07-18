// Test script to verify invitation flow
async function testInvitationFlow() {
  console.log('Testing invitation flow...');
  
  // Get the invite token from the test invitation
  const token = 'f5450a3dfb13e83600aed00ca91ee9fbf3e2e3803182b2fe6bb2d8ab3f4a5e92a';
  
  try {
    // 1. Test getting invitation details
    const inviteResponse = await fetch(`http://localhost:5000/api/coaching-companies/invite/${token}`);
    const inviteData = await inviteResponse.json();
    
    console.log('Invitation details:', inviteData);
    
    if (inviteData.success) {
      console.log('✅ Invitation found successfully');
      console.log('Company ID:', inviteData.data.companyId);
      console.log('Coach Name:', inviteData.data.name);
      console.log('Status:', inviteData.data.status);
    } else {
      console.log('❌ Failed to fetch invitation:', inviteData.message);
    }
    
  } catch (error) {
    console.error('Error testing invitation:', error);
  }
}

testInvitationFlow();