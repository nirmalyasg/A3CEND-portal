import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Coach, CoachCohort } from "@shared/schema";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, UserPlus } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

export default function CohortDetailsPage() {
  const [, params] = useRoute("/cohorts/:id") || useRoute("/coaching/cohorts/:id");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [assignCoachDialogOpen, setAssignCoachDialogOpen] = useState(false);

  const cohortId = params ? parseInt(params.id) : null;

  // Query for cohort with coaches
  const { data: cohortData, isLoading: loadingCohort, error } = useQuery<{
    cohort: CoachCohort;
    coaches: Coach[];
  }>({
    queryKey: [`/api/coach-cohorts/${cohortId}/with-coaches`],
    enabled: !!cohortId,
  });

  console.log("Cohort data:", cohortData, "Loading:", loadingCohort, "Error:", error);

  if (loadingCohort) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </ModernDashboardLayout>
    );
  }

  if (!cohortData?.cohort) {
    return (
      <ModernDashboardLayout>
        <div className="p-6">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/coaching/admin">Coach Administration</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Cohort Not Found</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="mt-6">
            <h1 className="text-2xl font-bold">Cohort not found</h1>
            <p className="text-muted-foreground mt-2">The requested cohort could not be found.</p>
            <Button 
              onClick={() => setLocation("/coaching/admin")} 
              className="mt-4"
            >
              Return to Coach Administration
            </Button>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  const { cohort, coaches = [] } = cohortData;

  return (
    <ModernDashboardLayout>
      <div className="p-6 space-y-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/coaching/admin">Coach Administration</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{cohort.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <CardTitle>{cohort.name}</CardTitle>
            <CardDescription>{cohort.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h3 className="font-semibold mb-2">Location Preference</h3>
              <Badge variant="secondary" className="capitalize">
                {cohort.locationPreference || "Not specified"}
              </Badge>
            </div>
            {cohort.costRange && (
              <div>
                <h3 className="font-semibold mb-2">Cost Range</h3>
                <p>
                  {cohort.costRange.min} - {cohort.costRange.max}{" "}
                  {cohort.costRange.currency}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>Assigned Coaches</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              {coaches.length > 0 ? (
                coaches.map((coach) => (
                  <Card key={coach.id}>
                    <CardHeader>
                      <CardTitle>{coach.name}</CardTitle>
                      <CardDescription>{coach.bio}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <p className="text-sm">
                          <span className="font-medium">Location:</span>{" "}
                          {coach.location}
                        </p>
                        <p className="text-sm">
                          <span className="font-medium">Rate:</span>{" "}
                          {coach.hourlyRate} {coach.currency}/hour
                        </p>
                        {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                          <div className="flex flex-wrap gap-2">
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
                ))
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No coaches assigned yet
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </ModernDashboardLayout>
  );
}