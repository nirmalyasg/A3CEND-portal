import { useEffect } from "react";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { Loader2, Users, Calendar, Award } from "lucide-react";
import { Link } from "wouter";

export default function CoachingAdmin() {
  const { user } = useAuth();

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

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6">
        <h1 className="text-3xl font-bold mb-6">Coach Administration</h1>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Coach Management</CardTitle>
              <CardDescription>Manage coaching staff and assignments</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild className="w-full">
                <Link href="/coaching/manage-coaches">
                  <Users className="mr-2 h-4 w-4" />
                  Manage Coaches
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/coaching/assignments">
                  <Calendar className="mr-2 h-4 w-4" />
                  Coaching Assignments
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Coaching Programs</CardTitle>
              <CardDescription>Configure coaching programs and specializations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button asChild className="w-full">
                <Link href="/coaching/cohorts">
                  <Users className="mr-2 h-4 w-4" />
                  Manage Coach Cohorts
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link href="/coaching/programs">
                  <Award className="mr-2 h-4 w-4" />
                  Manage Programs
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}