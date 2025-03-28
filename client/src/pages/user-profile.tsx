import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import { 
  Loader2, Building2, GraduationCap, Briefcase, Mail, Phone, 
  FileText, Upload, Trash2, Award, ArrowRight, 
  CheckCircle, Save, FileSearch, Check, AlertCircle,
  AlertTriangle, ChevronDown, Info as InfoIcon, Trophy,
  Target, BarChart3, ArrowUpRight, ExternalLink, Star,
  ThumbsUp, Lightbulb
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { UserGoals } from "@/components/user-goals";
import { AssessmentInsightsCard } from "@/components/assessment-insights";

// Define combined profile interface
interface CombinedProfile {
  hrms: HrmsProfile & {
    department?: string;
    jobTitle?: string;
    email?: string;
    phone?: string;
  };
  tms: TmsProfile & {
    careerAspirations?: string;
    skills?: string[];
    certifications?: Array<{
      name: string;
      issueDate?: string;
      expiryDate?: string;
    }>;
  };
}

// Define assessment data interface
interface AssessmentData {
  hasAssessmentReports: boolean;
  topStrengths: string[];
  topDevelopmentAreas: string[];
  blindSpots?: string[];
  hiddenStrengths?: string[];
  recommendations?: string[];
  reportsCount: number;
  reportId?: number;
}

// Define combined profile with assessment data
interface ProfileWithAssessment extends CombinedProfile {
  assessmentData?: AssessmentData;
}

type Document = {
  id: number;
  title: string;
  documentType: string;
  url: string;
  metadata?: {
    description?: string;
    fileSize?: number;
    mimeType?: string;
    uploadDate?: string;
    assessmentInsights?: {
      strengths: string[] | Array<{competency: string, description: string}>;
      developmentAreas: string[] | Array<{competency: string, description: string}>;
      summary: string;
      recommendations: string[];
      blindSpots?: string[];
      hiddenStrengths?: string[];
      processingMethod?: 'standard' | 'chunked';
      extractionMethod?: string;
      textLength?: number;
    };
  };
};

export default function UserProfilePage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Get navigation function from react-router
  const navigate = useNavigate();
  const location = useLocation();
  
  // Get the profile ID from the URL if provided, otherwise use the logged-in user's ID
  const profileId = location.pathname.startsWith('/profile/') 
    ? location.pathname.split('/profile/')[1]
    : user?.id;

  // Use enhanced profile endpoint which includes assessment data
  const { data: profile, isLoading } = useQuery<ProfileWithAssessment>({
    queryKey: [`/api/enhanced-profile/${profileId}`],
    enabled: !!profileId
  });

  const { data: documents, isLoading: isLoadingDocuments } = useQuery<Document[]>({
    queryKey: ['/api/documents'],
    enabled: !!user?.id,
  });
  
  // Fetch user statistics
  const { data: userStatsResponse, isLoading: isLoadingStats } = useQuery<{ 
    success: boolean, 
    data: {
      assessments: {
        total: number,
        completed: number,
        status: string
      },
      plans: {
        total: number,
        draft: number,
        inProgress: number,
        completed: number,
        active: number
      },
      goals: {
        total: number,
        notStarted: number,
        inProgress: number,
        completed: number,
        averageProgress: number,
        status: string
      }
    }
  }>({
    queryKey: ['/api/user-stats'],
    enabled: !!user?.id,
  });
  
  // Extract stats for easier usage
  const userStats = userStatsResponse?.data;
  
  // Define assessment assignment type
  interface AssessmentAssignment {
    id: number;
    status: string;
    completedAt?: string;
    report?: {
      id: number;
      [key: string]: any;
    }
  }
  
  // Fetch user's 360 assessment assignments
  const { data: assessmentAssignmentsData, isLoading: isLoadingAssessments } = useQuery<{ 
    success: boolean, 
    data: AssessmentAssignment[]
  }>({
    queryKey: ['/api/assessments-360/user/assignments'],
    enabled: !!user?.id,
  });
  
  // Get the most recent completed assessment assignment
  const mostRecentAssignment = assessmentAssignmentsData?.data && assessmentAssignmentsData.data.length > 0 
    ? [...assessmentAssignmentsData.data]
      .filter(assignment => assignment.status === "completed" && assignment.report)
      .sort((a, b) => {
        const dateA = a.completedAt ? new Date(a.completedAt) : new Date(0);
        const dateB = b.completedAt ? new Date(b.completedAt) : new Date(0);
        return dateB.getTime() - dateA.getTime();
      })[0]
    : undefined;
    
  // Check if there are any in-progress assessment assignments
  const hasInProgressAssessment = assessmentAssignmentsData?.data && 
    assessmentAssignmentsData.data.some(assignment => assignment.status === "in_progress");
    
  // Find assessment documents with insights
  const assessmentWithInsights = Array.isArray(documents) 
    ? documents.find(doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights)
    : undefined;

  if (isLoading || isLoadingDocuments || isLoadingAssessments || isLoadingStats) {
    return (
      <DashboardLayout>
        <div className="container mx-auto py-6">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-lg">Loading profile data...</span>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <h1 className="text-2xl font-bold mb-6">User Profile</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6">
          {/* Main Content - 4 columns */}
          <div className="lg:col-span-4 space-y-6">
            
            {/* Section 1: Profile Information */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Profile</CardTitle>
                <CardDescription>
                  Employee details and information
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                          <Briefcase className="h-6 w-6 text-primary" />
                        </Badge>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Job Title</h3>
                          <p className="font-medium">{profile?.hrms?.jobTitle || "Not specified"}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                          <Building2 className="h-6 w-6 text-primary" />
                        </Badge>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Department</h3>
                          <p className="font-medium">{profile?.hrms?.department || "Not specified"}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                          <Mail className="h-6 w-6 text-primary" />
                        </Badge>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Email</h3>
                          <p className="font-medium">{profile?.hrms?.email || "Not specified"}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <div className="space-y-4">
                      <div className="flex items-start gap-3">
                        <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                          <Phone className="h-6 w-6 text-primary" />
                        </Badge>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Phone</h3>
                          <p className="font-medium">{profile?.hrms?.phone || "Not specified"}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-start gap-3">
                        <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                          <GraduationCap className="h-6 w-6 text-primary" />
                        </Badge>
                        <div>
                          <h3 className="text-sm font-medium text-gray-500">Skills</h3>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {profile?.tms?.skills && profile.tms.skills.length > 0 ? (
                              profile.tms.skills.map((skill, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {skill}
                                </Badge>
                              ))
                            ) : (
                              <span className="text-gray-500 text-sm">No skills specified</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Career aspirations */}
                {profile?.tms?.careerAspirations && (
                  <div className="mt-6 pt-4 border-t">
                    <h3 className="font-medium mb-2">Career Aspirations</h3>
                    <p className="text-gray-700">{profile.tms.careerAspirations}</p>
                  </div>
                )}
              </CardContent>
            </Card>
            
            {/* Section 2: Assessment Analysis */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Assessment Analysis</CardTitle>
                <CardDescription>
                  Insights from 360-degree feedback and assessment documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Link to Assessment Analysis */}
                  <div className="mb-6">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <BarChart3 className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-blue-800 mb-1">Assessment Analysis Available</h4>
                          <p className="text-sm text-blue-700 mb-3">
                            View your 360-degree feedback analysis and assessment document insights in the Assessment Analysis section.
                          </p>
                          <Button 
                            variant="default"
                            className="flex items-center"
                            onClick={() => navigate('/assessment-analysis')}
                          >
                            <ArrowRight className="h-4 w-4 mr-2" />
                            Go to Assessment Analysis
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Document Analysis Insights */}
                  {assessmentWithInsights && (
                    <div className="pt-6 border-t">
                      <h3 className="font-semibold text-lg mb-3 flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-primary" />
                        Latest Assessment Document
                      </h3>
                      
                      <Card className="border border-gray-200 shadow-sm">
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-center">
                            <CardTitle className="text-base flex items-center">
                              <FileText className="h-4 w-4 mr-2 text-primary" />
                              {assessmentWithInsights.title}
                            </CardTitle>
                          </div>
                          {assessmentWithInsights.metadata?.uploadDate && (
                            <CardDescription>
                              Analyzed on {new Date(assessmentWithInsights.metadata.uploadDate).toLocaleDateString()}
                            </CardDescription>
                          )}
                        </CardHeader>
                        <CardContent className="text-sm">
                          {assessmentWithInsights.metadata?.assessmentInsights?.summary && (
                            <div className="mb-4">
                              <h4 className="font-medium mb-1">Summary</h4>
                              <p className="text-gray-600">{assessmentWithInsights.metadata?.assessmentInsights?.summary}</p>
                            </div>
                          )}
                          
                          <div className="mt-3 flex justify-end">
                            <Button 
                              variant="outline"
                              size="sm"
                              className="flex items-center"
                              onClick={() => navigate('/assessment-analysis')}
                            >
                              <ExternalLink className="h-3.5 w-3.5 mr-1.5 text-primary/70" />
                              View Full Analysis
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
            
            {/* Section 3: Goals and Development */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Goals and Objectives</CardTitle>
                <CardDescription>
                  Track your development goals and progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UserGoals />
              </CardContent>
            </Card>
          </div>
          
          {/* Sidebar - 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Personal Stats */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-base">Personal Stats</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Assessment Completion */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">360° Assessment</span>
                      <span className="font-medium">
                        {mostRecentAssignment 
                          ? "Completed" 
                          : hasInProgressAssessment 
                            ? "In Progress" 
                            : "Not Started"}
                      </span>
                    </div>
                    <Progress 
                      value={
                        mostRecentAssignment 
                          ? 100 
                          : hasInProgressAssessment 
                            ? 50 
                            : 0
                      } 
                      className="h-2" 
                    />
                  </div>
                  
                  {/* Goals Progress */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Goals Progress</span>
                      <span className="font-medium">{userStats?.goals.status || "None"}</span>
                    </div>
                    <Progress 
                      value={userStats?.goals.averageProgress || 0} 
                      className="h-2" 
                    />
                  </div>
                  
                  {/* Development Plans */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">Development Plans</span>
                      <span className="font-medium">
                        {userStats?.plans.active ? `${userStats.plans.active} Active` : "None"}
                      </span>
                    </div>
                    <Progress 
                      value={userStats?.plans.total ? 
                        Math.round((userStats.plans.inProgress / userStats.plans.total) * 100) : 0
                      } 
                      className="h-2" 
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            
            {/* Quick Actions */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    onClick={() => navigate('/assessment-analysis')}
                  >
                    <BarChart3 className="h-4 w-4 mr-2 text-primary/70" />
                    View Assessment Analysis
                  </Button>
                  
                  <Button
                    variant="outline" 
                    className="w-full justify-start text-left font-normal"
                    onClick={() => navigate('/skills-objectives')}
                  >
                    <Target className="h-4 w-4 mr-2 text-primary/70" />
                    Set New Goals
                  </Button>
                  
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal"
                    onClick={() => navigate('/learning-paths')}
                  >
                    <GraduationCap className="h-4 w-4 mr-2 text-primary/70" />
                    Explore Learning Paths
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}