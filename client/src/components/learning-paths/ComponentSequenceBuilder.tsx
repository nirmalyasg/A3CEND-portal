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
    switch (type) {
      case 'course':
        return Array.isArray(courses) ? courses.map(course => ({
          id: course.id,
          title: course.title,
          description: course.description
        })) : [];
      case 'webinar':
        return Array.isArray(webinars) ? webinars.map(webinar => ({
          id: webinar.id,
          title: webinar.title,
          description: webinar.description
        })) : [];
      case 'assessment':
        return Array.isArray(assessments) ? assessments.map(assessment => ({
          id: assessment.id,
          title: assessment.title,
          description: assessment.description
        })) : [];
      case 'coaching_cohort':
        return Array.isArray(coachCohorts) ? coachCohorts.map(cohort => ({
          id: cohort.id,
          name: cohort.name,
          description: cohort.description
        })) : [];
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
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select {getValues(`components.sequence.${index}.type`) || "Component"}</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(parseInt(value));
                        handleItemSelect(index, value, getValues(`components.sequence.${index}.type`));
                      }}
                      value={field.value?.toString()}
                      disabled={!getValues(`components.sequence.${index}.type`)}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={`Select ${getValues(`components.sequence.${index}.type`) || "component"}`} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {getItemsByType(getValues(`components.sequence.${index}.type`) as ComponentType).length > 0 ? (
                          getItemsByType(getValues(`components.sequence.${index}.type`) as ComponentType).map((item) => (
                            <SelectItem key={item.id} value={item.id.toString()}>
                              {item.title || item.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="-1" disabled={true}>
                            No {getValues(`components.sequence.${index}.type`) || "items"} available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={control}
                name={`components.sequence.${index}.estimatedDuration`}
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duration (minutes)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        onChange={e => field.onChange(parseInt(e.target.value))}
                        min={1}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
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