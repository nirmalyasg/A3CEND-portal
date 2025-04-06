import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation, useQuery } from "@tanstack/react-query";
import { User, Coach, CoachLearnerAssignment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Search, UserPlus, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface AssignLearnersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  coach: Coach;
}

interface UserResponse {
  id: number;
  username: string;
  email: string;
  displayName: string | null;
  userType: string | null;
  [key: string]: any;
}

export default function AssignLearnersDialog({ open, onOpenChange, coach }: AssignLearnersDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLearners, setSelectedLearners] = useState<number[]>([]);
  const { toast } = useToast();

  // Get all users with userType=learner
  const { data: allUsers, isLoading: loadingUsers } = useQuery<User[]>({
    queryKey: ["/api/users"],
    queryFn: async () => {
      console.log("Fetching all users");
      const response = await apiRequest("/api/users");
      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }
      const data = await response.json();
      
      if (data && data.data) {
        console.log(`Found ${data.data.length} total users`);
        return data.data.map((user: UserResponse) => ({
          ...user,
          id: Number(user.id) // Ensure ID is a number
        }));
      }
      return [];
    },
    enabled: open // Only fetch when dialog is open
  });

  // Get existing assignments for this coach
  const { data: existingAssignments, isLoading: loadingAssignments } = useQuery<CoachLearnerAssignment[]>({
    queryKey: ["/api/coach-learner-assignments/coach", coach.id],
    queryFn: async () => {
      console.log(`Fetching assignments for coach ${coach.id}`);
      const response = await apiRequest(`/api/coach-learner-assignments/coach/${coach.id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch existing assignments");
      }
      const data = await response.json();
      console.log(`Found ${data.data?.length || 0} existing assignments`);
      return data.data || [];
    },
    enabled: open && !!coach.id
  });

  // Initialize selected learners from existing assignments
  useEffect(() => {
    if (existingAssignments && existingAssignments.length > 0) {
      const assignedIds = existingAssignments.map(assignment => assignment.learnerId);
      console.log(`Initializing with ${assignedIds.length} assigned learners:`, assignedIds);
      setSelectedLearners(assignedIds);
    } else {
      setSelectedLearners([]);
    }
  }, [existingAssignments]);

  // Get IDs of already assigned learners
  const assignedLearnerIds = existingAssignments?.map(a => a.learnerId) || [];
  
  // Filter users to only show learners (userType === 'learner')
  const allLearners = allUsers?.filter(user => user.userType === 'learner') || [];
  console.log(`Filtered ${allLearners.length} learners from ${allUsers?.length || 0} total users`);

  // Filter out already assigned learners to get available learners
  const availableLearners = allLearners.filter(learner => 
    !assignedLearnerIds.includes(learner.id)
  );
  console.log(`${availableLearners.length} learners available for assignment`);
  
  // Apply search query filter to available learners
  const filteredLearners = availableLearners.filter(learner => {
    if (!searchQuery) return true;
    
    const query = searchQuery.toLowerCase();
    const displayName = learner.displayName?.toLowerCase() || "";
    const email = learner.email?.toLowerCase() || "";
    const username = learner.username.toLowerCase();
    
    return displayName.includes(query) || email.includes(query) || username.includes(query);
  });

  // Add all available learners
  const addAllLearners = () => {
    if (availableLearners.length === 0) return;
    
    const availableIds = availableLearners.map(learner => learner.id);
    setSelectedLearners(prev => {
      const combined = [...prev, ...availableIds];
      return Array.from(new Set(combined)); // Remove duplicates
    });
  };
  
  // Clear all selected learners
  const clearAllLearners = () => {
    setSelectedLearners([]);
  };

  // Mutation to assign learners to coach
  const assignLearnersMutation = useMutation({
    mutationFn: async (learnerIds: number[]) => {
      console.log(`Processing ${learnerIds.length} learner assignments for coach ${coach.id}`);
      
      // Create assignments object array
      const assignments = learnerIds.map(learnerId => ({
        coachId: coach.id,
        learnerId,
        status: "active" as const
      }));

      // Find assignments to remove (ones that exist but aren't in the new selection)
      const toRemove = existingAssignments?.filter(
        assignment => !learnerIds.includes(assignment.learnerId)
      ) || [];
      console.log(`Adding ${assignments.length} assignments, removing ${toRemove.length}`);

      // Process new assignments
      for (const assignment of assignments) {
        const exists = existingAssignments?.some(
          a => a.coachId === assignment.coachId && a.learnerId === assignment.learnerId
        );
        
        if (!exists) {
          console.log(`Creating new assignment: coach ${assignment.coachId} - learner ${assignment.learnerId}`);
          const response = await apiRequest("/api/coach-learner-assignments", {
            method: "POST",
            body: JSON.stringify(assignment)
          });
          
          if (!response.ok) {
            const errorData = await response.json();
            console.error("API error:", errorData);
            throw new Error(`Failed to assign learner ${assignment.learnerId}`);
          }
        }
      }

      // Process removals
      for (const assignment of toRemove) {
        console.log(`Removing assignment ${assignment.id}: coach ${assignment.coachId} - learner ${assignment.learnerId}`);
        const response = await apiRequest(`/api/coach-learner-assignments/${assignment.id}`, {
          method: "DELETE"
        });
        
        if (!response.ok) {
          const errorData = await response.json();
          console.error("API error:", errorData);
          throw new Error(`Failed to remove assignment ${assignment.id}`);
        }
      }

      return "Success";
    },
    onSuccess: () => {
      // Invalidate queries to refresh data
      queryClient.invalidateQueries({ queryKey: ["/api/coach-learner-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/coach-learner-assignments/coach", coach.id] });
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

  const handleAssignLearners = async () => {
    try {
      await assignLearnersMutation.mutateAsync(selectedLearners);
    } catch (error) {
      console.error("Failed to assign learners:", error);
    }
  };

  const toggleLearner = (learnerId: number) => {
    setSelectedLearners(prev => {
      if (prev.includes(learnerId)) {
        return prev.filter(id => id !== learnerId);
      } else {
        return [...prev, learnerId];
      }
    });
  };

  // Helper function to find learner details by ID (from any source)
  const findLearnerById = (id: number): User | undefined => {
    return allUsers?.find(u => u.id === id);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Assign Learners to Coach</DialogTitle>
          <DialogDescription>
            Select the learners you want to assign to <span className="font-medium">{coach.name}</span>.
          </DialogDescription>
        </DialogHeader>

        {/* Search input */}
        <div className="relative mb-2">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Filter learners..."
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

        {/* Selected Learners Display */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm font-medium">Selected Learners:</div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={addAllLearners} 
                disabled={availableLearners.length === 0}
              >
                Add All Available
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={clearAllLearners}
                disabled={selectedLearners.length === 0}
              >
                Clear All
              </Button>
            </div>
          </div>
          
          {selectedLearners.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {selectedLearners.map(learnerId => {
                const learner = findLearnerById(learnerId);
                return learner ? (
                  <Badge key={learner.id} className="py-1 px-3 flex items-center gap-1">
                    {learner.displayName || learner.username}
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLearner(learner.id);
                      }}
                      className="text-xs ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ) : null;
              })}
            </div>
          ) : (
            <div className="text-sm text-muted-foreground italic">
              No learners selected yet
            </div>
          )}
        </div>

        {/* Learner Selection */}
        {(loadingUsers || loadingAssignments) ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="mb-4">
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium">Add a learner:</label>
              <div className="text-xs text-muted-foreground">
                {availableLearners.length} available • {filteredLearners.length} filtered
              </div>
            </div>
            
            <Select
              onValueChange={(value) => {
                const learnerId = parseInt(value);
                if (!selectedLearners.includes(learnerId)) {
                  setSelectedLearners([...selectedLearners, learnerId]);
                }
              }}
              value=""
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select a learner" />
              </SelectTrigger>
              <SelectContent>
                <ScrollArea className="h-[200px]">
                  {filteredLearners.length > 0 ? (
                    filteredLearners.map(learner => (
                      <SelectItem key={learner.id} value={learner.id.toString()}>
                        {learner.displayName || learner.username}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="text-center p-2 text-muted-foreground">
                      {searchQuery ? "No learners match your search" : "No learners available"}
                    </div>
                  )}
                </ScrollArea>
              </SelectContent>
            </Select>
          </div>
        )}

        <DialogFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button 
            disabled={assignLearnersMutation.isPending}
            onClick={handleAssignLearners}
          >
            {assignLearnersMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Assigning...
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