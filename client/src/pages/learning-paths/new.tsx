import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLearningPathSchema } from "@shared/schema";
import { useNavigate } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useMutation, useQuery } from "@tanstack/react-query";
import { LearningPathForm } from "@/components/learning-paths/LearningPathForm";
import { useToast } from "@/hooks/use-toast";

export default function NewLearningPathPage() {
  const navigate = useNavigate();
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
    mutationFn: async (data: any) => {
      console.log("Submitting data:", data); // Debug log
      return apiRequest("/api/learning-paths", {
        method: "POST",
        body: JSON.stringify(data)
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Learning path created successfully"
      });
      navigate("/learning-paths");
    },
    onError: (error: any) => {
      console.error("Error creating learning path:", error);
      toast({
        title: "Error",
        description: "Failed to create learning path",
        variant: "destructive"
      });
    }
  });

  const onSubmit = (data: any) => {
    console.log("Form data:", data); // Debug log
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
