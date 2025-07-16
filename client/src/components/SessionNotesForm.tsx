import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { CalendarIcon, ChevronLeftIcon, FileText, Link2, Search, ClipboardList } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { NoteTemplateSelector } from '@/components/NoteTemplateSelector';

// Form schema for validation - matches the server-side schema
const sessionNoteSchema = z.object({
  content: z.string()
    .min(3, "Note content must be at least 3 characters"),
  noteType: z.enum(['note', 'key_point', 'action_item', 'feedback', 'goal', 'progress', 'action_plan', 'review']),
  progressStage: z.number().default(1),
  timestamp: z.date().default(() => new Date()),
  isPrivate: z.boolean().default(false),
  isAction: z.boolean().default(false),
  actionDueDate: z.date().optional().nullable(),
  actionAssignee: z.string().optional(),
  actionCompleted: z.boolean().default(false),
  resourceLink: z.string().optional().or(z.literal('')),
  sessionStructure: z.any().optional(),
});

type SessionNoteFormValues = z.infer<typeof sessionNoteSchema>;

interface SessionNotesFormProps {
  sessionId: number;
  onSuccess?: () => void;
}

interface Course {
  id: number;
  title: string;
  description: string;
  category: string;
  format?: string;
  difficulty?: string;
  estimatedDuration?: number;
  isActive?: boolean;
}

interface CourseContent {
  id: number;
  courseId: number;
  title: string;
  description: string;
  url: string;
  content_type: string;
}

