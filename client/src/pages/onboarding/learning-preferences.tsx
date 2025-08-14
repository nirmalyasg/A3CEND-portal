import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, Brain, Clock, BookOpen, Users } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const preferencesFormSchema = z.object({
  learningStyle: z.enum(["visual", "auditory", "kinesthetic", "reading_writing", "mixed"]),
  preferredContentTypes: z.array(z.string()).min(1, "Please select at least one content type"),
  availableHoursPerWeek: z.number().min(1).max(40),
  preferredLearningTimes: z.array(z.string()),
  mentorshipInterest: z.enum(["very_interested", "somewhat_interested", "not_interested"]),
  groupLearningPreference: z.enum(["prefer_group", "prefer_individual", "no_preference"]),
  learningPace: z.enum(["self_paced", "structured", "mixed"]),
});

type PreferencesFormData = z.infer<typeof preferencesFormSchema>;

interface LearningPreferencesProps {
  onNext: (data: any) => void;
  onBack: () => void;
  profileData: any;
}

export default function LearningPreferences({ onNext, onBack, profileData }: LearningPreferencesProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<PreferencesFormData>({
    resolver: zodResolver(preferencesFormSchema),
    defaultValues: {
      learningStyle: "mixed",
      preferredContentTypes: [],
      availableHoursPerWeek: 5,
      preferredLearningTimes: [],
      mentorshipInterest: "somewhat_interested",
      groupLearningPreference: "no_preference",
      learningPace: "mixed",
    },
  });

  const handleNext = async (data: PreferencesFormData) => {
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
      // Update learner profile with preferences
      await apiRequest("/api/enhanced-learner/learner-profile", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          ...profileData,
          learningStyle: data.learningStyle,
          learningPreferences: {
            preferredContentTypes: data.preferredContentTypes,
            availableHoursPerWeek: data.availableHoursPerWeek,
            preferredLearningTimes: data.preferredLearningTimes,
            mentorshipInterest: data.mentorshipInterest,
            groupLearningPreference: data.groupLearningPreference,
            learningPace: data.learningPace,
          },
        }),
      });

      // Complete onboarding step
      await apiRequest(`/api/enhanced-learner/onboarding/${user.id}/step`, {
        method: "PUT",
        body: JSON.stringify({
          stepNumber: 2,
          stepData: data,
        }),
      });

      toast({
        title: "Preferences Saved",
        description: "Great! We'll customize your experience based on your learning preferences.",
      });

      onNext({ ...profileData, learningPreferences: data });
    } catch (error) {
      console.error("Error saving preferences:", error);
      toast({
        title: "Error",
        description: "Failed to save your preferences. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const contentTypes = [
    { id: "videos", label: "Video Courses", icon: "🎥" },
    { id: "articles", label: "Articles & Reading", icon: "📄" },
    { id: "interactive", label: "Interactive Exercises", icon: "🎮" },
    { id: "assessments", label: "Quizzes & Assessments", icon: "📝" },
    { id: "webinars", label: "Live Webinars", icon: "🎯" },
    { id: "coaching", label: "1-on-1 Coaching", icon: "👥" },
    { id: "practice", label: "Hands-on Practice", icon: "🛠️" },
  ];

  const learningTimes = [
    { id: "early_morning", label: "Early Morning (6-9 AM)" },
    { id: "morning", label: "Morning (9-12 PM)" },
    { id: "afternoon", label: "Afternoon (12-5 PM)" },
    { id: "evening", label: "Evening (5-8 PM)" },
    { id: "night", label: "Night (8-11 PM)" },
    { id: "weekend", label: "Weekends" },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-2xl mx-auto">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <Brain className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">Step 2 of 5</span>
            </div>
            <Badge variant="secondary">Learning Preferences</Badge>
          </div>
          <Progress value={40} className="h-2" />
        </div>

        {/* Main Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Brain className="w-5 h-5" />
              <span>How do you prefer to learn?</span>
            </CardTitle>
            <CardDescription>
              Understanding your learning style helps us recommend the most effective content and structure for your journey.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleNext)} className="space-y-8">
                {/* Learning Style */}
                <FormField
                  control={form.control}
                  name="learningStyle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">What's your learning style?</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={field.onChange}
                          defaultValue={field.value}
                          className="grid grid-cols-1 gap-4"
                        >
                          {[
                            { value: "visual", label: "Visual", desc: "Learn best with diagrams, charts, and visual aids" },
                            { value: "auditory", label: "Auditory", desc: "Prefer listening to explanations and discussions" },
                            { value: "kinesthetic", label: "Kinesthetic", desc: "Learn by doing and hands-on practice" },
                            { value: "reading_writing", label: "Reading/Writing", desc: "Prefer text-based learning and note-taking" },
                            { value: "mixed", label: "Mixed", desc: "Combination of different learning styles" },
                          ].map((style) => (
                            <div key={style.value} className="flex items-start space-x-3 p-3 border rounded-lg">
                              <RadioGroupItem value={style.value} id={style.value} className="mt-1" />
                              <div className="grid gap-1.5 leading-none">
                                <Label htmlFor={style.value} className="font-medium">
                                  {style.label}
                                </Label>
                                <p className="text-sm text-gray-600">{style.desc}</p>
                              </div>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Content Types */}
                <FormField
                  control={form.control}
                  name="preferredContentTypes"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">What types of content do you enjoy?</FormLabel>
                      <div className="grid grid-cols-2 gap-4">
                        {contentTypes.map((type) => (
                          <FormField
                            key={type.id}
                            control={form.control}
                            name="preferredContentTypes"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={type.id}
                                  className="flex flex-row items-start space-x-3 space-y-0 p-3 border rounded-lg"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(type.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, type.id])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== type.id)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <div className="grid gap-1.5 leading-none">
                                    <FormLabel className="font-medium flex items-center space-x-2">
                                      <span>{type.icon}</span>
                                      <span>{type.label}</span>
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

                {/* Time Availability */}
                <FormField
                  control={form.control}
                  name="availableHoursPerWeek"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">
                        How many hours per week can you dedicate to learning?
                      </FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} defaultValue={field.value.toString()}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">1-2 hours</SelectItem>
                          <SelectItem value="3">3-4 hours</SelectItem>
                          <SelectItem value="5">5-7 hours</SelectItem>
                          <SelectItem value="8">8-10 hours</SelectItem>
                          <SelectItem value="15">15+ hours</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Preferred Learning Times */}
                <FormField
                  control={form.control}
                  name="preferredLearningTimes"
                  render={() => (
                    <FormItem>
                      <FormLabel className="text-base font-semibold">When do you prefer to learn?</FormLabel>
                      <div className="grid grid-cols-2 gap-3">
                        {learningTimes.map((time) => (
                          <FormField
                            key={time.id}
                            control={form.control}
                            name="preferredLearningTimes"
                            render={({ field }) => {
                              return (
                                <FormItem
                                  key={time.id}
                                  className="flex flex-row items-center space-x-3 space-y-0"
                                >
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(time.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, time.id])
                                          : field.onChange(
                                              field.value?.filter((value) => value !== time.id)
                                            );
                                      }}
                                    />
                                  </FormControl>
                                  <FormLabel className="font-normal">
                                    {time.label}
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