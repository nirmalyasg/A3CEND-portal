import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import { Loader2, Building2, GraduationCap, Briefcase, Mail, Phone } from "lucide-react";

type CombinedProfile = {
  hrms: HrmsProfile;
  tms: TmsProfile;
};

export default function UserProfilePage() {
  const { user } = useAuth();

  const { data: profile, isLoading } = useQuery<CombinedProfile>({
    queryKey: [`/api/users/${user?.id}/profile`],
    enabled: !!user?.id,
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (!profile) {
    return (
      <DashboardLayout>
        <div className="text-center py-8">
          Profile not found
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8">
        <h1 className="text-2xl font-bold mb-6">User Profile</h1>

        <div className="grid gap-6">
          {/* HRMS Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Employee Information
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee ID</p>
                  <p className="font-medium">{profile.hrms.employeeId}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Full Name</p>
                  <p className="font-medium">{profile.hrms.firstName} {profile.hrms.lastName}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Department</p>
                  <p className="font-medium">{profile.hrms.department || 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Job Title</p>
                  <p className="font-medium">{profile.hrms.jobTitle || 'Not assigned'}</p>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.email || 'No email provided'}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <p>{profile.hrms.phone || 'No phone provided'}</p>
                </div>
              </div>

              <div>
                <p className="text-sm text-muted-foreground mb-2">Employment Status</p>
                <Badge>{profile.hrms.employmentStatus || 'Active'}</Badge>
              </div>
            </CardContent>
          </Card>

          {/* TMS Profile Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5" />
                Training & Development
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-6">
              {/* Skills */}
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Briefcase className="h-4 w-4" />
                  Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Array.isArray(profile.tms.skills) && profile.tms.skills.length > 0 ? (
                    profile.tms.skills.map((skill: any, index: number) => (
                      <Badge key={index} variant="secondary">
                        {typeof skill === 'string' ? skill : skill.name}
                      </Badge>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No skills listed</p>
                  )}
                </div>
              </div>

              {/* Career Aspirations */}
              <div>
                <h3 className="font-semibold mb-2">Career Aspirations</h3>
                <p className="text-sm">
                  {profile.tms.careerAspirations || 'No career aspirations specified'}
                </p>
              </div>

              {/* Certifications */}
              <div>
                <h3 className="font-semibold mb-3">Certifications</h3>
                <div className="grid gap-2">
                  {profile.tms.certifications ? (
                    (typeof profile.tms.certifications === 'string' 
                      ? JSON.parse(profile.tms.certifications) 
                      : profile.tms.certifications
                    ).map((cert: any, index: number) => (
                      <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-lg">
                        <span>{cert.name}</span>
                        <Badge variant="outline">{cert.date}</Badge>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-muted-foreground">No certifications listed</p>
                  )}
                </div>
              </div>

              {/* Performance Rating */}
              {profile.tms.performanceRating && (
                <div>
                  <h3 className="font-semibold mb-2">Performance Rating</h3>
                  <Badge variant="outline">
                    {profile.tms.performanceRating} / 5
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}