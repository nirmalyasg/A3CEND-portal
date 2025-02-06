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

  const { data: employees } = useQuery<any[]>({
    queryKey: ["/api/employees"],
  });

  const { data: cohorts } = useQuery<any[]>({
    queryKey: ["/api/employee-cohorts"],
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

      const endpoint = assignType === "employee" 
        ? `/api/learning-paths/${pathId}/assign/employee/${selectedId}`
        : `/api/learning-paths/${pathId}/assign/cohort/${selectedId}`;

      // Use the method parameter correctly
      await apiRequest(endpoint, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          dueDate: dueDate ? new Date(dueDate).toISOString() : null,
        }),
      });

      toast({
        title: "Success",
        description: `Learning path assigned to ${assignType} successfully`,
      });

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      setOpen(false);
    } catch (error) {
      console.error("Assignment error:", error);
      toast({
        title: "Error",
        description: "Failed to assign learning path",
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
                  ? employees?.map((employee) => (
                      <SelectItem key={employee.employeeId} value={employee.employeeId}>
                        {employee.firstName} {employee.lastName}
                      </SelectItem>
                    ))
                  : cohorts?.map((cohort) => (
                      <SelectItem key={cohort.id} value={cohort.id.toString()}>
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