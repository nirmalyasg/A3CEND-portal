// Script to check assessment report directly from database
import { pool } from './server/db.ts';

async function checkAssessmentReport() {
  try {
    console.log('Checking assessment report data from database...');
    
    const client = await pool.connect();
    try {
      // Get assessment report record
      const reportResult = await client.query(
        'SELECT * FROM assessment_reports WHERE id = 1'
      );
      
      if (reportResult.rowCount === 0) {
        console.log('No report with ID 1 found');
        return;
      }
      
      const report = reportResult.rows[0];
      console.log('Report record:', {
        id: report.id,
        assessment_id: report.assessment_id,
        employee_id: report.employee_id,
        status: report.status,
        generated_at: report.generated_at
      });
      
      // Check if report_data is JSON or string
      if (typeof report.report_data === 'string') {
        try {
          const parsedData = JSON.parse(report.report_data);
          console.log('Report data structure (parsed from string):', Object.keys(parsedData));
          // Log first question if it exists
          if (parsedData.questionDetails && parsedData.questionDetails.length > 0) {
            console.log('First question:', parsedData.questionDetails[0]);
          }
        } catch (err) {
          console.log('Report data is not valid JSON string:', report.report_data.substring(0, 100) + '...');
        }
      } else {
        console.log('Report data structure (already object):', Object.keys(report.report_data));
        // Log first question if it exists
        if (report.report_data.questionDetails && report.report_data.questionDetails.length > 0) {
          console.log('First question:', report.report_data.questionDetails[0]);
        }
      }
      
      // Check assessment table for additional data
      const assessmentResult = await client.query(
        'SELECT * FROM assessments WHERE id = $1',
        [report.assessment_id]
      );
      
      if (assessmentResult.rowCount > 0) {
        const assessment = assessmentResult.rows[0];
        console.log('Assessment record:', {
          id: assessment.id,
          title: assessment.title,
          description: assessment.description,
          status: assessment.status,
          created_at: assessment.created_at
        });
      }
      
    } finally {
      client.release();
    }
    
  } catch (error) {
    console.error('Error checking assessment report:', error);
  }
}

checkAssessmentReport();