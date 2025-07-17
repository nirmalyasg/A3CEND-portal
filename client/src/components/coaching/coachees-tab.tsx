import React, { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Grid } from "@/components/ui/grid";
import AssignedCoacheesList, { CoacheeDetails } from "./assigned-coachees-list";
import CoacheeSessionsList from "./coachee-sessions-list";
import { User } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { NotesAndActions } from "@/pages/coaching/notes-and-actions";
import { CourseCards } from "@/pages/courses-page";
import {
  Navigate,
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { createCoachNavSections } from "@/pages/coach-dashboard-updated";
import { AssessmentsAssignedToCoachees } from "@/pages/admin-assessment-assignments.tsx";
import { AssessmentReportLibrary } from "@/pages/assessment-analysis.tsx";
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

export default function CoacheesTab({
  coachProfile,
  coachSessions,
}: CoacheesTabProps) {
  const [searchParams, setSearchParams] = useSearchParams();

  // If coach profile isn't loaded, we can't get the coach ID
  if (!coachProfile) {
    return <div>Loading coach profile...</div>;
  }

  // State for the selected learner
  const [selectedLearnerId, setSelectedLearnerId] = useState<
    number | undefined
  >(undefined);

  // Fetch the coach's assigned learners
  const {
    data: assignmentsResponse,
    isLoading: assignmentsLoading,
    error: assignmentsError,
  } = useQuery<ApiResponse<CoachLearnerAssignment[]>>({
    queryKey: [`/api/coaches/${coachProfile.id}/assigned-learners`],
    enabled: !!coachProfile.id,
  });

  // Extract the assignments data
  const assignments = assignmentsResponse?.success
    ? assignmentsResponse.data
    : [];

  // Handle selecting a specific learner
  const handleSelectLearner = (learnerId: number) => {
    setSearchParams((prevSearchParams) => {
      prevSearchParams.set("learner", learnerId.toString());
      return prevSearchParams;
    });
    setSelectedLearnerId(
      learnerId === selectedLearnerId ? undefined : learnerId,
    );
  };

  // Get the selected learner name for display
  const selectedLearnerName = selectedLearnerId
    ? assignments.find((a) => a.learnerId === selectedLearnerId)?.learner
        ?.displayName
    : undefined;
  const section = searchParams.get("section");
  const learner = searchParams.get("learner");

  // Scroll into view when `section` changes
  useEffect(() => {
    if (section) {
      const el = document.getElementById(section);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    setSelectedLearnerId(learner ? parseInt(learner, 10) : undefined);
  }, [section, learner]);
  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {selectedLearnerName
              ? `Coachee: ${selectedLearnerName}`
              : "My Coachees"}
          </h1>
          <p className="text-muted-foreground">
            {selectedLearnerName
              ? `Goals and sessions for ${selectedLearnerName}`
              : "View and manage your assigned coachees and their coaching sessions."}
          </p>
        </div>

        {selectedLearnerName && (
          <Button
            variant="outline"
            onClick={() => {
              setSelectedLearnerId(undefined);
              setSearchParams({ tab: "coachees" });
            }}
          >
            Back to All Coachees
          </Button>
        )}
      </div>

      <div className="space-y-6">
        <div className="gap-6">
          {/* Assigned Coachees List */}
          {selectedLearnerId ? (
            <div className="space-y-6">
              <div id="profile">
                <CoacheeDetails
                  coachId={coachProfile.id}
                  selectedLearnerId={selectedLearnerId}
                />
              </div>
              {/* Sessions with Coachees */}
              <div id="sessions">
                <CoacheeSessionsList
                  coachId={coachProfile.id}
                  sessions={
                    coachSessions?.filter(
                      (s) => s.userId === selectedLearnerId,
                    ) || []
                  }
                  assignments={assignments?.filter(
                    (a) => a.learnerId === selectedLearnerId,
                  )}
                  isLoading={assignmentsLoading}
                  error={assignmentsError}
                  selectedLearnerId={selectedLearnerId}
                />
              </div>
              <div id="notes">
                <NotesAndActions learnerId={selectedLearnerId} />
              </div>
              <div id="courses">
                <CourseCards learnerId={selectedLearnerId} />
              </div>
              <div id="assessments">
                <AssessmentsAssignedToCoachees learnerId={selectedLearnerId} />
              </div>
              <div id="reports">
                <AssessmentReports learnerId={selectedLearnerId} />
              </div>
            </div>
          ) : (
            <AssignedCoacheesList
              coachId={coachProfile.id}
              onSelectLearner={handleSelectLearner}
              selectedLearnerId={selectedLearnerId}
            />
          )}
        </div>
      </div>
    </div>
  );
}

const AssessmentReports = ({ learnerId }: { learnerId: number }) => {
  // Query to fetch all documents
  const {
    data: documentsResponse,
    isLoading: isLoadingDocuments,
    refetch: refetchDocuments,
  } = useQuery<{ success: boolean; data: Document[] }>({
    queryKey: ["/api/documents", learnerId], // include learnerId in key
    queryFn: async () => {
      const res = await fetch(`/api/documents?learnerId=${learnerId}`);
      const json = res.json();
      if (!res.ok) {
        throw new Error(json?.message || "Failed to fetch documents");
      }
      return json;
    },
    staleTime: 0, // Ensure the data is always considered stale to force refetch
  });

  // Extract the actual documents from the response
  const documents = documentsResponse?.success ? documentsResponse.data : [];
  return (
    <>
      {/* <AssessmentReportLibrary documents={documents} /> */}
    </>
  );
};
