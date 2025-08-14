import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation, useQuery } from "@tanstack/react-query";
import { User, Coach, CoachLearnerAssignment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, UserPlus, X, PlusCircle, CheckCircle2, CircleSlash } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableRow, TableHeader, TableHead, TableCell, TableBody } from "@/components/ui/table";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface AssignLearnersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coach: Coach | null;
}

export default function AssignLearnersDialog({ open, onOpenChange, coach }: AssignLearnersDialogProps) {
  console.log("[AssignLearnersDialog] Coach prop received:", JSON.stringify(coach));
  
  // Extract and validate coachId from coach object
  // Force conversion to number and validate
  const rawCoachId = coach?.id;
  
  // Explicitly convert to number and handle all edge cases
  let coachId: number | null = null;
  if (typeof rawCoachId === 'number') {
    coachId = rawCoachId;
  } else if (typeof rawCoachId === 'string') {
    const parsed = Number(rawCoachId);
    coachId = !isNaN(parsed) ? parsed : null;
  } else if (rawCoachId) {
    // Handle any other non-null type
    const parsed = Number(rawCoachId);
    coachId = !isNaN(parsed) ? parsed : null;
  }
  
  console.log("[AssignLearnersDialog] Raw coachId:", rawCoachId, "type:", typeof rawCoachId);
  console.log("[AssignLearnersDialog] Processed coachId:", coachId, "type:", typeof coachId);
  
  // Validate coach on component mount
  useEffect(() => {
    if (open && (!coachId || isNaN(coachId) || coachId <= 0)) {
      console.error("[AssignLearnersDialog] Invalid coach ID detected:", coachId);
      toast({
        title: "Error",
        description: "Could not load coach information. Please try again with a different coach.",
        variant: "destructive"
      });
      onOpenChange(false); // Close dialog if coach ID is invalid
    }
  }, [open, coachId, onOpenChange]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLearnerIds, setSelectedLearnerIds] = useState<number[]>([]);
  const { toast } = useToast();
  
  // Log key coach details every time dialog opens for easier debugging
  useEffect(() => {
    if (open) {
      console.log("[AssignLearnersDialog] Dialog opened with coach:", {
        id: coach?.id,
        idType: typeof coach?.id,
        name: coach?.name,
        coachId: coachId,
        coachIdType: typeof coachId,
        isValidCoach: !!coachId && typeof coachId === 'number' && coachId > 0
      });
    }
  }, [open, coach, coachId]);

  // Fetch all learners - specifically requesting only learner type users
  const { data: learners, isLoading: loadingLearners } = useQuery<User[]>({
    queryKey: ["/api/users", { userType: "learner" }],
    queryFn: async () => {
      console.log("[AssignLearnersDialog] Fetching learners");
      // Use direct fetch to see raw response
      const response = await fetch("/api/users?userType=learner");
      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AssignLearnersDialog] Failed to fetch learners:", errorText);
        throw new Error("Failed to fetch learners");
      }
      
      const data = await response.json();
      console.log("[AssignLearnersDialog] Learners data:", data);
      
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
      return [];
    },
    enabled: open
  });

  // Fetch existing assignments for this coach
  const { data: existingAssignments, isLoading: loadingAssignments } = useQuery<CoachLearnerAssignment[]>({
    queryKey: ["/api/coach-learner-assignments/coach", coachId],
    queryFn: async () => {
      console.log(`[AssignLearnersDialog] Fetching assignments for coach ${coachId}`);
      const response = await fetch(`/api/coach-learner-assignments/coach/${coachId}`);
      if (!response.ok) {
        const errorText = await response.text();
        console.error("[AssignLearnersDialog] Failed to fetch assignments:", errorText);
        throw new Error("Failed to fetch existing assignments");
      }
      
      const data = await response.json();
      console.log("[AssignLearnersDialog] Assignments data:", data);
      
      if (data.success && Array.isArray(data.data)) {
        return data.data;
      }
      return [];
    },
    enabled: open && !!coachId
  });

  // Initialize selected learners from existing assignments
  useEffect(() => {
    if (existingAssignments && existingAssignments.length > 0) {
      const assignedIds = existingAssignments.map(assignment => assignment.learnerId);
      console.log(`[AssignLearnersDialog] Initializing with ${assignedIds.length} assigned learners:`, assignedIds);
      setSelectedLearnerIds(assignedIds);
    } else {
      setSelectedLearnerIds([]);
    }
  }, [existingAssignments]);

  // Get IDs of learners already assigned to this coach
  const assignedLearnerIds = existingAssignments?.map(a => a.learnerId) || [];

  // Process and filter learners
  const filteredLearners = (learners || []).filter(learner => {
    // Filter by search query if one exists
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const displayName = (learner.displayName || "").toLowerCase();
      const username = (learner.username || "").toLowerCase();
      const email = (learner.email || "").toLowerCase();

      return displayName.includes(query) || 
             username.includes(query) || 
             email.includes(query);
    }
    return true;
  });

  // Toggle selection of a learner
  const toggleLearner = (learnerId: number) => {
    setSelectedLearnerIds(prev => {
      if (prev.includes(learnerId)) {
        return prev.filter(id => id !== learnerId);
      } else {
        return [...prev, learnerId];
      }
    });
  };

  // Is a learner currently selected
  const isLearnerSelected = (learnerId: number) => {
    return selectedLearnerIds.includes(learnerId);
  };

  // Is a learner already assigned to this coach
  const isLearnerAssigned = (learnerId: number) => {
    return assignedLearnerIds.includes(learnerId);
  };

  // Select all learners
  const selectAllLearners = () => {
    const allIds = filteredLearners.map(learner => learner.id);
    setSelectedLearnerIds(allIds);
  };

  // Clear all selected learners
  const clearAllLearners = () => {
    setSelectedLearnerIds([]);
  };

  // Mutation to assign learners to coach
  const assignLearnersMutation = useMutation({
    mutationFn: async (learnerIds: number[]) => {
      console.log(`[AssignLearnersDialog] Processing ${learnerIds.length} learner assignments for coach ${coachId}`);
      
      try {
        // Get current user (admin) ID for assignedBy field - get from authenticated session
        // The assignedById will be set by the server using req.user.id
        
        // Create a fallback coachId if somehow it's null
        if (!coachId) {
          console.error("[AssignLearnersDialog] Coach ID is null or undefined!");
          throw new Error("Coach ID is missing. Please try again or select a different coach.");
        }
        
        // Prepare data for bulk assignment with explicit type conversion
        const assignmentData = {
          coachId: Number(coachId),
          learnerIds: learnerIds.map(id => Number(id))
        };
        
        console.log("[AssignLearnersDialog] Sending assignment data:", JSON.stringify(assignmentData));
        console.log("[AssignLearnersDialog] coachId type:", typeof assignmentData.coachId);
        console.log("[AssignLearnersDialog] coachId value:", assignmentData.coachId);
        console.log("[AssignLearnersDialog] learnerIds:", assignmentData.learnerIds);
        
        if (assignmentData.coachId === null || assignmentData.coachId === undefined) {
          throw new Error("Invalid coach ID: Cannot be null or undefined");
        }
        
        if (!assignmentData.learnerIds || assignmentData.learnerIds.length === 0) {
          throw new Error("No learners selected for assignment");
        }
        
        // Use direct fetch instead of apiRequest to have better control over error handling
        const response = await fetch("/api/coach-learner-assignments/bulk-assign", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(assignmentData),
          credentials: "include"
        });

        // Always log response status and headers for debugging
        console.log("[AssignLearnersDialog] Response status:", response.status, response.statusText);
        
        // Log headers in a way that works with our TypeScript config
        const headerObj: Record<string, string> = {};
        response.headers.forEach((value, key) => {
          headerObj[key] = value;
        });
        console.log("[AssignLearnersDialog] Response headers:", headerObj);
        
        const responseText = await response.text();
        console.log("[AssignLearnersDialog] Raw response:", responseText);
        
        if (!response.ok) {
          // Try to parse error as JSON, but handle case where it might be HTML
          let errorMessage = "Unknown error occurred";
          if (responseText.includes("<!DOCTYPE") || responseText.includes("<html")) {
            errorMessage = "Server error occurred - received HTML response";
            console.error("[AssignLearnersDialog] HTML error response received");
          } else {
            try {
              const errorJson = JSON.parse(responseText);
              errorMessage = errorJson.message || errorJson.error || "Unknown error";
              console.error("[AssignLearnersDialog] Parsed error object:", errorJson);
            } catch (parseError) {
              errorMessage = responseText || "Failed to assign learners";
              console.error("[AssignLearnersDialog] Error parsing response:", parseError);
            }
          }
          
          throw new Error(errorMessage);
        }

        // Parse the successful response
        try {
          const result = JSON.parse(responseText);
          console.log("[AssignLearnersDialog] Assignment result:", result);
          return result;
        } catch (parseError) {
          console.error("[AssignLearnersDialog] Error parsing success response:", parseError);
          throw new Error("Error parsing server response");
        }
      } catch (error) {
        console.error("[AssignLearnersDialog] Assignment error:", error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new Error(errorMessage);
      }
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/coach-learner-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/coach-learner-assignments/coach", coachId] });
      toast({ title: "Learners assigned successfully" });
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to assign learners",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const handleSaveAssignments = async () => {
    try {
      await assignLearnersMutation.mutateAsync(selectedLearnerIds);
    } catch (error: unknown) {
      console.error("[AssignLearnersDialog] Failed to save assignments:", error);
    }
  };

  // Generate initial for avatar fallback
  const getInitials = (name: string = "") => {
    return name.substring(0, 2).toUpperCase();
  };

  // We don't need to fetch coach details since it's passed directly as a prop
  const coachDetails = coach;
  
  const isLoading = loadingLearners || loadingAssignments;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Assign Learners to Coach</DialogTitle>
          <DialogDescription>
            Select the learners you want to assign to <span className="font-medium">{coachDetails?.name || 'this coach'}</span>.
          </DialogDescription>
        </DialogHeader>

        {/* Search and actions bar */}
        <div className="flex flex-col gap-2 md:flex-row md:items-center justify-between mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search learners..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-2.5"
              >
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
          
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={selectAllLearners} 
              disabled={filteredLearners.length === 0}
              className="whitespace-nowrap"
            >
              <CheckCircle2 className="mr-1 h-4 w-4" />
              Select All
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={clearAllLearners}
              disabled={selectedLearnerIds.length === 0}
              className="whitespace-nowrap"
            >
              <CircleSlash className="mr-1 h-4 w-4" />
              Clear All
            </Button>
          </div>
        </div>

        {/* Learners list */}
        {isLoading ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="flex-1 overflow-hidden border rounded-md">
            {filteredLearners.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
                <Search className="h-12 w-12 mb-2 opacity-20" />
                <p className="mb-2 font-medium">No learners found</p>
                <p className="text-sm">
                  {searchQuery 
                    ? "Try adjusting your search query" 
                    : "There are no learners in the system yet"}
                </p>
              </div>
            ) : (
              <ScrollArea className="h-[400px]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12"></TableHead>
                      <TableHead>Learner</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead className="w-20 text-right">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLearners.map(learner => (
                      <TableRow 
                        key={learner.id} 
                        className={`cursor-pointer hover:bg-muted/50 ${isLearnerSelected(learner.id) ? "bg-primary/5" : ""}`}
                      >
                        <TableCell className="p-2">
                          <Checkbox 
                            checked={isLearnerSelected(learner.id)}
                            onCheckedChange={(checked) => {
                              console.log("Checkbox clicked for learner:", learner.id, "Checked:", checked);
                              toggleLearner(learner.id);
                            }}
                            className="data-[state=checked]:bg-primary"
                          />
                        </TableCell>
                        <TableCell className="p-2" onClick={() => toggleLearner(learner.id)}>
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              {learner.profileImage ? (
                                <AvatarImage src={learner.profileImage} alt={learner.displayName || ""} />
                              ) : (
                                <AvatarFallback>
                                  {getInitials(learner.displayName || learner.username)}
                                </AvatarFallback>
                              )}
                            </Avatar>
                            <div>
                              {learner.displayName || learner.username}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="p-2 text-muted-foreground" onClick={() => toggleLearner(learner.id)}>
                          {learner.email}
                        </TableCell>
                        <TableCell className="p-2 text-right" onClick={() => toggleLearner(learner.id)}>
                          {isLearnerAssigned(learner.id) && (
                            <Badge variant="secondary">Assigned</Badge>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            )}
          </div>
        )}

        {/* Selection summary */}
        <div className="mt-4 flex justify-between items-center">
          <div className="text-sm text-muted-foreground">
            {selectedLearnerIds.length} learners selected
          </div>
        </div>

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            disabled={assignLearnersMutation.isPending}
            onClick={handleSaveAssignments}
          >
            {assignLearnersMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <UserPlus className="mr-2 h-4 w-4" />
                Save Assignments
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}