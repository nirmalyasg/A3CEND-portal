import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Coach, CoachCohort } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Edit, Users } from "lucide-react";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Loader2 } from "lucide-react";

type CohortWithCoaches = CoachCohort & {
  cohortCoaches: {
    coach: Coach;
  }[];
};

export default function CoachCohortDetails({ params }: { params: { id: string } }) {
  const [, setLocation] = useLocation();
  const cohortId = parseInt(params.id);

  const { data: cohort, isLoading: cohortLoading } = useQuery<CohortWithCoaches>({
    queryKey: [`/api/coach-cohorts/${cohortId}`],
    enabled: !isNaN(cohortId),
  });

  if (cohortLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!cohort) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          Cohort not found
        </div>
      </DashboardLayout>
    );
  }

  const coaches = cohort.cohortCoaches?.map(cc => cc.coach) || [];

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 p-6">
        <Breadcrumb>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/coaching-admin">Coach Administration</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{cohort.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{cohort.name}</CardTitle>
                <CardDescription>{cohort.description}</CardDescription>
              </div>
              <Button variant="outline" onClick={() => setLocation(`/coaching-admin/cohorts/${cohortId}/edit`)}>
                <Edit className="w-4 h-4 mr-2" /> Edit Cohort
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4">
              <div>
                <h3 className="font-semibold mb-2">Location</h3>
                <Badge>{cohort.locationPreference}</Badge>
              </div>

              <div>
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold">Assigned Coaches ({coaches.length})</h3>
                  <Button variant="outline" onClick={() => setLocation(`/coaching-admin/cohorts/${cohortId}/assign`)}>
                    <Users className="w-4 h-4 mr-2" /> Assign Coaches
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {coaches.map((coach) => (
                    <Card key={coach.id} className="cursor-pointer hover:bg-accent">
                      <CardHeader>
                        <CardTitle className="text-lg">{coach.name}</CardTitle>
                        <CardDescription>{coach.bio || 'No bio available'}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <p className="text-sm text-muted-foreground">Location: {coach.location}</p>
                        {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
                          <div className="mt-2">
                            <p className="text-sm font-medium">Expertise:</p>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {coach.expertiseAreas.map((area) => (
                                <Badge key={area} variant="secondary">{area}</Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </CardContent>
                      <CardFooter>
                        <Button variant="ghost" size="sm" onClick={(e) => {
                          e.stopPropagation();
                          setLocation(`/coaching/profile/${coach.id}`);
                        }}>
                          <Edit className="w-4 h-4 mr-2" /> View Profile
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                  {coaches.length === 0 && (
                    <div className="col-span-full text-center py-8 text-muted-foreground">
                      <Users className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No coaches assigned to this cohort yet</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}