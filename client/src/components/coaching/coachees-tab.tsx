import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Grid } from '@/components/ui/grid';
import AssignedCoacheesList from './assigned-coachees-list';
import CoacheeSessionsList from './coachee-sessions-list';
import LinkedGoalsList from './linked-goals-list';
import { User } from '@shared/schema';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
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

interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  availability: any;
  isActive: boolean;
  userId: number;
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

interface CoacheesTabProps {
  coachProfile: CoachProfile | null;
  coachSessions: CoachSession[] | null;
}

export default function CoacheesTab({ coachProfile, coachSessions }: CoacheesTabProps) {
  // If coach profile isn't loaded, we can't get the coach ID
  if (!coachProfile) {
    return <div>Loading coach profile...</div>;
  }

  // State for the selected learner and active tab
  const [selectedLearnerId, setSelectedLearnerId] = useState<number | undefined>(undefined);
  const [activeTab, setActiveTab] = useState<string>("overview");

  // Fetch the coach's assigned learners
  const {
    data: assignmentsResponse,
    isLoading: assignmentsLoading,
    error: assignmentsError
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    queryKey: [`/api/coaches/${coachProfile.id}/assigned-learners`],
    enabled: !!coachProfile.id
  });

  // Extract the assignments data
  const assignments = assignmentsResponse?.success ? assignmentsResponse.data : [];

  // Handle selecting a specific learner
  const handleSelectLearner = (learnerId: number) => {
    setSelectedLearnerId(learnerId === selectedLearnerId ? undefined : learnerId);
  };

  // Get the selected learner name for display
  const selectedLearnerName = selectedLearnerId 
    ? assignments.find(a => a.learnerId === selectedLearnerId)?.learner?.displayName 
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {selectedLearnerName ? `Coachee: ${selectedLearnerName}` : 'My Coachees'}
          </h1>
          <p className="text-muted-foreground">
            {selectedLearnerName 
              ? `View goals and sessions for ${selectedLearnerName}`
              : 'View and manage your assigned coachees and their coaching sessions.'}
          </p>
        </div>
        
        {selectedLearnerName && (
          <Button 
            variant="outline" 
            onClick={() => setSelectedLearnerId(undefined)}
          >
            Back to All Coachees
          </Button>
        )}
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-3 mb-4">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="sessions">Sessions</TabsTrigger>
          <TabsTrigger value="goals">Linked Goals</TabsTrigger>
        </TabsList>
        
        <TabsContent value="overview" className="space-y-6">
          <Grid columns={2} className="gap-6">
            {/* Assigned Coachees List */}
            <AssignedCoacheesList 
              coachId={coachProfile.id} 
              onSelectLearner={handleSelectLearner}
              selectedLearnerId={selectedLearnerId}
            />

            {/* Sessions with Coachees */}
            <CoacheeSessionsList 
              coachId={coachProfile.id} 
              sessions={coachSessions || []}
              assignments={assignments}
              isLoading={assignmentsLoading} 
              error={assignmentsError}
              selectedLearnerId={selectedLearnerId}
            />
          </Grid>
        </TabsContent>
        
        <TabsContent value="sessions">
          <CoacheeSessionsList 
            coachId={coachProfile.id} 
            sessions={coachSessions || []}
            assignments={assignments}
            isLoading={assignmentsLoading} 
            error={assignmentsError}
            selectedLearnerId={selectedLearnerId}
            fullWidth
          />
        </TabsContent>
        
        <TabsContent value="goals">
          <LinkedGoalsList 
            coachId={coachProfile.id}
            selectedLearnerId={selectedLearnerId}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}