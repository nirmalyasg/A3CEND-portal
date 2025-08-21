import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Edit2, Trash2, Target, Clock, Palette } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface Phase {
  id: string;
  title: string;
  description: string;
  order: number;
  estimatedDuration: number; // in days
  color?: string;
  goals: string[];
}

interface PhasesManagerProps {
  phases: Phase[];
  onPhasesChange: (phases: Phase[]) => void;
  disabled?: boolean;
}

const phaseFormSchema = z.object({
  title: z.string().min(1, "Phase title is required"),
  description: z.string().min(1, "Description is required"),
  estimatedDuration: z.number().min(1, "Duration must be at least 1 day"),
  color: z.string().optional(),
  goals: z.array(z.string()).min(1, "At least one goal is required"),
});

type PhaseFormData = z.infer<typeof phaseFormSchema>;

const colorOptions = [
  { value: "#3B82F6", label: "Blue", color: "bg-blue-500" },
  { value: "#10B981", label: "Green", color: "bg-green-500" },
  { value: "#F59E0B", label: "Orange", color: "bg-orange-500" },
  { value: "#EF4444", label: "Red", color: "bg-red-500" },
  { value: "#8B5CF6", label: "Purple", color: "bg-purple-500" },
  { value: "#06B6D4", label: "Cyan", color: "bg-cyan-500" },
  { value: "#84CC16", label: "Lime", color: "bg-lime-500" },
  { value: "#F97316", label: "Orange", color: "bg-orange-500" },
];

export function PhasesManager({ phases, onPhasesChange, disabled = false }: PhasesManagerProps) {
  const [editingPhase, setEditingPhase] = useState<Phase | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const form = useForm<PhaseFormData>({
    resolver: zodResolver(phaseFormSchema),
    defaultValues: {
      title: "",
      description: "",
      estimatedDuration: 1,
      color: colorOptions[0].value,
      goals: [""],
    },
  });

  const handleCreatePhase = () => {
    setEditingPhase(null);
    form.reset({
      title: "",
      description: "",
      estimatedDuration: 1,
      color: colorOptions[0].value,
      goals: [""],
    });
    setIsDialogOpen(true);
  };

  const handleEditPhase = (phase: Phase) => {
    setEditingPhase(phase);
    form.reset({
      title: phase.title,
      description: phase.description,
      estimatedDuration: phase.estimatedDuration,
      color: phase.color || colorOptions[0].value,
      goals: phase.goals.length > 0 ? phase.goals : [""],
    });
    setIsDialogOpen(true);
  };

  const handleDeletePhase = (phaseId: string) => {
    const updatedPhases = phases.filter(p => p.id !== phaseId);
    onPhasesChange(updatedPhases);
  };

  const onSubmit = (data: PhaseFormData) => {
    const filteredGoals = data.goals.filter(goal => goal.trim() !== "");
    
    if (editingPhase) {
      // Update existing phase
      const updatedPhases = phases.map(p => 
        p.id === editingPhase.id 
          ? { ...editingPhase, ...data, goals: filteredGoals }
          : p
      );
      onPhasesChange(updatedPhases);
    } else {
      // Create new phase
      const newPhase: Phase = {
        id: `phase-${Date.now()}`,
        ...data,
        goals: filteredGoals,
        order: phases.length + 1,
      };
      onPhasesChange([...phases, newPhase]);
    }
    
    setIsDialogOpen(false);
    setEditingPhase(null);
  };

  const addGoal = () => {
    const currentGoals = form.getValues("goals");
    form.setValue("goals", [...currentGoals, ""]);
  };

  const removeGoal = (index: number) => {
    const currentGoals = form.getValues("goals");
    if (currentGoals.length > 1) {
      form.setValue("goals", currentGoals.filter((_, i) => i !== index));
    }
  };

  const updateGoal = (index: number, value: string) => {
    const currentGoals = form.getValues("goals");
    const newGoals = [...currentGoals];
    newGoals[index] = value;
    form.setValue("goals", newGoals);
  };

  const totalDuration = phases.reduce((sum, phase) => sum + phase.estimatedDuration, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Learning Plan Phases</h3>
          <p className="text-sm text-muted-foreground">
            Structure your learning path into organized phases with clear goals
            {totalDuration > 0 && ` • Total: ${totalDuration} days`}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreatePhase} disabled={disabled}>
              <Plus className="w-4 h-4 mr-2" />
              Add Phase
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingPhase ? "Edit Phase" : "Create New Phase"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phase Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter phase title" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Describe what learners will accomplish in this phase" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="estimatedDuration"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duration (Days)</FormLabel>
                        <FormControl>
                          <Input 
                            type="number" 
                            placeholder="7"
                            {...field}
                            onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="color"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Color</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select a color" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {colorOptions.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                <div className="flex items-center space-x-2">
                                  <div className={`w-4 h-4 rounded ${option.color}`} />
                                  <span>{option.label}</span>
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div className="space-y-3">
                  <FormLabel>Phase Goals</FormLabel>
                  {form.watch("goals").map((goal, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Input
                        placeholder={`Goal ${index + 1}`}
                        value={goal}
                        onChange={(e) => updateGoal(index, e.target.value)}
                        className="flex-1"
                      />
                      {form.watch("goals").length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeGoal(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addGoal}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Goal
                  </Button>
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsDialogOpen(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingPhase ? "Update Phase" : "Create Phase"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {phases.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Target className="w-6 h-6 text-muted-foreground" />
              </div>
              <div>
                <h4 className="font-medium">No phases created yet</h4>
                <p className="text-sm text-muted-foreground">
                  Create structured phases to organize your learning path
                </p>
              </div>
              <Button onClick={handleCreatePhase} disabled={disabled}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Phase
              </Button>
            </div>
          </Card>
        ) : (
          phases
            .sort((a, b) => a.order - b.order)
            .map((phase, index) => (
              <Card key={phase.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded-full" 
                          style={{ backgroundColor: phase.color || colorOptions[0].value }}
                        />
                        <CardTitle className="text-lg">
                          Phase {index + 1}: {phase.title}
                        </CardTitle>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {phase.description}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline" className="flex items-center space-x-1">
                        <Clock className="w-3 h-3" />
                        <span>{phase.estimatedDuration} days</span>
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditPhase(phase)}
                        disabled={disabled}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeletePhase(phase.id)}
                        disabled={disabled}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                {phase.goals.length > 0 && (
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm font-medium flex items-center space-x-2">
                        <Target className="w-4 h-4" />
                        <span>Phase Goals</span>
                      </p>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {phase.goals.map((goal, goalIndex) => (
                          <li key={goalIndex} className="flex items-start space-x-2">
                            <span className="text-xs mt-1">•</span>
                            <span>{goal}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </CardContent>
                )}
              </Card>
            ))
        )}
      </div>
    </div>
  );
}