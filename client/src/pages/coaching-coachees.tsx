import React, { useEffect, useState } from 'react';
import DashboardLayout from '@/components/layout/dashboard-layout';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TabsContent } from '@/components/ui/tabs';
import { Loader2, Calendar, Clock, User } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'wouter';
import { useAuth } from '@/hooks/use-auth';
import { format } from 'date-fns';

const CoachingCoacheesPage = () => {
  const { user } = useAuth();
  
  // Fetch assigned learners/coachees for the coach
  const { data: assignedLearners, isLoading: isLoadingLearners } = useQuery({
    queryKey: ['/api/coach-learner-assignments/coach'],
    enabled: !!user && user.userType === 'coach'
  });

  if (isLoadingLearners) {
    return (
      <DashboardLayout initialActiveSection="coachees">
        <div className="container py-6">
          <div className="flex justify-center items-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout initialActiveSection="coachees">
      <div className="container space-y-6">
        <div className="flex flex-col md:flex-row items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Coachees</h1>
            <p className="text-muted-foreground mt-1">
              View and manage your assigned coachees
            </p>
          </div>
        </div>

        <div className="mt-8">
          {!assignedLearners?.data || assignedLearners.data.length === 0 ? (
            <Card className="border-dashed border-2 border-muted-foreground/20">
              <CardContent className="flex flex-col items-center justify-center min-h-[200px] text-center p-6">
                <User className="h-12 w-12 text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-medium mb-2">No Coachees Assigned</h3>
                <p className="text-muted-foreground max-w-md mb-6">
                  You don't have any coachees assigned to you yet. When learners are assigned to you for coaching, they'll appear here.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {assignedLearners.data.map((assignment: any) => (
                <Card key={assignment.id} className="overflow-hidden transition-all hover:shadow-md">
                  <CardHeader className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-12 w-12 border-2 border-primary/10">
                          <AvatarImage 
                            src={assignment.learner?.profileImage} 
                            alt={assignment.learner?.displayName || 'Learner'} 
                          />
                          <AvatarFallback>
                            {assignment.learner?.displayName?.[0] || 'L'}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <CardTitle className="text-lg">{assignment.learner?.displayName}</CardTitle>
                          <CardDescription>{assignment.learner?.title || 'Learner'}</CardDescription>
                        </div>
                      </div>
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                        {assignment.status || 'Active'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="p-6 pt-0">
                    <div className="space-y-2">
                      <div className="flex items-center text-sm">
                        <Calendar className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span>
                          Assigned: {assignment.assignedAt ? format(new Date(assignment.assignedAt), 'MMM d, yyyy') : 'N/A'}
                        </span>
                      </div>
                      <div className="flex items-center text-sm">
                        <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span>
                          {assignment.totalSessions || 0} sessions completed
                        </span>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter className="p-6 pt-0 flex gap-2">
                    <Button asChild variant="default" className="flex-1">
                      <Link to={`/coaching/schedule/${assignment.learner?.id}`}>
                        <Calendar className="mr-2 h-4 w-4" />
                        Schedule Session
                      </Link>
                    </Button>
                    <Button asChild variant="outline" className="flex-1">
                      <Link to={`/coaching/sessions?learner=${assignment.learner?.id}`}>
                        View Sessions
                      </Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CoachingCoacheesPage;