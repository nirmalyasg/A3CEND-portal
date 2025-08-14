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
import { Check, ChevronsUpDown, X } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AssignType = "employee" | "cohort" | "multiEmployee";

export function AssignLearningPathDialog({ pathId }: { pathId: number }) {
  const [open, setOpen] = useState(false);
  const [assignType, setAssignType] = useState<AssignType>("employee");
  const [selectedId, setSelectedId] = useState("");
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState("");
  const [multiSelectOpen, setMultiSelectOpen] = useState(false);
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
      if (assignType === "multiEmployee") {
        if (selectedEmployeeIds.length === 0) {
          toast({
            title: "Error",
            description: "Please select at least one employee",
            variant: "destructive",
          });
          return;
        }
      } else if (!selectedId) {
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
      
      if (assignType === "multiEmployee") {
        // Convert string IDs to numbers
        const numericEmployeeIds = selectedEmployeeIds.map(id => parseInt(id));
        
        // Log the request details for debugging
        console.log(`Sending multiple employees assignment request with:`, {
          pathId: numericPathId,
          employeeIds: numericEmployeeIds,
          dueDate
        });
        
        const response = await apiRequest("/api/learning-paths/assign-multiple", {
          method: 'POST',
          body: JSON.stringify({
            pathId: numericPathId,
            employeeIds: numericEmployeeIds,
            dueDate: dueDate ? new Date(dueDate).toISOString() : undefined
          })
        });
        
        toast({
          title: "Success",
          description: `Learning path assigned to ${numericEmployeeIds.length} employees successfully`,
        });
      } else {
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
        
        toast({
          title: "Success",
          description: `Learning path assigned successfully`,
        });
      }

      // Invalidate relevant queries
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}`] });
      setOpen(false);
      
      // Reset state
      setSelectedId("");
      setSelectedEmployeeIds([]);
      setDueDate("");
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

  const toggleEmployee = (employeeId: string) => {
    setSelectedEmployeeIds(current => 
      current.includes(employeeId)
        ? current.filter(id => id !== employeeId)
        : [...current, employeeId]
    );
  };

  const removeEmployee = (employeeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedEmployeeIds(current => current.filter(id => id !== employeeId));
  };

  // Get employee names for selected IDs
  const selectedEmployeeNames = selectedEmployeeIds.map(id => {
    const employee = employees.find(e => e.id.toString() === id);
    return employee ? employee.name : '';
  }).filter(Boolean);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">Assign Learning Path</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Assign Learning Path</DialogTitle>
          <DialogDescription>
            Assign this learning path to employees or a cohort
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <RadioGroup
            value={assignType}
            onValueChange={(value) => {
              setAssignType(value as AssignType);
              setSelectedId("");
              setSelectedEmployeeIds([]);
            }}
            className="grid grid-cols-3 gap-2"
          >
            <div>
              <RadioGroupItem value="employee" id="employee" className="peer sr-only" />
              <Label
                htmlFor="employee"
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-transparent p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary text-sm"
              >
                <span>Single Employee</span>
              </Label>
            </div>
            <div>
              <RadioGroupItem value="multiEmployee" id="multiEmployee" className="peer sr-only" />
              <Label
                htmlFor="multiEmployee"
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-transparent p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary text-sm"
              >
                <span>Multiple Employees</span>
              </Label>
            </div>
            <div>
              <RadioGroupItem value="cohort" id="cohort" className="peer sr-only" />
              <Label
                htmlFor="cohort"
                className="flex flex-col items-center justify-between rounded-md border-2 border-muted bg-transparent p-3 hover:bg-accent hover:text-accent-foreground peer-data-[state=checked]:border-primary [&:has([data-state=checked])]:border-primary text-sm"
              >
                <span>Cohort</span>
              </Label>
            </div>
          </RadioGroup>

          {assignType === "multiEmployee" ? (
            <div className="space-y-2">
              <Label>Select Employees</Label>
              <Popover open={multiSelectOpen} onOpenChange={setMultiSelectOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={multiSelectOpen}
                    className="w-full justify-between h-auto min-h-10"
                  >
                    {selectedEmployeeIds.length > 0 ? (
                      <div className="flex flex-wrap gap-1 max-w-full">
                        {selectedEmployeeIds.map(id => {
                          const employee = employees.find(e => e.id.toString() === id);
                          return (
                            <Badge key={id} variant="secondary" className="mr-1 mb-1">
                              {employee?.name || id}
                              <button
                                className="ml-1 rounded-full outline-none ring-offset-background focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                onMouseDown={e => e.preventDefault()}
                                onClick={e => removeEmployee(id, e)}
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          );
                        })}
                      </div>
                    ) : (
                      "Select employees..."
                    )}
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[250px] p-0">
                  <Command>
                    <CommandInput placeholder="Search employees..." />
                    <CommandList>
                      <CommandEmpty>No employees found.</CommandEmpty>
                      <CommandGroup>
                        <ScrollArea className="h-[200px]">
                          {employees.map((employee) => (
                            <CommandItem
                              key={employee.id}
                              onSelect={() => toggleEmployee(employee.id.toString())}
                              className="flex items-center gap-2"
                            >
                              <Checkbox
                                checked={selectedEmployeeIds.includes(employee.id.toString())}
                                className="mr-2"
                                onCheckedChange={() => toggleEmployee(employee.id.toString())}
                              />
                              <span>{employee.name}</span>
                              {selectedEmployeeIds.includes(employee.id.toString()) && (
                                <Check className="ml-auto h-4 w-4" />
                              )}
                            </CommandItem>
                          ))}
                        </ScrollArea>
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
              
              {selectedEmployeeIds.length > 0 && (
                <div className="text-sm text-muted-foreground mt-2">
                  Selected {selectedEmployeeIds.length} employee{selectedEmployeeIds.length > 1 ? 's' : ''}
                </div>
              )}
            </div>
          ) : (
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
          )}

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