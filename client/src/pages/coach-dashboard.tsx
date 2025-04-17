import React, { useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import DashboardLayout from '@/components/layout/dashboard-layout';
import CoachNotesTab from '@/components/coaching/coach-notes-tab';
import { User } from 'lucide-react';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: string;
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  resourceLink?: string;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
  learner?: {
    id: number;
    name: string;
    email?: string;
    profileImage?: string;
  };
}

interface CoachLearnerAssignment {
  id: number;
  coachId: number;
  learnerId: number;
  assignedById: number;
  status: string;
  notes?: string;
  assignedAt: string;
  updatedAt: string;
  learner?: {
    id: number;
    username?: string;
    displayName?: string;
    email?: string;
    profileImage?: string;
  };
}

export default function CoachDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('notes');
  
  // Fetch the coach's session notes
  const {
    data: coachNotesResponse,
    isLoading: notesLoading,
    error: notesError
  } = useQuery<ApiResponse<SessionNote[]>>({
    queryKey: ['/api/coach/notes'],
    enabled: !!user
  });
  
  // Fetch assigned learners for the coach
  const {
    data: assignedLearnersResponse,
    isLoading: learnersLoading,
    error: learnersError
  } = useQuery<ApiResponse<(CoachLearnerAssignment & { learner?: any })[]>>({
    queryKey: ['/api/coach-learner-assignments/my-learners'],
    enabled: !!user
  });
  
  // Extract the data from the responses
  const sessionNotes = coachNotesResponse?.success ? coachNotesResponse.data : null;
  const assignedLearners = assignedLearnersResponse?.success ? assignedLearnersResponse.data : null;
  
  // Create a mapping of session IDs to learner information
  const sessionToLearner: Record<string, { id: number, name: string, email?: string, profileImage?: string }> = {};
  
  // Log assigned learners data for debugging
  if (assignedLearners) {
    console.log("Number of assigned learners:", assignedLearners.length);
    const learnerIds = assignedLearners.map(a => a.learnerId);
    console.log("Assigned learner IDs:", learnerIds);
  }
  
  if (sessionNotes) {
    console.log("Session notes count:", sessionNotes.length);
    
    // Populate the session-to-learner map
    for (const note of sessionNotes) {
      if (note.session && note.session.id && note.learner) {
        sessionToLearner[note.session.id] = {
          id: note.learner.id,
          name: note.learner.name || "Unknown Learner",
          email: note.learner.email,
          profileImage: note.learner.profileImage
        };
      } else if (note.session && note.session.id) {
        console.log(`No learner found for session ${note.session.id}`);
      }
    }
  }
  
  console.log("Session to learner mapping:", sessionToLearner);
  
  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold">Coach Dashboard</h1>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" className="text-muted-foreground">
              <User className="mr-2 h-4 w-4" />
              {user?.displayName || 'Coach'}
            </Button>
          </div>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="w-full border-b pb-0">
            <TabsTrigger value="notes" className="pb-2">Notes & Actions</TabsTrigger>
            <TabsTrigger value="profile" className="pb-2">Profile</TabsTrigger>
            <TabsTrigger value="sessions" className="pb-2">Sessions</TabsTrigger>
            <TabsTrigger value="coachees" className="pb-2">My Coachees</TabsTrigger>
          </TabsList>
          
          <TabsContent value="notes" className="space-y-4">
            <CoachNotesTab 
              sessionNotes={sessionNotes}
              assignedLearners={assignedLearners}
              sessionToLearner={sessionToLearner}
              notesLoading={notesLoading}
              learnersLoading={learnersLoading}
            />
          </TabsContent>
          
          <TabsContent value="profile">
            <Card>
              <CardHeader>
                <CardTitle>Coach Profile</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Your coach profile information will be displayed here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="sessions">
            <Card>
              <CardHeader>
                <CardTitle>Coaching Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <p>Your upcoming and past coaching sessions will be displayed here.</p>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="coachees">
            <Card>
              <CardHeader>
                <CardTitle>My Coachees</CardTitle>
              </CardHeader>
              <CardContent>
                <p>The learners assigned to you will be displayed here.</p>
                {assignedLearners && assignedLearners.length > 0 ? (
                  <ul className="mt-4 space-y-2">
                    {assignedLearners.map(assignment => (
                      assignment.learner && (
                        <li key={assignment.id} className="p-2 border rounded">
                          {assignment.learner.displayName || 'Unknown Learner'}
                        </li>
                      )
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-muted-foreground">No learners assigned yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}