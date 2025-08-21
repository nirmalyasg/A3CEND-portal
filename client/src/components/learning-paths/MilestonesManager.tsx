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
import { Plus, Edit2, Trash2, Award, Calendar, Gift, Target } from "lucide-react";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parseISO } from "date-fns";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { MultiSelect } from "@/components/ui/multi-select";

interface Milestone {
  id: string;
  title: string;
  description: string;
  targetDate?: string; // ISO date string
  componentIds: number[]; // Components that trigger this milestone
  celebrationMessage?: string;
  rewards?: string[];
}

interface Component {
  type: "course" | "webinar" | "assessment" | "coaching_cohort";
  componentId: number;
  componentTitle: string;
}

interface MilestonesManagerProps {
  milestones: Milestone[];
  onMilestonesChange: (milestones: Milestone[]) => void;
  components: Component[];
  disabled?: boolean;
}

const milestoneFormSchema = z.object({
  title: z.string().min(1, "Milestone title is required"),
  description: z.string().min(1, "Description is required"),
  targetDate: z.string().optional(),
  componentIds: z.array(z.number()).min(1, "At least one component must be selected"),
  celebrationMessage: z.string().optional(),
  rewards: z.array(z.string()).optional().default([]),
});

type MilestoneFormData = z.infer<typeof milestoneFormSchema>;

