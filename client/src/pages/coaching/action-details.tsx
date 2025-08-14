import { useEffect, useState } from "react";
import { useParams, Link, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  FileEdit,
  Clock,
  CalendarIcon,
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
  FilePlus,
  Home,
  UserIcon,
  ClipboardListIcon,
  Target,
  Trash2,
} from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { format } from "date-fns";
import CourseBrowser from "@/components/CourseBrowser";
import { getEmbedUrl, isVideoUrl } from "@/lib/video-utils";
import { SessionWithGoals } from "./notes-and-actions";
import { getPriorityColor, getStatusColor } from "../development-plan-page";
import { SelectedResource, SessionNoteType } from "../coaching-session";
import { apiRequest } from "@/lib/queryClient";
import ActionItemPanel from "@/components/ActionItemPanel";
import { useRoute } from "wouter";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {createCoachNavSections} from "@/pages/coach-dashboard-updated"
// Define the resource type for CourseBrowser component
interface CourseResource {
  id: number;
  title: string;
  url: string;
  courseId: number;
  courseName: string;
}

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
  noteType?:
    | "note"
    | "action_item"
    | "feedback"
    | "goal"
    | "progress"
    | "action_plan"
    | "review";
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
  };
  createdAt?: string;
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
}

// Function to extract YouTube URL from text content
function extractYouTubeUrl(content: string): string | null {
  // Check for explicit YouTube URL markers in the content (especially from resources)
  const resourceUrlMatch = content.match(
    /URL:\s*(https?:\/\/(www\.)?youtu(be\.com\/watch\?v=|\.be\/)([\w\-_]*)(&(amp;)?[\w?=]*)?)/i,
  );
  if (resourceUrlMatch && resourceUrlMatch[1]) {
    return resourceUrlMatch[1];
  }

  // Otherwise, look for any YouTube URL in the content
  const youtubeUrlRegex =
    /https?:\/\/(www\.)?youtu(be\.com\/watch\?v=|\.be\/)([\w\-_]*)(&(amp;)?[\w?=]*)?/i;
  const match = content.match(youtubeUrlRegex);
  return match ? match[0] : null;
}

// Define the coach navigation sections for consistency with coach dashboard
// This is similar to the structure in coach-dashboard.tsx
interface NavItem {
  to: string;
  label: string;
  icon: any;
  onClick?: () => void;
  active?: boolean;
  items?: NavItem[];
}

interface NavSection {
  id: string;
  label: string;
  icon: any;
  items: NavItem[];
}

