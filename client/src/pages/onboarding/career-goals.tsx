import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ChevronLeft, ChevronRight, Target, Plus, X } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const goalsFormSchema = z.object({
  shortTermGoals: z.array(z.string()).min(1, "Please add at least one short-term goal"),
  longTermGoals: z.array(z.string()).min(1, "Please add at least one long-term goal"),
  desiredSkills: z.array(z.string()).min(1, "Please select at least one skill to develop"),
  careerDirection: z.string().min(10, "Please describe your career direction"),
  timelineForGoals: z.enum(["3_months", "6_months", "1_year", "2_years", "flexible"]),
  motivations: z.array(z.string()).min(1, "Please select what motivates you"),
});

type GoalsFormData = z.infer<typeof goalsFormSchema>;

interface CareerGoalsProps {
  onNext: (data: any) => void;
  onBack: () => void;
  profileData: any;
}

export default function CareerGoals({ onNext, onBack, profileData }: CareerGoalsProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newShortTermGoal, setNewShortTermGoal] = useState("");
  const [newLongTermGoal, setNewLongTermGoal] = useState("");

  const form = useForm<GoalsFormData>({
    resolver: zodResolver(goalsFormSchema),
    defaultValues: {
      shortTermGoals: [],
      longTermGoals: [],
      desiredSkills: [],
      careerDirection: "",
      timelineForGoals: "1_year",
      motivations: [],
    },
  });

  const skillOptions = [
    "Leadership", "Communication", "Project Management", "Data Analysis", 
    "Digital Marketing", "Software Development", "Financial Planning",
    "Strategic Thinking", "Team Building", "Problem Solving",
    "Presentation Skills", "Negotiation", "Customer Service",
    "Innovation", "Change Management", "Risk Management",
    "Quality Assurance", "Sales", "Operations Management", "Design"
  ];

  const motivationOptions = [
    { id: "career_advancement", label: "Career Advancement", icon: "🚀" },
    { id: "skill_development", label: "Skill Development", icon: "🎯" },
    { id: "salary_increase", label: "Salary Increase", icon: "💰" },
    { id: "job_satisfaction", label: "Job Satisfaction", icon: "😊" },
    { id: "leadership_role", label: "Leadership Role", icon: "👑" },
    { id: "industry_switch", label: "Industry Switch", icon: "🔄" },
    { id: "entrepreneurship", label: "Entrepreneurship", icon: "💡" },
    { id: "work_life_balance", label: "Work-Life Balance", icon: "⚖️" },
  ];

  const addShortTermGoal = () => {
    if (newShortTermGoal.trim()) {
      const currentGoals = form.getValues("shortTermGoals");
      form.setValue("shortTermGoals", [...currentGoals, newShortTermGoal.trim()]);
      setNewShortTermGoal("");
    }
  };

  const addLongTermGoal = () => {
    if (newLongTermGoal.trim()) {
      const currentGoals = form.getValues("longTermGoals");
      form.setValue("longTermGoals", [...currentGoals, newLongTermGoal.trim()]);
      setNewLongTermGoal("");
    }
  };

  const removeShortTermGoal = (index: number) => {
    const currentGoals = form.getValues("shortTermGoals");
    form.setValue("shortTermGoals", currentGoals.filter((_, i) => i !== index));
  };

  const removeLongTermGoal = (index: number) => {
    const currentGoals = form.getValues("longTermGoals");
    form.setValue("longTermGoals", currentGoals.filter((_, i) => i !== index));
  };

  const handleNext = async (data: GoalsFormData) => {
    if (!user?.id) {
      toast({
        title: "Authentication Error",
        description: "Please log in to continue",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Update learner profile with career goals
      await apiRequest("/api/enhanced-learner/learner-profile", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          ...profileData,
          careerGoals: [...data.shortTermGoals, ...data.longTermGoals],
          motivations: data.motivations,
          skillGaps: data.desiredSkills,
          careerGoalsData: {
            shortTermGoals: data.shortTermGoals,
            longTermGoals: data.longTermGoals,
            desiredSkills: data.desiredSkills,
            timelineForGoals: data.timelineForGoals,
            careerDirection: data.careerDirection,
          },
        }),
      });

      // Complete onboarding step
      await apiRequest(`/api/enhanced-learner/onboarding/${user.id}/step`, {
        method: "PUT",
        body: JSON.stringify({
          stepNumber: 3,
          stepData: data,
        }),
      });

      toast({
        title: "Goals Saved",
        description: "Perfect! Your career goals will help us create the ideal learning path for you.",
      });

      onNext({ ...profileData, careerGoals: data });
    } catch (error) {
      console.error("Error saving career goals:", error);
      toast({
        title: "Error",
        description: "Failed to save your career goals. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <Target className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">Step 3 of 5</span>
            </div>
            <Badge variant="secondary">Career Goals</Badge>
          </div>
          <Progress value={60} className="h-2" />
        </div>

        {/* Main Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Target className="w-5 h-5" />
              <span>What are your career aspirations?</span>
            </CardTitle>
            <CardDescription>
              Understanding your goals helps us recommend learning paths that align with your career vision and timeline.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleNext)} className="space-y-8">
                {/* Short-term Goals */}
                <FormField
                  control={form.control}
                  name="shortTermGoals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Short-term Goals (6-12 months)</FormLabel>
                      <div className="space-y-3">
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Add a short-term goal..."
                            value={newShortTermGoal}
                            onChange={(e) => setNewShortTermGoal(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addShortTermGoal())}
                          />
                          <Button type="button" onClick={addShortTermGoal} size="sm">
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {field.value.map((goal, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                              <span className="text-sm">{goal}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeShortTermGoal(index)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Long-term Goals */}
                <FormField
                  control={form.control}
                  name="longTermGoals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Long-term Goals (2-5 years)</FormLabel>
                      <div className="space-y-3">
                        <div className="flex space-x-2">
                          <Input
                            placeholder="Add a long-term goal..."
                            value={newLongTermGoal}
                            onChange={(e) => setNewLongTermGoal(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addLongTermGoal())}
                          />
                          <Button type="button" onClick={addLongTermGoal} size="sm">
                            <Plus className="w-4 h-4" />
                          </Button>
                        </div>
                        <div className="space-y-2">
                          {field.value.map((goal, index) => (
                            <div key={index} className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                              <span className="text-sm">{goal}</span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeLongTermGoal(index)}
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Desired Skills */}
                <FormField
                  control={form.control}
                  name="desiredSkills"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">What skills would you like to develop?</FormLabel>
                      <div className="grid grid-cols-2 gap-3">
                        {skillOptions.map((skill) => (
                          <FormField
                            key={skill}
                            control={form.control}
                            name="desiredSkills"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={skill}
                                  className="flex flex-row items-center space-x-3 space-y-0"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(skill)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, skill])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== skill)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal text-sm">
                                    {skill}
                                  </FormLabel>
                                </FormItem>
                              );
                            }}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Career Direction */}
                <FormField
                  control={form.control}
                  name="careerDirection"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">Describe your ideal career direction</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Where do you see yourself in the next few years? What kind of role or industry interests you?"
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Timeline */}
                <FormField
                  control={form.control}
                  name="timelineForGoals"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">What's your timeline for achieving your primary goals?</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="3_months">3 months</SelectItem>
                          <SelectItem value="6_months">6 months</SelectItem>
                          <SelectItem value="1_year">1 year</SelectItem>
                          <SelectItem value="2_years">2 years</SelectItem>
                          <SelectItem value="flexible">Flexible timeline</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Motivations */}
                <FormField
                  control={form.control}
                  name="motivations"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">What motivates you in your career?</FormLabel>
                      <div className="grid grid-cols-2 gap-4">
                        {motivationOptions.map((motivation) => (
                          <FormField
                            key={motivation.id}
                            control={form.control}
                            name="motivations"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={motivation.id}
                                  className="flex flex-row items-start space-x-3 space-y-0 p-3 border rounded-lg"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(motivation.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, motivation.id])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== motivation.id)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <div className="grid gap-1.5 leading-none">
                                    <FormLabel className="font-medium flex items-center space-x-2">
                                      <span>{motivation.icon}</span>
                                      <span>{motivation.label}</span>
                                    </FormLabel>
                                  </div>
                                </FormItem>
                              );
                            }}
                          />
                        ))}
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Navigation */}
                <div className="flex justify-between pt-6">
                  <Button variant="outline" onClick={onBack}>
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="min-w-32">
                    {isSubmitting ? "Saving..." : "Continue"}
                    <ChevronRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}