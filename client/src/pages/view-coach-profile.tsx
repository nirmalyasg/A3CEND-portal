import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";

import { useNavigate, useParams } from "react-router-dom";
import { useState, useRef, useEffect } from "react";

import { useCoachCheck } from "@/components/coaching/coach-check";
import { decode } from "../../../shared/utils";
import { ProfileTab } from "@/pages/coach-dashboard-updated";
import { Loader2 } from "lucide-react";
/**
 * Interface that matches the Coach schema from shared/schema.ts with
 * exact field structure for form submission
 */

export default function ViewCoachProfilePage() {
  const navigate = useNavigate();
  // const { user } = useAuth();
  const { toast } = useToast();
  const routeParams = useParams<{ id: string }>();
  const coachId = decode(routeParams.id);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [showNewSlotDialog, setShowNewSlotDialog] = useState(false);
  // coachProfile,
  //  user,
  //  showEditProfile,
  //  setShowEditProfile,
  //  handleUpdateCoachProfile,
  //  setShowNewSlotDialog,
  const {
    data: coach,
    isLoading,
    isError,
  } = useQuery<Coach>({
    queryKey: ["/api/coaches", coachId],
    queryFn: async () => {
      const result = await fetch(`/api/coaches/${coachId}`);
      if (!result.ok) {
        throw new Error("Failed to load coach profile");
      }
      const response = await result.json();
      if (response.data) {
        return response.data;
      }
      return response;
    },
    enabled: !!coachId,
  });
  console.log(coach);
  // Fetch the coach profile with type
  // const {
  //   data: coachProfileResponse,
  //   isLoading: profileLoading,
  //   error: profileError,
  //   refetch: refetchProfile,
  // } = useQuery<ApiResponse<CoachProfile>>({
  //   queryKey: ["/api/coach/profile"],
  //   enabled: isAuthenticated && (user?.userType === "coach" || user?.isAdmin),
  // });

  // Determine if the user can schedule sessions with this coach
  // They can if:
  // 1. The user is the coach themselves (coach's own profile)
  // 2. The user is an admin
  // 3. The user is a learner and this coach is assigned to them

  if (isLoading) {
    return (
      <>
        <div className="p-6 flex justify-center items-center min-h-[calc(100vh-120px)]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      <ProfileTab
        setShowEditProfile={setShowEditProfile}
        showEditProfile={showEditProfile}
        showAction={false}
        coachProfile={coach}
        user={null}
        handleUpdateCoachProfile={() => {}}
        setShowNewSlotDialog={setShowNewSlotDialog}
      />
    </div>
  );
}