// Function to create coach navigation sections for the top menu
// const createCoachNavSections = (activeSection: string) => {
//   // Return the navigation sections with updated active states
//   return [
//     {
//       id: "dashboard",
//       label: "Dashboard",
//       icon: Home,
//       items: [
//         {
//           to: "/coach-dashboard?tab=dashboard",
//           label: "Coach Dashboard",
//           icon: Home,
//           active: activeSection === "dashboard",
//         },
//       ],
//     },
//     {
//       id: "profile",
//       label: "Profile",
//       icon: UserIcon,
//       items: [
//         {
//           to: "/coach-dashboard?tab=profile",
//           label: "My Profile",
//           icon: UserIcon,
//           active: activeSection === "profile",
//         },
//       ],
//     },
//     {
//       id: "sessions",
//       label: "Sessions",
//       icon: CalendarIcon,
//       items: [
//         {
//           to: "/coach-dashboard?tab=sessions",
//           label: "Upcoming Sessions",
//           icon: CalendarIcon,
//           active: activeSection === "sessions" && false, // Not active for actions page
//         },
//       ],
//     },
//     {
//       id: "notes_actions",
//       label: "Notes & Actions",
//       icon: ClipboardListIcon,
//       items: [
//         {
//           to: "/coach-dashboard?tab=notes",
//           label: "Notes & Actions",
//           icon: ClipboardListIcon,
//           active: true, // Force active for the action details page
//         },
//       ],
//     },
//     {
//       id: "availability",
//       label: "Availability",
//       icon: Clock,
//       items: [
//         {
//           to: "/coach-dashboard?tab=availability",
//           label: "Manage Availability",
//           icon: Clock,
//           active: activeSection === "availability",
//         },
//       ],
//     },
//   ];
// };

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
  const [expanded, setExpanded] = useState(false);

  // Fetch resource summary data
  const { data: resourceSummary, isLoading: loadingResource } =
    useQuery<ResourceSummary>({
      queryKey: [
        `/api/resources/summary?url=${encodeURIComponent(resourceLink)}`,
      ],
      enabled: !!resourceLink,
    });

  // Check if it's a YouTube URL
  const isYouTubeUrl = resourceLink && resourceLink.includes("youtu");

  if (loadingResource) {
    return (
      <div className="mb-6">
        <h3 className="text-md font-semibold mb-3 flex items-center">
          <FileSymlink className="h-4 w-4 mr-2" />
          Resource
        </h3>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <Loader2 className="h-5 w-5 text-blue-600 animate-spin" />
              </div>
              <div>
                <div className="h-4 w-32 bg-gray-200 rounded animate-pulse"></div>
                <div className="h-3 w-20 bg-gray-200 rounded animate-pulse mt-1"></div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!resourceSummary || (!isYouTubeUrl && !resourceSummary.isCourseContent)) {
    // Basic fallback for direct URL (not course content or YouTube)
    return (
      <div className="mb-6">
        <h3 className="text-md font-semibold mb-3 flex items-center">
          <FileSymlink className="h-4 w-4 mr-2" />
          Resource Link
        </h3>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-blue-100 p-2 rounded-full">
                  <ExternalLink className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <div className="font-medium truncate max-w-xs">
                    {resourceLink}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    External resource
                  </div>
                </div>
              </div>
              <a href={resourceLink} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Open Link
                </Button>
              </a>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // YouTube video handling
  if (isYouTubeUrl) {
    return (
      <div className="mb-6">
        <h3 className="text-md font-semibold mb-3 flex items-center">
          <Video className="h-4 w-4 mr-2 text-red-600" />
          Video Resource
        </h3>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="bg-red-100 p-2 rounded-full">
                  <Video className="h-5 w-5 text-red-600" />
                </div>
                <div>
                  <div className="font-medium truncate max-w-xs">
                    {resourceLink}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    YouTube video resource
                  </div>
                </div>
              </div>
              <a href={resourceLink} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  Open Video
                </Button>
              </a>
            </div>
            <div className="relative w-full pb-[56.25%] overflow-hidden rounded-md">
              <iframe
                src={getEmbedUrl(resourceLink)}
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
    );
  }

  // Course content resource
  return (
    <div className="mb-6">
      <h3 className="text-md font-semibold mb-3 flex items-center">
        {resourceSummary.contentType === "video" ? (
          <Video className="h-4 w-4 mr-2 text-blue-600" />
        ) : (
          <FileType className="h-4 w-4 mr-2 text-blue-600" />
        )}
        Learning Resource
      </h3>
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-3">
              <div
                className={
                  resourceSummary.contentType === "video"
                    ? "bg-red-100 p-2 rounded-full"
                    : "bg-blue-100 p-2 rounded-full"
                }
              >
                {resourceSummary.contentType === "video" ? (
                  <Video className="h-5 w-5 text-red-600" />
                ) : (
                  <File className="h-5 w-5 text-blue-600" />
                )}
              </div>
              <div>
                <div className="font-medium">
                  {resourceSummary.title || "Learning Resource"}
                </div>
                <div className="text-xs text-muted-foreground">
                  {resourceSummary.contentType === "video"
                    ? "Video resource"
                    : "Course material"}
                  {resourceSummary.courseId &&
                    ` from Course #${resourceSummary.courseId}`}
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <a href={resourceLink} target="_blank" rel="noopener noreferrer">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-1.5" />
                  View Resource
                </Button>
              </a>
            </div>
          </div>

          {resourceSummary.summary && (
            <div className="mt-4">
              <div className="flex items-center justify-between mb-1">
                <div className="text-sm font-medium">Summary</div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-1"
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? (
                    <ChevronUp className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </Button>
              </div>
              {expanded && (
                <div className="text-sm mt-1 bg-slate-50 p-3 rounded-md">
                  {resourceSummary.summary}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ActionDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const actionId = parseInt(id || "0", 10);
  const { user } = useAuth();
  const userId = user?.id;
  const isCoach = user?.userType === "coach";
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [additionalContent, setAdditionalContent] = useState("");
  const [showAddContentForm, setShowAddContentForm] = useState(false);

  // Get all notes from all sessions the user is part of
  const { data: allNotesData, isLoading: loadingAllNotes } = useQuery<{
    success: boolean;
    data: SessionWithGoals[];
  }>({
    queryKey: [`/api/direct-notes/${id}`],
  });

  // Find the specific action item
  const action = allNotesData?.data?.find((note) => note.id === actionId);

  // Mutation for toggling action item completed state
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({
      id,
      completed,
    }: {
      id: number;
      completed: boolean;
    }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ completed }),
      });

      if (!response.ok) {
        throw new Error("Failed to update action item status");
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
      console.error("Error updating action items:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
      });
    },
  });

  // Mutation for adding content to an action item
  const addContentMutation = useMutation({
    mutationFn: async ({
      id,
      additionalContent,
    }: {
      id: number;
      additionalContent: string;
    }) => {
      const response = await fetch(`/api/notes/${id}/append`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ additionalContent }),
      });

      if (!response.ok) {
        throw new Error("Failed to update action item content");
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
      completed: !currentStatus,
    });
  };

  // Handle back navigation
  const handleBack = () => {
    // For coaches, direct back to coach dashboard notes tab
    // For regular users, go to the coaching notes and actions page
    if (isCoach) {
      setLocation("/coach-dashboard?tab=notes");
    } else {
      setLocation("/coaching/notes-and-actions");
    }
  };

  // Set active section for the navigation - for coaches, this should be "sessions",
  // for non-coaches it should be "coaching" since Notes & Actions is now under Coaching
  const initialActiveSection = isCoach ? "sessions" : "coaching";

  const handleTabChange = (tab: string) => {
    setLocation(`/coach-dashboard?tab=${tab}`);
  }
  // Create the appropriate nav sections for coach users to ensure consistent navigation
  const coachNavSections = isCoach
    ? createCoachNavSections("sessions",handleTabChange)
    : undefined;

  // If no action is found, show not found message
  if (!loadingAllNotes && !action) {
    return (
      <ModernDashboardLayout
        initialActiveSection={"notes_actions"}
        navSections={coachNavSections}
      >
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
                The action item you're looking for doesn't exist or you don't
                have permission to view it.
              </p>
              <Button variant="outline" onClick={handleBack}>
                Back to Notes & Actions
              </Button>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout
      initialActiveSection={"notes_actions"}
      navSections={coachNavSections}
    >
      <div className="container mx-auto">
        <div className="flex items-center py-4">
          <Link
            to={
              user?.userType === "learner"
                ? "/notes?tab=notes"
                : "/coach-dashboard?tab=notes"
            }
            className="flex items-center text-sm text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Notes & Actions
          </Link>
        </div>
      </div>

      <div className="container mx-auto py-6">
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
                <Badge
                  className={
                    action.actionCompleted
                      ? "bg-green-100 text-green-800"
                      : "bg-blue-100 text-blue-800"
                  }
                >
                  {action.actionCompleted ? "Completed" : "Action Item"}
                </Badge>
                <span className="text-muted-foreground">
                  {format(new Date(action.timestamp), "MMM d, yyyy • h:mm a")}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight">
                Action Details
              </h1>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Main content area */}
              <div className="md:col-span-2">
                <Card>
                  <CardHeader>
                    <div className="flex items-center gap-2 mb-4">
                      <Avatar className="h-8 w-8">
                        <AvatarImage
                          src={action.author?.profileImage || undefined}
                        />
                        <AvatarFallback>
                          {getInitials(action.author?.displayName || "User")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">
                          {action.author?.displayName || "User"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Created on{" "}
                          {format(
                            new Date(action.timestamp),
                            "MMM d, yyyy • h:mm a",
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-between items-center">
                      <CardTitle>Action Description</CardTitle>
                      <Badge
                        variant="outline"
                        className={
                          action.actionCompleted
                            ? "bg-green-50 text-green-700 border-green-200"
                            : "bg-blue-50 text-blue-700 border-blue-200"
                        }
                      >
                        {action.actionCompleted ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 mr-1" />{" "}
                            Completed
                          </>
                        ) : (
                          <>
                            <CircleDashed className="h-3.5 w-3.5 mr-1" />
                            In Progress
                          </>
                        )}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-gray-50 p-4 rounded-lg mb-6">
                      <p
                        className={`whitespace-pre-wrap ${action.actionCompleted ? "line-through text-muted-foreground" : ""}`}
                      >
                        {action.content}
                      </p>
                    </div>
                    {action?.goal && (
                      <div className="mb-6 ">
                        <h3 className="text-md my-3 font-semibold flex items-center">
                          <Target className="h-4 w-4 mr-2" />
                          Goal
                        </h3>
                        <Card
                          key={action?.goal.id}
                          className="border-l-4"
                          style={{
                            borderLeftColor:
                              action?.goal.status === "completed"
                                ? "#10b981"
                                : "#3b82f6",
                          }}
                        >
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <div className="flex items-center gap-2">
                                  {action?.goal.status === "completed" && (
                                    <CheckCircle2 className="h-4 w-4 text-green-500" />
                                  )}
                                  <h4 className="font-medium">
                                    {action?.goal.title}
                                  </h4>
                                </div>
                                {action?.goal.description && (
                                  <p className="text-sm text-muted-foreground mt-1">
                                    {action?.goal.description}
                                  </p>
                                )}
                              </div>
                              <div className="flex space-x-2 items-center">
                                {/* <Badge
                                  className={getStatusColor(
                                    action?.goal.status,
                                  )}
                                >
                                  {action?.goal.status === "in_progress"
                                    ? "In Progress"
                                    : action?.goal.status === "not_started"
                                      ? "Not Started"
                                      : "Completed"}
                                </Badge> */}
                                <Badge
                                  className={getPriorityColor(
                                    action?.goal.priority,
                                  )}
                                >
                                  {action?.goal.priority
                                    .charAt(0)
                                    .toUpperCase() +
                                    action?.goal.priority.slice(1)}
                                </Badge>
                              </div>
                            </div>
                            <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                              {action?.goal.progress !== null && (
                                <div className="flex items-center">
                                  Progress: {action?.goal.progress}%
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                    {/* Date section */}
                    <div className="mb-6">
                      <h3 className="text-md font-semibold mb-3 flex items-center">
                        <CalendarIcon className="h-4 w-4 mr-2" />
                        Dates
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {action.actionDueDate && (
                          <Card>
                            <CardContent className="p-4">
                              <div className="text-xs text-muted-foreground mb-1">
                                Due Date
                              </div>
                              <div className="font-medium flex items-center gap-2">
                                <Badge
                                  variant="outline"
                                  className="bg-red-50 border-red-200 text-red-700"
                                >
                                  Due
                                </Badge>
                                {format(
                                  new Date(action.actionDueDate),
                                  "MMM d, yyyy",
                                )}
                              </div>
                            </CardContent>
                          </Card>
                        )}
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
                                  <div className="font-medium truncate">
                                    {extractYouTubeUrl(action.content)}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    YouTube video resource
                                  </div>
                                </div>
                              </div>
                              <a
                                href={extractYouTubeUrl(action.content) || ""}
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
                                src={getEmbedUrl(
                                  extractYouTubeUrl(action.content) || "",
                                )}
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
                        {action?.sessionId && (
                          <Card>
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="bg-purple-100 p-2 rounded-full">
                                    <Video className="h-5 w-5 text-purple-600" />
                                  </div>
                                  <div>
                                    <div className="font-medium">
                                      {action.session.topic ||
                                        `Session ${action.sessionId}`}
                                    </div>
                                    <div className="text-xs text-muted-foreground">
                                      {format(
                                        new Date(action.session.scheduledAt),
                                        "MMM d, yyyy • h:mm a",
                                      )}
                                    </div>
                                  </div>
                                </div>
                                <Link
                                  to={`/coaching/sessions/${action.sessionId}`}
                                >
                                  <Button variant="outline" size="sm">
                                    View Session
                                  </Button>
                                </Link>
                              </div>
                            </CardContent>
                          </Card>
                        )}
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
                        onClick={() =>
                          handleToggleComplete(
                            action.id,
                            action.actionCompleted || false,
                          )
                        }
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
                              <CardTitle className="text-lg">
                                Add Additional Resources
                              </CardTitle>
                              <CardDescription>
                                Add helpful resources, guidance, and context for
                                this action item
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="p-4 space-y-4">
                              <Textarea
                                placeholder="Add helpful resources, guidance, or context for this action item..."
                                value={additionalContent}
                                onChange={(
                                  e: React.ChangeEvent<HTMLTextAreaElement>,
                                ) => setAdditionalContent(e.target.value)}
                                className="min-h-[120px] resize-none"
                              />

                              {/* Add resource browser */}
                              <div className="bg-slate-50 p-3 rounded-lg border">
                                <div className="text-sm font-medium mb-2">
                                  Learning Resources
                                </div>
                                <div className="flex items-center gap-2">
                                  <CourseBrowser
                                    buttonLabel="Browse Content"
                                    onSelectResource={(
                                      resource: CourseResource,
                                    ) => {
                                      // Check if resource URL is a YouTube video
                                      const isYouTubeVideo = isVideoUrl(
                                        resource.url,
                                      );

                                      // Add the resource information to the content
                                      // For YouTube videos, ensure we're storing both link and embedded display
                                      // Format varies based on content type to ensure proper rendering
                                      const resourceInfo = isYouTubeVideo
                                        ? `\n\nResource: ${resource.title}\nFrom: ${resource.courseName}\nURL: ${resource.url}\nType: video`
                                        : `\n\nResource: ${resource.title}\nFrom: ${resource.courseName}\nURL: ${resource.url}`;

                                      setAdditionalContent((prev) =>
                                        prev
                                          ? `${prev}${resourceInfo}`
                                          : resourceInfo,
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
                                        title: "Required field",
                                        description:
                                          "Please add some content before submitting.",
                                        variant: "destructive",
                                      });
                                      return;
                                    }

                                    addContentMutation.mutate({
                                      id: action.id,
                                      additionalContent:
                                        additionalContent.trim(),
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
                                    <>
                                      <Check className="h-4 w-4 mr-2" />
                                      Save
                                    </>
                                  )}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ) : (
                          <Button
                            className="w-full flex items-center justify-center"
                            variant="outline"
                            onClick={() => setShowAddContentForm(true)}
                          >
                            <FilePlus className="h-4 w-4 mr-2" />
                            Add Resources
                          </Button>
                        )}
                      </>
                    )}
                  <ActionNoteButton note={action} />
</CardContent>
                </Card>
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </ModernDashboardLayout>
  );
}
const ActionNoteButton = ({ note }: { note: SessionWithGoals }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [noteContent, setNoteContent] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [isAction, setIsAction] = useState(true);
  const [actionDueDate, setActionDueDate] = useState<Date | undefined>(
    undefined,
  );
  const [deleteNote, setDeleteNote] = useState<SessionNoteType | null>(null);
  const [showDeleteNoteDialog, setShowDeleteNoteDialog] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<SelectedResource | null>(null);
  const [progressStage, setProgressStage] = useState<string>("none");

  const [selectedGoal, setSelectedGoal] = useState<number | null>(null);
  const [editNote, setEditNote] = useState<SessionWithGoals | null>(null);

  const [showActionPanel, setShowActionPanel] = useState(false);

  const clearState = () => {
    setEditNote(null);
    setNoteContent("");
    setIsPrivate(false);
    setIsAction(false);
    setProgressStage("none");
    setActionDueDate(undefined);
    setSelectedResource(null);
    setSelectedGoal(null);
    setShowActionPanel(false);
  };

  const deleteNoteMutation = useMutation({
    mutationFn: async ({ noteId }: { noteId: number }) => {
      return await apiRequest(`/api/notes/${noteId}/delete`, {
        method: "DELETE",
      });
    },
    onSuccess: () => {
      toast({ title: "Note Deleted successfully" });
      clearState();
      setLocation(-1);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Mutation to update a note/action item
  const updateNoteMutation = useMutation({
    mutationFn: async ({
      noteId,
      data,
    }: {
      noteId: number;
      data: Partial<SessionNoteType>;
    }) => {
      return await apiRequest(`/api/notes/${noteId}/edit`, {
        method: "PATCH",
        body: JSON.stringify(data),
      });
    },
    onSuccess: () => {
      toast({ title: "Updated successfully" });
      queryClient.invalidateQueries({
        queryKey: [`/api/direct-notes/${note.id}`],
      });
      clearState();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateNote = () => {
    if (!noteContent.trim()) {
      toast({
        title: "Cannot save empty note",
        variant: "destructive",
      });
      return;
    }

    // Determine note type based on checkboxes
    let noteType:
      | "note"
      | "action_item"
      | "feedback"
      | "goal"
      | "progress"
      | "action_plan"
      | "review" = "note";
    if (isAction) {
      noteType = "action_item";
    } else if (progressStage && progressStage !== "none") {
      // Set noteType based on the progress stage
      switch (progressStage) {
        case "1":
          noteType = "feedback";
          break;
        case "2":
          noteType = "goal";
          break;
        case "3":
        case "4":
          noteType = "progress";
          break;
        case "5":
          noteType = "review";
          break;
        default:
          noteType = "note";
      }
    }

    const updatedNote: any = {
      // Using any temporarily while we update the schema
      content: noteContent,
      timestamp: new Date(),
      isPrivate,
      noteType,
      // goalId: selectedGoal,
    };

    // Add progress stage if selected (and not "none")
    if (progressStage && progressStage !== "none") {
      updatedNote.progressStage = progressStage;
    }

    // Add action properties if it's an action item
    if (isAction) {
      updatedNote.isAction = true;
      updatedNote.goalId = selectedGoal;
      if (actionDueDate) {
        updatedNote.actionDueDate = actionDueDate;
      }
      if (selectedResource) {
        updatedNote.resourceLink = selectedResource?.url;
      }
      updatedNote.actionCompleted = false;
    }
    if (!editNote?.id) {
      toast({
        title: "Failed to update note",
        description: "No note selected",
        variant: "destructive",
      });
      return;
    }
    updateNoteMutation.mutate({ noteId: editNote?.id, data: updatedNote });
  };
  const handleSaveNote = () => {
    updateNote();
  };

  const onEditNote = (note: SessionWithGoals) => {
    console.log("note", note.id === editNote?.id, note, note.isAction || false);

    setEditNote(note);
    setNoteContent(note.content);
    setIsPrivate(note.isPrivate);
    setIsAction(note.isAction || false);
    setProgressStage(note.progressStage || "none");
    setActionDueDate(
      note.actionDueDate ? new Date(note.actionDueDate) : undefined,
    );
    setSelectedResource(
      note.resourceLink
        ? {
            id: 0,
            title: "",
            url: note.resourceLink,
            courseId: 0,
            courseName: "",
          }
        : null,
    );
    setSelectedGoal(note.goal?.id || null);
    setShowActionPanel(true);
  };
  const handleDeleteNote = () => {
       deleteNoteMutation.mutate({ noteId: note.id });
    
  };

  return (
    <div className="flex flex-col gap-4">
    
      <div>
        <Button
          className="w-full"
          onClick={() => {
            onEditNote(note);
          }}
        >
          <FileEdit className="h-4 w-4 mr-2" />
          Edit Action Item
        </Button>
        {showActionPanel && (
          <ActionItemPanel
            isAction={showActionPanel}
            setIsAction={setShowActionPanel}
            onSelectResource={(resource) => {
              setSelectedResource(resource);
            }}
            selectedResource={selectedResource}
            actionDueDate={actionDueDate}
            setActionDueDate={setActionDueDate}
            learnerId={user?.id || 0}
            setSelectedGoal={setSelectedGoal}
            selectedGoal={selectedGoal}
            handleSaveNote={handleSaveNote}
            updateNoteMutation={updateNoteMutation}
            editNote={editNote}
            noteContent={noteContent}
            setNoteContent={setNoteContent}
            showIsPrivate={true}
            isPrivate={isPrivate}
            setIsPrivate={setIsPrivate}
          />
        )}
      </div>
      <div>
        <Button
          variant={"destructive"}
          className="w-full"
          onClick={() => {
            setShowDeleteNoteDialog(true);
          }}
        >
          <Trash2 className="h-4 w-4 mr-2" />
          Delete Action Item
        </Button>
        <ConfirmDialog
          open={showDeleteNoteDialog}
          onOpenChange={setShowDeleteNoteDialog}
          title="Delete Note"
          description="Are you sure you want to delete this note? This action cannot be undone."
          onConfirm={handleDeleteNote}
        />
      </div>
    </div>
  );
};
