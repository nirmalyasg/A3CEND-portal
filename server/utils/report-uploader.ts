import { uploadFileToS3 } from './s3';

/**
 * Uploads a PDF report to S3 and returns the URL
 * @param pdfBuffer The PDF file as a buffer
 * @param username The username of the user the report belongs to
 * @param userId The ID of the user the report belongs to
 * @param reportType The type of report (e.g. '360-assessment')
 * @param reportId A unique identifier for the report
 * @returns The URL of the uploaded file
 */
export async function uploadReportToS3(
  pdfBuffer: Buffer,
  username: string,
  userId: number,
  reportType: string,
  reportId: string | number
): Promise<string | null> {
  try {
    const safeUsername = username.toLowerCase().replace(/[^a-z0-9]/g, '-');
    const timestamp = Date.now();
    const fileName = `${reportType}-report-${reportId}-${timestamp}.pdf`;
    const fileKey = `Assessment Reports/${safeUsername}_${userId}/${fileName}`;
    
    console.log(`Uploading report to S3: ${fileKey}`);
    
    const result = await uploadFileToS3(
      pdfBuffer,
      fileKey,
      'application/pdf',
      false
    );
    
    if (!result) {
      console.error(`Failed to upload report to S3: ${fileKey}`);
      return null;
    }
    
    console.log(`Successfully uploaded report to S3: ${fileKey}`);
    return result.url;
  } catch (error) {
    console.error('Error uploading report to S3:', error);
    return null;
  }
}