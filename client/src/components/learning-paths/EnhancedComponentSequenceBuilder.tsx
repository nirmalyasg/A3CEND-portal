import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MultiSelect } from "@/components/ui/multi-select";
import { ArrowRight, ArrowDown, Plus, X, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

interface Component {
  type: "course" | "webinar" | "assessment" | "coaching_cohort";
  componentId: number;
  componentTitle: string;
  requiredForCompletion: boolean;
  estimatedDuration: number;
  phase?: string;
  prerequisites?: number[];
  scheduledStartDate?: string;
  scheduledEndDate?: string;
  order: number;
}

interface Phase {
  id: string;
  title: string;
}

interface EnhancedComponentSequenceBuilderProps {
  components: { sequence: Component[] };
  onComponentsChange: (components: { sequence: Component[] }) => void;
  availableComponents: {
    courses?: any[];
    webinars?: any[];
    assessments?: any[];
    coachCohorts?: any[];
  };
  phases?: Phase[];
  disabled?: boolean;
}

export function EnhancedComponentSequenceBuilder({
  components,
  onComponentsChange,
  availableComponents,
  phases = [],
  disabled = false
}: EnhancedComponentSequenceBuilderProps) {
  const [selectedPhase, setSelectedPhase] = useState<string>("all");

  const sequence = components?.sequence || [];

  // Group components by phase
  const componentsByPhase = phases.length > 0 
    ? phases.reduce((acc, phase) => {
        acc[phase.id] = sequence.filter(comp => comp.phase === phase.id);
        return acc;
      }, {} as Record<string, Component[]>)
    : { all: sequence };

  // Add unassigned components if phases exist
  if (phases.length > 0) {
    const unassigned = sequence.filter(comp => !comp.phase || !phases.find(p => p.id === comp.phase));
    if (unassigned.length > 0) {
      componentsByPhase.unassigned = unassigned;
    }
  }

  const addComponent = (
    type: Component["type"],
    componentId: number,
    componentTitle: string,
    estimatedDuration: number = 60
  ) => {
    const newComponent: Component = {
      type,
      componentId,
      componentTitle,
      requiredForCompletion: true,
      estimatedDuration,
      phase: selectedPhase !== "all" ? selectedPhase : undefined,
      prerequisites: [],
      order: sequence.length,
    };

    onComponentsChange({
      sequence: [...sequence, newComponent],
    });
  };

  const removeComponent = (index: number) => {
    const newSequence = sequence.filter((_, i) => i !== index);
    // Update order for remaining components
    const reorderedSequence = newSequence.map((comp, i) => ({
      ...comp,
      order: i,
    }));
    onComponentsChange({ sequence: reorderedSequence });
  };

  const updateComponent = (index: number, updates: Partial<Component>) => {
    const newSequence = sequence.map((comp, i) =>
      i === index ? { ...comp, ...updates } : comp
    );
    onComponentsChange({ sequence: newSequence });
  };

  const moveComponent = (fromIndex: number, toIndex: number) => {
    const newSequence = [...sequence];
    const [movedComponent] = newSequence.splice(fromIndex, 1);
    newSequence.splice(toIndex, 0, movedComponent);
    
    // Update order for all components
    const reorderedSequence = newSequence.map((comp, i) => ({
      ...comp,
      order: i,
    }));
    
    onComponentsChange({ sequence: reorderedSequence });
  };

  // Get available components for prerequisites
  const getPrerequisiteOptions = (currentIndex: number) => {
    return sequence
      .filter((_, index) => index < currentIndex)
      .map((comp, index) => ({
        value: index.toString(),
        label: comp.componentTitle,
      }));
  };

  const renderComponentCard = (component: Component, index: number, globalIndex: number) => {
    const hasPrerequisites = component.prerequisites && component.prerequisites.length > 0;
    const prerequisiteComponents = hasPrerequisites
      ? sequence.filter((_, i) => component.prerequisites?.includes(i))
      : [];

    return (
      <Card key={`${component.componentId}-${component.type}-${globalIndex}`} className="relative">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="space-y-2 flex-1">
              <div className="flex items-center space-x-2">
                <Badge variant="outline">{component.type}</Badge>
                {hasPrerequisites && (
                  <Badge variant="secondary" className="text-xs">
                    Has Prerequisites
                  </Badge>
                )}
              </div>
              <h4 className="font-medium">{component.componentTitle}</h4>
              <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                <span>{component.estimatedDuration} min</span>
                <span>{component.requiredForCompletion ? "Required" : "Optional"}</span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeComponent(globalIndex)}
              disabled={disabled}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Prerequisites Display */}
          {hasPrerequisites && (
            <div className="p-2 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-xs font-medium text-blue-800 mb-1">Prerequisites:</p>
              <div className="space-y-1">
                {prerequisiteComponents.map((prereq) => (
                  <div key={prereq.componentId} className="text-xs text-blue-700">
                    • {prereq.componentTitle}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Component Controls */}
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-xs">Required</Label>
              <Select
                value={component.requiredForCompletion ? "required" : "optional"}
                onValueChange={(value) => 
                  updateComponent(globalIndex, { 
                    requiredForCompletion: value === "required" 
                  })
                }
                disabled={disabled}
              >
                <SelectTrigger className="h-8">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="required">Required</SelectItem>
                  <SelectItem value="optional">Optional</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {phases.length > 0 && (
              <div className="space-y-1">
                <Label className="text-xs">Phase</Label>
                <Select
                  value={component.phase || ""}
                  onValueChange={(value) => 
                    updateComponent(globalIndex, { phase: value || undefined })
                  }
                  disabled={disabled}
                >
                  <SelectTrigger className="h-8">
                    <SelectValue placeholder="No phase" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">No phase</SelectItem>
                    {phases.map((phase) => (
                      <SelectItem key={phase.id} value={phase.id}>
                        {phase.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          {/* Prerequisites Selection */}
          {globalIndex > 0 && (
            <div className="space-y-1">
              <Label className="text-xs">Prerequisites</Label>
              <MultiSelect
                options={getPrerequisiteOptions(globalIndex)}
                value={component.prerequisites?.map(p => p.toString()) || []}
                onValueChange={(values) => {
                  updateComponent(globalIndex, {
                    prerequisites: values.map(v => parseInt(v))
                  });
                }}
                placeholder="Select prerequisites"
                maxCount={2}
                disabled={disabled}
              />
            </div>
          )}

          {/* Movement Controls */}
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => moveComponent(globalIndex, Math.max(0, globalIndex - 1))}
              disabled={disabled || globalIndex === 0}
              className="h-6 text-xs"
            >
              Move Up
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => moveComponent(globalIndex, Math.min(sequence.length - 1, globalIndex + 1))}
              disabled={disabled || globalIndex === sequence.length - 1}
              className="h-6 text-xs"
            >
              Move Down
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderAddComponentSection = (phaseId?: string) => {
    // Safely extract arrays from availableComponents, handling different response formats
    const courses = Array.isArray(availableComponents.courses) 
      ? availableComponents.courses 
      : availableComponents.courses?.data && Array.isArray(availableComponents.courses.data)
        ? availableComponents.courses.data
        : [];
        
    const webinars = Array.isArray(availableComponents.webinars)
      ? availableComponents.webinars
      : availableComponents.webinars?.data && Array.isArray(availableComponents.webinars.data)
        ? availableComponents.webinars.data
        : [];
        
    const assessments = Array.isArray(availableComponents.assessments)
      ? availableComponents.assessments
      : availableComponents.assessments?.data && Array.isArray(availableComponents.assessments.data)
        ? availableComponents.assessments.data
        : [];
        
    const coachCohorts = Array.isArray(availableComponents.coachCohorts)
      ? availableComponents.coachCohorts
      : availableComponents.coachCohorts?.data && Array.isArray(availableComponents.coachCohorts.data)
        ? availableComponents.coachCohorts.data
        : [];
    
    const allComponents = [
      ...courses.map(c => ({
        type: "course" as const,
        id: c.id,
        title: c.title,
        duration: c.estimatedDuration || 60,
      })),
      ...webinars.map(w => ({
        type: "webinar" as const,
        id: w.id,
        title: w.title,
        duration: w.duration || 90,
      })),
      ...assessments.map(a => ({
        type: "assessment" as const,
        id: a.id,
        title: a.title,
        duration: a.duration || 30,
      })),
      ...coachCohorts.map(cc => ({
        type: "coaching_cohort" as const,
        id: cc.id,
        title: cc.name || cc.title,
        duration: cc.suggestedDuration || 60,
      }))
    ];

    // Filter out already added components
    const usedComponentIds = new Set(
      sequence.map(comp => `${comp.type}-${comp.componentId}`)
    );
    
    const availableOptions = allComponents.filter(
      comp => !usedComponentIds.has(`${comp.type}-${comp.id}`)
    );

    return (
      <Card className="border-dashed">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto">
              <Plus className="w-5 h-5 text-muted-foreground" />
            </div>
            {availableOptions.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Add components to {phaseId ? phases.find(p => p.id === phaseId)?.title : 'this learning path'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {availableOptions.slice(0, 6).map((component) => (
                    <Button
                      key={`${component.type}-${component.id}`}
                      variant="outline"
                      size="sm"
                      onClick={() => addComponent(
                        component.type,
                        component.id,
                        component.title,
                        component.duration
                      )}
                      disabled={disabled}
                      className="justify-start text-left h-auto p-2"
                    >
                      <div className="space-y-1">
                        <div className="font-medium text-xs">{component.title}</div>
                        <Badge variant="secondary" className="text-xs">
                          {component.type}
                        </Badge>
                      </div>
                    </Button>
                  ))}
                </div>
                {availableOptions.length > 6 && (
                  <p className="text-xs text-muted-foreground">
                    +{availableOptions.length - 6} more components available
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">No components available</p>
                <p className="text-xs text-muted-foreground">
                  All available components have been added to the learning path
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {phases.length > 0 && (
        <div className="flex items-center space-x-4">
          <Label>View phase:</Label>
          <Select value={selectedPhase} onValueChange={setSelectedPhase}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All phases</SelectItem>
              {phases.map((phase) => (
                <SelectItem key={phase.id} value={phase.id}>
                  {phase.title}
                </SelectItem>
              ))}
              {componentsByPhase.unassigned && (
                <SelectItem value="unassigned">Unassigned</SelectItem>
              )}
            </SelectContent>
          </Select>
        </div>
      )}

      <div className="space-y-8">
        {selectedPhase === "all" ? (
          // Show all phases
          Object.entries(componentsByPhase).map(([phaseId, phaseComponents]) => {
            const phase = phases.find(p => p.id === phaseId);
            const phaseTitle = phaseId === "unassigned" 
              ? "Unassigned Components" 
              : phase?.title || "All Components";

            return (
              <div key={phaseId} className="space-y-4">
                <div className="flex items-center space-x-2">
                  <h4 className="font-medium">{phaseTitle}</h4>
                  <Badge variant="outline">
                    {phaseComponents.length} components
                  </Badge>
                </div>
                
                <div className="space-y-4">
                  {phaseComponents
                    .sort((a, b) => a.order - b.order)
                    .map((component, index) => {
                      const globalIndex = sequence.findIndex(
                        c => c.componentId === component.componentId && c.type === component.type
                      );
                      return renderComponentCard(component, index, globalIndex);
                    })}
                  
                  {renderAddComponentSection(phaseId === "unassigned" ? undefined : phaseId)}
                </div>
              </div>
            );
          })
        ) : (
          // Show single phase
          <div className="space-y-4">
            {selectedPhase === "unassigned" ? (
              <>
                <div className="flex items-center space-x-2">
                  <AlertTriangle className="w-5 h-5 text-orange-500" />
                  <h4 className="font-medium">Unassigned Components</h4>
                  <Badge variant="outline">
                    {componentsByPhase.unassigned?.length || 0} components
                  </Badge>
                </div>
                <p className="text-sm text-muted-foreground">
                  These components haven't been assigned to any phase yet.
                </p>
              </>
            ) : (
              <div className="flex items-center space-x-2">
                <h4 className="font-medium">
                  {phases.find(p => p.id === selectedPhase)?.title}
                </h4>
                <Badge variant="outline">
                  {componentsByPhase[selectedPhase]?.length || 0} components
                </Badge>
              </div>
            )}

            <div className="space-y-4">
              {(componentsByPhase[selectedPhase] || [])
                .sort((a, b) => a.order - b.order)
                .map((component, index) => {
                  const globalIndex = sequence.findIndex(
                    c => c.componentId === component.componentId && c.type === component.type
                  );
                  return renderComponentCard(component, index, globalIndex);
                })}
              
              {renderAddComponentSection(selectedPhase === "unassigned" ? undefined : selectedPhase)}
            </div>
          </div>
        )}
      </div>

      {sequence.length === 0 && (
        <div className="text-center py-8 space-y-4">
          <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto">
            <Plus className="w-8 h-8 text-muted-foreground" />
          </div>
          <div>
            <h4 className="font-medium">No components added yet</h4>
            <p className="text-sm text-muted-foreground mt-1">
              Start building your learning path by adding courses, webinars, and assessments
            </p>
          </div>
        </div>
      )}
    </div>
  );
}