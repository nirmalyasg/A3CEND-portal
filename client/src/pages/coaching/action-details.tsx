import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useParams, useLocation } from 'wouter';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CourseBrowser } from '@/components/CourseBrowser';
import { apiRequest } from '@/lib/queryClient';
import { queryClient } from '@/lib/queryClient';
import { 
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  CircleDashed,
  Clock,
  ExternalLink,
  File,
  FileSymlink,
  FileText,
  Link as LinkIcon,
  Video,
  X
} from 'lucide-react';

interface Author {
  id: number;
  displayName: string;
  profileImage?: string;
}

interface Session {
  id: number;
  topic: string;
  scheduledAt: string;
  status: string;
}

interface CourseResource {
  id: number;
  courseId: number;
  title: string;
  contentType: string;
  fileKey?: string;
  url: string;
  category?: string;
  description?: string;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    duration?: number;
  };
}

interface ActionItem {
  id: number;
  sessionId: number;
  content: string;
  timestamp: string;
  author?: Author;
  actionCompleted: boolean;
  actionDueDate?: string;
  actionStartDate?: string;
  actionEndDate?: string;
  resourceLink?: string;
  session?: Session;
  courseResource?: CourseResource;
}

// Helper function to get initials from name
const getInitials = (name: string): string => {
  return name
    .split(' ')
    .map(part => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
};

export default function ActionDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const [selectedResource, setSelectedResource] = useState<CourseResource | null>(null);

  // Fetch action details
  const { data: actionData, isLoading, error } = useQuery<{ success: boolean; data: ActionItem }>({
    queryKey: [`/api/direct-notes/${id}`],
  });
  
  const action = actionData?.data;
  
  // Fetch course resource if available
  const { data: resourceData } = useQuery<{ success: boolean; data: CourseResource }>({
    queryKey: [`/api/courses/resources/${action?.courseResource?.id}`],
    enabled: !!action?.courseResource?.id,
  });
  
  // Set the resource from API if available
  useEffect(() => {
    if (resourceData?.data) {
      setSelectedResource(resourceData.data);
    }
  }, [resourceData]);

  // Mutation to toggle action completion status
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ actionId, completed }: { actionId: number; completed: boolean }) => {
      return apiRequest(`/api/direct-notes/${actionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ actionCompleted: !completed }),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/direct-notes/${id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
    },
  });

  // Mutation to attach course resource
  const attachResourceMutation = useMutation({
    mutationFn: async ({ actionId, resourceId }: { actionId: number; resourceId: number }) => {
      return apiRequest(`/api/direct-notes/${actionId}/attach-resource`, {
        method: 'POST',
        body: JSON.stringify({ courseResourceId: resourceId }),
        headers: { 'Content-Type': 'application/json' }
      });
    },
    onSuccess: () => {
      // Invalidate relevant queries to refresh data
      queryClient.invalidateQueries({ queryKey: [`/api/direct-notes/${id}`] });
      queryClient.invalidateQueries({ queryKey: ['/api/direct-notes'] });
    },
  });

  // Handle toggling action completion status
  const handleToggleComplete = (actionId: number, currentStatus: boolean) => {
    toggleActionCompleteMutation.mutate({ actionId, completed: currentStatus });
  };

  // Handle resource selection from course browser
  const handleSelectResource = (resource: CourseResource) => {
    setSelectedResource(resource);
    if (action) {
      attachResourceMutation.mutate({ actionId: action.id, resourceId: resource.id });
    }
  };

  // Format file size for display
  const formatFileSize = (bytes?: number) => {
    if (!bytes) return "Unknown";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // Get icon for content type
  const getContentTypeIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'video':
        return <Video className="h-5 w-5" />;
      case 'pdf':
        return <FileText className="h-5 w-5" />;
      case 'document':
        return <File className="h-5 w-5" />;
      case 'link':
        return <LinkIcon className="h-5 w-5" />;
      default:
        return <File className="h-5 w-5" />;
    }
  };

  if (isLoading) {
    return (
      <div className="container py-8 max-w-5xl">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-12 bg-gray-200 rounded w-1/2"></div>
          <div className="h-64 bg-gray-200 rounded w-full"></div>
        </div>
      </div>
    );
  }

  if (error || !action) {
    return (
      <div className="container py-8 max-w-5xl">
        <Alert className="mb-4">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            There was an error loading this action item. Please try again or go back to the notes and actions page.
          </AlertDescription>
        </Alert>
        <Button variant="outline" onClick={() => navigate('/coaching/notes-and-actions')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Notes & Actions
        </Button>
      </div>
    );
  }

  return (
    <div className="container py-8 max-w-5xl">
      {/* Back navigation */}
      <Link to="/coaching/notes-and-actions">
        <Button variant="ghost" className="mb-4 pl-0">
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Notes & Actions
        </Button>
      </Link>

      <div className="flex items-center gap-3 mb-4">
        <Badge variant="outline" className="bg-blue-50 text-blue-600 text-xs">
          Action Item
        </Badge>
        <span className="text-muted-foreground text-sm">
          {format(new Date(action.timestamp), 'MMM d, yyyy • h:mm a')}
        </span>
      </div>

      <h1 className="text-2xl font-bold mb-6">Action Details</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Main action card */}
          <Card>
            <CardContent className="p-6">
              {/* Author info */}
              <div className="flex items-center gap-3 mb-6">
                <Avatar className="h-10 w-10">
                  <AvatarImage src={action.author?.profileImage || undefined} />
                  <AvatarFallback>{getInitials(action.author?.displayName || 'User')}</AvatarFallback>
                </Avatar>
                <div>
                  <div className="font-semibold">{action.author?.displayName || 'User'}</div>
                  <div className="text-sm text-muted-foreground">
                    Created on {format(new Date(action.timestamp), 'MMMM d, yyyy')}
                  </div>
                </div>
              </div>

              {/* Action description */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Action Description</h2>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className={`whitespace-pre-wrap ${action.actionCompleted ? 'line-through text-muted-foreground' : ''}`}>
                    {action.content}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Status</h2>
                <div className="bg-gray-50 rounded-lg p-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {action.actionCompleted ? (
                      <>
                        <div className="bg-green-100 p-2 rounded-full">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                        </div>
                        <span className="font-medium">Completed</span>
                      </>
                    ) : (
                      <>
                        <div className="bg-blue-100 p-2 rounded-full">
                          <CircleDashed className="h-5 w-5 text-blue-600" />
                        </div>
                        <span className="font-medium">In Progress</span>
                      </>
                    )}
                  </div>
                  <Button
                    variant={action.actionCompleted ? "outline" : "default"}
                    className={action.actionCompleted 
                      ? "bg-blue-50 hover:bg-blue-100 border-blue-200 text-blue-700" 
                      : "bg-green-600"}
                    onClick={() => handleToggleComplete(action.id, action.actionCompleted)}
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
                </div>
              </div>

              {/* Dates */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Dates</h2>
                <div className="bg-gray-50 rounded-lg p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {action.actionDueDate && (
                    <div className="flex flex-col">
                      <span className="text-sm text-muted-foreground mb-1">Due Date</span>
                      <div className="flex items-center">
                        <Badge variant="outline" className="mr-2 bg-red-50 border-red-200 text-red-700">
                          Due
                        </Badge>
                        {format(new Date(action.actionDueDate), 'MMM d, yyyy')}
                      </div>
                    </div>
                  )}
                  
                  {action.actionStartDate && (
                    <div className="flex flex-col">
                      <span className="text-sm text-muted-foreground mb-1">Start Date</span>
                      <div className="flex items-center">
                        <Badge variant="outline" className="mr-2 bg-blue-50 border-blue-200 text-blue-700">
                          Start
                        </Badge>
                        {format(new Date(action.actionStartDate), 'MMM d, yyyy')}
                      </div>
                    </div>
                  )}
                  
                  {action.actionEndDate && (
                    <div className="flex flex-col">
                      <span className="text-sm text-muted-foreground mb-1">End Date</span>
                      <div className="flex items-center">
                        <Badge variant="outline" className="mr-2 bg-green-50 border-green-200 text-green-700">
                          End
                        </Badge>
                        {format(new Date(action.actionEndDate), 'MMM d, yyyy')}
                      </div>
                    </div>
                  )}

                  {!action.actionDueDate && !action.actionStartDate && !action.actionEndDate && (
                    <div className="text-muted-foreground col-span-3">No dates specified for this action.</div>
                  )}
                </div>
              </div>

              {/* External resource link */}
              {action.resourceLink && (
                <div className="mb-6">
                  <h2 className="text-lg font-semibold mb-2">External Resource</h2>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <ExternalLink className="h-5 w-5 text-blue-600" />
                        <div className="truncate">{action.resourceLink}</div>
                      </div>
                      <a 
                        href={action.resourceLink} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="ml-4"
                      >
                        <Button variant="outline" size="sm">
                          <ExternalLink className="h-4 w-4 mr-1.5" />
                          Open Link
                        </Button>
                      </a>
                    </div>
                  </div>
                </div>
              )}

              {/* Course Resource */}
              <div className="mb-6">
                <h2 className="text-lg font-semibold mb-2">Course Resource</h2>
                {selectedResource ? (
                  <div className="bg-blue-50 rounded-lg p-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-md ${
                        selectedResource.contentType.toLowerCase() === 'video' ? 'bg-red-100' :
                        selectedResource.contentType.toLowerCase() === 'pdf' ? 'bg-blue-100' :
                        selectedResource.contentType.toLowerCase() === 'document' ? 'bg-green-100' : 'bg-gray-100'
                      }`}>
                        {getContentTypeIcon(selectedResource.contentType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-lg">{selectedResource.title}</h3>
                        {selectedResource.description && (
                          <p className="text-muted-foreground mt-1 mb-2">{selectedResource.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2 mb-3">
                          <Badge variant="outline" className="text-xs">
                            {selectedResource.contentType}
                          </Badge>
                          {selectedResource.metadata?.fileSize && (
                            <Badge variant="outline" className="text-xs">
                              {formatFileSize(selectedResource.metadata.fileSize)}
                            </Badge>
                          )}
                          {selectedResource.category && (
                            <Badge variant="outline" className="text-xs bg-gray-50">
                              {selectedResource.category}
                            </Badge>
                          )}
                        </div>
                        <a 
                          href={selectedResource.url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-block"
                        >
                          <Button variant="outline">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Open Resource
                          </Button>
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-lg p-6 text-center">
                    <File className="h-10 w-10 text-muted-foreground opacity-30 mx-auto mb-2" />
                    <h3 className="text-sm font-medium mb-2">No course resource attached</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Attach a resource from your course library to this action item.
                    </p>
                    <CourseBrowser 
                      onSelectResource={handleSelectResource}
                      buttonText="Browse Course Library"
                      selectedResourceId={undefined}
                    />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions Card */}
          <Card>
            <CardContent className="p-6 space-y-4">
              <h2 className="font-semibold text-lg">Actions</h2>
              
              <div className="grid grid-cols-1 gap-2">
                <Button 
                  variant={action.actionCompleted ? "outline" : "default"}
                  className={action.actionCompleted ? "justify-start" : "justify-start"}
                  onClick={() => handleToggleComplete(action.id, action.actionCompleted)}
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
                
                {action.session && (
                  <Link to={`/coaching/sessions/${action.sessionId}`}>
                    <Button variant="outline" className="w-full justify-start">
                      <Video className="h-4 w-4 mr-2" />
                      View Related Session
                    </Button>
                  </Link>
                )}
                
                <Link to="/coaching/notes-and-actions">
                  <Button variant="ghost" className="w-full justify-start">
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back to Notes & Actions
                  </Button>
                </Link>
              </div>
              
              <Separator />
              
              {/* Update resource section */}
              <div>
                <h3 className="text-sm font-medium mb-2">Course Resource</h3>
                {selectedResource ? (
                  <div className="space-y-2">
                    <div className="text-sm text-muted-foreground">
                      Current resource: <span className="font-medium text-foreground">{selectedResource.title}</span>
                    </div>
                    <CourseBrowser 
                      onSelectResource={handleSelectResource} 
                      buttonText="Change Resource"
                      selectedResourceId={selectedResource.id}
                    />
                  </div>
                ) : (
                  <CourseBrowser 
                    onSelectResource={handleSelectResource}
                    buttonText="Attach Resource" 
                    selectedResourceId={undefined}
                  />
                )}
              </div>
            </CardContent>
          </Card>
          
          {/* Related Session Card */}
          {action.session && (
            <Card>
              <CardContent className="p-6">
                <h2 className="font-semibold text-lg mb-4">Related Session</h2>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Video className="h-5 w-5 text-purple-600" />
                    <span className="font-medium">{action.session.topic || `Session ${action.sessionId}`}</span>
                  </div>
                  
                  {action.session.scheduledAt && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>{format(new Date(action.session.scheduledAt), 'MMMM d, yyyy • h:mm a')}</span>
                    </div>
                  )}
                  
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`
                      ${action.session.status === 'completed' ? 'bg-green-50 text-green-700 border-green-200' : 
                        action.session.status === 'scheduled' ? 'bg-blue-50 text-blue-700 border-blue-200' : 
                        'bg-purple-50 text-purple-700 border-purple-200'}
                    `}>
                      {action.session.status || 'Scheduled'}
                    </Badge>
                  </div>
                  
                  <Link to={`/coaching/sessions/${action.sessionId}`} className="block mt-4">
                    <Button variant="outline" className="w-full">
                      View Session Details
                      <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}