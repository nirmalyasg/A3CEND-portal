import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Loader2, CheckCircle2, XCircle } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import type { Coach, CoachCohort } from "@shared/schema";

export default function AssignCoachesPage({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const cohortId = parseInt(params.id);
  const [selectedCoaches, setSelectedCoaches] = useState<number[]>([]);

  // Fetch cohort data
  const { data: cohort, isLoading: loadingCohort } = useQuery<CoachCohort>({
    queryKey: [`/api/coach-cohorts/${cohortId}`],
    enabled: !isNaN(cohortId),
  });

  // Fetch all available coaches
  const { data: coaches = [], isLoading: loadingCoaches } = useQuery<Coach[]>({
    queryKey: ["/api/coaches"],
    enabled: !isNaN(cohortId),
  });

  const assignCoachesMutation = useMutation({
    mutationFn: async (coachIds: number[]) => {
      return apiRequest(`/api/coach-cohorts/${cohortId}/assign`, {
        method: "POST",
        data: { coachIds }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/coach-cohorts"] });
      queryClient.invalidateQueries({ queryKey: [`/api/coach-cohorts/${cohortId}`] });
      toast({
        title: "Success",
        description: "Coaches assigned successfully",
      });
      setLocation(`/coaching/cohorts/${cohortId}`);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to assign coaches. Please try again.",
        variant: "destructive",
      });
    },
  });

  if (loadingCohort || loadingCoaches) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!cohort) {
    return (
      <ModernDashboardLayout>
        <div className="p-6">
          <Card>
            <CardHeader>
              <CardTitle>Cohort Not Found</CardTitle>
              <CardDescription>The requested cohort could not be found.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  const toggleCoachSelection = (coachId: number) => {
    setSelectedCoaches(prev => 
      prev.includes(coachId) 
        ? prev.filter(id => id !== coachId)
        : [...prev, coachId]
    );
  };

  return (
    <ModernDashboardLayout>
      <div className="p-6 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/coaching/cohorts">Coach Cohorts</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href={`/coaching/cohorts/${cohortId}`}>{cohort.name}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Assign Coaches</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <CardTitle>Assign Coaches to {cohort.name}</CardTitle>
            <CardDescription>Select coaches to assign to this cohort</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {coaches.map((coach) => (
                <Card
                  key={coach.id}
                  className={`cursor-pointer transition-colors ${
                    selectedCoaches.includes(coach.id) ? 'ring-2 ring-primary' : ''
                  }`}
                  onClick={() => toggleCoachSelection(coach.id)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center space-x-4">
                        <Avatar />
                        <div>
                          <CardTitle className="text-lg">{coach.name}</CardTitle>
                          <CardDescription className="mt-1">
                            {coach.location}
                          </CardDescription>
                        </div>
                      </div>
                      {selectedCoaches.includes(coach.id) ? (
                        <CheckCircle2 className="h-6 w-6 text-primary" />
                      ) : (
                        <XCircle className="h-6 w-6 text-muted-foreground" />
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {coach.expertiseAreas && (
                        <div className="flex flex-wrap gap-1">
                          {coach.expertiseAreas.map((area) => (
                            <Badge key={area} variant="secondary">
                              {area}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-6 flex justify-end space-x-4">
              <Button
                variant="outline"
                onClick={() => setLocation(`/coaching/cohorts/${cohortId}`)}
              >
                Cancel
              </Button>
              <Button
                onClick={() => assignCoachesMutation.mutate(selectedCoaches)}
                disabled={assignCoachesMutation.isPending || selectedCoaches.length === 0}
              >
                {assignCoachesMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Assign Selected Coaches
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}
