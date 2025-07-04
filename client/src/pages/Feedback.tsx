import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { useLocation } from "react-router-dom";
import { useMutation,useQuery } from "@tanstack/react-query";
import { InsertSessionFeedback } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { RecommendationForm } from "@/pages/coach-dashboard-updated";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
const feedbackSchema = z.object({
  overallRating: z.number().int().positive().min(1).max(5),
  clarityRating: z.number().int().positive().min(1).max(5).optional(),
  helpfulnessRating: z.number().int().positive().min(1).max(5).optional(),
  punctualityRating: z.number().int().positive().min(1).max(5).optional(),
  comment: z.string().max(1000).optional(),
  isAnonymous: z.boolean().default(false),
});

type FeedbackFormValues = z.infer<typeof feedbackSchema>;

export function SessionFeedback() {
  const { user } = useAuth();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const sessionId = queryParams.get("sid");
  const { toast } = useToast();
  const form = useForm<FeedbackFormValues>({
    resolver: zodResolver(feedbackSchema),
    defaultValues: {
      overallRating: 5,
      isAnonymous: false,
    },
  });
  const { data: session } = useQuery<
    ApiResponse<{ success: boolean; data: Record<string, any>[] | null }>
  >({
    queryKey: ["/api/feedback/session/:id", sessionId],
    queryFn: () =>
      fetch(`/api/feedback/session/${sessionId}`).then((res) =>
        res.json(),
      ),
    enabled: !!sessionId,
  });

  console.log(session)

  const insertFeedbackMutation = useMutation({
    mutationFn: async ({ payload }: { payload: InsertSessionFeedback }) => {
      const response = await fetch("/api/feedback", {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "application/json" },
      });
      const res= await response.json()
       if (!res?.success) {
        throw new Error(res?.error||res?.message||"Failed to save feedback");
      }

      return res
    },
    onSuccess: () => {
      // Refetch notes data after successful update

      toast({
        title: "Feedback saved",
        description: "Your Feedback has been saved successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Failed to save Feedback",
        description: error?.message,
        variant: "destructive",
      });
    },
  });

   const onSubmit = async (data: FeedbackFormValues) => {
    
    const userId = user?.id;
    if (!sessionId || !userId) {
    toast({
        title: "Invalid Session",
        description: "Please login or try again later",
        variant: "destructive",
      });
      return;
    }
     if(isNaN(parseInt(sessionId, 10))){
     return toast({
        title: "Invalid Session",
        description: "Please login or try again later",
        variant: "destructive",
      });
    }
    const payload = {
      ...data,
      sessionId: parseInt(sessionId, 10),
      userId,
    };

    // Replace with actual API call
    insertFeedbackMutation.mutate({ payload });
  };

  return (
    <DashboardLayout>
      <Card className="max-w-xl mx-auto border-0">
<Tabs defaultValue="review" className="">
        <TabsList className="grid grid-cols-2">
          <TabsTrigger value="review">Session Review</TabsTrigger>
          <TabsTrigger value="recommendation">Coach Recommendation</TabsTrigger>
        </TabsList>
        <TabsContent value="review">
          <Card className="max-w-xl mx-auto mt-4">
            <CardHeader>
              <CardTitle>
                Session Feedback
                <p className="text-muted-foreground text-sm font-normal mt-1">
                  Please share your feedback for the session.
                </p>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="overallRating"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Overall how was the session? *</FormLabel>
                        <FormControl>
                          <RatingSelector
                            value={field.value}
                            onChange={field.onChange}
                            label="Boring"
                            label2="Fantastic"
                            className="mt-2"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Optional Ratings */}
                  {["clarity", "helpfulness", "punctuality"].map((field) => (
                    <FormField
                      key={field}
                      control={form.control}
                      name={`${field}Rating` as const}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="capitalize">
                            {field.name.replace("Rating", "")} Rating
                          </FormLabel>
                          <FormControl>
                            <RatingSelector
                              value={field.value}
                              onChange={field.onChange}
                              className="mt-2"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  ))}

                  {/* Comment */}
                  <FormField
                    control={form.control}
                    name="comment"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Comments</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Share your thoughts about the session..."
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  {/* Anonymous Option */}
                  {/* <FormField
                    control={form.control}
                    name="isAnonymous"
                    render={({ field }) => (
                      <FormItem className="flex items-center space-x-2 space-y-0">
                        <FormControl>
                          <input
                            type="checkbox"
                            checked={field.value}
                            onChange={field.onChange}
                            id="isAnonymous"
                          />
                        </FormControl>
                        <FormLabel htmlFor="isAnonymous">
                          Submit anonymously
                        </FormLabel>
                        <FormMessage />
                      </FormItem>
                    )}
                  /> */}
                  {/* Overall Rating */}
                  {/* <div>
                <Label className="capitalize">Overall how was the event? *</Label>
                <Controller
                  disabled={insertFeedbackMutation.isPending}
                  control={form.control}
                  name="overallRating"
                  render={({ field }) => (
                    <RatingSelector value={parseInt(field.value)} onChange={field.onChange} label="Boring" label2='Fantastic'className="mt-2"/>
                  )}
                />
              </div> */}

                  {/* Optional Ratings */}
                  {/* {['clarity', 'helpfulness', 'punctuality'].map((field) => (
                <div key={field}>
                  <Label className="capitalize mb-2">{field} Rating</Label>
                  <Controller
                  disabled={insertFeedbackMutation.isPending}
                    control={form.control}
                    name={`${field as 'clarity'|'helpfulness'| 'punctuality'}Rating` as const}
                    render={({ field }) => (
                      <RatingSelector value={field.value&&parseInt(field.value)} onChange={field.onChange} className="mt-2"/>
                    )}
                  />
                </div>
              ))} */}

                  {/* Comment */}
                  {/* <div>
                <Label htmlFor="comment">Comments</Label>
                <Textarea
                  disabled={insertFeedbackMutation.isPending}
          id="comment"
                  placeholder="Share your thoughts about the session..."
                  {...form.register('comment')}
                />
              </div>
          */}
                  {/* Anonymous Option */}
                  {/* <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="isAnonymous"
                  {...form.register('isAnonymous')}
                />
                <Label htmlFor="isAnonymous">Submit anonymously</Label>
              </div> */}

                  {/* Submit Button */}
                  <Button type="submit" disabled={insertFeedbackMutation.isPending}>
                    {insertFeedbackMutation.isPending ? (
                      <LoadingSpinner size="sm" className="mr-2" />
                    ) : null}
                    Submit Feedback
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="recommendation">
          <Card className="max-w-xl mx-auto mt-4">
          <RecommendationForm
            coachId={session?.data?.coachId}
            />
          </Card>
        </TabsContent>
      </Tabs>
        </Card>

    </DashboardLayout>
  );
}
import { cn } from "@/lib/utils";
import { useState } from "react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";

