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
import { UserProfileAssessmentInsights } from "@/components/assessment-insights/UserProfileAssessmentInsights";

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
    
  // Find assessment documents with insights
  const assessmentWithInsights = Array.isArray(documents) 
    ? documents.find(doc => doc.documentType === 'assessment' && doc.metadata?.assessmentInsights)
    : undefined;

  if (isLoading || isLoadingDocuments || isLoadingAssessments) {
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
                  {/* 360 Feedback Insights */}
                  {profile?.assessmentData && profile.assessmentData.hasAssessmentReports && (
                    <div className="mb-6">
                      <h3 className="font-semibold text-lg mb-3 flex items-center">
                        <Award className="h-5 w-5 mr-2 text-primary" />
                        360-Degree Feedback
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Strengths */}
                        {profile.assessmentData.topStrengths && profile.assessmentData.topStrengths.length > 0 && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <h4 className="font-medium text-green-800 mb-2 flex items-center">
                              <ThumbsUp className="h-4 w-4 mr-1.5 text-green-600" />
                              Key Strengths
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-green-800">
                              {profile.assessmentData.topStrengths.map((strength: string, i: number) => (
                                <li key={i}>{strength}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Development Areas */}
                        {profile.assessmentData.topDevelopmentAreas && profile.assessmentData.topDevelopmentAreas.length > 0 && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                            <h4 className="font-medium text-amber-800 mb-2 flex items-center">
                              <Target className="h-4 w-4 mr-1.5 text-amber-600" />
                              Development Areas
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-amber-800">
                              {profile.assessmentData.topDevelopmentAreas.map((area: string, i: number) => (
                                <li key={i}>{area}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      
                      {/* Additional Insights */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                        {/* Blind Spots */}
                        {profile.assessmentData.blindSpots && profile.assessmentData.blindSpots.length > 0 && (
                          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                            <h4 className="font-medium text-blue-800 mb-2 flex items-center">
                              <AlertCircle className="h-4 w-4 mr-1.5 text-blue-600" />
                              Blind Spots
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-blue-800">
                              {profile.assessmentData.blindSpots.map((blindSpot: string, i: number) => (
                                <li key={i}>{blindSpot}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Hidden Strengths */}
                        {profile.assessmentData.hiddenStrengths && profile.assessmentData.hiddenStrengths.length > 0 && (
                          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                            <h4 className="font-medium text-purple-800 mb-2 flex items-center">
                              <Star className="h-4 w-4 mr-1.5 text-purple-600" />
                              Hidden Strengths
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-purple-800">
                              {profile.assessmentData.hiddenStrengths.map((hiddenStrength: string, i: number) => (
                                <li key={i}>{hiddenStrength}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                      
                      {/* Recommendations */}
                      {profile.assessmentData.recommendations && profile.assessmentData.recommendations.length > 0 && (
                        <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4">
                          <h4 className="font-medium text-gray-800 mb-2 flex items-center">
                            <Lightbulb className="h-4 w-4 mr-1.5 text-yellow-600" />
                            Recommendations
                          </h4>
                          <ul className="space-y-1 pl-5 list-disc text-gray-800">
                            {profile.assessmentData.recommendations.map((recommendation: string, i: number) => (
                              <li key={i}>{recommendation}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                  
                  {/* Document-based Assessment Insights */}
                  {assessmentWithInsights && (
                    <div className="mb-6">
                      <h3 className="font-semibold text-lg mb-3 flex items-center">
                        <FileText className="h-5 w-5 mr-2 text-primary" />
                        Document Analysis: {assessmentWithInsights.title}
                      </h3>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Strengths */}
                        {assessmentWithInsights.metadata?.assessmentInsights?.strengths && (
                          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                            <h4 className="font-medium text-green-800 mb-2 flex items-center">
                              <ThumbsUp className="h-4 w-4 mr-1.5 text-green-600" />
                              Key Strengths
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-green-800">
                              {assessmentWithInsights.metadata.assessmentInsights.strengths.slice(0, 3).map((strength, i) => (
                                <li key={i}>
                                  {typeof strength === 'string' 
                                    ? strength 
                                    : strength && typeof strength === 'object' && 'competency' in strength 
                                      ? strength.competency 
                                      : String(strength)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                        
                        {/* Development Areas */}
                        {assessmentWithInsights.metadata?.assessmentInsights?.developmentAreas && (
                          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                            <h4 className="font-medium text-amber-800 mb-2 flex items-center">
                              <Target className="h-4 w-4 mr-1.5 text-amber-600" />
                              Development Areas
                            </h4>
                            <ul className="space-y-1 pl-5 list-disc text-amber-800">
                              {assessmentWithInsights.metadata.assessmentInsights.developmentAreas.slice(0, 3).map((area, i) => (
                                <li key={i}>
                                  {typeof area === 'string' 
                                    ? area 
                                    : area && typeof area === 'object' && 'competency' in area 
                                      ? area.competency 
                                      : String(area)}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {/* Button to view full assessment analysis */}
                  <Button 
                    onClick={() => navigate('/assessment-analysis')}
                    className="w-full"
                  >
                    <FileSearch className="mr-2 h-4 w-4" />
                    View Full Assessment Analysis
                  </Button>
                </div>
              </CardContent>
            </Card>
            
            {/* Section 3: Goals and Objectives */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Goals and Objectives</CardTitle>
                <CardDescription>
                  Track your professional development progress
                </CardDescription>
              </CardHeader>
              <CardContent>
                <UserGoals />
              </CardContent>
            </Card>
          </div>
          
          {/* Sidebar - 2 columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* Actions Card */}
            <Card className="shadow-md">
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  variant="outline" 
                  className="w-full justify-start" 
                  onClick={() => navigate('/assessment-analysis')}
                >
                  <FileSearch className="mr-2 h-4 w-4" />
                  Assessment Documents
                </Button>
                
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => navigate('/coaching-sessions')}
                >
                  <GraduationCap className="mr-2 h-4 w-4" />
                  Coaching Sessions
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}