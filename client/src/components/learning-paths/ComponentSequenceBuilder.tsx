import { useState } from "react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { GripVertical, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

type ComponentType = 'course' | 'webinar' | 'assessment' | 'coaching_cohort';

interface ComponentItem {
  id: number;
  title?: string;
  name?: string;
  description: string;
}

interface ComponentSequenceBuilderProps {
  courses: any[];
  webinars: any[];
  assessments: any[];
  coachCohorts: any[];
}

export function ComponentSequenceBuilder({
  courses,
  webinars,
  assessments,
  coachCohorts
}: ComponentSequenceBuilderProps) {
  const { control, getValues, setValue } = useFormContext();
  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "components.sequence"
  });

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null) return;

    const rect = (e.target as HTMLElement).getBoundingClientRect();
    const y = e.clientY - rect.top;
    const threshold = rect.height / 2;

    if (y > threshold && index < fields.length - 1) {
      move(draggedIndex, index + 1);
      setDraggedIndex(index + 1);
    } else if (y <= threshold && index > 0) {
      move(draggedIndex, index - 1);
      setDraggedIndex(index - 1);
    }
  };

  const getItemsByType = (type: ComponentType): ComponentItem[] => {
    // Helper to check if an array is valid and has elements
    const isValidArray = (arr: any): boolean => {
      return arr && Array.isArray(arr) && arr.length > 0;
    };
    
    switch (type) {
      case 'course':
        // For courses, check all possible structures
        if (courses && 'data' in courses && isValidArray(courses.data)) {
          // If courses has data property (API response format)
          return courses.data.map((course: any) => ({
            id: course.id,
            title: course.title,
            description: course.description || ''
          }));
        } else if (isValidArray(courses)) {
          // If courses is a direct array
          return courses.map((course: any) => ({
            id: course.id,
            title: course.title,
            description: course.description || ''
          }));
        }
        console.log('Courses structure:', courses);
        return [];
        
      case 'webinar':
        if (isValidArray(webinars)) {
          return webinars.map((webinar: any) => ({
            id: webinar.id,
            title: webinar.title,
            description: webinar.description || ''
          }));
        }
        console.log('Webinars structure:', webinars);
        return [];
        
      case 'assessment':
        if (isValidArray(assessments)) {
          return assessments.map((assessment: any) => ({
            id: assessment.id,
            title: assessment.title,
            description: assessment.description || ''
          }));
        }
        console.log('Assessments structure:', assessments);
        return [];
        
      case 'coaching_cohort':
        if (isValidArray(coachCohorts)) {
          return coachCohorts.map((cohort: any) => ({
            id: cohort.id,
            name: cohort.name,
            description: cohort.description || ''
          }));
        }
        console.log('Coach cohorts structure:', coachCohorts);
        return [];
        
      default:
        return [];
    }
  };

  const handleItemSelect = (index: number, itemId: string, type: ComponentType) => {
    const items = getItemsByType(type);
    const selectedItem = items.find(item => item.id === parseInt(itemId));
    if (selectedItem) {
      // Use setValue to update form values
      setValue(`components.sequence.${index}.componentId`, selectedItem.id);
      setValue(`components.sequence.${index}.componentTitle`, selectedItem.title || selectedItem.name || '');
      
      // Store the component URL for navigation
      let componentUrl = '';
      switch(type) {
        case 'course':
          componentUrl = `/courses/${itemId}`;
          break;
        case 'webinar':
          componentUrl = `/webinars/${itemId}`;
          break;
        case 'assessment':
          componentUrl = `/assessments/${itemId}`;
          break;
        case 'coaching_cohort':
          componentUrl = `/coaching/cohorts/${itemId}`;
          break;
      }
      setValue(`components.sequence.${index}.componentUrl`, componentUrl);
    }
  };

  return (
    <div className="space-y-4">
      {fields.map((field, index) => (
        <Card
          key={field.id}
          className="p-4"
          draggable
          onDragStart={() => handleDragStart(index)}
          onDragOver={(e) => handleDragOver(e, index)}
          onDragEnd={() => setDraggedIndex(null)}
        >
          <div className="flex items-center gap-4">
            <GripVertical className="h-5 w-5 cursor-move text-muted-foreground" />
            <div className="flex-1 grid grid-cols-3 gap-4">
              <FormField
                control={control}
                name={`components.sequence.${index}.type`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(value);
                        // Reset component fields when type changes
                        setValue(`components.sequence.${index}.componentId`, undefined);
                        setValue(`components.sequence.${index}.componentTitle`, '');
                      }} 
                      value={field.value}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="course">Course</SelectItem>
                        <SelectItem value="webinar">Webinar</SelectItem>
                        <SelectItem value="assessment">Assessment</SelectItem>
                        <SelectItem value="coaching_cohort">Coaching Cohort</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name={`components.sequence.${index}.componentId`}
                render={({ field }) => {
                  // Get the component type to customize label & placeholder
                  const componentType = getValues(`components.sequence.${index}.type`);
                  let labelText = "Select Component";
                  let placeholderText = "Select component";
                  
                  // Customize based on component type
                  switch(componentType) {
                    case 'course':
                      labelText = "Select Course";
                      placeholderText = "Select a course";
                      break;
                    case 'webinar':
                      labelText = "Select Webinar";
                      placeholderText = "Select a webinar";
                      break;
                    case 'assessment':
                      labelText = "Select Assessment";
                      placeholderText = "Select an assessment";
                      break;
                    case 'coaching_cohort':
                      labelText = "Select Coaching Cohort";
                      placeholderText = "Select a coaching cohort";
                      break;
                  }
                  
                  return (
                    <FormItem className="col-span-2">
                      <FormLabel>{labelText}</FormLabel>
                      <Select 
                        onValueChange={(value) => {
                          field.onChange(parseInt(value));
                          handleItemSelect(index, value, getValues(`components.sequence.${index}.type`));
                        }}
                        value={field.value?.toString()}
                        disabled={!componentType}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder={placeholderText} />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {getItemsByType(componentType as ComponentType).length > 0 ? (
                            getItemsByType(componentType as ComponentType).map((item) => (
                              <SelectItem key={item.id} value={item.id.toString()}>
                                {item.title || item.name}
                              </SelectItem>
                            ))
                          ) : (
                            <SelectItem value="-1" disabled={true}>
                              No {componentType?.replace('_', ' ') || "items"} available
                            </SelectItem>
                          )}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  );
                }}
              />

              <div className="col-span-3 flex items-center space-x-2 pt-2">
                <FormField
                  control={control}
                  name={`components.sequence.${index}.requiredForCompletion`}
                  render={({ field }) => (
                    <FormItem className="flex items-center space-x-2">
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                      <FormLabel className="m-0">Required for completion</FormLabel>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Component title is automatically set when an item is selected */}
              <input 
                type="hidden" 
                name={`components.sequence.${index}.componentTitle`} 
                value={getValues(`components.sequence.${index}.componentTitle`) || ''} 
              />
              
              {/* Component URL for navigation */}
              <input 
                type="hidden" 
                name={`components.sequence.${index}.componentUrl`} 
                value={getValues(`components.sequence.${index}.componentUrl`) || ''} 
              />
              
              {/* Add hidden duration field as requested to be removed from UI but still needed in form */}
              <input 
                type="hidden" 
                name={`components.sequence.${index}.estimatedDuration`} 
                value={getValues(`components.sequence.${index}.estimatedDuration`) || 60} 
              />
              
              {/* Display link to component details if available */}
              {getValues(`components.sequence.${index}.componentId`) && (
                <div className="col-span-3 flex items-center gap-2 text-sm text-blue-600">
                  <Link 
                    to={getValues(`components.sequence.${index}.componentUrl`) || '#'} 
                    className="flex items-center gap-1 hover:underline"
                    target="_blank"
                  >
                    <ExternalLink size={14} />
                    View {getValues(`components.sequence.${index}.type`)} details
                  </Link>
                </div>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="shrink-0"
              onClick={() => remove(index)}
            >
              ✕
            </Button>
          </div>
        </Card>
      ))}

      <Button
        type="button"
        variant="outline"
        onClick={() => append({
          type: undefined,
          componentId: undefined,
          componentTitle: '',
          componentUrl: '',
          requiredForCompletion: false,
          estimatedDuration: 60
        })}
      >
        Add Component
      </Button>
    </div>
  );
}