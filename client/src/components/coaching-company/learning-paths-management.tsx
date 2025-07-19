import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertLearningPathSchema } from "@shared/schema";
import { 
  Plus, 
  BookOpen, 
  Users, 
  Clock, 
  Award,
  Edit,
  Eye,
  Trash2,
  AlertCircle
} from "lucide-react";

type FormData = z.infer<typeof insertLearningPathSchema>;

export default function LearningPathsManagement() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location, navigate] = useLocation();
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [selectedPath, setSelectedPath] = useState<any>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);

  const form = useForm<FormData>({
    resolver: zodResolver(insertLearningPathSchema),
    defaultValues: {
      title: "",
      description: "",
      targetAudience: "",
      objectives: [],
      skillIds: [],
      estimatedDuration: 0,
      status: "draft",
    },
  });

  // Fetch learning paths
  const { data: learningPaths = [], isLoading, error } = useQuery({
    queryKey: ['/api/learning-paths'],
  });

  // Fetch available components for path creation
  const { data: coursesResponse } = useQuery({
    queryKey: ['/api/courses'],
  });
  const courses = coursesResponse?.data || [];

  const { data: assessmentsResponse } = useQuery({
    queryKey: ['/api/assessments'],
  });
  const assessments = assessmentsResponse?.data || [];

  const { data: webinarsResponse } = useQuery({
    queryKey: ['/api/webinars'],
  });
  const webinars = webinarsResponse?.data || [];

  // Create learning path mutation
  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      return apiRequest('/api/learning-paths', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      toast({
        title: "Learning path created!",
        description: "The learning path has been created successfully.",
      });
      setCreateDialogOpen(false);
      form.reset();
      queryClient.invalidateQueries({ queryKey: ['/api/learning-paths'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error creating learning path",
        description: error.message || "Failed to create learning path. Please try again.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: FormData) => {
    createMutation.mutate(data);
  };

  const handleViewPath = (path: any) => {
    setSelectedPath(path);
    setViewDialogOpen(true);
  };

  const renderAvailableComponents = () => {
    const totalComponents = courses.length + assessments.length + webinars.length;
    
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center">
              <BookOpen className="h-4 w-4 mr-2" />
              Courses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{courses.length}</div>
            <p className="text-xs text-muted-foreground">Available for paths</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center">
              <Award className="h-4 w-4 mr-2" />
              Assessments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{assessments.length}</div>
            <p className="text-xs text-muted-foreground">Available for paths</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium flex items-center">
              <Users className="h-4 w-4 mr-2" />
              Webinars
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{webinars.length}</div>
            <p className="text-xs text-muted-foreground">Available for paths</p>
          </CardContent>
        </Card>
      </div>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-600 mb-2">Error Loading Learning Paths</h3>
        <p className="text-gray-600">Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Learning Paths</h2>
          <p className="text-gray-600">Create and manage structured learning journeys</p>
        </div>
        <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Create Learning Path
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px]">
            <DialogHeader>
              <DialogTitle>Create New Learning Path</DialogTitle>
              <DialogDescription>
                Create a structured learning journey with content, assessments, and webinars.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter learning path title" {...field} />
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
                        <Textarea placeholder="Describe the learning path" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="targetAudience"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Audience</FormLabel>
                      <FormControl>
                        <Input placeholder="Who is this learning path for?" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="estimatedDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Duration (hours)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="0" 
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex justify-end space-x-2">
                  <Button type="button" variant="outline" onClick={() => setCreateDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createMutation.isPending}>
                    {createMutation.isPending ? "Creating..." : "Create Path"}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {renderAvailableComponents()}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {learningPaths.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No learning paths yet</h3>
            <p className="text-gray-600 mb-4">
              Create your first learning path to organize content into structured learning journeys.
            </p>
            <Button onClick={() => setCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Learning Path
            </Button>
          </div>
        ) : (
          learningPaths.map((path: any) => (
            <Card 
              key={path.id} 
              className="hover:shadow-md transition-shadow cursor-pointer" 
              onClick={() => navigate(`/learning-paths/${path.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-lg">{path.title}</CardTitle>
                    <CardDescription className="mt-1">{path.description}</CardDescription>
                  </div>
                  <Badge variant={path.status === 'active' ? 'default' : 'secondary'}>
                    {path.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <Users className="h-4 w-4 mr-2" />
                    {path.targetAudience}
                  </div>
                  
                  {path.estimatedDuration > 0 && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="h-4 w-4 mr-2" />
                      {path.estimatedDuration} hours
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between pt-4">
                    <div className="text-sm text-gray-500">
                      {path.components?.sequence?.length || 0} components
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleViewPath(path);
                        }}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* View Learning Path Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>{selectedPath?.title}</DialogTitle>
            <DialogDescription>{selectedPath?.description}</DialogDescription>
          </DialogHeader>
          {selectedPath && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <strong>Target Audience:</strong>
                  <p className="text-sm text-gray-600">{selectedPath.targetAudience}</p>
                </div>
                <div>
                  <strong>Duration:</strong>
                  <p className="text-sm text-gray-600">{selectedPath.estimatedDuration} hours</p>
                </div>
              </div>
              
              {selectedPath.objectives && selectedPath.objectives.length > 0 && (
                <div>
                  <strong>Learning Objectives:</strong>
                  <ul className="list-disc list-inside text-sm text-gray-600 mt-1">
                    {selectedPath.objectives.map((objective: string, index: number) => (
                      <li key={index}>{objective}</li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div>
                <strong>Components:</strong>
                <p className="text-sm text-gray-600">
                  {selectedPath.components?.sequence?.length || 0} learning components
                </p>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}