import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ChevronLeft, ChevronRight, BookOpen, Star } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const skillsAssessmentSchema = z.object({
  currentSkills: z.record(z.number().min(1).max(5)),
  targetSkills: z.record(z.number().min(1).max(5)),
  additionalSkills: z.string().optional(),
});

type SkillsAssessmentData = z.infer<typeof skillsAssessmentSchema>;

interface SkillsAssessmentProps {
  onNext: (data: any) => void;
  onBack: () => void;
  profileData: any;
}

export default function SkillsAssessment({ onNext, onBack, profileData }: SkillsAssessmentProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const coreSkills = [
    { id: "leadership", name: "Leadership", category: "Management" },
    { id: "communication", name: "Communication", category: "Interpersonal" },
    { id: "problem_solving", name: "Problem Solving", category: "Analytical" },
    { id: "project_management", name: "Project Management", category: "Management" },
    { id: "teamwork", name: "Teamwork & Collaboration", category: "Interpersonal" },
    { id: "strategic_thinking", name: "Strategic Thinking", category: "Analytical" },
    { id: "emotional_intelligence", name: "Emotional Intelligence", category: "Interpersonal" },
    { id: "decision_making", name: "Decision Making", category: "Analytical" },
    { id: "time_management", name: "Time Management", category: "Personal" },
    { id: "adaptability", name: "Adaptability", category: "Personal" },
    { id: "creativity", name: "Creativity & Innovation", category: "Creative" },
    { id: "presentation", name: "Presentation Skills", category: "Communication" },
  ];

  const form = useForm<SkillsAssessmentData>({
    resolver: zodResolver(skillsAssessmentSchema),
    defaultValues: {
      currentSkills: {},
      targetSkills: {},
      additionalSkills: "",
    },
  });

  const getSkillLevelLabel = (level: number) => {
    const labels = {
      1: "Beginner",
      2: "Basic",
      3: "Intermediate",
      4: "Advanced",
      5: "Expert"
    };
    return labels[level as keyof typeof labels];
  };

  const getSkillLevelDescription = (level: number) => {
    const descriptions = {
      1: "Little to no experience",
      2: "Some basic knowledge",
      3: "Comfortable with fundamentals",
      4: "Strong competency and experience",
      5: "Deep expertise, can teach others"
    };
    return descriptions[level as keyof typeof descriptions];
  };

  const handleNext = async (data: SkillsAssessmentData) => {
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
      // Calculate skill gaps
      const skillGaps = Object.keys(data.currentSkills).map(skillId => {
        const current = data.currentSkills[skillId] || 1;
        const target = data.targetSkills[skillId] || current;
        const skill = coreSkills.find(s => s.id === skillId);
        
        return {
          skill: skill?.name || skillId,
          currentLevel: current,
          targetLevel: target,
          priority: target - current > 2 ? 'high' : target - current > 1 ? 'medium' : 'low'
        };
      }).filter(gap => gap.targetLevel > gap.currentLevel);

      // Update learner profile with skills assessment
      await apiRequest("/api/enhanced-learner/learner-profile", {
        method: "POST",
        body: JSON.stringify({
          userId: user.id,
          ...profileData,
          skillsAssessment: {
            currentSkills: data.currentSkills,
            targetSkills: data.targetSkills,
            skillGaps,
            additionalSkills: data.additionalSkills,
            assessmentDate: new Date().toISOString(),
          },
        }),
      });

      // Complete onboarding step
      await apiRequest(`/api/enhanced-learner/onboarding/${user.id}/step`, {
        method: "PUT",
        body: JSON.stringify({
          stepNumber: 4,
          stepData: { ...data, skillGaps },
        }),
      });

      toast({
        title: "Skills Assessment Completed",
        description: "Great! We've identified your learning priorities based on your skill goals.",
      });

      onNext({ ...profileData, skillsAssessment: { ...data, skillGaps } });
    } catch (error) {
      console.error("Error saving skills assessment:", error);
      toast({
        title: "Error",
        description: "Failed to save your skills assessment. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderSkillRating = (skillId: string, skillName: string, fieldName: "currentSkills" | "targetSkills") => {
    const currentValue = form.watch(`${fieldName}.${skillId}`);
    
    return (
      <FormField
        key={`${fieldName}-${skillId}`}
        control={form.control}
        name={`${fieldName}.${skillId}` as any}
        render={({ field }) => (
          <FormItem className="space-y-3">
            <div className="flex justify-between items-center">
              <FormLabel className="text-sm font-medium">{skillName}</FormLabel>
              {currentValue && (
                <Badge variant="outline" className="text-xs">
                  {getSkillLevelLabel(currentValue)}
                </Badge>
              )}
            </div>
            <FormControl>
              <RadioGroup
                onValueChange={(value) => field.onChange(parseInt(value))}
                value={field.value?.toString()}
                className="flex space-x-1"
              >
                {[1, 2, 3, 4, 5].map((level) => (
                  <div key={level} className="flex flex-col items-center space-y-1">
                    <RadioGroupItem
                      value={level.toString()}
                      id={`${fieldName}-${skillId}-${level}`}
                      className="data-[state=checked]:border-yellow-500 data-[state=checked]:text-yellow-500"
                    />
                    <Label
                      htmlFor={`${fieldName}-${skillId}-${level}`}
                      className="text-xs cursor-pointer"
                    >
                      <Star className="w-3 h-3" />
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </FormControl>
            {currentValue && (
              <p className="text-xs text-gray-500">{getSkillLevelDescription(currentValue)}</p>
            )}
            <FormMessage />
          </FormItem>
        )}
      />
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Progress Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-700">Step 4 of 5</span>
            </div>
            <Badge variant="secondary">Skills Assessment</Badge>
          </div>
          <Progress value={80} className="h-2" />
        </div>

        {/* Main Form */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <BookOpen className="w-5 h-5" />
              <span>Assess your current skills and goals</span>
            </CardTitle>
            <CardDescription>
              Rate your current skill level and where you'd like to be. This helps us create a personalized learning path that bridges your skill gaps.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleNext)} className="space-y-8">
                <div className="grid md:grid-cols-2 gap-8">
                  {/* Current Skills */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                      <Star className="w-5 h-5 text-blue-600" />
                      <span>Current Skill Level</span>
                    </h3>
                    <div className="space-y-6">
                      {coreSkills.map((skill) => 
                        renderSkillRating(skill.id, skill.name, "currentSkills")
                      )}
                    </div>
                  </div>

                  {/* Target Skills */}
                  <div>
                    <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
                      <Star className="w-5 h-5 text-green-600" />
                      <span>Target Skill Level</span>
                    </h3>
                    <div className="space-y-6">
                      {coreSkills.map((skill) => 
                        renderSkillRating(skill.id, skill.name, "targetSkills")
                      )}
                    </div>
                  </div>
                </div>

                {/* Skill Level Guide */}
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="pt-6">
                    <h4 className="font-semibold text-blue-900 mb-3">Skill Level Guide:</h4>
                    <div className="grid grid-cols-5 gap-2 text-xs">
                      {[1, 2, 3, 4, 5].map((level) => (
                        <div key={level} className="text-center">
                          <div className="flex justify-center mb-1">
                            <Star className="w-3 h-3 text-yellow-500" />
                          </div>
                          <div className="font-medium text-blue-900">{getSkillLevelLabel(level)}</div>
                          <div className="text-blue-700">{getSkillLevelDescription(level)}</div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                {/* Navigation */}
                <div className="flex justify-between pt-6">
                  <Button variant="outline" onClick={onBack}>
                    <ChevronLeft className="w-4 h-4 mr-2" />
                    Back
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="min-w-32">
                    {isSubmitting ? "Analyzing..." : "Continue"}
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