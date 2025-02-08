import { useQuery } from "@tanstack/react-query";
import { Coach } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Briefcase, MapPin, Clock, GraduationCap, Award } from "lucide-react";
import { useLocation } from "wouter";

export default function CoachingProfilePage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const coachId = parseInt(params.id);

  const { data: coach, isLoading } = useQuery<Coach>({
    queryKey: [`/api/coaches/${coachId}`],
    enabled: !isNaN(coachId),
  });

  const { data: coachTopics } = useQuery({
    queryKey: [`/api/coaches/${coachId}/topics`],
    enabled: !isNaN(coachId),
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center min-h-[50vh]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  if (!coach) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/coaching")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Coaching
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Coach not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <Button
          variant="ghost"
          onClick={() => navigate("/coaching")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Coaching
        </Button>

        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <Avatar className="h-20 w-20">
              <AvatarFallback>{coach.name.split(' ').map(n => n[0]).join('')}</AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-3xl font-bold">{coach.name}</h1>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <MapPin className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Location</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {coach.location}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Briefcase className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Rate</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {coach.hourlyRate} {coach.currency}/hour
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Available Slots</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {coach.availabilitySchedule?.length || 0} slots
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>About</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose dark:prose-invert">
                <p>{coach.bio}</p>
              </div>
            </CardContent>
          </Card>

          {coach.expertiseAreas && coach.expertiseAreas.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Areas of Expertise</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {coach.expertiseAreas.map((area) => (
                    <Badge key={area} variant="secondary">
                      {area}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {coach.languages && coach.languages.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Languages</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {coach.languages.map((language) => (
                    <Badge key={language} variant="outline">
                      {language}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {coach.education && coach.education.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0">
                <GraduationCap className="mr-2 h-4 w-4" />
                <CardTitle>Education</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {coach.education.map((edu, index) => (
                    <li key={index} className="space-y-1">
                      <div className="font-medium">{edu.degree}</div>
                      <div className="text-sm text-muted-foreground">{edu.institution}</div>
                      <div className="text-sm text-muted-foreground">{edu.year}</div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {coach.certifications && coach.certifications.length > 0 && (
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0">
                <Award className="mr-2 h-4 w-4" />
                <CardTitle>Certifications</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {coach.certifications.map((cert, index) => (
                    <li key={index} className="space-y-1">
                      <div className="font-medium">{cert.name}</div>
                      <div className="text-sm text-muted-foreground">{cert.issuer}</div>
                      <div className="text-sm text-muted-foreground">
                        Issued: {new Date(cert.issueDate).toLocaleDateString()}
                        {cert.expiryDate && ` • Expires: ${new Date(cert.expiryDate).toLocaleDateString()}`}
                      </div>
                      {cert.verificationUrl && (
                        <a
                          href={cert.verificationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-primary hover:underline"
                        >
                          Verify Certificate
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}