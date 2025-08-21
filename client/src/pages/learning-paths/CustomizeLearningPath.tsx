import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  DragDropContext, 
  Droppable, 
  Draggable,
  DropResult
} from "@hello-pangea/dnd";
import { 
  ArrowLeft,
  GripVertical,
  BookOpen, 
  Video, 
  ClipboardList, 
  Users,
  Trash2,
  Save,
  RotateCcw,
  Sparkles,
  Clock,
  Target,
  CheckCircle,
  AlertTriangle
} from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";

interface LearningComponent {
  id: string;
  type: "course" | "webinar" | "assessment" | "coaching_session" | "practice";
  componentId: number;
  componentTitle: string;
  description?: string;
  estimatedDuration: number;
  requiredForCompletion: boolean;
  difficulty?: string;
  skills?: string[];
  order: number;
  phase?: string;
  scheduledStartDate?: string;
}

interface PersonalizedLearningPath {
  id: number;
  title: string;
  description: string;
  status: string;
  progress: number;
  pathData?: {
    sequence: LearningComponent[];
    totalDuration: number;
    difficultyProgression: string;
  };
}

const getComponentIcon = (type: string) => {
  switch (type) {
    case "course": return <BookOpen className="w-4 h-4" />;
    case "webinar": return <Video className="w-4 h-4" />;
    case "assessment": return <ClipboardList className="w-4 h-4" />;
    case "coaching_session": return <Users className="w-4 h-4" />;
    case "practice": return <Target className="w-4 h-4" />;
    default: return <BookOpen className="w-4 h-4" />;
  }
};

const getDifficultyColor = (difficulty?: string) => {
  switch (difficulty) {
    case "beginner": return "bg-green-100 text-green-800";
    case "intermediate": return "bg-yellow-100 text-yellow-800";
    case "advanced": return "bg-red-100 text-red-800";
    default: return "bg-gray-100 text-gray-800";
  }
};

