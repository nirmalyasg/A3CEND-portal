import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { apiRequest } from '@/lib/queryClient';

// Schema for form validation
const respondentSchema = z.object({
  respondentName: z.string().min(2, { message: 'Name must be at least 2 characters' }),
  respondentEmail: z.string().email({ message: 'Please enter a valid email address' }),
  relationship: z.string().min(1, { message: 'Please select a relationship' })
});

type RespondentFormValues = z.infer<typeof respondentSchema>;

// Relationship options
const RELATIONSHIP_OPTIONS = [
  { value: 'manager', label: 'Manager' },
  { value: 'peer', label: 'Peer' },
  { value: 'direct_report', label: 'Direct Report' },
  { value: 'self', label: 'Self' },
  { value: 'other', label: 'Other' }
];

interface RespondentFormProps {
  assessmentAssignmentId: number;
  onSuccess: () => void;
}

export function RespondentForm({ assessmentAssignmentId, onSuccess }: RespondentFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const queryClient = useQueryClient();

  const form = useForm<RespondentFormValues>({
    resolver: zodResolver(respondentSchema),
    defaultValues: {
      respondentName: '',
      respondentEmail: '',
      relationship: ''
    }
  });

  const onSubmit = async (values: RespondentFormValues) => {
    setIsSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      console.log(`Adding respondent to assignment ${assessmentAssignmentId}:`, values);
      const response = await apiRequest(`/api/assessments-360/assignments/${assessmentAssignmentId}/respondents`, {
        method: 'POST',
        body: JSON.stringify(values)
      });

      if (response.success) {
        setSuccess(`Invitation sent to ${values.respondentName}!`);
        form.reset({
          respondentName: '',
          respondentEmail: '',
          relationship: ''
        });
        
        // Invalidate query cache to refresh the respondent list
        console.log('Invalidating respondent list query cache');
        queryClient.invalidateQueries({ 
          queryKey: ['/api/assessments-360/assignments', assessmentAssignmentId, 'respondents'] 
        });
        
        // Also invalidate the parent assignment query to ensure all data is fresh
        queryClient.invalidateQueries({ 
          queryKey: ['/api/assessments-360/assignments', assessmentAssignmentId] 
        });
        
        onSuccess();
      } else {
        setError(response.error || 'Failed to add respondent');
      }
    } catch (err) {
      setError('An error occurred while adding the respondent. Please try again.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 bg-white rounded-lg shadow">
      <h3 className="text-xl font-semibold mb-2">Add Respondent</h3>
      <p className="text-gray-500 mb-4">Invite colleagues to provide feedback for this assessment</p>

      {error && (
        <Alert variant="destructive" className="mb-4">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="mb-4 bg-green-50 text-green-700 border-green-200">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="respondentName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Name</FormLabel>
                <FormControl>
                  <Input placeholder="John Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="respondentEmail"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input placeholder="john.doe@example.com" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="relationship"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Relationship</FormLabel>
                <Select 
                  onValueChange={field.onChange} 
                  defaultValue={field.value}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select relationship" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {RELATIONSHIP_OPTIONS.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <Button 
            type="submit" 
            className="bg-primary text-white mt-4" 
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <LoadingSpinner size="sm" color="white" className="mr-2" />
                Sending invitation...
              </>
            ) : (
              'Add Respondent'
            )}
          </Button>
        </form>
      </Form>
    </div>
  );
}