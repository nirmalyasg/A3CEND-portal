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

export default function AssignLearnersDialog({ open, onOpenChange, coach }: AssignLearnersDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLearners, setSelectedLearners] = useState<number[]>([]);
  const { toast } = useToast();

  // Get all users with userType=learner (immediately enabled when dialog opens)
  const { data: learners, isLoading: loadingLearners } = useQuery<User[]>({
    queryKey: ["/api/users", { userType: "learner" }],
    queryFn: async () => {
      console.log("Fetching users with userType=learner");
      const response = await apiRequest("/api/users?userType=learner");
      if (!response.ok) {
        throw new Error("Failed to fetch learners");
      }
      const data = await response.json();
      
      // Log the full API response
      console.log("FULL API RESPONSE:", data);
      
      if (data.success && data.data && data.data.length > 0) {
        console.log(`Found ${data.data.length} learners from API`);
        // Log each record with its data type
        data.data.slice(0, 3).forEach((learner, index) => {
          console.log(`Learner ${index + 1}:`, learner);
          console.log(`- id: ${learner.id} (${typeof learner.id})`);
          console.log(`- username: ${learner.username} (${typeof learner.username})`);
          console.log(`- userType: ${learner.userType} (${typeof learner.userType})`);
        });
        
        // Let's force the correct type for debugging
        const typedLearners = data.data.map(learner => ({
          ...learner,
          id: Number(learner.id) // Ensure ID is a number
        }));
        
        console.log("Typed learners:", typedLearners.slice(0, 3));
        return typedLearners;
      } else {
        console.log("No learners returned from API or API error!");
        console.log("API Response:", JSON.stringify(data, null, 2));
        return [];
      }
    },
    enabled: open // Only fetch when dialog is open
  });

  // Get existing assignments for this coach
  const { data: existingAssignments, isLoading: loadingAssignments } = useQuery<CoachLearnerAssignment[]>({
    queryKey: ["/api/coach-learner-assignments/coach", coach.id],
    queryFn: async () => {
      const response = await apiRequest(`/api/coach-learner-assignments/coach/${coach.id}`);
      if (!response.ok) {
        throw new Error("Failed to fetch existing assignments");
      }
      const data = await response.json();
      return data.data || [];
    },
    enabled: open && !!coach.id
  });

  // Initialize selected learners from existing assignments
  useEffect(() => {
    if (existingAssignments && existingAssignments.length > 0) {
      setSelectedLearners(existingAssignments.map(assignment => assignment.learnerId));
    } else {
      setSelectedLearners([]);
    }
  }, [existingAssignments]);

  // Get IDs of already assigned learners
  const assignedLearnerIds = existingAssignments?.map(a => a.learnerId) || [];
  console.log('Already assigned learner IDs:', assignedLearnerIds);
  
  // Debug learners response from API
  console.log('Raw learners data:', learners);

  // Filter out already assigned learners
  const availableLearners = learners ? learners.filter(learner => 
    !assignedLearnerIds.includes(learner.id)
  ) : [];
  
  console.log('Already assigned IDs:', assignedLearnerIds);
  console.log('Available learners (not yet assigned):', availableLearners.length);
  
  // Debug information for availableLearners
  console.log('Available learners data:', availableLearners.slice(0, 3).map(l => {
    console.log('Learner detail:', l);
    return {
      id: l.id, 
      username: l.username,
      displayName: l.displayName,
      userType: l.userType
    };
  }));
  
  // Then apply search query filter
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
    
    // Get IDs of all available learners that aren't already assigned
    const availableIds = availableLearners.map(learner => learner.id);
    
    // Set the selected learners to include all existing assigned learners plus all available learners
    setSelectedLearners(prev => {
      // Combine current selected with all available (remove duplicates)
      const combined = [...prev, ...availableIds];
      return Array.from(new Set(combined)); // Convert Set to Array
    });
  };
  
  // Clear all selected learners
  const clearAllLearners = () => {
    setSelectedLearners([]);
  };

  // Mutation to assign learners to coach
  const assignLearnersMutation = useMutation({
    mutationFn: async (learnerIds: number[]) => {
      const assignments = learnerIds.map(learnerId => ({
        coachId: coach.id,
        learnerId,
        status: "active" as const
      }));

      // Remove existing assignments that are no longer selected
      const toRemove = existingAssignments?.filter(
        assignment => !learnerIds.includes(assignment.learnerId)
      ) || [];

      // Add new assignments
      for (const assignment of assignments) {
        const exists = existingAssignments?.some(
          a => a.coachId === assignment.coachId && a.learnerId === assignment.learnerId
        );
        
        if (!exists) {
          const response = await apiRequest("/api/coach-learner-assignments", {
            method: "POST",
            body: JSON.stringify(assignment)
          });
          
          if (!response.ok) {
            throw new Error(`Failed to assign learner ${assignment.learnerId} to coach ${coach.id}`);
          }
        }
      }

      // Remove assignments that are no longer selected
      for (const assignment of toRemove) {
        const response = await apiRequest(`/api/coach-learner-assignments/${assignment.id}`, {
          method: "DELETE"
        });
        
        if (!response.ok) {
          throw new Error(`Failed to remove assignment ${assignment.id}`);
        }
      }

      return "Success";
    },
    onSuccess: () => {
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Assign Learners to Coach</DialogTitle>
          <DialogDescription>
            Select the learners you want to assign to <span className="font-medium">{coach.name}</span>.
          </DialogDescription>
        </DialogHeader>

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
                const learner = learners?.find(l => l.id === learnerId);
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

        {/* Learner Dropdown Selector */}
        {(loadingLearners || loadingAssignments) ? (
          <div className="flex items-center justify-center p-8">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="mb-4">
            <label className="text-sm font-medium mb-2 block">
              Add a learner:
            </label>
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
                {/* Debug information */}
                {/* Available learners: {filteredLearners.length} */}
                
                {/* Show all available learners regardless of any filters for debugging */}
                <div className="p-2 border-b border-border text-xs text-muted-foreground">
                  Debug: {availableLearners.length} available learners | {filteredLearners.length} filtered
                </div>
                
                {learners && learners.length > 0 && (
                  <div className="p-2 border-b border-border text-xs text-muted-foreground">
                    All users from API: {learners.length}
                  </div>
                )}
                
                {filteredLearners.length > 0 ? (
                  // No additional filtering here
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