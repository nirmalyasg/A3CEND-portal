import { useState } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Loader2, Plus } from "lucide-react";
import { Link } from "wouter";
import type { CoachCohort } from "@shared/schema";
import { Badge } from "@/components/ui/badge";

export default function CoachCohortsPage() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: cohorts, isLoading } = useQuery<CoachCohort[]>({
    queryKey: ["/api/coach-cohorts"],
    enabled: user?.isAdmin,
  });

  if (!user?.isAdmin) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <Card>
            <CardHeader>
              <CardTitle>Unauthorized Access</CardTitle>
              <CardDescription>
                You do not have permission to access this page.
              </CardDescription>
            </CardHeader>
          </Card>
        </div>
      </DashboardLayout>
    );
  }

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-3xl font-bold">Coach Cohorts</h1>
          <Button asChild>
            <Link href="/coaching-admin">
              <Plus className="mr-2 h-4 w-4" />
              Manage Cohorts
            </Link>
          </Button>
        </div>

        <div className="grid gap-6">
          {cohorts?.map((cohort) => (
            <Card key={cohort.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{cohort.name}</CardTitle>
                    <CardDescription>{cohort.description}</CardDescription>
                  </div>
                  <Badge variant={cohort.isActive ? "default" : "secondary"}>
                    {cohort.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-center">
                  <div className="space-y-2">
                    {cohort.competencyAreas && cohort.competencyAreas.length > 0 && (
                      <p className="text-sm">
                        <span className="font-medium">Competency Areas:</span>{" "}
                        {cohort.competencyAreas.join(", ")}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium">Location:</span>{" "}
                      {cohort.locationPreference || "Not specified"}
                      {cohort.costRange && (
                        <>
                          <span className="mx-2">·</span>
                          <span className="font-medium">Cost Range:</span>{" "}
                          {cohort.costRange.min}-{cohort.costRange.max} {cohort.costRange.currency}
                        </>
                      )}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      <span className="font-medium">Created:</span>{" "}
                      {new Date(cohort.createdAt).toLocaleDateString()}
                      {cohort.updatedAt && (
                        <>
                          <span className="mx-2">·</span>
                          <span className="font-medium">Last Updated:</span>{" "}
                          {new Date(cohort.updatedAt).toLocaleDateString()}
                        </>
                      )}
                    </p>
                  </div>
                  <Button asChild variant="outline">
                    <Link href={`/coaching/cohorts/${cohort.id}`}>
                      View Details
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}

          {cohorts?.length === 0 && (
            <Card>
              <CardHeader>
                <CardTitle>No Cohorts Found</CardTitle>
                <CardDescription>
                  Start by creating a new coaching cohort to manage groups of coaches and employees.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}