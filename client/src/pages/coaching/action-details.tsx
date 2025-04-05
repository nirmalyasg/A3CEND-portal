import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import CourseBrowser from "@/components/CourseBrowser";
import { getEmbedUrl, isVideoUrl } from "@/lib/video-utils";

// Define the resource type for CourseBrowser component
interface CourseResource {
  id: number;
  title: string;
  url: string;
  courseId: number;
  courseName: string;
}
import { 
  FileEdit, 
  Clock, 
  Calendar, 
  ChevronRight, 
  CheckCircle2, 
  CircleDashed, 
  Video,
  FileCheck,
  CalendarDays,
  FileText,
  Check,
  X,
  ExternalLink,
  ArrowLeft,
  FileSymlink,
  Info,
  Loader2,
  FileType,
  File,
  ChevronDown,
  ChevronUp,
  FilePlus
} from "lucide-react";

// Helper function to get initials from a name
const getInitials = (name: string): string => {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
};

// Type definitions for the notes and sessions
interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'action_item' | 'feedback' | 'goal' | 'progress' | 'action_plan' | 'review';
  progressStage?: string;
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  resourceLink?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  }
  createdAt?: string;
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  }
}

// Function to extract YouTube URL from text content
function extractYouTubeUrl(content: string): string | null {
  // Check for explicit YouTube URL markers in the content (especially from resources)
  const resourceUrlMatch = content.match(/URL:\s*(https?:\/\/(www\.)?youtu(be\.com\/watch\?v=|\.be\/)([\w\-_]*)(&(amp;)?[\w?=]*)?)/i);
  if (resourceUrlMatch && resourceUrlMatch[1]) {
    return resourceUrlMatch[1];
  }

  // Otherwise, look for any YouTube URL in the content
  const youtubeUrlRegex = /https?:\/\/(www\.)?youtu(be\.com\/watch\?v=|\.be\/)([\w\-_]*)(&(amp;)?[\w?=]*)?/i;
  const match = content.match(youtubeUrlRegex);
  return match ? match[0] : null;
}

