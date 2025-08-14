import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLearningPathSchema, LearningPath } from "@shared/schema";
import { useParams, useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LearningPathForm } from "@/components/learning-paths/LearningPathForm";
import { useToast } from "@/hooks/use-toast";
import * as z from 'zod';
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

type FormData = z.infer<typeof insertLearningPathSchema>;

export default function EditLearningPathPage() {
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const { toast } = useToast();
  const pathId = params?.id ? parseInt(params.id) : null;

  const form = useForm<FormData>({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
      skillIds: [],
      status: "draft",
      components: {
        sequence: []
      },
      completionCriteria: {
        minimumScore: 80,
        mandatoryComponents: [],
        timeLimit: 30
      }
    }
  });

  // Fetch the learning path data
  const { data: pathData, isLoading } = useQuery({
    queryKey: [`/api/learning-paths/${pathId}`],
    enabled: !!pathId && !isNaN(pathId),
  });

  // Update form values when path data is loaded
  useEffect(() => {
    if (pathData) {
      try {
        console.log("Learning path details loaded for editing:", pathData);
        // Reset the form with the loaded data
        const path = pathData as LearningPath & { 
          skillIds?: number[],
          components?: { 
            sequence: Array<{
              type: string;
              componentId: number;
              componentTitle: string;
              requiredForCompletion: boolean;
              estimatedDuration: number;
            }> 
          }
        };

        form.reset({
          title: path.title || "",
          description: path.description || "",
          objectives: path.objectives || [],
          targetAudience: path.targetAudience || "",
          skillIds: path.skillIds || [],
          status: path.status as "draft" | "published" | "archived",
          components: path.components || { sequence: [] },
          completionCriteria: path.completionCriteria || {
            minimumScore: 80,
            mandatoryComponents: [],
            timeLimit: 30
          }
        });
      } catch (err) {
        console.error("Error processing learning path data:", err);
        toast({
          title: "Error",
          description: "Failed to process learning path data",
          variant: "destructive"
        });
      }
    }
  }, [pathData, form, toast]);

  const { mutate: updateLearningPath, isPending } = useMutation({
    mutationFn: async (data: FormData) => {
      if (!pathId) throw new Error('Learning path ID is required');
      
      const result = await apiRequest(`/api/learning-paths/${pathId}`, {
        method: "PATCH",
        body: JSON.stringify(data)
      });
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/learning-paths"] });
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/${pathId}`] });
      toast({
        title: "Success",
        description: "Learning path updated successfully"
      });
      setLocation("/learning-paths");
    },
    onError: (error: Error) => {
      console.error("Error updating learning path:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to update learning path",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: z.infer<typeof insertLearningPathSchema>) => {
    updateLearningPath(data);
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="container py-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 w-1/3 bg-muted rounded"></div>
            <div className="h-4 w-1/2 bg-muted rounded"></div>
            <div className="h-32 bg-muted rounded"></div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!pathData) {
    return (
      <ModernDashboardLayout>
        <div className="container py-6">
          <h1 className="text-2xl font-bold mb-6">Learning Path Not Found</h1>
          <p>The requested learning path could not be found.</p>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="container py-6">
        <div className="flex items-center mb-6">
          <Button 
            variant="ghost" 
            className="mr-4"
            onClick={() => setLocation(`/learning-paths/${pathId}`)}
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
          <h1 className="text-2xl font-bold">Edit Learning Path</h1>
        </div>
        <LearningPathForm 
          form={form} 
          onSubmit={onSubmit} 
          isPending={isPending}
          isEditing={true}
        />
      </div>
    </ModernDashboardLayout>
  );
}