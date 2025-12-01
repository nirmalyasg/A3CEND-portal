import React, { useState, useEffect, useRef } from 'react';
import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { getEmbedUrl } from '@/lib/video-utils';
import { apiRequest } from '@/lib/queryClient';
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
  Trash2,
  Play,
  Pause,
  Eye,
  EyeOff
} from 'lucide-react';

interface ContentProgress {
  progressPercentage: number;
  watchTime: number;
  completed: boolean;
  lastAccessedAt: string | null;
}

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
  
  // Progress tracking state
  const [watchTime, setWatchTime] = useState(0);
  const [isVideoVisible, setIsVideoVisible] = useState(false);
  const [isTrackingActive, setIsTrackingActive] = useState(false);
  const [localProgress, setLocalProgress] = useState(0);
  const videoRef = useRef<HTMLIFrameElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const watchTimeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const lastProgressUpdateRef = useRef(0);
  
  // Fetch content progress
  const { data: progressData, isLoading: progressLoading } = useQuery({
    queryKey: [`/api/content-progress/content/${content.id}`],
    enabled: true,
  });
  
  const currentProgress: ContentProgress = progressData?.data || {
    progressPercentage: 0,
    watchTime: 0,
    completed: false,
    lastAccessedAt: null,
  };
  
  // Update progress mutation
  const updateProgressMutation = useMutation({
    mutationFn: async (progressData: { progressPercentage: number; watchTime?: number; completed?: boolean }) => {
      return await apiRequest(`/api/content-progress/content/${content.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          contentId: content.id,
          ...progressData,
        }),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/content-progress/content/${content.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${content.courseId}`] });
    },
    onError: (error) => {
      console.error('Error updating progress:', error);
      toast({
        title: 'Progress Update Failed',
        description: 'Could not update your progress. Please try again.',
        variant: 'destructive',
      });
    }
  });
  
  // Mark complete mutation
  const markCompleteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest(`/api/content-progress/content/${content.id}/complete`, {
        method: 'POST',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/content-progress/content/${content.id}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${content.courseId}`] });
      toast({
        title: 'Content Completed',
        description: 'Great job! You have completed this content.',
      });
    },
    onError: (error) => {
      console.error('Error marking complete:', error);
      toast({
        title: 'Completion Failed',
        description: 'Could not mark content as complete. Please try again.',
        variant: 'destructive',
      });
    }
  });
  
  // Automatic video tracking with intersection observer
  const startVideoTracking = () => {
    if (content.contentType === 'video' && !watchTimeIntervalRef.current) {
      setIsTrackingActive(true);
      watchTimeIntervalRef.current = setInterval(() => {
        setWatchTime(prev => {
          const newTime = prev + 1;
          
          // Update progress every 30 seconds of watch time
          if (newTime - lastProgressUpdateRef.current >= 30) {
            const estimatedDuration = content.metadata?.estimatedDuration || 600; // 10 minutes default
            const progressPercentage = Math.min(100, Math.round((newTime / estimatedDuration) * 100));
            
            updateProgressMutation.mutate({
              progressPercentage,
              watchTime: newTime,
            });
            
            lastProgressUpdateRef.current = newTime;
          }
          
          return newTime;
        });
      }, 1000);
    }
  };
  
  const stopVideoTracking = () => {
    setIsTrackingActive(false);
    if (watchTimeIntervalRef.current) {
      clearInterval(watchTimeIntervalRef.current);
      watchTimeIntervalRef.current = null;
    }
  };

  // Automatic video visibility tracking
  useEffect(() => {
    if (!videoContainerRef.current || content.contentType !== 'video') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const isVisible = entry.isIntersecting && entry.intersectionRatio >= 0.6;
          setIsVideoVisible(isVisible);
          
          // Use watchTimeIntervalRef to check active state instead of stale React state
          if (isVisible && !watchTimeIntervalRef.current) {
            // Auto-start tracking when video is 60% visible and not already tracking
            startVideoTracking();
            console.log(`Auto-started tracking video: ${content.title}`);
          } else if (!isVisible && watchTimeIntervalRef.current) {
            // Auto-stop tracking when video goes out of view and currently tracking
            stopVideoTracking();
            console.log(`Auto-stopped tracking video: ${content.title}`);
          }
        });
      },
      {
        threshold: [0, 0.6, 1.0], // Track when 60% or more is visible
        rootMargin: '-50px' // Require video to be clearly in view
      }
    );

    observer.observe(videoContainerRef.current);

    return () => {
      observer.disconnect();
      stopVideoTracking();
    };
  }, [content.contentType, content.title]);
  
  // Handle page visibility changes to pause tracking when tab is not active
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && watchTimeIntervalRef.current) {
        // Pause tracking when tab becomes hidden
        stopVideoTracking();
        console.log(`Paused video tracking due to tab becoming hidden: ${content.title}`);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [content.title]);
  
  // Handle content access tracking
  const handleContentAccess = () => {
    if (currentProgress.progressPercentage === 0) {
      updateProgressMutation.mutate({
        progressPercentage: 5, // Mark as started
        watchTime: 0,
      });
    }
  };
  
  // Initialize watch time from saved progress
  useEffect(() => {
    if (currentProgress.watchTime > 0) {
      setWatchTime(currentProgress.watchTime);
      setLocalProgress(currentProgress.progressPercentage);
    }
  }, [currentProgress.watchTime, currentProgress.progressPercentage]);
  
  // Clean up intervals on unmount
  useEffect(() => {
    return () => {
      stopVideoTracking();
    };
  }, []);
  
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
              {/* Progress Badge */}
              {currentProgress.completed ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Completed
                </span>
              ) : currentProgress.progressPercentage > 0 ? (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  <Play className="h-3 w-3 mr-1" />
                  {currentProgress.progressPercentage}%
                </span>
              ) : null}
              
              {getStatusBadge()}

              {/* Access content button */}
              <div className="flex items-center space-x-2">
                {content.contentType === 'video' && content.url ? (
                  <Button 
                    asChild 
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 bg-blue-50 text-blue-600 hover:bg-blue-100"
                    onClick={handleContentAccess}
                  >
                    <a
                      href={content.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Video className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : content.url ? (
                  <Button 
                    asChild 
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 bg-blue-50 text-blue-600 hover:bg-blue-100"
                    onClick={handleContentAccess}
                  >
                    <a
                      href={content.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <LinkIcon className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                ) : content.fileKey && (
                  <Button 
                    asChild 
                    variant="outline"
                    size="sm"
                    className="h-8 px-3 bg-blue-50 text-blue-600 hover:bg-blue-100"
                    onClick={handleContentAccess}
                  >
                    <a
                      href={`/api/content/${content.id}/download`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <File className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                )}
                
                {/* Mark Complete Button */}
                {!currentProgress.completed && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => markCompleteMutation.mutate()}
                    disabled={markCompleteMutation.isPending}
                    className="h-8 px-3 bg-green-50 text-green-600 hover:bg-green-100"
                    data-testid="button-mark-complete"
                  >
                    {markCompleteMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <>
                        <CheckCircle className="h-3.5 w-3.5 mr-1" />
                        Mark Complete
                      </>
                    )}
                  </Button>
                )}

                {/* Delete button for admin users */}
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      if (window.confirm(`Are you sure you want to delete "${content.title}"? This will permanently remove the file from the system.`)) {
                        deleteContentMutation.mutate();
                      }
                    }}
                    className="h-8 w-8 rounded-full hover:bg-red-50 hover:text-red-600 border-none"
                    disabled={deleteContentMutation.isPending}
                  >
                    {deleteContentMutation.isPending ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                  </Button>
                )}
              </div>
            </div>
          </div>
          
          {content.description && (
            <p className="mt-1 text-sm text-gray-500">{content.description}</p>
          )}
          
          {/* Progress Bar */}
          {(currentProgress.progressPercentage > 0 || currentProgress.watchTime > 0) && (
            <div className="mt-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-600">
                <span>Progress</span>
                <span>{currentProgress.progressPercentage}%</span>
              </div>
              <Progress 
                value={currentProgress.progressPercentage} 
                className="h-2"
                data-testid="progress-bar"
              />
              {content.contentType === 'video' && currentProgress.watchTime > 0 && (
                <div className="text-xs text-gray-500">
                  Watch time: {Math.floor(currentProgress.watchTime / 60)}m {currentProgress.watchTime % 60}s
                  {isTrackingActive && (
                    <span className="ml-2 inline-flex items-center">
                      <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-1"></div>
                      Auto-tracking
                    </span>
                  )}
                </div>
              )}
            </div>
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
              <div 
                ref={videoContainerRef}
                className="relative w-full pt-[56.25%] overflow-hidden rounded-lg shadow-md"
              >
                {/* Check if it's a direct video file (S3, or direct .mp4/.webm/.mov URL) */}
                {content.url.match(/\.(mp4|webm|mov|ogg)($|\?)/i) || content.url.includes('amazonaws.com') || content.url.includes('s3.') ? (
                  <video
                    className="absolute top-0 left-0 w-full h-full border-0 bg-black"
                    title={content.title}
                    controls
                    preload="metadata"
                    onLoadedData={() => {
                      console.log(`Video loaded for content: ${content.title}`);
                    }}
                  >
                    <source src={content.url} type={content.url.includes('.webm') ? 'video/webm' : content.url.includes('.mov') ? 'video/quicktime' : 'video/mp4'} />
                    Your browser does not support the video tag.
                  </video>
                ) : (
                  <iframe
                    ref={videoRef}
                    src={getEmbedUrl(content.url || '')}
                    className="absolute top-0 left-0 w-full h-full border-0"
                    title={content.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    onLoad={() => {
                      // Note: Due to iframe cross-origin restrictions, 
                      // we can't directly listen to video events.
                      // Watch time tracking will be based on user interaction.
                      console.log(`Video loaded for content: ${content.title}`);
                    }}
                  ></iframe>
                )}
              </div>
              
              {/* Automatic Video Tracking Status */}
              <div className="mt-3 bg-gray-50 p-3 rounded-lg space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {/* Auto-tracking status indicator */}
                    <div className="flex items-center space-x-2">
                      {isTrackingActive ? (
                        <div className="flex items-center text-green-600">
                          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                          <span className="text-xs font-medium">Auto-tracking active</span>
                        </div>
                      ) : isVideoVisible ? (
                        <div className="flex items-center text-blue-600">
                          <Eye className="h-3 w-3 mr-2" />
                          <span className="text-xs">Video visible</span>
                        </div>
                      ) : (
                        <div className="flex items-center text-gray-500">
                          <EyeOff className="h-3 w-3 mr-2" />
                          <span className="text-xs">Scroll video into view to start tracking</span>
                        </div>
                      )}
                    </div>
                    
                    {/* Manual pause button for when video is paused but still tracking */}
                    {isTrackingActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={stopVideoTracking}
                        className="text-xs text-orange-600 hover:text-orange-700"
                        data-testid="button-pause-tracking"
                      >
                        <Pause className="h-3 w-3 mr-1" />
                        Pause Tracking
                      </Button>
                    )}
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(content.url, '_blank')}
                      className="text-xs"
                    >
                      <LinkIcon className="h-3 w-3 mr-1" />
                      Open in New Tab
                    </Button>
                  </div>
                </div>
                
                {/* Watch time display */}
                {(currentProgress.watchTime > 0 || watchTime > 0) && (
                  <div className="text-xs text-gray-600 bg-white p-2 rounded border">
                    <div className="flex items-center justify-between">
                      <span>Total watch time: {Math.floor((currentProgress.watchTime + watchTime) / 60)}m {(currentProgress.watchTime + watchTime) % 60}s</span>
                      {isTrackingActive && (
                        <span className="text-green-600 font-medium">⏱️ Recording...</span>
                      )}
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      Watch time is tracked automatically when video is visible. If the video is paused, click "Pause Tracking" to stop.
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
          
          {/* Display basic file information */}
          {content.metadata ? (
            <div className="mt-2 text-xs text-muted-foreground">
              {content.metadata.fileName && <span>Filename: {content.metadata.fileName}</span>}
            </div>
          ) : null}
          
          {/* Show file size at the bottom */}
          {content.metadata?.fileSize && (
            <div className="text-xs text-muted-foreground mt-2">
              File size: {formatFileSize(content.metadata.fileSize)}
            </div>
          )}
          
          {/* Action buttons for summary generation */}
          <div className="flex flex-wrap items-center gap-4 mt-4">
            {/* Generate Summary button */}
            {content.fileKey && (
              <>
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
        <div className="flex items-center space-x-2">
          {content.isRequired && (
            <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
              Required
            </span>
          )}
          {progressLoading && (
            <Loader2 className="h-4 w-4 animate-spin text-gray-400" />
          )}
        </div>
      </div>
    </div>
  );
};

export default CourseContentItem;