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
    <Card className={`h-full ${fullWidth ? "w-full" : ""}`}>
      <CardHeader>
        <CardTitle>{headerContent.title}</CardTitle>
        <CardDescription>{headerContent.description}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          // Loading skeleton
          <div className="space-y-4">
            {Array(3)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="space-y-2">
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-[200px]" />
                  <Skeleton className="h-4 w-[150px]" />
                  <Skeleton className="h-1 w-full" />
                </div>
              ))}
          </div>
        ) : filteredSessions.length > 0 ? (
          // Display sessions

      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="sessions">
          <AccordionTrigger className="text-lg font-semibold">
            Coaching Sessions
          </AccordionTrigger>
          <AccordionContent>
            <div className="space-y-4 mt-4">
              {filteredSessions.map((session) => (
                <div
                  key={session.id}
                  className="p-3 rounded-md border hover:border-primary/20 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-medium">{session.topic}</div>
                      <div className="text-sm text-muted-foreground">
                        {formatSessionDate(session.scheduledAt)} • {session.duration} minutes
                      </div>

                      <div className="flex items-center mt-2 space-x-2">
                        <div className="flex items-center space-x-2">
                          <Avatar className="h-6 w-6">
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
                          <span className="text-sm">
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
                </div>
              ))}
            </div>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
        ) : (
          // No sessions
          <div className="text-center py-8 text-muted-foreground">
            {selectedLearnerId ? (
              <p>
                No upcoming sessions with{" "}
                {assignments?.find((a) => a.learnerId === selectedLearnerId)
                  ?.learner?.displayName || "this coachee"}
                .
              </p>
            ) : (
              <p>No upcoming sessions with your assigned coachees.</p>
            )}
            {user.userType!=='coach' && (
              <Link to="/coaching/sessions/new">
                <Button variant="outline" size="sm" className="mt-4">
                  Schedule a Session
                </Button>
              </Link>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
