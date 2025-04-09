import React, { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { getEmbedUrl } from '@/lib/video-utils';
import { 
  File, 
  FileText, 
  Link as LinkIcon, 
  FileCode, 
  Video, 
  Image, 
  AlertTriangle, 
  Loader2,
  CheckCircle,
  Table,
  FileX,
  ChevronDown,
  ChevronUp,
  Trash2
} from 'lucide-react';

interface ContentItemProps {
  content: {
    id: number;
    courseId: number;
    title: string;
    description?: string;
    contentType: string;
    category: string;
    url?: string;
    fileKey?: string;
    summary?: string;
    status?: string; // Changed from enum to string to fix type issues
    error?: string;
    isRequired: boolean;
    metadata?: {
      fileSize?: number;
      mimeType?: string;
      fileName?: string;
      [key: string]: any;
    };
  };
  isAdmin?: boolean;
}

export const CourseContentItem: React.FC<ContentItemProps> = ({ content, isAdmin }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [generating, setGenerating] = useState(false);
  const [showFullSummary, setShowFullSummary] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollCountRef = useRef(0);
  
  // Function to truncate text with character count
  const truncateText = (text: string, maxLength: number = 300) => {
    if (!text || text.length <= maxLength) return { truncatedText: text, hasMore: false };
    
    // Find a good break point near the maxLength
    const breakPoint = text.lastIndexOf(' ', maxLength);
    const actualBreakPoint = breakPoint > 0 ? breakPoint : maxLength;
    
    return { 
      truncatedText: text.substring(0, actualBreakPoint) + '...', 
      hasMore: true 
    };
  };
  
  // Process summary for display with truncation
  const processedSummary = content.summary ? truncateText(content.summary, 300) : null;
  
  // Process the fileKey to handle both old and new path formats
  const fileKeyExists = !!content.fileKey;
  
  // Debug the content object to see what's available
  useEffect(() => {
    console.log(`CourseContentItem: ${content.id} - ${content.title}`, {
      hasFileKey: fileKeyExists,
      fileKey: content.fileKey,
      status: content.status
    });
  }, [content.id, content.fileKey, content.status]);
  
  // Set up polling when a summary is being generated
  useEffect(() => {
    // Start polling if the content is in processing state or we triggered generation
    if (content.status === 'processing' || generating) {
      // Clear any existing polling
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      
      // Reset poll count
      pollCountRef.current = 0;
      
      // Set up polling every 3 seconds
      pollingIntervalRef.current = setInterval(() => {
        console.log(`Polling for updates on content ID: ${content.id}, attempt ${pollCountRef.current + 1}`);
        queryClient.invalidateQueries({ queryKey: [`/api/courses/${content.courseId}/content`] });
        
        // Increment poll count
        pollCountRef.current += 1;
        
        // Stop polling after 20 attempts (60 seconds) or if we have a summary or status is completed/error
        if (pollCountRef.current >= 20 || 
            content.summary || 
            content.status === 'completed' || 
            content.status === 'error') {
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setGenerating(false);
        }
      }, 3000);
    } else if (pollingIntervalRef.current && !generating) {
      // If we have content.status and it's not processing, stop polling
      const isProcessing = content.status === 'processing';
      if (!isProcessing) {
        // Clean up polling when not needed
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    }
    
    // Clean up on unmount
    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
    };
  }, [content.status, content.id, content.summary, generating, queryClient, content.courseId]);
  
  // Mutation for deleting content
  const deleteContentMutation = useMutation({
    mutationFn: async () => {
      try {
        console.log(`Deleting content ID: ${content.id}, title: ${content.title}`);
        
        const response = await fetch(`/api/courses/${content.courseId}/content/${content.id}`, {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        // Check if response is OK before trying to parse JSON
        if (!response.ok) {
          const errorText = await response.text();
          console.error('Server error response:', errorText);
          throw new Error(`Server error: ${response.status} ${response.statusText}`);
        }
        
        // Try to parse the JSON response
        let data;
        try {
          data = await response.json();
          console.log(`Delete response:`, data);
        } catch (parseError) {
          console.error('Error parsing JSON response:', parseError);
          // If the response is not JSON but status is OK, consider it a success
          if (response.ok) {
            return { success: true, message: 'Content deleted successfully' };
          }
          throw new Error('Invalid server response format');
        }
        
        if (!data.success) {
          throw new Error(data.message || 'Failed to delete content');
        }
        
        return data;
      } catch (error) {
        console.error('Error deleting content:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: 'Content Deleted',
        description: 'The content has been removed from the course.',
        duration: 3000
      });
      
      // Invalidate the query to refresh the course content list
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${content.courseId}/content`] });
    },
    onError: (error) => {
      console.error('Content deletion error:', error);
      toast({
        title: 'Deletion Failed',
        description: error instanceof Error ? error.message : 'Could not delete content',
        variant: 'destructive',
        duration: 5000
      });
    }
  });

  // Mutation for generating summary
  const generateSummaryMutation = useMutation({
    mutationFn: async () => {
      setGenerating(true);
      console.log(`Starting summary generation for content ID: ${content.id}, title: ${content.title}`);
      
      try {
        const response = await fetch(`/api/courses/${content.courseId}/content/${content.id}/summarize`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        const data = await response.json();
        console.log(`Summary generation response:`, data);
        
        if (!data.success) {
          throw new Error(data.message || 'Failed to start summary generation');
        }
        
        return data;
      } catch (error) {
        console.error('Error generating summary:', error);
        throw error;
      }
    },
    onSuccess: () => {
      toast({
        title: 'Summary Generation Started',
        description: 'The system is analyzing the document to generate a summary. This may take a few moments.',
        duration: 5000
      });
      
      // First check is done immediately, others will be handled by the polling useEffect
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: [`/api/courses/${content.courseId}/content`] });
      }, 1000);
    },
    onError: (error) => {
      console.error('Summary generation error:', error);
      toast({
        title: 'Summary Generation Failed',
        description: error instanceof Error ? error.message : 'Could not generate summary',
        variant: 'destructive',
        duration: 5000
      });
      setGenerating(false);
    }
  });
  
  // Helper function to get the appropriate icon based on content type or mime type
  const getIcon = () => {
    // Check if it's a video content type first
    if (content.contentType === 'video') {
      return <Video className="h-5 w-5 text-blue-500" />;
    }
    
    // Otherwise check mime type for document content
    const mimeType = content.metadata?.mimeType?.toLowerCase() || '';
    
    if (mimeType.includes('pdf')) {
      return <FileText className="h-5 w-5 text-red-500" />;
    } else if (mimeType.includes('video')) {
      return <Video className="h-5 w-5 text-blue-500" />;
    } else if (mimeType.includes('image')) {
      return <Image className="h-5 w-5 text-green-500" />;
    } else if (mimeType.includes('word') || mimeType.includes('office')) {
      return <FileText className="h-5 w-5 text-blue-700" />;
    } else if (mimeType.includes('excel') || mimeType.includes('spreadsheet')) {
      return <Table className="h-5 w-5 text-green-700" />;
    } else if (mimeType.includes('audio')) {
      return <FileX className="h-5 w-5 text-purple-500" />;
    } else if (mimeType.includes('code') || mimeType.includes('json') || mimeType.includes('xml')) {
      return <FileCode className="h-5 w-5 text-yellow-600" />;
    }
    
    // Default file icon
    return <File className="h-5 w-5 text-slate-500" />;
  };
  
  // Helper function to format file size
  const formatFileSize = (sizeInBytes?: number) => {
    if (!sizeInBytes) return 'Unknown size';
    if (sizeInBytes < 1024) return `${sizeInBytes} bytes`;
    if (sizeInBytes < 1024 * 1024) return `${(sizeInBytes / 1024).toFixed(1)} KB`;
    return `${(sizeInBytes / (1024 * 1024)).toFixed(1)} MB`;
  };
  
  // Get the current processing status
  const getStatusBadge = () => {
    if (content.status === 'processing') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
          Processing
        </span>
      );
    } else if (content.status === 'error') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
          <AlertTriangle className="h-3 w-3 mr-1" />
          Error
        </span>
      );
    } else if (content.status === 'completed') {
      return (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
          <CheckCircle className="h-3 w-3 mr-1" />
          Processed
        </span>
      );
    }
    return null;
  };
  
  return (
    <div className="flex flex-col p-4 rounded-lg border">
      <div className="flex items-start space-x-4">
        <div className="flex-shrink-0">
          {getIcon()}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-medium text-gray-900">{content.title}</h4>
            <div className="flex items-center space-x-2">
              {getStatusBadge()}
              {content.isRequired && (
                <span className="px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                  Required
                </span>
              )}
              {content.metadata?.fileSize && (
                <span className="text-xs text-muted-foreground font-medium">
                  {formatFileSize(content.metadata.fileSize)}
                </span>
              )}
            </div>
          </div>
          
          {content.description && (
            <p className="mt-1 text-sm text-gray-500">{content.description}</p>
          )}
          
          {/* Display document summary if available, or show a placeholder during processing */}
          {content.summary ? (
            <div className="mt-3 p-4 bg-slate-50 rounded text-sm text-slate-700">
              <div className="font-medium mb-2 flex items-center justify-between">
                <div className="flex items-center">
                  <span className="mr-2">Summary</span>
                  <CheckCircle className="h-3 w-3 text-green-500" />
                </div>
                {processedSummary?.hasMore && (
                  <Button 
                    variant="ghost"
                    size="sm"
                    className="px-2 py-1 h-auto text-xs font-medium text-blue-600" 
                    onClick={() => setShowFullSummary(!showFullSummary)}
                  >
                    {showFullSummary ? (
                      <><ChevronUp className="h-3 w-3 mr-1" /> Show Less</>
                    ) : (
                      <><ChevronDown className="h-3 w-3 mr-1" /> Show More</>
                    )}
                  </Button>
                )}
              </div>
              <div className="summary-content prose prose-sm prose-slate max-w-none">
                {(showFullSummary ? content.summary : processedSummary?.truncatedText || content.summary).split('\n\n').map((paragraph, i) => {
                  // Check if this is a section header (has ** at the beginning)
                  if (/^\*\*.*?\*\*:?$/.test(paragraph)) {
                    const headerText = paragraph.replace(/\*\*/g, '').replace(/:$/, '');
                    return (
                      <h4 key={i} className="font-semibold text-slate-800 mt-3 mb-2">{headerText}</h4>
                    );
                  }
                  // Check if paragraph contains a list but might start with a heading
                  else if (/\d+\.\s/.test(paragraph) || /[-•*]\s/.test(paragraph)) {
                    // Check if paragraph starts with a bold header
                    const hasHeader = /^\*\*(.*?)\*\*/.test(paragraph);
                    let header = null;
                    let listContent = paragraph;
                    
                    // Extract header if present
                    if (hasHeader) {
                      const match = paragraph.match(/^\*\*(.*?)\*\*\s*:?\s*([\s\S]*)/);
                      if (match) {
                        header = match[1];
                        listContent = match[2].trim();
                      }
                    }
                    
                    // Determine if it's a numbered or bulleted list
                    const isNumbered = /\d+\.\s/.test(listContent);
                    
                    // Split the content by line breaks to separate list items
                    const items = listContent.split('\n').map(line => line.trim()).filter(Boolean);
                    
                    return (
                      <div key={i} className="mb-3">
                        {header && (
                          <h4 className="font-semibold text-slate-800 mb-1">{header}:</h4>
                        )}
                        <ul className={`${isNumbered ? 'list-decimal' : 'list-disc'} ml-5 space-y-1.5`}>
                          {items.map((item, j) => {
                            // Clean up the list item, removing the marker
                            let cleanItem = item;
                            if (isNumbered) {
                              cleanItem = item.replace(/^\d+\.\s*/, '');
                            } else {
                              cleanItem = item.replace(/^[-•*]\s*/, '');
                            }
                            
                            // Handle bold text in list items
                            if (cleanItem.includes('**')) {
                              const formattedText = cleanItem.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
                              return <li key={j} className="pl-1" dangerouslySetInnerHTML={{ __html: formattedText }} />;
                            }
                            
                            return <li key={j} className="pl-1">{cleanItem}</li>;
                          })}
                        </ul>
                      </div>
                    );
                  } 
                  // Handle paragraphs with bold text or formatting
                  else if (paragraph.includes('**') || paragraph.includes('__')) {
                    // Replace markdown-style formatting with HTML
                    const formattedText = paragraph
                      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                      .replace(/__(.*?)__/g, '<strong>$1</strong>')
                      .replace(/\*(.*?)\*/g, '<em>$1</em>')
                      .replace(/_(.*?)_/g, '<em>$1</em>');
                    
                    return <p key={i} className="mb-3" dangerouslySetInnerHTML={{ __html: formattedText }} />;
                  } 
                  // Regular paragraph
                  else {
                    return <p key={i} className="mb-3">{paragraph}</p>;
                  }
                })}
              </div>
            </div>
          ) : (content.status === 'processing' || generating) && (
            <div className="mt-3 p-4 bg-slate-50 rounded text-sm text-slate-700">
              <div className="font-medium mb-2 flex items-center">
                <span className="mr-2">Summary</span>
                <Loader2 className="h-3 w-3 animate-spin text-blue-500" />
              </div>
              <p className="text-slate-400 italic">Generating summary, please wait... 
                <span className="ml-1 text-xs text-blue-500">
                  (This may take 15-60 seconds for large documents)
                </span>
              </p>
            </div>
          )}
          
          {/* Display embedded video for video content type */}
          {content.contentType === 'video' && content.url && (
            <div className="mt-4 w-full">
              <div className="relative w-full pt-[56.25%] overflow-hidden rounded-lg shadow-md">
                <iframe
                  src={getEmbedUrl(content.url || '')}
                  className="absolute top-0 left-0 w-full h-full border-0"
                  title={content.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          )}
          
          {/* Display basic file information */}
          {content.metadata ? (
            <div className="mt-2 text-xs text-muted-foreground">
              {content.metadata.fileName && <span>Filename: {content.metadata.fileName}</span>}
            </div>
          ) : null}
          
          <div className="flex flex-wrap items-center gap-4 mt-4">
            {/* Access buttons based on content type */}
            {content.contentType === 'video' && content.url ? (
              <Button 
                asChild 
                variant="default" 
                size="sm" 
                className="bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm"
              >
                <a
                  href={content.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center"
                >
                  <Video className="mr-2 h-4 w-4" />
                  Watch Original Video
                </a>
              </Button>
            ) : content.url ? (
              <Button 
                asChild 
                variant="default" 
                size="sm" 
                className="bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm"
              >
                <a
                  href={content.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center"
                >
                  <LinkIcon className="mr-2 h-4 w-4" />
                  Access Content
                </a>
              </Button>
            ) : content.fileKey && (
              <Button 
                asChild 
                variant="default" 
                size="sm" 
                className="bg-blue-600 hover:bg-blue-700 rounded-md shadow-sm"
              >
                <a
                  href={`/api/content/${content.id}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center"
                >
                  <File className="mr-2 h-4 w-4" />
                  Download Content
                </a>
              </Button>
            )}
            
            {/* Debug info for file path troubleshooting */}
            {content.fileKey && (
              <div className="text-xs text-slate-400 mt-1">
                File path: {content.fileKey.startsWith('a3cendkb/') ? 'Old format (a3cendkb prefix)' : 'New format (courses/ only)'}
              </div>
            )}
            
            {/* Display the Generate Summary button with improved visibility/state handling */}
            {content.fileKey && (
              <>
                {/* Add debug log to see if this section is being rendered */}
                {console.log(`Content fileKey present: ${content.fileKey}, status: ${content.status || 'not set'}`)}
                {content.status === 'processing' || generating || generateSummaryMutation.isPending ? (
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={true}
                    className="text-xs"
                  >
                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                    Generating Summary...
                  </Button>
                ) : !content.summary && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => generateSummaryMutation.mutate()}
                    className="text-xs"
                  >
                    <FileText className="h-3 w-3 mr-1" />
                    Generate Summary
                  </Button>
                )}
              </>
            )}
            
            {/* Delete button for admin users */}
            {isAdmin && (
              <Button
                variant="destructive"
                size="icon"
                onClick={() => {
                  if (window.confirm(`Are you sure you want to delete "${content.title}"? This will permanently remove the file from the system.`)) {
                    deleteContentMutation.mutate();
                  }
                }}
                className="ml-auto h-8 w-8"
                disabled={deleteContentMutation.isPending}
                title="Delete content"
              >
                {deleteContentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </Button>
            )}
            
            {/* Show error details if there was an error */}
            {content.status === 'error' && content.error && (
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <AlertTriangle className="h-4 w-4 text-red-500 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{content.error}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CourseContentItem;