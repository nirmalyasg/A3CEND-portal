import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

type AssignType = "employee" | "cohort";

export function AssignLearningPathDialog({ pathId }: { pathId: number }) {
  const [open, setOpen] = useState(false);
  const [assignType, setAssignType] = useState<AssignType>("employee");
  const [selectedId, setSelectedId] = useState("");
  const [dueDate, setDueDate] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch employees and cohorts
  const { data: employees = [] } = useQuery({
    queryKey: ["/api/employees"],
    select: (data) => data.map((employee: any) => ({
      id: employee.id,
      name: `${employee.firstName} ${employee.lastName}`,
      email: employee.email
    }))
  });

  const { data: cohorts = [] } = useQuery({
    queryKey: ["/api/employee-cohorts"],
    select: (data) => data.map((cohort: any) => ({
      id: cohort.id,
      name: cohort.name,
      description: cohort.description
    }))
  });

  const handleAssign = async () => {
    try {
      if (!selectedId) {
        toast({
          title: "Error",
          description: "Please select an employee or cohort",
          variant: "destructive",
        });
        return;
      }

      // Ensure we have a valid ID before attempting to assign
      if (!pathId || isNaN(Number(pathId))) {
        console.error(`Invalid learning path ID: ${pathId}, type: ${typeof pathId}`);
        toast({
          title: "Error",
          description: `Invalid learning path ID: ${pathId}`,
          variant: "destructive",
        });
        return;
      }
      
      const numericPathId = Number(pathId);
      const numericAssigneeId = parseInt(selectedId);
      
      // Log the request details for debugging
      console.log(`Sending assignment request with:`, {
        pathId: numericPathId,
        pathIdType: typeof numericPathId, 
        assignType,
        assigneeId: numericAssigneeId, 
        assigneeIdType: typeof numericAssigneeId,
        dueDate
      });
      
      const response = await apiRequest("/api/learning-paths/assign", {
        method: 'POST',
        body: JSON.stringify({
          pathId: numericPathId,
          assignType,
          assigneeId: numericAssigneeId,
          dueDate: dueDate ? new Date(dueDate).toISOString() : undefined
        })
      });

      if (!response.ok) {
        // Try to get more detailed error information
        const errorData = await response.json().catch(() => null);
        console.error("API error response:", errorData);
        throw new Error(errorData?.error || 'Failed to assign learning path');
      }

      toast({
        title: "Success",
        description: `Learning path assigned successfully`,
      });

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}`] });
      setOpen(false);
    } catch (error) {
      console.error("Assignment error:", error);
      toast({
        title: "Error",
        description: error instanceof Error 
          ? `Failed to assign learning path: ${error.message}` 
          : "Failed to assign learning path",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Assign Learning Path</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Assign Learning Path</DialogTitle>
          <DialogDescription>
            Assign this learning path to an employee or cohort
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <RadioGroup
            value={assignType}
            onValueChange={(value) => {
              setAssignType(value as AssignType);
              setSelectedId("");
            }}
            className="grid grid-cols-2 gap-4"
          >
            <div>
              <RadioGroupItem value="employee" id="employee" className="peer sr-only" />
              <Label
                htmlFor="employee"
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-transparent p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
              >
                <span>Employee</span>
              </Label>
            </div>
            <div>
              <RadioGroupItem value="cohort" id="cohort" className="peer sr-only" />
              <Label
                htmlFor="cohort"
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-transparent p-4 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary"
              >
                <span>Cohort</span>
              </Label>
            </div>
          </RadioGroup>

          <div className="space-y-2">
            <Label>
              Select {assignType === "employee" ? "Employee" : "Cohort"}
            </Label>
            <Select
              value={selectedId}
              onValueChange={setSelectedId}
            >
              <SelectTrigger>
                <SelectValue placeholder={`Select ${assignType}`} />
              </SelectTrigger>
              <SelectContent>
                {assignType === "employee"
                  ? employees.map((employee) => (
                      <SelectItem 
                        key={employee.id} 
                        value={employee.id.toString()}
                      >
                        {employee.name}
                      </SelectItem>
                    ))
                  : cohorts.map((cohort) => (
                      <SelectItem 
                        key={cohort.id} 
                        value={cohort.id.toString()}
                      >
                        {cohort.name}
                      </SelectItem>
                    ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Due Date (Optional)</Label>
            <Input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              min={new Date().toISOString().split('T')[0]}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={handleAssign}>Assign</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}