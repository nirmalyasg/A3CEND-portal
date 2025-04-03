/**
 * Test script to verify direct file upload to S3 without summarization
 * This will upload a sample text file to the a3cendkb/courses path
 */
const fs = require('fs');
const path = require('path');
const https = require('https');
const FormData = require('form-data');

// Use axios instead of node-fetch since node-fetch is ESM-only
const axios = require('axios');

async function testFileUpload() {
  console.log('🔍 Testing direct file upload without summarization...');
  
  // Create a sample text file with content
  const sampleFileName = 'sample-test-file.txt';
  const sampleFilePath = path.join(__dirname, sampleFileName);
  const fileContent = 'This is a sample test file to verify direct upload to S3 without summarization.\n' +
    'The file should be uploaded to the a3cendkb/courses path in S3.\n' +
    'File created at: ' + new Date().toISOString();
  
  // Write the file to disk
  try {
    fs.writeFileSync(sampleFilePath, fileContent);
    console.log(`✅ Created sample file at: ${sampleFilePath}`);
  } catch (error) {
    console.error('❌ Error creating sample file:', error);
    return;
  }
  
  // Create form data for upload
  const form = new FormData();
  form.append('title', 'Test File Upload');
  form.append('description', 'Testing direct S3 upload without summarization');
  form.append('category', 'Test');
  form.append('isRequired', 'false');
  form.append('file', fs.createReadStream(sampleFilePath));
  
  // Send the upload request
  try {
    // Use the course ID of an existing course (update this if needed)
    const courseId = 11;
    console.log(`🚀 Uploading test file to course ID: ${courseId}...`);
    
    // Create an agent that ignores SSL errors (useful in development)
    const agent = new https.Agent({
      rejectUnauthorized: false
    });
    
    // Session cookie if available (for authenticated requests)
    const cookies = fs.existsSync('./cookies.txt') 
      ? fs.readFileSync('./cookies.txt', 'utf8').trim()
      : '';
    
    // Send the upload request using axios
    const response = await axios.post(
      `http://localhost:5000/api/courses/${courseId}/content`, 
      form, 
      {
        headers: {
          ...form.getHeaders(),
          ...(cookies ? { 'Cookie': cookies } : {})
        },
        httpsAgent: agent,
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
        timeout: 60000 // 60 seconds timeout
      }
    );
    
    // Get the result directly from response.data with axios
    const result = response.data;
    console.log('✅ Upload response:', JSON.stringify(result, null, 2));
    
    // Check if the upload was successful
    if (result.success) {
      console.log('✅ File uploaded successfully!');
      if (result.data?.url) {
        console.log('📎 File URL:', result.data.url);
      }
      if (result.data?.fileKey) {
        console.log('🔑 File key:', result.data.fileKey);
        console.log('🔍 Verify this path contains "a3cendkb/courses/"');
      }
    } else {
      console.error('❌ Upload failed:', result.message);
    }
    
  } catch (error) {
    console.error('❌ Error during file upload:', error);
  } finally {
    // Clean up the sample file
    try {
      fs.unlinkSync(sampleFilePath);
      console.log(`🧹 Cleaned up sample file: ${sampleFilePath}`);
    } catch (cleanupError) {
      console.error('⚠️ Error cleaning up sample file:', cleanupError);
    }
  }
}

// Execute the test
testFileUpload().catch(console.error);