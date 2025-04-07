import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Grid } from '@/components/ui/grid';
import AssignedCoacheesList from './assigned-coachees-list';
import CoacheeSessionsList from './coachee-sessions-list';
import { User } from '@shared/schema';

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

  // Fetch the coach's assigned learners
  const {
    data: assignmentsResponse,
    isLoading: assignmentsLoading,
    error: assignmentsError
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    queryKey: [`/api/coach-learner-assignments/coach/${coachProfile.id}`],
    enabled: !!coachProfile.id
  });

  // Extract the assignments data
  const assignments = assignmentsResponse?.success ? assignmentsResponse.data : [];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">My Coachees</h1>
      <p className="text-muted-foreground">
        View and manage your assigned coachees and their coaching sessions.
      </p>

      <Grid columns={2} className="gap-6">
        {/* Assigned Coachees List */}
        <AssignedCoacheesList coachId={coachProfile.id} />

        {/* Sessions with Coachees */}
        <CoacheeSessionsList 
          coachId={coachProfile.id} 
          sessions={coachSessions || []}
          assignments={assignments}
          isLoading={assignmentsLoading} 
          error={assignmentsError}
        />
      </Grid>
    </div>
  );
}