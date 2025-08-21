import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLearningPathSchema } from "@shared/schema";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation } from "@tanstack/react-query";
import { LearningPathForm } from "@/components/learning-paths/LearningPathForm";
import { useToast } from "@/hooks/use-toast";
import * as z from 'zod';

export default function NewLearningPathPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
      status: "draft",
      skillIds: [],
      phases: [],
      timeline: {
        startDate: null,
        endDate: null,
        flexiblePacing: true,
        selfPaced: true,
        estimatedDuration: 0,
        schedulingPreferences: {
          sessionsPerWeek: 2,
          sessionDuration: 60,
          preferredDays: [],
          preferredTimes: []
        }
      },
      components: {
        sequence: [],
        adaptiveSettings: {
          enableAdaptiveLearning: false,
          adjustBasedOnPerformance: false,
          recommendAlternativePaths: false
        }
      },
      milestones: [],
      completionCriteria: {
        minimumScore: 80,
        mandatoryComponents: [],
        timeLimit: 30
      },
      prerequisites: {
        requiredSkills: [],
        minimumExperience: "none",
        prerequisiteCourses: [],
        certificationsRequired: []
      },
      adaptiveSettings: {
        enableAdaptiveLearning: false,
        adjustBasedOnPerformance: false,
        personalizeContent: false,
        trackEngagementPatterns: true
      }
    }
  });

  const { mutate: createLearningPath, isPending } = useMutation({
    mutationFn: async (data: z.infer<typeof insertLearningPathSchema>) => {
      const result = await apiRequest("/api/learning-paths", {
        method: "POST",
        body: JSON.stringify(data)
      });
      // const result = await apiRequest("POST", "/api/learning-paths", data);
      if (!result.ok) {
        throw new Error(result.error || "Failed to create learning path");
      }
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      toast({
        title: "Success",
        description: "Learning path created successfully"
      });
      navigate("/learning-paths");
    },
    onError: (error: Error) => {
      console.error("Error creating learning path:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to create learning path",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: z.infer<typeof insertLearningPathSchema>) => {
    createLearningPath(data);
  };

  return (
    <div className="container py-6">
      <h1 className="text-2xl font-bold mb-6">Create New Learning Path</h1>
      <LearningPathForm 
        form={form} 
        onSubmit={onSubmit} 
        isPending={isPending} 
      />
    </div>
  );
}