type RatingSelectorProps = {
  value?: number;
  onChange: (val: number) => void;
  label?: string;
  label2?: string;
  rating?: number;
  className?: string;
};

export function RatingSelector({
  value = 0,
  onChange,
  label,
  label2,
  rating,
  className,
}: RatingSelectorProps) {
  return (
    <div className={cn("flex flex-col max-w-xs", className)}>
      <div className="flex gap-4 w-full justify-between">
        {Array.from({ length: rating ?? 5 }, (_, i) => {
          const num = i + 1;
          const isSelected = value === num;
          return (
            <>
              {/* <Button 
                key={num}
                type="button"
                onClick={() => onChange(num)}
                variant={isSelected?'default':'outline'} className='rounded-full'>{num}</Button> */}

              <button
                key={num}
                type="button"
                onClick={() => onChange(num)}
                className={cn(
                  "w-10 h-10 rounded-full border text-sm font-medium transition-colors",
                  isSelected
                    ? "bg-blue-500 text-white border-blue-500 ring-2 ring-blue-300 "
                    : "bg-white text-black border-gray-300 hover:bg-gray-100 ",
                )}
              >
                {num}
              </button>
            </>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        {label && (
          <span className="mt-2 text-xs text-muted-foreground">{label}</span>
        )}
        {label2 && (
          <span className="mt-2 text-xs text-muted-foreground">{label2}</span>
        )}
      </div>
    </div>
  );
}
