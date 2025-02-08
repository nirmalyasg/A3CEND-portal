import { useQuery } from "@tanstack/react-query";
import { Webinar } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ArrowLeft, Video, Calendar, Users, Clock } from "lucide-react";
import { useLocation } from "wouter";
import { format } from "date-fns";

export default function WebinarDetailsPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const webinarId = parseInt(params.id);

  const { data: webinar, isLoading } = useQuery<Webinar>({
    queryKey: [`/api/webinars/${webinarId}`],
    enabled: !isNaN(webinarId),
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

  if (!webinar) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/webinars")}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Webinars
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Webinar not found</p>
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
          onClick={() => navigate("/webinars")}
          className="mb-4"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Webinars
        </Button>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">{webinar.title}</h1>
            <p className="text-muted-foreground mt-2">{webinar.description}</p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Video className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Format</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {webinar.format.charAt(0).toUpperCase() + webinar.format.slice(1)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Calendar className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Scheduled Date</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {format(new Date(webinar.scheduledAt), 'PPP')}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {webinar.duration} minutes
                </div>
              </CardContent>
            </Card>
          </div>

          {webinar.prerequisites && (
            <Card>
              <CardHeader>
                <CardTitle>Prerequisites</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium mb-2">Required Level</h3>
                    <p>{webinar.prerequisites.requiredLevel}</p>
                  </div>

                  {webinar.prerequisites.requiredSkills && webinar.prerequisites.requiredSkills.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-2">Required Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {webinar.prerequisites.requiredSkills.map((skillId) => (
                          <Badge key={skillId} variant="secondary">
                            {skillId}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {webinar.prerequisites.recommendedSkills && webinar.prerequisites.recommendedSkills.length > 0 && (
                    <div>
                      <h3 className="font-medium mb-2">Recommended Skills</h3>
                      <div className="flex flex-wrap gap-2">
                        {webinar.prerequisites.recommendedSkills.map((skillId) => (
                          <Badge key={skillId} variant="outline">
                            {skillId}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {webinar.materials && webinar.materials.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Materials</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2">
                  {webinar.materials.map((material, index) => (
                    <li key={index}>{material.title}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
          {webinar.speakerBio && (
            <Card>
              <CardHeader>
                <CardTitle>Speaker Biography</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose dark:prose-invert">
                  <p>{webinar.speakerBio}</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}