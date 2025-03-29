/**
 * OpenAI Whisper-based audio transcription utility
 * For processing meeting recordings and generating text transcripts
 */
import OpenAI from 'openai';
import fs from 'fs';
import { Readable } from 'stream';
import { finished } from 'stream/promises';
import { promisify } from 'util';
import path from 'path';
import os from 'os';
import axios from 'axios';

// Initialize the OpenAI client with API key from environment variables
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

/**
 * Downloads a file from a URL to a local temporary directory
 * @param fileUrl The URL of the file to download
 * @returns The path to the downloaded file
 */
async function downloadFile(fileUrl: string): Promise<string> {
  const tempDir = os.tmpdir();
  const tempFilePath = path.join(tempDir, `recording-${Date.now()}.webm`);
  
  const writer = fs.createWriteStream(tempFilePath);
  const response = await axios({
    url: fileUrl,
    method: 'GET',
    responseType: 'stream'
  });
  
  response.data.pipe(writer);
  await finished(writer);
  
  return tempFilePath;
}

/**
 * Transcribes an audio file using OpenAI Whisper
 * @param filePath Path to the audio file
 * @returns Transcribed text
 */
export async function transcribeAudioFile(filePath: string): Promise<string> {
  try {
    console.log(`Transcribing audio file: ${filePath}`);
    
    // Create a readable stream from the file
    const fileStream = fs.createReadStream(filePath);
    
    // Call OpenAI's transcription API
    const transcription = await openai.audio.transcriptions.create({
      file: fileStream as any, // Type casting to satisfy OpenAI SDK requirements
      model: "whisper-1",
      language: "en", // Set to English, can be made configurable
      response_format: "text"
    });
    
    console.log(`Transcription complete, length: ${transcription.length} characters`);
    return transcription;
  } catch (error) {
    console.error('Error transcribing audio file:', error);
    throw error;
  } finally {
    // Clean up the temporary file
    try {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        console.log(`Deleted temporary file: ${filePath}`);
      }
    } catch (cleanupError) {
      console.error('Error cleaning up temporary file:', cleanupError);
    }
  }
}

/**
 * Transcribes an audio file from a URL using OpenAI Whisper
 * @param audioFileUrl URL to the audio file
 * @returns Transcribed text
 */
export async function transcribeAudioFromUrl(audioFileUrl: string): Promise<string> {
  try {
    // First download the file to a temporary location
    const localFilePath = await downloadFile(audioFileUrl);
    
    // Then transcribe the downloaded file
    const transcription = await transcribeAudioFile(localFilePath);
    
    return transcription;
  } catch (error) {
    console.error('Error transcribing audio from URL:', error);
    throw error;
  }
}

/**
 * Formats the raw Whisper transcription text with speaker identification
 * @param transcriptText The raw transcript from Whisper
 * @param participantNames Optional list of participant names for better formatting
 * @returns Formatted transcript with speaker identification if possible
 */
export function formatWhisperTranscript(
  transcriptText: string, 
  participantNames: string[] = []
): string {
  // Split into paragraphs and process each one
  const paragraphs = transcriptText.split('\n\n');
  
  // Try to detect speaker patterns like "Speaker: Text" or "[Speaker] Text"
  const formattedParagraphs = paragraphs.map(paragraph => {
    const timestamp = new Date().toISOString().replace('T', ' ').substring(0, 19);
    
    // Check for existing speaker patterns
    const speakerMatch = paragraph.match(/^(.*?):\s(.*)$/);
    if (speakerMatch) {
      const [_, speaker, text] = speakerMatch;
      return `[${timestamp}] ${speaker}: ${text}`;
    }
    
    const bracketMatch = paragraph.match(/^\[(.*?)\]\s(.*)$/);
    if (bracketMatch) {
      const [_, speaker, text] = bracketMatch;
      return `[${timestamp}] ${speaker}: ${text}`;
    }
    
    // If no pattern detected, mark as unknown speaker
    return `[${timestamp}] Unknown Speaker: ${paragraph}`;
  });
  
  return formattedParagraphs.join('\n\n');
}