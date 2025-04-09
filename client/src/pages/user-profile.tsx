import { useState, useRef, useEffect } from "react";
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
  ThumbsUp, Lightbulb, Pencil, X, User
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
import { apiRequest } from "@/lib/queryClient";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

// Define combined profile interface
interface CombinedProfile {
  hrms: HrmsProfile & {
    department?: string;
    jobTitle?: string;
    email?: string;
    phone?: string;
    companyName?: string;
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
  
  // State for edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    phone: "",
    careerAspirations: "",
    skills: [] as string[],
    jobTitle: "",
    department: "",
    companyName: ""
  });
  const [newSkill, setNewSkill] = useState("");
  const [availableSkills, setAvailableSkills] = useState<Array<{id: number, name: string, description: string}>>([]);
  const [isSkillsDropdownOpen, setIsSkillsDropdownOpen] = useState(false);
  const [filteredSkills, setFilteredSkills] = useState<Array<{id: number, name: string, description: string}>>([]);
  const skillsDropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  
  // Click outside handler for skills dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (skillsDropdownRef.current && !skillsDropdownRef.current.contains(event.target as Node)) {
        setIsSkillsDropdownOpen(false);
      }
    }
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);
  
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
  
  // Fetch available skills for dropdown
  const { data: skillsData } = useQuery<Array<{id: number, name: string, description: string}>>({
    queryKey: ['/api/skill-framework/skills']
  });
  
  // Set available skills when data is loaded
  useEffect(() => {
    if (skillsData) {
      setAvailableSkills(skillsData);
      setFilteredSkills(skillsData);
    }
  }, [skillsData]);
  
  // Initialize form data when profile data changes
  useEffect(() => {
    if (profile) {
      setFormData({
        phone: profile.hrms?.phone || "",
        careerAspirations: profile.tms?.careerAspirations || "",
        skills: profile.tms?.skills || [],
        jobTitle: profile.hrms?.jobTitle || "",
        department: profile.hrms?.department || "",
        companyName: profile.hrms?.companyName || ""
      });
    }
  }, [profile]);
  
  // Define the profile image response type
  interface ProfileImageResponse {
    success: boolean;
    hasProfileImage: boolean;
    profileImageUrl?: string;
  }

  // Fetch user profile image URL
  const { data: profileImageData, refetch: refetchProfileImage } = useQuery<ProfileImageResponse>({
    queryKey: [`/api/users/${profileId}/profile-image`],
    enabled: !!profileId,
    onSuccess: (data) => {
      console.log("Profile image data fetched:", data);
    },
    onError: (error) => {
      console.error("Error fetching profile image:", error);
    },
    retry: 2,
    staleTime: 10000 // Consider data fresh for 10 seconds
  });

  // Initialize profile image URL when user data or profile changes
  useEffect(() => {
    console.log("User:", user);
    console.log("Profile Image Data:", profileImageData);
    
    if (profileImageData?.hasProfileImage && profileImageData?.profileImageUrl) {
      console.log("Setting profile image URL from API:", profileImageData.profileImageUrl);
      // Add cache buster to ensure the browser doesn't use cached image
      const cacheBuster = `?t=${Date.now()}`;
      setProfileImageUrl(`${profileImageData.profileImageUrl}${cacheBuster}`);
    } else if (user?.profileImage) {
      // Fallback to user.profileImage if available (though this might be just the S3 key, not a URL)
      console.log("Setting profile image URL from user object:", user.profileImage);
      const cacheBuster = `?t=${Date.now()}`;
      setProfileImageUrl(`${user.profileImage}${cacheBuster}`);
    }
  }, [user, profileImageData]);
  
  // Upload profile image mutation
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest(`/api/users/${profileId}/profile-image`, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type here, it will be set automatically with boundary for FormData
      });
    },
    onSuccess: (data) => {
      console.log("Profile image upload response:", data);
      
      // Update profile image URL with the response
      if (data?.file?.s3Url) {
        const cacheBuster = `?t=${Date.now()}`;
        console.log("Setting profile image URL from upload:", data.file.s3Url + cacheBuster);
        setProfileImageUrl(data.file.s3Url + cacheBuster);
      }
      
      // Invalidate queries to refresh profile data
      queryClient.invalidateQueries({ queryKey: [`/api/enhanced-profile/${profileId}`] });
      queryClient.invalidateQueries({ queryKey: [`/api/users/${profileId}/profile-image`] });
      
      // Refetch the profile image URL - this is important!
      setTimeout(() => {
        refetchProfileImage();
      }, 500);
      
      toast({
        title: "Profile image updated",
        description: "Your profile picture has been updated successfully.",
        variant: "default",
      });
    },
    onError: (error) => {
      console.error("Error uploading profile image:", error);
      toast({
        title: "Error uploading image",
        description: "There was an error uploading your profile image. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  // Handler for profile image upload
  const handleProfileImageClick = () => {
    if (profileId !== user?.id) return; // Only allow the user to upload their own profile image
    
    // Trigger the hidden file input
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };
  
  // Handler for file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    // Validate file type and size
    const validImageTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (!validImageTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description: "Please select a valid image file (JPEG, PNG, GIF, or WebP).",
        variant: "destructive",
      });
      return;
    }
    
    // Maximum file size: 2MB
    const maxSize = 2 * 1024 * 1024;
    if (file.size > maxSize) {
      toast({
        title: "File too large",
        description: "Profile image must be less than 2MB in size.",
        variant: "destructive",
      });
      return;
    }
    
    // Create FormData and append the file
    const formData = new FormData();
    formData.append('file', file);
    
    // Upload the image
    uploadProfileImageMutation.mutate(formData);
  };
  
  // Mutation for updating user profile
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      return apiRequest(`/api/users/${user?.id}/profile`, {
        method: 'PATCH',
        body: JSON.stringify(profileData),
        headers: {
          'Content-Type': 'application/json'
        }
      });
    },
    onSuccess: () => {
      // Invalidate and refetch profile data
      queryClient.invalidateQueries({ queryKey: [`/api/enhanced-profile/${profileId}`] });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
        variant: "default",
      });
    },
    onError: (error) => {
      console.error("Error updating profile:", error);
      toast({
        title: "Error updating profile",
        description: "There was an error updating your profile. Please try again.",
        variant: "destructive",
      });
    }
  });
  
  // Handler for toggling edit mode
  const handleEdit = () => {
    setIsEditing(true);
  };
  
  // Handler for canceling edit mode
  const handleCancel = () => {
    // Reset form data to current profile values
    if (profile) {
      setFormData({
        phone: profile.hrms?.phone || "",
        careerAspirations: profile.tms?.careerAspirations || "",
        skills: profile.tms?.skills || [],
        jobTitle: profile.hrms?.jobTitle || "",
        department: profile.hrms?.department || "",
        companyName: profile.hrms?.companyName || ""
      });
    }
    setIsEditing(false);
  };
  
  // Handler for saving profile changes
  const handleSave = () => {
    updateProfileMutation.mutate({
      phone: formData.phone,
      careerAspirations: formData.careerAspirations,
      skills: formData.skills,
      jobTitle: formData.jobTitle,
      department: formData.department,
      companyName: formData.companyName
    });
  };
  
  // Handler for adding a new skill
  const handleAddSkill = () => {
    if (newSkill.trim() === "") return;
    
    // Check if skill already exists
    if (formData.skills.includes(newSkill.trim())) {
      toast({
        title: "Skill already exists",
        description: "This skill is already in your profile.",
        variant: "destructive",
      });
      return;
    }
    
    // Add new skill
    setFormData({
      ...formData,
      skills: [...formData.skills, newSkill.trim()]
    });
    setNewSkill("");
    setIsSkillsDropdownOpen(false);
  };
  
  // Handler for skills input change
  const handleSkillInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target.value;
    setNewSkill(input);
    
    // Filter available skills based on input
    if (input.trim() === "") {
      setFilteredSkills(availableSkills);
      return;
    }
    
    const filtered = availableSkills.filter(skill => 
      skill.name.toLowerCase().includes(input.toLowerCase())
    );
    setFilteredSkills(filtered);
    setIsSkillsDropdownOpen(true);
  };
  
  // Handler for selecting a skill from dropdown
  const handleSelectSkill = (skillName: string) => {
    if (!formData.skills.includes(skillName)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, skillName]
      });
    }
    setNewSkill("");
    setIsSkillsDropdownOpen(false);
  };
  
  // Handler for removing a skill
  const handleRemoveSkill = (skillToRemove: string) => {
    setFormData({
      ...formData,
      skills: formData.skills.filter(skill => skill !== skillToRemove)
    });
  };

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
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Profile</CardTitle>
                  <CardDescription>
                    Employee details and information
                  </CardDescription>
                </div>
                {/* Edit/Save buttons */}
                {profileId === user?.id && (
                  <div>
                    {isEditing ? (
                      <div className="flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          onClick={handleCancel}
                        >
                          <X className="h-4 w-4 mr-1" />
                          Cancel
                        </Button>
                        <Button 
                          variant="default" 
                          size="sm" 
                          onClick={handleSave}
                          disabled={updateProfileMutation.isPending}
                        >
                          {updateProfileMutation.isPending ? (
                            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                          ) : (
                            <Save className="h-4 w-4 mr-1" />
                          )}
                          Save
                        </Button>
                      </div>
                    ) : (
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={handleEdit}
                      >
                        <Pencil className="h-4 w-4 mr-1" />
                        Edit Profile
                      </Button>
                    )}
                  </div>
                )}
              </CardHeader>
              <CardContent>
                {/* Hidden file input for profile image upload */}
                <input 
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/jpeg,image/png,image/gif,image/webp"
                  onChange={handleFileChange}
                />

                {/* Display mode */}
                {!isEditing && (
                  <>
                    <div className="flex flex-col items-center mb-6">
                      <div className="relative group cursor-pointer" onClick={handleProfileImageClick}>
                        {/* Enhanced debug info below avatar */}
                        <div className="text-xs text-gray-500 absolute -bottom-24 left-0 right-0 text-center" style={{width: "300px", wordBreak: "break-all", whiteSpace: "pre-line"}}>
                          {profileImageUrl 
                            ? `URL set at: ${new Date().toISOString()}\n${profileImageUrl}\n\nDirect URL:\nhttps://a3cendkb.s3.eu-north-1.amazonaws.com/${user?.profileImage || 'none'}` 
                            : 'No URL'}
                        </div>
                        
                        {/* Use direct image with fallback to direct S3 URL */}
                        {profileImageUrl ? (
                          <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-primary/20">
                            {/* Create a direct URL to S3 as fallback if signed URL doesn't work */}
                            {user?.profileImage ? (
                              <picture>
                                {/* First try signed URL */}
                                <source srcSet={profileImageUrl} />
                                {/* Fallback to direct S3 URL if needed */}
                                <source srcSet={`https://a3cendkb.s3.eu-north-1.amazonaws.com/${user.profileImage}`} />
                                <img 
                                  src={profileImageUrl} 
                                  alt={user?.displayName || 'User'}
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    console.error("Error loading profile image:", e);
                                    console.error("Trying direct S3 URL for:", user?.profileImage);
                                    
                                    // Try direct S3 URL if signed URL fails
                                    const imgElement = e.target as HTMLImageElement;
                                    if (user?.profileImage) {
                                      // Set a new src without manipulating the DOM directly
                                      imgElement.src = `https://a3cendkb.s3.eu-north-1.amazonaws.com/${user.profileImage}`;
                                      
                                      // Handle error on the fallback URL as well
                                      imgElement.onerror = () => {
                                        console.error("Both URLs failed, showing fallback letter");
                                        // Safe to replace the entire image with a letter
                                        imgElement.style.display = 'none';
                                      };
                                    } else {
                                      // If no profile image exists, just hide the img
                                      imgElement.style.display = 'none';
                                      console.log("No profile image available, hiding image element");
                                    }
                                  }}
                                  onLoad={(e) => {
                                    console.log("Profile image loaded successfully:", (e.target as HTMLImageElement).src);
                                  }}
                                />
                              </picture>
                            ) : (
                              <img 
                                src={profileImageUrl}
                                alt={user?.displayName || 'User'}
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  console.error("Error loading profile image and no direct path available");
                                  // Just hide the image element on error
                                  const imgElement = e.target as HTMLImageElement;
                                  imgElement.style.display = 'none';
                                }}
                              />
                            )}
                          </div>
                        ) : (
                          <div className="w-24 h-24 rounded-full border-2 border-primary/20 flex items-center justify-center bg-gray-100 text-gray-700 text-xl font-medium">
                            {user?.displayName?.charAt(0) || <User className="h-8 w-8" />}
                          </div>
                        )}
                        
                        {/* Upload overlay - only show for own profile */}
                        {profileId === user?.id && (
                          <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <Upload className="h-6 w-6 text-white" />
                          </div>
                        )}
                        
                        {/* Loading indicator */}
                        {uploadProfileImageMutation.isPending && (
                          <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center">
                            <Loader2 className="h-6 w-6 text-white animate-spin" />
                          </div>
                        )}
                      </div>
                      <h2 className="text-lg font-semibold mt-2">{user?.displayName}</h2>
                      <p className="text-sm text-gray-500">{profile?.hrms?.email}</p>
                    </div>
                    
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
                              <Building2 className="h-6 w-6 text-primary" />
                            </Badge>
                            <div>
                              <h3 className="text-sm font-medium text-gray-500">Company</h3>
                              <p className="font-medium">{profile?.hrms?.companyName || "Not specified"}</p>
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
                  </>
                )}

                {/* Edit mode */}
                {isEditing && (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <div className="space-y-4">
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                              <Briefcase className="h-6 w-6 text-primary" />
                            </Badge>
                            <div className="flex-1">
                              <Label htmlFor="jobTitle" className="text-sm font-medium text-gray-500">Job Title</Label>
                              <Input 
                                id="jobTitle"
                                placeholder="Enter your job title"
                                value={formData.jobTitle}
                                onChange={e => setFormData({...formData, jobTitle: e.target.value})}
                                className="mt-1"
                              />
                            </div>
                          </div>
                          
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                              <Building2 className="h-6 w-6 text-primary" />
                            </Badge>
                            <div className="flex-1">
                              <Label htmlFor="department" className="text-sm font-medium text-gray-500">Department</Label>
                              <Input 
                                id="department"
                                placeholder="Enter your department"
                                value={formData.department}
                                onChange={e => setFormData({...formData, department: e.target.value})}
                                className="mt-1"
                              />
                            </div>
                          </div>
                          
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                              <Building2 className="h-6 w-6 text-primary" />
                            </Badge>
                            <div className="flex-1">
                              <Label htmlFor="companyName" className="text-sm font-medium text-gray-500">Company</Label>
                              <Input 
                                id="companyName"
                                placeholder="Enter your company name"
                                value={formData.companyName}
                                onChange={e => setFormData({...formData, companyName: e.target.value})}
                                className="mt-1"
                              />
                            </div>
                          </div>
                          
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                              <Mail className="h-6 w-6 text-primary" />
                            </Badge>
                            <div className="flex-1">
                              <h3 className="text-sm font-medium text-gray-500">Email</h3>
                              <p className="font-medium">{profile?.hrms?.email || "Not specified"}</p>
                              <p className="text-xs text-gray-500 mt-1">Email cannot be edited</p>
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
                            <div className="flex-1">
                              <Label htmlFor="phone" className="text-sm font-medium text-gray-500">Phone</Label>
                              <Input 
                                id="phone"
                                placeholder="Enter your phone number"
                                value={formData.phone}
                                onChange={e => setFormData({...formData, phone: e.target.value})}
                                className="mt-1"
                              />
                            </div>
                          </div>
                          
                          <div className="flex items-start gap-3">
                            <Badge variant="outline" className="h-8 w-8 rounded-full p-1 border-primary">
                              <GraduationCap className="h-6 w-6 text-primary" />
                            </Badge>
                            <div className="flex-1">
                              <Label htmlFor="skills" className="text-sm font-medium text-gray-500">Skills</Label>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {formData.skills && formData.skills.length > 0 ? (
                                  formData.skills.map((skill, index) => (
                                    <Badge key={index} variant="secondary" className="text-xs group">
                                      {skill}
                                      <button 
                                        onClick={() => handleRemoveSkill(skill)}
                                        className="ml-1 rounded-full bg-gray-300 w-4 h-4 inline-flex items-center justify-center text-xs text-gray-700 hover:bg-gray-400 focus:outline-none"
                                      >
                                        ✕
                                      </button>
                                    </Badge>
                                  ))
                                ) : (
                                  <span className="text-gray-500 text-sm">No skills specified</span>
                                )}
                              </div>
                              <div className="flex flex-col gap-2 mt-2 relative">
                                <div className="flex gap-2">
                                  <Input 
                                    placeholder="Add new skill"
                                    value={newSkill}
                                    onChange={handleSkillInputChange}
                                    onKeyDown={e => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddSkill();
                                      }
                                    }}
                                    onFocus={() => setIsSkillsDropdownOpen(true)}
                                    className="text-sm"
                                  />
                                  <Button 
                                    type="button" 
                                    variant="outline" 
                                    size="sm"
                                    onClick={handleAddSkill}
                                  >
                                    Add
                                  </Button>
                                </div>
                                
                                {isSkillsDropdownOpen && filteredSkills && filteredSkills.length > 0 && (
                                  <div 
                                    ref={skillsDropdownRef}
                                    className="absolute top-full left-0 w-full mt-1 bg-white shadow-lg rounded-md border border-gray-200 z-10 max-h-48 overflow-y-auto"
                                  >
                                    <ul className="py-1">
                                      {filteredSkills.map(skill => (
                                        <li 
                                          key={skill.id} 
                                          className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                                          onClick={() => handleSelectSkill(skill.name)}
                                        >
                                          {skill.name}
                                        </li>
                                      ))}
                                    </ul>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Career aspirations */}
                    <div className="mt-6 pt-4 border-t">
                      <Label htmlFor="careerAspirations" className="font-medium mb-2">Career Aspirations</Label>
                      <Textarea 
                        id="careerAspirations"
                        placeholder="Describe your career aspirations..."
                        value={formData.careerAspirations}
                        onChange={e => setFormData({...formData, careerAspirations: e.target.value})}
                        className="mt-1 min-h-[100px]"
                      />
                    </div>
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