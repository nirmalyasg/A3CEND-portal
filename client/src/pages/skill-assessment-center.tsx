import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Send, Clock, CheckCircle, AlertCircle } from "lucide-react";

interface AssessmentInvitation {
  id: number;
  assessorName: string;
  assessorEmail: string;
  assessmentType: string;
  assessmentToken: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
  expiresAt: string;
}

export default function SkillAssessmentCenter() {
  const { user } = useAuth();

  const { data: assessments = [], isLoading } = useQuery<AssessmentInvitation[]>({
    queryKey: ["/api/skills-core/assessments/history"],
    enabled: !!user?.id,
  });

  const statusIcon = (status: string) => {
    switch (status) {
      case "pending": return <Clock className="h-4 w-4 text-yellow-500" />;
      case "completed": return <CheckCircle className="h-4 w-4 text-green-500" />;
      case "expired": return <AlertCircle className="h-4 w-4 text-gray-400" />;
      default: return null;
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-100 text-yellow-800";
      case "completed": return "bg-green-100 text-green-800";
      case "expired": return "bg-gray-100 text-gray-600";
      default: return "bg-gray-100 text-gray-600";
    }
  };

  return (
    <ModernDashboardLayout>
      {isLoading ? (
        <div className="flex justify-center p-12"><Loader2 className="h-8 w-8 animate-spin" /></div>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Send className="h-5 w-5" /> My Assessment Invitations
              </CardTitle>
            </CardHeader>
            <CardContent>
              {assessments.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Send className="h-10 w-10 text-gray-300 mx-auto mb-3" />
                  <p>No assessment invitations yet.</p>
                  <p className="text-sm mt-1">Go to My Skills and click "Invite Assessor" to get started.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {assessments.map((a) => (
                    <div key={a.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {statusIcon(a.status)}
                        <div>
                          <p className="font-medium text-sm">{a.assessorName}</p>
                          <p className="text-xs text-gray-500">{a.assessorEmail}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs capitalize">{a.assessmentType}</Badge>
                            <span className="text-xs text-gray-400">
                              Sent {new Date(a.createdAt).toLocaleDateString()}
                            </span>
                            {a.completedAt && (
                              <span className="text-xs text-green-600">
                                Completed {new Date(a.completedAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={`text-xs ${statusColor(a.status)}`}>
                          {a.status}
                        </Badge>
                        {a.status === "pending" && (
                          <span className="text-xs text-gray-400">
                            Expires {new Date(a.expiresAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