export default function SessionNotesForm({ sessionId, onSuccess }: SessionNotesFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isCourseBrowserOpen, setIsCourseBrowserOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedResource, setSelectedResource] = useState<CourseContent | null>(null);
  const [isTemplatesSelectorOpen, setIsTemplatesSelectorOpen] = useState(false);
  
  // Form setup with default values
  const form = useForm<SessionNoteFormValues>({
    resolver: zodResolver(sessionNoteSchema),
    defaultValues: {
      content: '',
      noteType: 'note',
      progressStage: 1,
      timestamp: new Date(),
      isPrivate: false,
      isAction: false,
      actionDueDate: null,
      actionAssignee: undefined,
      actionCompleted: false,
      resourceLink: '',
    },
  });

  // Watch the noteType value to conditionally show action item fields
  const noteType = form.watch('noteType');
  const isActionItem = noteType === 'action_item';
  
  // Fetch courses for the resource browser
  const { data: courses } = useQuery({
    queryKey: ['/api/courses'],
    queryFn: async () => {
      const response = await fetch('/api/courses');
      if (!response.ok) {
        throw new Error('Failed to fetch courses');
      }
      const data = await response.json();
      return data.data || [];
    },
    enabled: isCourseBrowserOpen, // Only fetch when browser is open
  });

  // State for selected course
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);

  // Fetch course content for a specific course
  const { data: courseContents, refetch: refetchCourseContents } = useQuery({
    queryKey: ['/api/course-content/search', searchQuery, selectedCourse],
    queryFn: async () => {
      console.log('Fetching course content with query:', searchQuery, 'course:', selectedCourse);
      
      let url = '/api/course-content/search';
      const params = new URLSearchParams();
      
      if (searchQuery && searchQuery.length > 2) {
        params.append('query', searchQuery);
      }
      
      if (selectedCourse) {
        params.append('courseId', selectedCourse.toString());
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      const response = await fetch(url);
      if (!response.ok) {
        console.error('Failed to fetch course content:', await response.text());
        throw new Error('Failed to fetch course content');
      }
      const data = await response.json();
      console.log('Course content response:', data);
      return data.data || [];
    },
    enabled: isCourseBrowserOpen && (!!selectedCourse || searchQuery.length > 2), 
  });
  
  // Create note mutation
  const createMutation = useMutation({
    mutationFn: async (data: SessionNoteFormValues) => {
      try {
        // Transform data for API
        const payload = {
          sessionId,
          authorId: user?.id,
          content: data.content,
          noteType: data.noteType,
          progressStage: data.progressStage || 1,
          timestamp: data.timestamp ? data.timestamp.toISOString() : new Date().toISOString(),
          isPrivate: data.isPrivate || false,
          isAction: data.noteType === 'action_item',
          actionDueDate: data.actionDueDate ? data.actionDueDate.toISOString() : undefined,
          actionAssignee: data.actionAssignee,
          actionCompleted: data.actionCompleted || false,
          resourceLink: data.resourceLink || '',
          sessionStructure: data.sessionStructure || null
        };
        
        console.log('Submitting note with payload:', payload);
        
        const response = await fetch(`/api/coaching-sessions/${sessionId}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        
        const result = await response.json();
        
        if (!response.ok) {
          console.error('API error response:', result);
          throw new Error(result.message || 'Failed to create note');
        }
        
        return result;
      } catch (error) {
        console.error('Error creating session note:', error);
        throw error;
      }
    },
    onSuccess: () => {
      // Invalidate and refetch the session notes
      queryClient.invalidateQueries({ queryKey: [`/api/coaching-sessions/${sessionId}/notes`] });
      // Show success message
      toast({
        title: 'Note added successfully',
        description: 'Your note has been added to the session.',
      });
      // Reset form
      form.reset({
        content: '',
        noteType: 'note',
        progressStage: 1,
        timestamp: new Date(),
        isPrivate: false,
        isAction: false,
        actionDueDate: null,
        actionAssignee: undefined,
        actionCompleted: false,
        resourceLink: '',
      });
      // Reset selected resource
      setSelectedResource(null);
      // Call onSuccess callback if provided
      if (onSuccess) {
        onSuccess();
      }
    },
    onError: (error: Error) => {
      toast({
        title: 'Failed to add note',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
  
  const handleSearch = () => {
    if (searchQuery.length > 2) {
      refetchCourseContents();
    }
  };
  
  const selectResource = (content: CourseContent) => {
    setSelectedResource(content);
    form.setValue('resourceLink', content.url);
    setIsCourseBrowserOpen(false);
  };
  
  const handleTemplateSelect = (template: any, filledData: any) => {
    // Convert template structure to note content
    let noteContent = '';
    
    if (template.templateType === 'structured' && template.content.sections) {
      // Format structured template data
      noteContent = template.content.sections
        .map((section: any) => {
          const value = filledData[section.id] || '';
          return `**${section.title}**\n${value}\n`;
        })
        .join('\n');
    } else if (template.templateType === 'checklist' && template.content.checklistItems) {
      // Format checklist template data
      noteContent = `**${template.title}**\n\n`;
      noteContent += template.content.checklistItems
        .map((item: any) => {
          const checked = filledData[item.id] || item.checked;
          return `${checked ? '☑' : '☐'} ${item.text}`;
        })
        .join('\n');
    } else if (template.templateType === 'freeform') {
      // Format freeform template data
      noteContent = filledData.freeformContent || '';
    }
    
    // Set the form content
    form.setValue('content', noteContent);
    
    // Set appropriate note type based on template category
    const noteTypeMap: Record<string, string> = {
      'coaching_summary': 'note',
      'feedback_report': 'feedback',
      'action_plan': 'action_plan',
      'progress_review': 'progress',
      'custom': 'note'
    };
    
    const noteType = noteTypeMap[template.category] || 'note';
    form.setValue('noteType', noteType);
    
    // If it's an action plan, set it as an action item
    if (template.category === 'action_plan') {
      form.setValue('isAction', true);
    }
    
    // Close the template selector
    setIsTemplatesSelectorOpen(false);
  };
  
  const onSubmit = (data: SessionNoteFormValues) => {
    createMutation.mutate(data);
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="noteType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select the type of note" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="note">General Note</SelectItem>
                  <SelectItem value="action_item">Action Item</SelectItem>
                  <SelectItem value="key_point">Key Point</SelectItem>
                  <SelectItem value="feedback">Feedback</SelectItem>
                  <SelectItem value="goal">Goal</SelectItem>
                  <SelectItem value="progress">Progress Update</SelectItem>
                  <SelectItem value="action_plan">Action Plan</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                </SelectContent>
              </Select>
              <FormDescription>
                Select the type of note to categorize it properly.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center justify-between">
                <FormLabel>Content</FormLabel>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsTemplatesSelectorOpen(true)}
                  className="flex items-center gap-2"
                >
                  <ClipboardList className="h-4 w-4" />
                  Use Template
                </Button>
              </div>
              <FormControl>
                <Textarea
                  placeholder="Enter your note here..."
                  className="min-h-[120px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        {isActionItem && (
          <>
            <FormField
              control={form.control}
              name="actionDueDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Due Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Select a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value || undefined}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormDescription>
                    Select when this action item needs to be completed.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="resourceLink"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Resource Link (Optional)</FormLabel>
                  <div className="flex gap-2">
                    <FormControl>
                      <div className="flex items-center border rounded-md flex-1">
                        <Link2 className="mx-2 h-4 w-4 text-muted-foreground" />
                        <Input
                          placeholder="https://example.com/resource"
                          className="border-0"
                          {...field}
                        />
                      </div>
                    </FormControl>
                    
                    <Dialog open={isCourseBrowserOpen} onOpenChange={setIsCourseBrowserOpen}>
                      <DialogTrigger asChild>
                        <Button 
                          type="button" 
                          variant="outline"
                          onClick={() => setIsCourseBrowserOpen(true)}
                        >
                          Browse Courses
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[800px] max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>
                            {selectedCourse 
                              ? "Select Course Resource" 
                              : "Select a Course"}
                          </DialogTitle>
                        </DialogHeader>
                        
                        <div className="mt-4">
                          <div className="flex gap-2 mb-4">
                            {selectedCourse && (
                              <Button 
                                type="button" 
                                variant="ghost" 
                                onClick={() => {
                                  setSelectedCourse(null);
                                  setSearchQuery('');
                                }}
                                className="mr-2"
                              >
                                <ChevronLeftIcon className="h-4 w-4 mr-2" />
                                Back to Courses
                              </Button>
                            )}
                            
                            <Input
                              placeholder={selectedCourse ? "Search for resources..." : "Search for courses..."}
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="flex-1"
                            />
                            <Button type="button" onClick={handleSearch}>
                              <Search className="h-4 w-4 mr-2" />
                              Search
                            </Button>
                          </div>
                          
                          {!selectedCourse ? (
                            // Show courses
                            <div className="grid gap-4">
                              {courses?.length > 0 ? (
                                courses.map((course: Course) => (
                                  <Card 
                                    key={course.id} 
                                    className="cursor-pointer hover:bg-slate-50" 
                                    onClick={() => {
                                      setSelectedCourse(course.id);
                                      setSearchQuery('');
                                    }}
                                  >
                                    <CardHeader className="py-3">
                                      <div className="flex items-start justify-between">
                                        <CardTitle className="text-base">{course.title}</CardTitle>
                                        <Badge variant="outline">{course.category || 'Course'}</Badge>
                                      </div>
                                      <CardDescription>{course.description}</CardDescription>
                                    </CardHeader>
                                  </Card>
                                ))
                              ) : (
                                <div className="text-center p-4 text-muted-foreground">
                                  {searchQuery.length > 0 
                                    ? "No matching courses found. Try a different search term." 
                                    : "Loading available courses..."}
                                </div>
                              )}
                            </div>
                          ) : (
                            // Show course contents
                            <div className="grid gap-4">
                              {courseContents?.length > 0 ? (
                                courseContents.map((content: CourseContent) => (
                                  <Card key={content.id} className="cursor-pointer hover:bg-slate-50" onClick={() => selectResource(content)}>
                                    <CardHeader className="py-3">
                                      <div className="flex items-start justify-between">
                                        <CardTitle className="text-base">{content.title}</CardTitle>
                                        <Badge variant="outline">{content.content_type || 'Resource'}</Badge>
                                      </div>
                                      <CardDescription>{content.description}</CardDescription>
                                    </CardHeader>
                                  </Card>
                                ))
                              ) : (
                                <div className="text-center p-4 text-muted-foreground">
                                  {searchQuery.length > 0 
                                    ? "No matching resources found. Try a different search term." 
                                    : "No resources available for this course."}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  
                  {selectedResource && (
                    <div className="mt-2 p-2 bg-slate-50 rounded-md">
                      <div className="font-medium text-sm">{selectedResource.title}</div>
                      <div className="text-xs text-muted-foreground truncate">{selectedResource.url}</div>
                    </div>
                  )}
                  
                  <FormDescription>
                    Add a URL to any relevant resource for this action item.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
        
        <FormField
          control={form.control}
          name="isPrivate"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
              <FormControl>
                <Checkbox
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
              <div className="space-y-1 leading-none">
                <FormLabel>Private Note</FormLabel>
                <FormDescription>
                  If checked, only you will be able to see this note.
                </FormDescription>
              </div>
            </FormItem>
          )}
        />
        
        <Button 
          type="submit" 
          className="w-full"
          disabled={createMutation.isPending}
        >
          {createMutation.isPending ? 'Adding Note...' : 'Add Note'}
        </Button>
      </form>
      
      <NoteTemplateSelector
        isOpen={isTemplatesSelectorOpen}
        setIsOpen={setIsTemplatesSelectorOpen}
        onSelectTemplate={handleTemplateSelect}
        onCancel={() => setIsTemplatesSelectorOpen(false)}
      />
    </Form>
  );
}