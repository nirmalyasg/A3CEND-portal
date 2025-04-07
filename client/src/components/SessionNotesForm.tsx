import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/hooks/use-auth';
import { useMutation, useQueryClient } from '@tanstack/react-query';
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
import { CalendarIcon, FileText, Link2, FileCheck } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import CourseBrowser from '@/components/CourseBrowser';

// Form schema for validation
const sessionNoteSchema = z.object({
  content: z.string()
    .min(3, "Note content must be at least 3 characters"),
  noteType: z.enum(['note', 'action_item', 'feedback', 'goal', 'progress', 'action_plan', 'review']),
  isPrivate: z.boolean().default(false),
  isAction: z.boolean().optional(),
  actionDueDate: z.date().optional().nullable(),
  resourceLink: z.string().url("Please enter a valid URL").optional().or(z.literal('')),
});

type SessionNoteFormValues = z.infer<typeof sessionNoteSchema>;

interface SessionNotesFormProps {
  sessionId: number;
  onSuccess?: () => void;
}

export default function SessionNotesForm({ sessionId, onSuccess }: SessionNotesFormProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Form setup with default values
  const form = useForm<SessionNoteFormValues>({
    resolver: zodResolver(sessionNoteSchema),
    defaultValues: {
      content: '',
      noteType: 'note',
      isPrivate: false,
      isAction: false,
      actionDueDate: null,
      resourceLink: '',
    },
  });

  // Watch the noteType value to conditionally show action item fields
  const noteType = form.watch('noteType');
  const isActionItem = noteType === 'action_item';
  
  // State for selected course resource
  const [selectedResource, setSelectedResource] = useState<{
    id: number;
    title: string;
    url: string;
    courseId: number;
    courseName: string;
  } | null>(null);
  
  // Handle when a resource is selected from the course browser
  const handleSelectResource = (resource: {
    id: number;
    title: string;
    url: string;
    courseId: number;
    courseName: string;
  }) => {
    setSelectedResource(resource);
    form.setValue('resourceLink', resource.url);
  };
  
  // Create note mutation
  const createMutation = useMutation({
    mutationFn: async (data: SessionNoteFormValues) => {
      try {
        // Transform data for API
        const payload = {
          ...data,
          sessionId,
          authorId: user?.id,
          actionDueDate: data.actionDueDate ? data.actionDueDate.toISOString() : undefined,
          // Set isAction based on noteType for backward compatibility
          isAction: data.noteType === 'action_item',
        };
        
        const response = await fetch(`/api/coaching-sessions/${sessionId}/notes`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
        
        const result = await response.json();
        
        if (!response.ok) {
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
        isPrivate: false,
        isAction: false,
        actionDueDate: null,
        resourceLink: '',
      });
      // Reset the selected resource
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
              <FormLabel>Content</FormLabel>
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
                  <FormControl>
                    <div className="flex items-center border rounded-md">
                      <Link2 className="mx-2 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="https://example.com/resource"
                        className="border-0"
                        {...field}
                      />
                    </div>
                  </FormControl>
                  <div className="mt-2">
                    <CourseBrowser 
                      onSelectResource={handleSelectResource}
                      buttonLabel="Browse Course Resources" 
                    />
                    
                    {selectedResource && (
                      <div className="mt-2 p-2 bg-blue-50 border border-blue-100 rounded flex items-start">
                        <FileCheck className="h-4 w-4 text-blue-600 mt-0.5 mr-2 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-medium truncate">{selectedResource.title}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            From: {selectedResource.courseName}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                  <FormDescription>
                    Add a URL to any relevant resource for this action item, or browse course resources.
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
    </Form>
  );
}