export default function CustomizeLearningPath() {
  const { pathId } = useParams<{ pathId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const [components, setComponents] = useState<LearningComponent[]>([]);
  const [originalComponents, setOriginalComponents] = useState<LearningComponent[]>([]);
  const [hasChanges, setHasChanges] = useState(false);
  const [customNotes, setCustomNotes] = useState("");

  // Fetch the learning path details
  const { data: pathData, isLoading } = useQuery<PersonalizedLearningPath>({
    queryKey: [`/api/learning-paths/assigned/${user?.id}`, pathId],
    enabled: !!user?.id && !!pathId,
    select: (data: any) => {
      // Handle both direct path data and wrapped response
      if (Array.isArray(data)) {
        const foundPath = data.find((path: any) => path.id === parseInt(pathId || "0"));
        return foundPath || null;
      } else if (data?.data && Array.isArray(data.data)) {
        const foundPath = data.data.find((path: any) => path.id === parseInt(pathId || "0"));
        return foundPath || null;
      }
      return data;
    }
  });

  // Initialize components when path data is loaded
  useEffect(() => {
    if (pathData?.pathData?.sequence) {
      const sortedComponents = [...pathData.pathData.sequence]
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map((comp, index) => ({
          ...comp,
          id: `${comp.type}-${comp.componentId}-${index}`,
          order: index
        }));
      
      setComponents(sortedComponents);
      setOriginalComponents(sortedComponents);
    }
  }, [pathData]);

  // Check if there are changes
  useEffect(() => {
    const componentsChanged = JSON.stringify(components) !== JSON.stringify(originalComponents);
    setHasChanges(componentsChanged || customNotes.trim() !== "");
  }, [components, originalComponents, customNotes]);

  // Handle drag and drop reordering
  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) return;

    const items = Array.from(components);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    // Update order values
    const updatedItems = items.map((item, index) => ({
      ...item,
      order: index
    }));

    setComponents(updatedItems);
  };

  // Toggle component requirement
  const toggleRequired = (componentId: string) => {
    setComponents(prev => prev.map(comp => 
      comp.id === componentId 
        ? { ...comp, requiredForCompletion: !comp.requiredForCompletion }
        : comp
    ));
  };

  // Remove component
  const removeComponent = (componentId: string) => {
    setComponents(prev => prev.filter(comp => comp.id !== componentId));
  };

  // Reset changes
  const resetChanges = () => {
    setComponents(originalComponents);
    setCustomNotes("");
  };

  // Save customizations mutation
  const saveCustomizationsMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest(`/api/learning-paths/${pathId}/customize`, {
        method: "POST",
        body: JSON.stringify({
          components: components.map(comp => ({
            type: comp.type,
            componentId: comp.componentId,
            order: comp.order,
            requiredForCompletion: comp.requiredForCompletion,
            customNotes: customNotes
          }))
        })
      });
      return response;
    },
    onSuccess: () => {
      toast({
        title: "Path Customized",
        description: "Your learning path has been successfully customized.",
      });
      queryClient.invalidateQueries({ queryKey: [`/api/learning-paths/assigned/${user?.id}`] });
      setOriginalComponents(components);
      setCustomNotes("");
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Customization Failed",
        description: error.message || "Failed to save path customizations.",
        variant: "destructive",
      });
    }
  });

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="space-y-6 p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-gray-300 rounded w-1/3"></div>
            <div className="h-32 bg-gray-300 rounded"></div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 bg-gray-300 rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!pathData) {
    return (
      <ModernDashboardLayout>
        <div className="flex flex-col items-center justify-center min-h-[400px] space-y-4">
          <AlertTriangle className="w-12 h-12 text-muted-foreground" />
          <h2 className="text-2xl font-semibold">Learning Path Not Found</h2>
          <p className="text-muted-foreground">The learning path you're trying to customize doesn't exist.</p>
          <Button onClick={() => navigate("/dashboard")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Dashboard
          </Button>
        </div>
      </ModernDashboardLayout>
    );
  }

  const totalDuration = components.reduce((sum, comp) => sum + comp.estimatedDuration, 0);
  const requiredComponents = components.filter(comp => comp.requiredForCompletion).length;

  return (
    <ModernDashboardLayout>
      <div className="space-y-6 p-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")}>
                <ArrowLeft className="w-4 h-4 mr-1" />
                Back
              </Button>
              <div className="h-4 w-px bg-gray-300" />
              <h1 className="text-2xl font-bold">Customize Learning Path</h1>
            </div>
            <p className="text-muted-foreground">{pathData.title}</p>
          </div>
          
          <div className="flex items-center space-x-2">
            {hasChanges && (
              <>
                <Button variant="outline" onClick={resetChanges}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Reset
                </Button>
                <Button onClick={() => saveCustomizationsMutation.mutate()}>
                  <Save className="w-4 h-4 mr-2" />
                  Save Changes
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Path Overview */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Sparkles className="w-5 h-5 mr-2" />
              Path Overview
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{components.length}</div>
                <div className="text-sm text-muted-foreground">Total Components</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{requiredComponents}</div>
                <div className="text-sm text-muted-foreground">Required</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">{Math.round(totalDuration / 60)}h</div>
                <div className="text-sm text-muted-foreground">Total Duration</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{Math.round(pathData.progress || 0)}%</div>
                <div className="text-sm text-muted-foreground">Current Progress</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Customization Instructions */}
        <Alert>
          <Sparkles className="h-4 w-4" />
          <AlertDescription>
            Drag components to reorder them, toggle required status, or remove components you don't need. 
            Your changes will be saved to create a personalized learning experience.
          </AlertDescription>
        </Alert>

        {/* Components List */}
        <Card>
          <CardHeader>
            <CardTitle>Learning Components</CardTitle>
            <CardDescription>
              Drag to reorder • Toggle required status • Remove unwanted components
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DragDropContext onDragEnd={handleDragEnd}>
              <Droppable droppableId="components">
                {(provided) => (
                  <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                    {components.map((component, index) => (
                      <Draggable key={component.id} draggableId={component.id} index={index}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            className={`bg-white border rounded-lg p-4 transition-all ${
                              snapshot.isDragging ? 'shadow-lg border-blue-300' : 'hover:shadow-md'
                            }`}
                          >
                            <div className="flex items-start space-x-4">
                              <div 
                                {...provided.dragHandleProps}
                                className="mt-1 cursor-grab active:cursor-grabbing"
                              >
                                <GripVertical className="w-4 h-4 text-gray-400" />
                              </div>
                              
                              <div className="flex-1 space-y-3">
                                <div className="flex items-start justify-between">
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-3 mb-2">
                                      <div className="flex items-center space-x-2 text-blue-600">
                                        {getComponentIcon(component.type)}
                                        <span className="font-medium">{component.componentTitle}</span>
                                      </div>
                                      {component.difficulty && (
                                        <Badge className={getDifficultyColor(component.difficulty)}>
                                          {component.difficulty}
                                        </Badge>
                                      )}
                                      <Badge variant="outline" className="flex items-center">
                                        <Clock className="w-3 h-3 mr-1" />
                                        {component.estimatedDuration}min
                                      </Badge>
                                    </div>
                                    
                                    {component.description && (
                                      <p className="text-sm text-muted-foreground mb-2">
                                        {component.description}
                                      </p>
                                    )}
                                    
                                    {component.skills && component.skills.length > 0 && (
                                      <div className="flex flex-wrap gap-1">
                                        {component.skills.map((skill, idx) => (
                                          <Badge key={idx} variant="secondary" className="text-xs">
                                            {skill}
                                          </Badge>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  
                                  <div className="flex items-center space-x-2 ml-4">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      onClick={() => removeComponent(component.id)}
                                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </Button>
                                  </div>
                                </div>
                                
                                <div className="flex items-center space-x-3 pt-2 border-t">
                                  <div className="flex items-center space-x-2">
                                    <Switch
                                      checked={component.requiredForCompletion}
                                      onCheckedChange={() => toggleRequired(component.id)}
                                    />
                                    <Label className="text-sm">
                                      {component.requiredForCompletion ? (
                                        <span className="flex items-center text-green-600">
                                          <CheckCircle className="w-3 h-3 mr-1" />
                                          Required
                                        </span>
                                      ) : (
                                        <span className="text-muted-foreground">Optional</span>
                                      )}
                                    </Label>
                                  </div>
                                  
                                  <Badge variant="outline" className="text-xs">
                                    Order: {index + 1}
                                  </Badge>
                                  
                                  <Badge variant="outline" className="text-xs capitalize">
                                    {component.type.replace('_', ' ')}
                                  </Badge>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </DragDropContext>
          </CardContent>
        </Card>

        {/* Custom Notes */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Notes</CardTitle>
            <CardDescription>Add notes about your customized learning path</CardDescription>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Add any personal notes or reasons for your customizations..."
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
              rows={4}
            />
          </CardContent>
        </Card>

        {hasChanges && (
          <div className="sticky bottom-6 flex justify-center">
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="flex items-center justify-between p-4">
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                  <span className="font-medium text-orange-800">You have unsaved changes</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" onClick={resetChanges}>
                    Reset
                  </Button>
                  <Button size="sm" onClick={() => saveCustomizationsMutation.mutate()}>
                    Save Changes
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </ModernDashboardLayout>
  );
}