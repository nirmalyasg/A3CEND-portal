import { useState } from "react";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LearningPath } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import { Plus, Users, Award, Clock, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function LearningPathsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [deletingPathId, setDeletingPathId] = useState<number | null>(null);
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);

  // Get learning paths based on user role
  const { data: learningPaths = [], isLoading, error } = useQuery<LearningPath[]>({
    queryKey: ['/api/learning-paths', user?.id, user?.isAdmin],
    queryFn: async () => {
      const endpoint = user?.isAdmin 
        ? '/api/learning-paths'
        : `/api/learning-paths/assigned/${user?.id}`;
      return await apiRequest(endpoint);
    },
    enabled: !!user?.id,
  });

  // Mutation for deleting a learning path
  const deleteLearningPathMutation = useMutation({
    mutationFn: async (pathId: number) => {
      return apiRequest(`/api/learning-paths/${pathId}`, { method: 'DELETE' });
    },
    onSuccess: () => {
      // Invalidate queries to refresh the data - match the exact query key structure
      queryClient.invalidateQueries({ queryKey: ['/api/learning-paths', user?.id, user?.isAdmin] });
      
      toast({
        title: "Learning path deleted",
        description: "The learning path has been successfully removed.",
        variant: "default"
      });
      
      // Close the alert dialog
      setIsAlertDialogOpen(false);
    },
    onError: (error) => {
      console.error("Error deleting learning path:", error);
      toast({
        title: "Error",
        description: "Failed to delete the learning path. Please try again.",
        variant: "destructive"
      });
      
      // Close the alert dialog
      setIsAlertDialogOpen(false);
    }
  });

  const handleCardClick = (id: number) => {
    console.log(`Navigating to learning path details for ID: ${id}`);
    setLocation(`/learning-paths/${id}`);
  };
  
  const handleDeleteClick = (e: React.MouseEvent, pathId: number) => {
    e.stopPropagation(); // Prevent card click from triggering
    setDeletingPathId(pathId);
    setIsAlertDialogOpen(true);
  };
  
  const confirmDelete = () => {
    if (deletingPathId) {
      deleteLearningPathMutation.mutate(deletingPathId);
    }
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-8">
          <div className="flex justify-center items-center min-h-[400px]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

console.log(error)
  if (error) {
    return (
      <ModernDashboardLayout>
        <div className="container mx-auto py-8">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-red-500">Error Loading Learning Paths</h1>
            <p className="text-muted-foreground mt-2">
              {error instanceof Error ? error.message : "Please try again later"}
            </p>
            <Button onClick={() => setLocation("/learning-paths")} className="mt-4">
              Try Again
            </Button>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-8">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Learning Paths</h1>
            <p className="text-muted-foreground">
              {user?.isAdmin 
                ? "Manage and create learning paths"
                : "Your assigned learning journeys for career growth"
              }
            </p>
          </div>
          {user?.isAdmin && (
            <Button onClick={() => setLocation("/learning-paths/create")}>
              <Plus className="mr-2 h-4 w-4" />
              Create Path
            </Button>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {learningPaths.length === 0 ? (
            <div className="col-span-full text-center py-12">
              <p className="text-muted-foreground">
                {user?.isAdmin 
                  ? "No learning paths have been created yet."
                  : "You don't have any learning paths assigned yet."
                }
              </p>
            </div>
          ) : (
            learningPaths.map((path) => (
              <Card 
                key={path.id}
                className="cursor-pointer hover:shadow-lg transition-shadow overflow-hidden flex flex-col"
                onClick={() => handleCardClick(path.id)}
              >
                <div className="bg-[#04aac4] p-4 mb-2">
                  <h3 className="text-lg font-semibold text-white truncate" title={path.title}>
                    {path.title}
                  </h3>
                  <Badge 
                    variant="outline" 
                    className="whitespace-nowrap max-w-[140px] truncate mt-2 bg-white text-[#04aac4] border-white"
                  >
                    {path.status}
                  </Badge>
                </div>
                <CardHeader className="pt-2">
                  <p className="text-muted-foreground line-clamp-2 break-words max-w-full overflow-hidden">
                    {path.description}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center text-sm">
                      <Users className="h-4 w-4 mr-2 text-muted-foreground" />
                      <span>{path.targetAudience || "Not specified"}</span>
                    </div>
                    {path.estimatedDuration && (
                      <div className="flex items-center text-sm">
                        <Clock className="h-4 w-4 mr-2 text-muted-foreground" />
                        <span>{path.estimatedDuration} hours</span>
                      </div>
                    )}
                  </div>
                </CardContent>
                {user?.isAdmin && (
                  <CardFooter className="border-t flex justify-end gap-2 pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full h-8 w-8 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/learning-paths/edit/${path.id}`);
                      }}
                    >
                      <Edit className="h-4 w-4" />
                      <span className="sr-only">Edit</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={(e) => handleDeleteClick(e, path.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete</span>
                    </Button>
                  </CardFooter>
                )}
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Learning Path</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this learning path? This action cannot be undone.
              All associated data such as assignments and progress will also be deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLearningPathMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ModernDashboardLayout>
  );
}