export default function ActionDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const actionId = parseInt(id || '0', 10);
  const { user } = useAuth();
  const userId = user?.id;
  const isCoach = user?.userType === 'coach';
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [additionalContent, setAdditionalContent] = useState("");
  const [showAddContentForm, setShowAddContentForm] = useState(false);

  // Get all notes from all sessions the user is part of
  const {
    data: allNotesData,
    isLoading: loadingAllNotes,
  } = useQuery<{ success: boolean, data: SessionNote[] }>({
    queryKey: ["/api/direct-notes"],
  });

  // Find the specific action item
  const action = allNotesData?.data?.find(note => note.id === actionId);

  // Mutation for toggling action item completed state
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: number, completed: boolean }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action item status');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      toast({
        title: "Action item updated",
        description: "The status has been updated successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
      });
    },
  });
  
  // Mutation for adding content to an action item
  const addContentMutation = useMutation({
    mutationFn: async ({ id, additionalContent }: { id: number, additionalContent: string }) => {
      const response = await fetch(`/api/notes/${id}/append`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ additionalContent }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action item content');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ["/api/direct-notes"] });
      toast({
        title: "Action item updated",
        description: "Additional content has been added successfully",
      });
      setAdditionalContent("");
      setShowAddContentForm(false);
    },
    onError: (error) => {
      console.error("Error updating action item content:", error);
      toast({
        title: "Update failed",
        description: "There was a problem adding content to the action item",
        variant: "destructive",
      });
    },
  });
  
  // Handle toggle completion
  const handleToggleComplete = (id: number, currentStatus: boolean) => {
    toggleActionCompleteMutation.mutate({ 
      id, 
      completed: !currentStatus 
    });
  };

  // Handle back navigation
  const handleBack = () => {
    navigate('/coaching/notes-and-actions');
  };

  // If no action is found, show not found message
  if (!loadingAllNotes && !action) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <Button variant="ghost" onClick={handleBack} className="mb-4">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Notes & Actions
          </Button>
          
          <Card>
            <CardContent className="py-12 text-center">
              <Info className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">Action not found</h3>
              <p className="text-muted-foreground mb-6">
                The action item you're looking for doesn't exist or you don't have permission to view it.
              </p>
              <Button variant="outline" onClick={handleBack}>Back to Notes & Actions</Button>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <Button variant="ghost" onClick={handleBack} className="mb-4">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Notes & Actions
        </Button>

        {loadingAllNotes ? (
          <Card>
            <CardContent className="py-6">
              <div className="flex items-center justify-center">
                <div className="animate-pulse flex flex-col gap-4 w-full">
                  <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                  <div className="h-20 bg-gray-200 rounded w-full"></div>
                  <div className="h-20 bg-gray-200 rounded w-full"></div>
                  <div className="h-20 bg-gray-200 rounded w-full"></div>
                </div>
              </div>
            </CardContent>
          </Card>
        ) : action ? (
          <div className="space-y-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <Badge className={action.actionCompleted ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"}>
                  {action.actionCompleted ? 'Completed' : 'Action Item'}
                </Badge>
                <span className="text-muted-foreground">
                  {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">Action Details</h1>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Main content area */}
              <div className="md:col-span-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-4">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={action.author?.profileImage || undefined} />
                        <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{action.author?.displayName || 'User'}</div>
                        <div className="text-xs text-muted-foreground">
                          Created on {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center">
                      <CardTitle>Action Description</CardTitle>
                      <Badge variant="outline" className={
                        action.actionCompleted 
                          ? "bg-green-50 text-green-700 border-green-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }>
                        {action.actionCompleted ? (
                          <><CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Completed</>
                        ) : (
                          <><CircleDashed className="h-3.5 w-3.5 mr-1" /> In Progress</>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-gray-50 p-4 rounded-lg mb-6">
                      <p className={`whitespace-pre-wrap ${action.actionCompleted ? 'line-through text-muted-foreground' : ''}`}>
                        {action.content}
                      </p>
                    </div>
                    
                    {/* Date section */}
                    <div className="mb-6">
                      <h3 className="text-md font-semibold mb-3 flex items-center">
                        <Calendar className="h-4 w-4 mr-2" />
                        Dates
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {action.actionDueDate && (
                          <Card>
                            <CardContent className="p-4">
                              <div className="text-xs text-muted-foreground mb-1">Due Date</div>
                              <div className="font-medium flex items-center gap-2">
                                <Badge variant="outline" className="bg-red-50 border-red-200 text-red-700">Due</Badge>
                                {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                              </div>
                            </CardContent>
                          </Card>
                        )}
                        
                        {/* Start and End Date removed */}
                      </div>
                    </div>
                    
                    {/* YouTube video from content */}
                    {action.content && extractYouTubeUrl(action.content) && (
                      <div className="mb-6">
                        <h3 className="text-md font-semibold mb-3 flex items-center">
                          <Video className="h-4 w-4 mr-2 text-blue-600" />
                          Video Resource
                        </h3>
                        <Card>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between mb-4">
                              <div className="flex items-center gap-3 flex-1 min-w-0">
                                <div className="bg-red-100 p-2 rounded-full">
                                  <Video className="h-5 w-5 text-red-600" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium truncate">{extractYouTubeUrl(action.content)}</div>
                                  <div className="text-xs text-muted-foreground">
                                    YouTube video resource
                                  </div>
                                </div>
                              </div>
                              <a 
                                href={extractYouTubeUrl(action.content) || ''} 
                                target="_blank" 
                                rel="noopener noreferrer"
                              >
                                <Button variant="outline" size="sm">
                                  <ExternalLink className="h-4 w-4 mr-1.5" />
                                  Open Video
                                </Button>
                              </a>
                            </div>
                            <div className="relative w-full pb-[56.25%] overflow-hidden rounded-md">
                              <iframe 
                                src={getEmbedUrl(extractYouTubeUrl(action.content) || '')}
                                className="absolute top-0 left-0 w-full h-full"
                                frameBorder="0"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                                allowFullScreen
                                title="Embedded video"
                              ></iframe>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                    
                    {/* Resource library */}
                    {action.resourceLink && (
                      <ResourceLinkSection resourceLink={action.resourceLink} />
                    )}
                    
                    {/* Related session */}
                    {action.session && (
                      <div>
                        <h3 className="text-md font-semibold mb-3 flex items-center">
                          <Video className="h-4 w-4 mr-2" />
                          Related Session
                        </h3>
                        <Card>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="bg-purple-100 p-2 rounded-full">
                                  <Video className="h-5 w-5 text-purple-600" />
                                </div>
                                <div>
                                  <div className="font-medium">{action.session.topic || `Session ${action.sessionId}`}</div>
                                  <div className="text-xs text-muted-foreground">
                                    {format(new Date(action.session.scheduledAt), 'MMM d, yyyy • h:mm a')}
                                  </div>
                                </div>
                              </div>
                              <Link to={`/coaching/sessions/${action.sessionId}`}>
                                <Button variant="outline" size="sm">
                                  View Session
                                </Button>
                              </Link>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              {/* Sidebar */}
              <div>
                <Card>
                  <CardHeader>
                    <CardTitle>Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Only show Mark as Complete button for users (not coaches) */}
                    {!isCoach && (
                      <Button 
                        className="w-full flex items-center justify-center"
                        variant={action.actionCompleted ? "outline" : "default"}
                        onClick={() => handleToggleComplete(action.id, action.actionCompleted || false)}
                        disabled={toggleActionCompleteMutation.isPending}
                      >
                        {action.actionCompleted ? (
                          <>
                            <X className="h-4 w-4 mr-2" />
                            Mark as Incomplete
                          </>
                        ) : (
                          <>
                            <Check className="h-4 w-4 mr-2" />
                            Mark as Complete
                          </>
                        )}
                      </Button>
                    )}
                    
                    {/* Add Content form for coaches */}
                    {isCoach && (
                      <>
                        {showAddContentForm ? (
                          <Card className="border border-dashed">
                            <CardHeader className="pb-2">
                              <CardTitle className="text-lg">Add Additional Resources</CardTitle>
                              <CardDescription>
                                Add helpful resources, guidance, and context for this action item
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 space-y-4">
                              <Textarea 
                                placeholder="Add helpful resources, guidance, or context for this action item..."
                                value={additionalContent}
                                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setAdditionalContent(e.target.value)}
                                className="min-h-[120px] resize-none"
                              />
                              
                              {/* Add resource browser */}
                              <div className="bg-slate-50 p-3 rounded-lg border">
                                <div className="text-sm font-medium mb-2">Learning Resources</div>
                                <div className="flex items-center gap-2">
                                  <CourseBrowser 
                                    buttonLabel="Browse Content"
                                    onSelectResource={(resource: CourseResource) => {
                                      // Check if resource URL is a YouTube video
                                      const isYouTubeVideo = isVideoUrl(resource.url);
                                      
                                      // Add the resource information to the content
                                      // For YouTube videos, ensure we're storing both link and embedded display
                                      // Format varies based on content type to ensure proper rendering
                                      const resourceInfo = isYouTubeVideo
                                        ? `\n\nResource: ${resource.title}\nFrom: ${resource.courseName}\nURL: ${resource.url}\nType: video`
                                        : `\n\nResource: ${resource.title}\nFrom: ${resource.courseName}\nURL: ${resource.url}`;
                                        
                                      setAdditionalContent(prev => 
                                        prev ? `${prev}${resourceInfo}` : resourceInfo
                                      );
                                    }} 
                                  />
                                </div>
                              </div>
                              
                              <div className="flex gap-2 justify-end">
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => {
                                    setShowAddContentForm(false);
                                    setAdditionalContent("");
                                  }}
                                >
                                  Cancel
                                </Button>
                                <Button 
                                  size="sm"
                                  onClick={() => {
                                    if (!additionalContent.trim()) {
                                      toast({
                                        title: "Empty content",
                                        description: "Please enter some content to add",
                                        variant: "destructive"
                                      });
                                      return;
                                    }
                                    addContentMutation.mutate({
                                      id: action.id,
                                      additionalContent: `\n\n[Additional resources from coach (${format(new Date(), 'MMM d, yyyy')})]\n${additionalContent}`
                                    });
                                  }}
                                  disabled={addContentMutation.isPending}
                                >
                                  {addContentMutation.isPending ? (
                                    <>
                                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                      Saving...
                                    </>
                                  ) : (
                                    "Save Resources"
                                  )}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ) : (
                          <Button 
                            className="w-full flex items-center justify-center"
                            variant="default"
                            onClick={() => setShowAddContentForm(true)}
                          >
                            <FilePlus className="h-4 w-4 mr-2" />
                            Add Resources & Guidance
                          </Button>
                        )}
                      </>
                    )}
                    
                    <Link to={`/coaching/sessions/${action.sessionId}`} className="w-full block">
                      <Button variant="outline" className="w-full flex items-center justify-center">
                        <Video className="h-4 w-4 mr-2" />
                        View Related Session
                      </Button>
                    </Link>
                    
                    <Button variant="ghost" className="w-full flex items-center justify-center" onClick={handleBack}>
                      <ArrowLeft className="h-4 w-4 mr-2" />
                      Back to Notes & Actions
                    </Button>
                  </CardContent>
                </Card>
                
                {/* Status Card */}
                <Card className="mt-4">
                  <CardHeader>
                    <CardTitle>Status</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-full ${
                        action.actionCompleted 
                          ? "bg-green-100"
                          : "bg-blue-100"
                      }`}>
                        {action.actionCompleted ? (
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        ) : (
                          <CircleDashed className="h-5 w-5 text-blue-600" />
                        )}
                      </div>
                      <div>
                        <div className="font-medium">
                          {action.actionCompleted ? "Completed" : "In Progress"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {action.actionCompleted 
                            ? "This action has been marked as completed" 
                            : "This action is pending completion"}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        ) : null }
      </div>
    </DashboardLayout>
  );
}

// ResourceLinkSection component - Displays resource link with summary if available
interface ResourceSummary {
  isCourseContent: boolean;
  summary: string | null;
  title: string | null;
  contentType: string | null;
  courseId?: number;
}

interface ResourceLinkSectionProps {
  resourceLink: string;
}

function ResourceLinkSection({ resourceLink }: ResourceLinkSectionProps) {
  const [summary, setSummary] = useState<ResourceSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [showFullSummary, setShowFullSummary] = useState(false);
  
  // Check if the resource link is a video URL
  const isVideo = isVideoUrl(resourceLink);
  const embedUrl = isVideo ? getEmbedUrl(resourceLink) : '';
  
  // Debug logs to see what's happening with video detection
  console.log("ResourceLink:", resourceLink);
  console.log("Is Video URL:", isVideo);
  console.log("Embed URL:", embedUrl);

  useEffect(() => {
    // Check if the resource link is pointing to a course content
    const fetchSummary = async () => {
      try {
        setLoading(true);
        const apiUrl = `/api/resource-summary?url=${encodeURIComponent(resourceLink)}`;
        
        const response = await fetch(apiUrl);
        const data = await response.json();
        
        if (data.success) {
          setSummary(data.data);
        }
      } catch (error) {
        console.error("Error fetching resource summary:", error);
      } finally {
        setLoading(false);
      }
    };

    if (resourceLink) {
      fetchSummary();
    }
  }, [resourceLink]);

  // Function to render the appropriate file icon based on content type
  const getContentTypeIcon = (contentType: string | null) => {
    if (!contentType) return <File className="h-5 w-5 text-blue-600" />;
    
    if (contentType.includes('pdf')) {
      return <FileText className="h-5 w-5 text-red-600" />;
    } else if (contentType.includes('video')) {
      return <Video className="h-5 w-5 text-blue-600" />;
    } else if (contentType.includes('document')) {
      return <FileText className="h-5 w-5 text-blue-600" />;
    }
    
    return <File className="h-5 w-5 text-blue-600" />;
  };
  
  // Function to truncate the summary text
  const getTruncatedSummary = (text: string, maxLines = 3) => {
    const lines = text.split('\n');
    const firstFewLines = lines.slice(0, maxLines).join('\n');
    const hasMoreLines = lines.length > maxLines;
    
    return { truncatedText: firstFewLines, hasMore: hasMoreLines };
  };
  
  // Process summary text if available
  const processedSummary = summary?.summary 
    ? getTruncatedSummary(summary.summary)
    : null;

  return (
    <div className="mb-6">
      <h3 className="text-md font-semibold mb-3 flex items-center">
        <FileSymlink className="h-4 w-4 mr-2" />
        Resource Library
      </h3>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="bg-blue-100 p-2 rounded-full">
                {isVideo ? (
                  <Video className="h-5 w-5 text-blue-600" />
                ) : (
                  <ExternalLink className="h-5 w-5 text-blue-600" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{resourceLink}</div>
                <div className="text-xs text-muted-foreground">
                  {loading ? 'Loading resource information...' : 
                   summary?.isCourseContent ? 'Course content resource' : 
                   isVideo ? 'Video resource' : 'External resource link'}
                </div>
              </div>
            </div>
            <a 
              href={resourceLink} 
              target="_blank" 
              rel="noopener noreferrer"
            >
              <Button variant="outline" size="sm">
                <ExternalLink className="h-4 w-4 mr-1.5" />
                Open Resource
              </Button>
            </a>
          </div>

          {/* Video embed if it's a video URL */}
          {isVideo && (
            <div className="mt-4">
              <div className="relative w-full pb-[56.25%] overflow-hidden rounded-md">
                <iframe 
                  src={embedUrl}
                  className="absolute top-0 left-0 w-full h-full"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen
                  title="Embedded video"
                ></iframe>
              </div>
            </div>
          )}

          {/* Summary section for course content */}
          {loading ? (
            <div className="mt-4 flex items-center justify-center p-4 bg-slate-50 rounded-md">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground mr-2" />
              <span className="text-sm text-muted-foreground">Loading resource summary...</span>
            </div>
          ) : summary?.isCourseContent && (
            <div className="mt-4 bg-slate-50 p-4 rounded-md">
              {summary.title && (
                <div className="flex items-center gap-2 mb-2">
                  <div className="p-1.5 bg-white rounded">
                    {getContentTypeIcon(summary.contentType)}
                  </div>
                  <h4 className="font-medium">{summary.title}</h4>
                </div>
              )}
              
              {summary.summary ? (
                <div className="text-sm mt-2 text-muted-foreground">
                  <p>
                    {showFullSummary ? summary.summary : processedSummary?.truncatedText}
                  </p>
                  
                  {/* Show toggle button if there's more content */}
                  {processedSummary?.hasMore && (
                    <Button 
                      variant="link" 
                      size="sm" 
                      className="p-0 mt-1 text-blue-600 h-auto font-medium"
                      onClick={() => setShowFullSummary(!showFullSummary)}
                    >
                      {showFullSummary ? (
                        <span className="flex items-center">
                          Show less <ChevronUp className="h-4 w-4 ml-1" />
                        </span>
                      ) : (
                        <span className="flex items-center">
                          Show more <ChevronDown className="h-4 w-4 ml-1" />
                        </span>
                      )}
                    </Button>
                  )}
                </div>
              ) : (
                <div className="text-sm mt-2 text-muted-foreground">
                  <p>No summary available for this resource.</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}