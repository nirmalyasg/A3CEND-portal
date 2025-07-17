import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { formatRelative } from "date-fns";
import { User } from "@shared/schema";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"
import { Calendar } from "lucide-react"
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachSession {
  id: number;
  coachId: number;
  userId: number;
  topic: string;
  description: string;
  scheduledAt: string;
  duration: number;
  status: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  learner?: {
    id: number;
    name: string;
    email?: string;
    profileImage?: string;
  };
  learnerName?: string;
}

interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  learner?: User;
}

interface CoacheeSessionsListProps {
  coachId: number;
  sessions: CoachSession[];
  assignments?: CoachLearnerAssignment[];
  isLoading: boolean;
  error: unknown;
  selectedLearnerId?: number;
  fullWidth?: boolean;
}

export default function CoacheeSessionsList({
  coachId,
  sessions,
  assignments,
  isLoading,
  error,
  selectedLearnerId,
  fullWidth,
}: CoacheeSessionsListProps) {
  const { user } = useAuth();
  // Filter sessions to show only those with assigned learners
  const getFilteredSessions = () => {
    if (!assignments || assignments.length === 0) {
      return sessions; // If no assignments data, just return all sessions
    }

    // Extract assigned learner IDs
    const assignedLearnerIds = assignments.map(
      (assignment) => assignment.learnerId,
    );

    // Filter sessions based on selectedLearnerId if provided
    if (selectedLearnerId) {
      return sessions.filter((session) => session.userId === selectedLearnerId);
    }

    // Otherwise, filter sessions to only include those with assigned learners
    return sessions.filter((session) => {
      // If the session has a userId that matches an assigned learner ID
      return assignedLearnerIds.includes(session.userId);
    });
  };

  const filteredSessions = getFilteredSessions();

  // Get status badge color
  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "scheduled":
        return <Badge>Scheduled</Badge>;
      case "completed":
        return <Badge variant="secondary">Completed</Badge>;
      case "cancelled":
        return <Badge variant="destructive">Cancelled</Badge>;
      case "in-progress":
        return <Badge variant="outline">In Progress</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  // Format date to relative time
  const formatSessionDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return formatRelative(date, new Date());
    } catch (e) {
      return dateString;
    }
  };

  // Handle errors gracefully
  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Coaching Sessions</CardTitle>
          <CardDescription>
            Sessions with your assigned coachees
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-destructive">
            Error loading sessions: {(error as Error).message}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Get title and description based on if there's a selected learner
  const getHeaderContent = () => {
    if (selectedLearnerId) {
      const learnerName =
        assignments?.find((a) => a.learnerId === selectedLearnerId)?.learner
          ?.displayName || "Selected Coachee";
      return {
        title: `Sessions with ${learnerName}`,
        description: `${filteredSessions.length} session${filteredSessions.length !== 1 ? "s" : ""} with ${learnerName}`,
      };
    }
    return {
      title: "Upcoming Sessions",
      description: `You have ${filteredSessions.length} upcoming session${filteredSessions.length !== 1 ? "s" : ""} with your coachees`,
    };
  };

  const headerContent = getHeaderContent();

  return (
    <div className={`space-y-6 ${fullWidth ? "w-full" : ""}`}>
      <div>
        <h3 className="text-lg font-semibold">{headerContent.title}</h3>
        <p className="text-muted-foreground text-sm">{headerContent.description}</p>
      </div>
      
      {isLoading ? (
        // Loading skeleton
        <div className="space-y-6">
          {Array(3)
            .fill(0)
            .map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <Skeleton className="h-5 w-[250px]" />
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-4 w-[150px]" />
                  </div>
                </CardContent>
              </Card>
            ))}
        </div>
      ) : filteredSessions.length > 0 ? (
        // Display sessions
        <div className="space-y-6">
          {filteredSessions.map((session) => (
            <Card key={session.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="font-medium text-lg mb-2">{session.topic}</div>
                    <div className="text-sm text-muted-foreground mb-4">
                      {formatSessionDate(session.scheduledAt)} • {session.duration} minutes
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={session.learner?.profileImage}
                            alt={
                              session.learner?.name ||
                              session.learnerName ||
                              "Coachee"
                            }
                          />
                          <AvatarFallback>
                            {(
                              session.learner?.name ||
                              session.learnerName ||
                              "C"
                            ).substring(0, 1)}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">
                          {session.learner?.name ||
                            session.learnerName ||
                            `User ${session.userId}`}
                        </span>
                      </div>
                      {getStatusBadge(session.status)}
                    </div>
                  </div>

                  <Link to={`/coaching/sessions/${session.id}`}>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        // No sessions
        <Card>
          <CardContent className="p-12 text-center">
            <Calendar className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-medium mb-2">No sessions found</h3>
            <p className="text-muted-foreground mb-6">
              {selectedLearnerId ? (
                <>
                  No upcoming sessions with{" "}
                  {assignments?.find((a) => a.learnerId === selectedLearnerId)
                    ?.learner?.displayName || "this coachee"}
                  .
                </>
              ) : (
                "No upcoming sessions with your assigned coachees."
              )}
            </p>
            {user.userType!=='coach' && (
              <Link to="/coaching/sessions/new">
                <Button variant="outline" size="sm">
                  Schedule a Session
                </Button>
              </Link>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
