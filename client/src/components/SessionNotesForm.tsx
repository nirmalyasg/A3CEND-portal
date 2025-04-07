import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { 
  Popover, 
  PopoverContent, 
  PopoverTrigger 
} from '@/components/ui/popover';
import { Badge } from '@/components/ui/badge';
import { 
  CalendarIcon, 
  LinkIcon, 
  BookOpen,
  Plus 
} from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import CourseBrowser from './CourseBrowser';

interface SessionNotesFormProps {
  sessionId: number;
}

interface Resource {
  id: number;
  title: string;
  url: string;
  courseId: number;
  courseName: string;
  type: string;
}

// Form schema validation
const formSchema = z.object({
  content: z.string().min(1, 'Note content is required'),
  noteType: z.string({
    required_error: 'Please select a note type',
  }),
  isPrivate: z.boolean().default(false),
  actionDueDate: z.date().nullable().optional(),
  actionAssignee: z.string().nullable().optional(),
});

export default function SessionNotesForm({ sessionId }: SessionNotesFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  
  // Initialize form
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      content: '',
      noteType: 'note',
      isPrivate: false,
      actionDueDate: null,
      actionAssignee: '',
    },
  });
  
  // Watch for note type changes to conditionally render fields
  const noteType = form.watch('noteType');
  const isActionItem = noteType === 'action_item';
  
  // Handle form submission
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    try {
      // Prepare the data for submission
      const submitData = {
        ...values,
        sessionId,
        resourceLink: selectedResource?.url || null,
      };
      
      // Submit the form
      await apiRequest('/api/coaching-sessions/notes', {
        method: 'POST',
        data: submitData,
      });
      
      // Reset form and selected resource
      form.reset();
      setSelectedResource(null);
      
      // Invalidate queries to refetch session notes
      queryClient.invalidateQueries({
        queryKey: [`/api/coaching-sessions/${sessionId}/notes`],
      });
      
      // Show success toast
      toast({
        title: 'Note Added',
        description: 'Your note has been successfully added to the session.',
      });
    } catch (error) {
      console.error('Error adding note:', error);
      toast({
        title: 'Error',
        description: 'Failed to add note. Please try again.',
        variant: 'destructive',
      });
    }
  };
  
  // Handle resource selection
  const handleResourceSelect = (resource: Resource) => {
    setSelectedResource(resource);
    setResourceDialogOpen(false);
    toast({
      title: 'Resource Added',
      description: `"${resource.title}" has been attached to your note.`,
    });
  };
  
  // Clear selected resource
  const clearSelectedResource = () => {
    setSelectedResource(null);
  };
  
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="noteType"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note Type</FormLabel>
              <Select 
                onValueChange={field.onChange} 
                defaultValue={field.value}
              >
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a note type" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="note">General Note</SelectItem>
                  <SelectItem value="action_item">Action Item</SelectItem>
                  <SelectItem value="feedback">Feedback</SelectItem>
                  <SelectItem value="goal">Goal</SelectItem>
                  <SelectItem value="progress">Progress Update</SelectItem>
                </SelectContent>
              </Select>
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
                  placeholder="Enter your notes here..." 
                  className="min-h-[120px] resize-y"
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
                  <FormLabel>Due Date (Optional)</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "pl-3 text-left font-normal",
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
                        disabled={(date) => date < new Date()}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="actionAssignee"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Assignee (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Name of the person assigned to this task" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}
        
        {/* Resources Dialog */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <FormLabel className="text-sm">Attach Resource (Optional)</FormLabel>
            
            <Dialog open={resourceDialogOpen} onOpenChange={setResourceDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Browse Resources
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                  <DialogTitle>Select a Resource</DialogTitle>
                  <DialogDescription>
                    Browse and select a course or content to attach to this note.
                  </DialogDescription>
                </DialogHeader>
                <div className="py-4">
                  <CourseBrowser onSelectResource={handleResourceSelect} />
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          {selectedResource && (
            <div className="border rounded-md p-3 mb-4 bg-muted/30">
              <div className="flex justify-between items-start">
                <div className="flex items-start space-x-3">
                  <BookOpen className="h-5 w-5 mt-0.5 text-primary/70 flex-shrink-0" />
                  <div>
                    <div className="font-medium">{selectedResource.title}</div>
                    <div className="text-sm text-muted-foreground mt-1">{selectedResource.courseName}</div>
                    <div className="flex mt-2 space-x-2">
                      <Badge variant="outline" className="text-xs">
                        {selectedResource.type || 'Resource'}
                      </Badge>
                      <a 
                        href={selectedResource.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-xs flex items-center text-primary hover:underline"
                      >
                        <LinkIcon className="h-3 w-3 mr-1" />
                        View Resource
                      </a>
                    </div>
                  </div>
                </div>
                <Button 
                  variant="ghost" 
                  size="sm"
                  onClick={clearSelectedResource}
                  className="text-xs h-8"
                >
                  Remove
                </Button>
              </div>
            </div>
          )}
        </div>
        
        <FormField
          control={form.control}
          name="isPrivate"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
              <div className="space-y-0.5">
                <FormLabel>Private Note</FormLabel>
                <FormDescription>
                  Private notes are only visible to you
                </FormDescription>
              </div>
              <FormControl>
                <Switch
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              </FormControl>
            </FormItem>
          )}
        />
        
        <Button type="submit" className="w-full">
          Add Note
        </Button>
      </form>
    </Form>
  );
}