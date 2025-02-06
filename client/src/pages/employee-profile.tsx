import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2 } from "lucide-react";
import { HrmsProfile } from "@shared/schema";

export default function EmployeeProfile() {
  const { user } = useAuth();

  const { data: profile, isLoading } = useQuery<HrmsProfile & {
    skills: any[],
    careerAspirations: string,
    performanceRating: number,
  }>({
    queryKey: [`/api/employee-profile/${user?.id}`],
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!profile) {
    return <div>No profile data found.</div>;
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-3xl font-bold">My Profile</h1>
      
      <Tabs defaultValue="personal" className="w-full">
        <TabsList>
          <TabsTrigger value="personal">Personal Information</TabsTrigger>
          <TabsTrigger value="talent">Talent Profile</TabsTrigger>
        </TabsList>

        <TabsContent value="personal">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-2">
                  <div>
                    <dt className="font-semibold">Name</dt>
                    <dd>{profile.firstName} {profile.lastName}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Employee ID</dt>
                    <dd>{profile.employeeId}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Email</dt>
                    <dd>{profile.email}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Phone</dt>
                    <dd>{profile.phone || 'Not provided'}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Employment Details</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-2">
                  <div>
                    <dt className="font-semibold">Job Title</dt>
                    <dd>{profile.jobTitle || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Department</dt>
                    <dd>{profile.department || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Employment Status</dt>
                    <dd>{profile.employmentStatus || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Hire Date</dt>
                    <dd>{profile.hireDate ? new Date(profile.hireDate).toLocaleDateString() : 'Not specified'}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="talent">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Skills & Expertise</CardTitle>
              </CardHeader>
              <CardContent>
                {profile.skills && profile.skills.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {profile.skills.map((skill, index) => (
                      <span
                        key={index}
                        className="px-2 py-1 bg-secondary text-secondary-foreground rounded-md text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p>No skills listed</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Career & Performance</CardTitle>
              </CardHeader>
              <CardContent>
                <dl className="space-y-2">
                  <div>
                    <dt className="font-semibold">Career Aspirations</dt>
                    <dd>{profile.careerAspirations || 'Not specified'}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">Performance Rating</dt>
                    <dd>{profile.performanceRating || 'Not available'}</dd>
                  </div>
                </dl>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
