import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLearningPathSchema } from "@shared/schema";
import { useLocation, useNavigate } from "wouter"; // Import both useNavigate and useLocation
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LearningPathForm } from "@/components/learning-paths/LearningPathForm";
import { useToast } from "@/hooks/use-toast";
import * as z from 'zod'; // Import zod

export default function NewLearningPathPage() {
  const [, navigate] = useLocation(); // Use useLocation for navigation
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      objectives: [],
      targetAudience: "",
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

  const { mutate: createLearningPath, isPending } = useMutation({
    mutationFn: async (data: z.infer<typeof insertLearningPathSchema>) => {
      const response = await apiRequest("/api/learning-paths", {
        method: "POST",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(data)
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create learning path");
      }
      return response.json();
    },
    onSuccess: () => {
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
        description: "Failed to create learning path",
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