export function MilestonesManager({ 
  milestones, 
  onMilestonesChange, 
  components, 
  disabled = false 
}: MilestonesManagerProps) {
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);

  const form = useForm<MilestoneFormData>({
    resolver: zodResolver(milestoneFormSchema),
    defaultValues: {
      title: "",
      description: "",
      targetDate: "",
      componentIds: [],
      celebrationMessage: "",
      rewards: [""],
    },
  });

  const handleCreateMilestone = () => {
    setEditingMilestone(null);
    setSelectedDate(undefined);
    form.reset({
      title: "",
      description: "",
      targetDate: "",
      componentIds: [],
      celebrationMessage: "",
      rewards: [""],
    });
    setIsDialogOpen(true);
  };

  const handleEditMilestone = (milestone: Milestone) => {
    setEditingMilestone(milestone);
    const date = milestone.targetDate ? parseISO(milestone.targetDate) : undefined;
    setSelectedDate(date);
    form.reset({
      title: milestone.title,
      description: milestone.description,
      targetDate: milestone.targetDate || "",
      componentIds: milestone.componentIds,
      celebrationMessage: milestone.celebrationMessage || "",
      rewards: milestone.rewards && milestone.rewards.length > 0 ? milestone.rewards : [""],
    });
    setIsDialogOpen(true);
  };

  const handleDeleteMilestone = (milestoneId: string) => {
    const updatedMilestones = milestones.filter(m => m.id !== milestoneId);
    onMilestonesChange(updatedMilestones);
  };

  const handleDateSelect = (date: Date | undefined) => {
    setSelectedDate(date);
    form.setValue("targetDate", date ? date.toISOString() : "");
  };

  const onSubmit = (data: MilestoneFormData) => {
    const filteredRewards = data.rewards?.filter(reward => reward.trim() !== "") || [];
    
    if (editingMilestone) {
      // Update existing milestone
      const updatedMilestones = milestones.map(m => 
        m.id === editingMilestone.id 
          ? { ...editingMilestone, ...data, rewards: filteredRewards }
          : m
      );
      onMilestonesChange(updatedMilestones);
    } else {
      // Create new milestone
      const newMilestone: Milestone = {
        id: `milestone-${Date.now()}`,
        ...data,
        rewards: filteredRewards,
      };
      onMilestonesChange([...milestones, newMilestone]);
    }
    
    setIsDialogOpen(false);
    setEditingMilestone(null);
  };

  const addReward = () => {
    const currentRewards = form.getValues("rewards") || [];
    form.setValue("rewards", [...currentRewards, ""]);
  };

  const removeReward = (index: number) => {
    const currentRewards = form.getValues("rewards") || [];
    if (currentRewards.length > 1) {
      form.setValue("rewards", currentRewards.filter((_, i) => i !== index));
    }
  };

  const updateReward = (index: number, value: string) => {
    const currentRewards = form.getValues("rewards") || [];
    const newRewards = [...currentRewards];
    newRewards[index] = value;
    form.setValue("rewards", newRewards);
  };

  // Get component options for the multi-select
  const componentOptions = components.map(comp => ({
    value: comp.componentId.toString(),
    label: `${comp.componentTitle} (${comp.type})`,
  }));

  const getComponentsForMilestone = (componentIds: number[]) => {
    return components.filter(comp => componentIds.includes(comp.componentId));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Learning Milestones</h3>
          <p className="text-sm text-muted-foreground">
            Create celebration points and achievement markers throughout the learning journey
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={handleCreateMilestone} disabled={disabled}>
              <Plus className="w-4 h-4 mr-2" />
              Add Milestone
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingMilestone ? "Edit Milestone" : "Create New Milestone"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Milestone Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter milestone title" {...field} />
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
                          placeholder="Describe this achievement and what it represents" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="componentIds"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Trigger Components</FormLabel>
                      <FormControl>
                        <MultiSelect
                          options={componentOptions}
                          value={field.value.map(id => id.toString())}
                          onValueChange={(values) => {
                            field.onChange(values.map(v => parseInt(v)));
                          }}
                          placeholder="Select components that trigger this milestone"
                          maxCount={3}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="targetDate"
                  render={({ field }) => (
                    <FormItem className="flex flex-col">
                      <FormLabel>Target Date (Optional)</FormLabel>
                      <Popover>
                        <PopoverTrigger asChild>
                          <FormControl>
                            <Button
                              variant="outline"
                              className={cn(
                                "w-full pl-3 text-left font-normal",
                                !selectedDate && "text-muted-foreground"
                              )}
                            >
                              {selectedDate ? (
                                format(selectedDate, "PPP")
                              ) : (
                                <span>Pick a target date</span>
                              )}
                              <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                            </Button>
                          </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={selectedDate}
                            onSelect={handleDateSelect}
                            disabled={(date) => date < new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="celebrationMessage"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Celebration Message (Optional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Message to show when this milestone is achieved" 
                          {...field} 
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-3">
                  <FormLabel>Rewards (Optional)</FormLabel>
                  {(form.watch("rewards") || [""]).map((reward, index) => (
                    <div key={index} className="flex items-center space-x-2">
                      <Input
                        placeholder={`Reward ${index + 1}`}
                        value={reward}
                        onChange={(e) => updateReward(index, e.target.value)}
                        className="flex-1"
                      />
                      {(form.watch("rewards")?.length || 0) > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeReward(index)}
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
                    onClick={addReward}
                    className="w-full"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Reward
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
                    {editingMilestone ? "Update Milestone" : "Create Milestone"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-4">
        {milestones.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto">
                <Award className="w-6 h-6 text-muted-foreground" />
              </div>
              <div>
                <h4 className="font-medium">No milestones created yet</h4>
                <p className="text-sm text-muted-foreground">
                  Create achievement milestones to celebrate learner progress
                </p>
              </div>
              <Button onClick={handleCreateMilestone} disabled={disabled}>
                <Plus className="w-4 h-4 mr-2" />
                Create First Milestone
              </Button>
            </div>
          </Card>
        ) : (
          milestones.map((milestone) => {
            const milestoneComponents = getComponentsForMilestone(milestone.componentIds);
            const hasTargetDate = milestone.targetDate;
            const hasRewards = milestone.rewards && milestone.rewards.length > 0;

            return (
              <Card key={milestone.id} className="relative">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-3">
                        <Award className="w-5 h-5 text-amber-600" />
                        <CardTitle className="text-lg">{milestone.title}</CardTitle>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {milestone.description}
                      </p>
                      
                      {hasTargetDate && (
                        <div className="flex items-center space-x-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          <span className="text-sm text-muted-foreground">
                            Target: {format(parseISO(milestone.targetDate!), "MMM dd, yyyy")}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditMilestone(milestone)}
                        disabled={disabled}
                      >
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteMilestone(milestone.id)}
                        disabled={disabled}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Trigger Components */}
                  <div className="space-y-2">
                    <div className="flex items-center space-x-2">
                      <Target className="w-4 h-4" />
                      <span className="text-sm font-medium">Triggered by:</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {milestoneComponents.map((component) => (
                        <Badge key={component.componentId} variant="outline">
                          {component.componentTitle}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Celebration Message */}
                  {milestone.celebrationMessage && (
                    <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
                      <p className="text-sm text-green-800">
                        <strong>Celebration:</strong> {milestone.celebrationMessage}
                      </p>
                    </div>
                  )}

                  {/* Rewards */}
                  {hasRewards && (
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <Gift className="w-4 h-4" />
                        <span className="text-sm font-medium">Rewards:</span>
                      </div>
                      <ul className="space-y-1 text-sm text-muted-foreground">
                        {milestone.rewards!.map((reward, index) => (
                          <li key={index} className="flex items-start space-x-2">
                            <span className="text-xs mt-1">🎁</span>
                            <span>{reward}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}