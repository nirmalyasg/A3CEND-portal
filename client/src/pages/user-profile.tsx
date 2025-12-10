import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import {
  Loader2,
  Building2,
  GraduationCap,
  Briefcase,
  Mail,
  Phone,
  Upload,
  Save,
  Pencil,
  X,
  User,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { LearningPreferencesSection } from "@/components/user-profile/LearningPreferencesSection";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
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

// Define combined profile with assessment data
interface ProfileWithAssessment extends CombinedProfile {
  assessmentData?: {
    hasAssessmentReports: boolean;
    topStrengths: string[];
    topDevelopmentAreas: string[];
  };
}

export default function UserProfilePage() {
  return (
    <ModernDashboardLayout>
      <div className="container mx-auto py-6 space-y-6">
        <h1 className="text-2xl font-bold mb-6">Profile</h1>
        <UserProfileCard />
      </div>
    </ModernDashboardLayout>
  );
}

export const UserProfileCard = ({
  userId,
  showAction = true,
}: {
  userId?: number;
  showAction?: boolean;
}) => {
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
    companyName: "",
  });
  const [newSkill, setNewSkill] = useState("");
  const [availableSkills, setAvailableSkills] = useState<
    Array<{ id: number; name: string; description: string }>
  >([]);
  const [isSkillsDropdownOpen, setIsSkillsDropdownOpen] = useState(false);
  const [filteredSkills, setFilteredSkills] = useState<
    Array<{ id: number; name: string; description: string }>
  >([]);
  const skillsDropdownRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);

  // Click outside handler for skills dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        skillsDropdownRef.current &&
        !skillsDropdownRef.current.contains(event.target as Node)
      ) {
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
  const profileId = userId
    ? userId
    : location.pathname.startsWith("/profile/")
      ? location.pathname.split("/profile/")[1]
      : user?.id;

  console.log({ profileId, userId });

  // Use enhanced profile endpoint which includes assessment data
  const { data: profile, isLoading } = useQuery<ProfileWithAssessment>({
    queryKey: [`/api/enhanced-profile/${profileId}`],
    enabled: !!profileId,
  });
  console.log({ profile });

  // Fetch available skills for dropdown
  const { data: skillsData } = useQuery<
    Array<{ id: number; name: string; description: string }>
  >({
    queryKey: ["/api/skill-framework/skills"],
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
        companyName: profile.hrms?.companyName || "",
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
  const { data: profileImageData, refetch: refetchProfileImage } =
    useQuery<ProfileImageResponse>({
      queryKey: [`/api/users/${profileId}/profile-image`],
      enabled: !!profileId,
      onSuccess: (data) => {
        // Profile image data fetched successfully
      },
      onError: (error) => {
        // Error handled in UI through fallback
      },
      retry: 2,
      staleTime: 10000, // Consider data fresh for 10 seconds
    });

  // Initialize profile image URL when user data or profile changes
  useEffect(() => {
    // Use base64 image data if available (avoids CORS issues entirely)
    if (profileImageData?.hasProfileImage && profileImageData?.imageBase64) {
      setProfileImageUrl(profileImageData.imageBase64);
    }
    // Fallback to signed URL if base64 isn't available
    else if (
      profileImageData?.hasProfileImage &&
      profileImageData?.profileImageUrl
    ) {
      // Add cache buster to ensure the browser doesn't use cached image
      const cacheBuster = `?t=${Date.now()}`;
      setProfileImageUrl(`${profileImageData.profileImageUrl}${cacheBuster}`);
    } else if (user?.profileImage) {
      // Fallback to user.profileImage if available (though this might be just the S3 key, not a URL)
      const cacheBuster = `?t=${Date.now()}`;
      setProfileImageUrl(`${user.profileImage}${cacheBuster}`);
    }
  }, [user, profileImageData]);

  // Upload profile image mutation
  const uploadProfileImageMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      return apiRequest(`/api/users/${profileId}/profile-image`, {
        method: "POST",
        body: formData,
        // Don't set Content-Type here, it will be set automatically with boundary for FormData
      });
    },
    onSuccess: (data) => {
      // Invalidate queries to refresh profile data first
      queryClient.invalidateQueries({
        queryKey: [`/api/enhanced-profile/${profileId}`],
      });
      queryClient.invalidateQueries({
        queryKey: [`/api/users/${profileId}/profile-image`],
      });

      // Immediately refetch the profile image to get the base64 data
      refetchProfileImage().then((result) => {
        // If we got base64 data back, use it right away
        if (result?.imageBase64) {
          setProfileImageUrl(result.imageBase64);
        }
        // Otherwise fallback to the S3 URL if available
        else if (data?.file?.s3Url) {
          const cacheBuster = `?t=${Date.now()}`;
          setProfileImageUrl(data.file.s3Url + cacheBuster);
        }
      });

      toast({
        title: "Profile image updated",
        description: "Your profile picture has been updated successfully.",
        variant: "default",
      });
    },
    onError: (error: any) => {
      // Try to extract detailed error message from the response
      let errorMessage =
        "There was an error uploading your profile image. Please try again.";

      // Check if we have a server-provided error message
      if (error?.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error?.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error?.message) {
        errorMessage = error.message;
      } else if (typeof error === "string") {
        errorMessage = error;
      }

      toast({
        title: "Error uploading image",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Handler for profile image upload
  const handleProfileImageClick = () => {
    if (!showAction) return;
    if (profileId !== user?.id) return; // Only allow the user to upload their own profile image

    // Trigger the hidden file input
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Handler for file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!showAction) return;

    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type and size
    const validImageTypes = [
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/webp",
    ];
    if (!validImageTypes.includes(file.type)) {
      toast({
        title: "Invalid file type",
        description:
          "Please select a valid image file (JPEG, PNG, GIF, or WebP).",
        variant: "destructive",
      });
      return;
    }

    // Check for empty files (0 bytes)
    if (file.size === 0) {
      toast({
        title: "Invalid file",
        description:
          "The selected file is empty (0 bytes). Please select a valid image file.",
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
    formData.append("file", file);

    // Upload the image
    uploadProfileImageMutation.mutate(formData);
  };

  // Mutation for updating user profile
  const updateProfileMutation = useMutation({
    mutationFn: async (profileData: any) => {
      return apiRequest(`/api/users/${user?.id}/profile`, {
        method: "PATCH",
        body: JSON.stringify(profileData),
        headers: {
          "Content-Type": "application/json",
        },
      });
    },
    onSuccess: () => {
      // Invalidate and refetch profile data
      queryClient.invalidateQueries({
        queryKey: [`/api/enhanced-profile/${profileId}`],
      });
      setIsEditing(false);
      toast({
        title: "Profile updated",
        description: "Your profile has been updated successfully.",
        variant: "default",
      });
    },
    onError: (error) => {
      toast({
        title: "Error updating profile",
        description:
          "There was an error updating your profile. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handler for toggling edit mode
  const handleEdit = () => {
    if (!showAction) return;
    setIsEditing(true);
  };

  // Handler for canceling edit mode
  const handleCancel = () => {
    if (!showAction) return;
    // Reset form data to current profile values
    if (profile) {
      setFormData({
        phone: profile.hrms?.phone || "",
        careerAspirations: profile.tms?.careerAspirations || "",
        skills: profile.tms?.skills || [],
        jobTitle: profile.hrms?.jobTitle || "",
        department: profile.hrms?.department || "",
        companyName: profile.hrms?.companyName || "",
      });
    }
    setIsEditing(false);
  };

  // Handler for saving profile changes
  const handleSave = () => {
    if (!showAction) return;
    updateProfileMutation.mutate({
      phone: formData.phone,
      careerAspirations: formData.careerAspirations,
      skills: formData.skills,
      jobTitle: formData.jobTitle,
      department: formData.department,
      companyName: formData.companyName,
    });
  };

  // Handler for adding a new skill
  const handleAddSkill = () => {
    if (!showAction) return;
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
      skills: [...formData.skills, newSkill.trim()],
    });
    setNewSkill("");
    setIsSkillsDropdownOpen(false);
  };

  // Handler for skills input change
  const handleSkillInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!showAction) return;
    const input = e.target.value;
    setNewSkill(input);

    // Filter available skills based on input
    if (input.trim() === "") {
      setFilteredSkills(availableSkills);
      return;
    }

    const filtered = availableSkills.filter((skill) =>
      skill.name.toLowerCase().includes(input.toLowerCase()),
    );
    setFilteredSkills(filtered);
    setIsSkillsDropdownOpen(true);
  };

  // Handler for selecting a skill from dropdown
  const handleSelectSkill = (skillName: string) => {
    if (!showAction) return;
    if (!formData.skills.includes(skillName)) {
      setFormData({
        ...formData,
        skills: [...formData.skills, skillName],
      });
    }
    setNewSkill("");
    setIsSkillsDropdownOpen(false);
  };

  // Handler for removing a skill
  const handleRemoveSkill = (skillToRemove: string) => {
    if (!showAction) return;
    setFormData({
      ...formData,
      skills: formData.skills.filter((skill) => skill !== skillToRemove),
    });
  };

  if (isLoading) {
    return (
      <>
        <div className="container mx-auto py-6">
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <span className="ml-2 text-lg">Loading profile data...</span>
          </div>
        </div>
      </>
    );
  }

  const userName =
    `${profile?.hrms?.firstName} ${profile?.hrms?.lastName}` ||
    (showAction ? user?.displayName || "User" : "User");

  const userImageUrl =
    profileImageUrl ||
    (profileId === user?.id && user?.profileImage?.includes("http")
      ? user.profileImage
      : ``);

  console.log({ userName, userImageUrl, profileImageUrl });

  return (
    <>
      {/* Section 1: Profile Information */}
      <Card className="shadow-md">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Employee details and information</CardDescription>
          </div>
          {/* Edit/Save buttons */}
          {profileId === user?.id && showAction && (
            <div>
              {isEditing ? (
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={handleCancel}>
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
                <Button variant="outline" size="sm" onClick={handleEdit}>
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
                <div
                  className="relative group cursor-pointer"
                  onClick={handleProfileImageClick}
                >
                  {/* Hover overlay for profile image upload */}

                  {/* Always use the signed URL from API for better CORS handling */}
                  <div className="relative w-24 h-24 rounded-full overflow-hidden border-2 border-primary/20">
                    {userImageUrl ? (
                      <img
                        key={new Date().getTime()} // Force refresh on each render
                        src={userImageUrl}
                        alt={userName}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          // Hide the image and show the fallback initial
                          (e.target as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gray-100 text-gray-700 text-xl font-medium">
                        {userName?.charAt(0) || <User className="h-8 w-8" />}
                      </div>
                    )}
                  </div>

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
                <h2 className="text-lg font-semibold mt-2">{userName}</h2>
                <p className="text-sm text-gray-500">{profile?.hrms?.email}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Briefcase className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Job Title
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.jobTitle || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Building2 className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Department
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.department || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Building2 className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Company
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.companyName || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Mail className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Email
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.email || "Not specified"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Phone className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Phone
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.phone || "Not specified"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <GraduationCap className="h-6 w-6 text-primary" />
                      </Badge>
                      <div>
                        <h3 className="text-sm font-medium text-gray-500">
                          Skills
                        </h3>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {profile?.tms?.skills &&
                          profile.tms.skills.length > 0 ? (
                            profile.tms.skills.map((skill, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="text-xs"
                              >
                                {skill}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-gray-500 text-sm">
                              No skills specified
                            </span>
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
                  <p className="text-gray-700">
                    {profile.tms.careerAspirations}
                  </p>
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
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Briefcase className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <Label
                          htmlFor="jobTitle"
                          className="text-sm font-medium text-gray-500"
                        >
                          Job Title
                        </Label>
                        <Input
                          id="jobTitle"
                          placeholder="Enter your job title"
                          value={formData.jobTitle}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              jobTitle: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Building2 className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <Label
                          htmlFor="department"
                          className="text-sm font-medium text-gray-500"
                        >
                          Department
                        </Label>
                        <Input
                          id="department"
                          placeholder="Enter your department"
                          value={formData.department}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              department: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Building2 className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <Label
                          htmlFor="companyName"
                          className="text-sm font-medium text-gray-500"
                        >
                          Company
                        </Label>
                        <Input
                          id="companyName"
                          placeholder="Enter your company name"
                          value={formData.companyName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              companyName: e.target.value,
                            })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Mail className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <h3 className="text-sm font-medium text-gray-500">
                          Email
                        </h3>
                        <p className="font-medium">
                          {profile?.hrms?.email || "Not specified"}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Email cannot be edited
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <Phone className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <Label
                          htmlFor="phone"
                          className="text-sm font-medium text-gray-500"
                        >
                          Phone
                        </Label>
                        <Input
                          id="phone"
                          placeholder="Enter your phone number"
                          value={formData.phone}
                          onChange={(e) =>
                            setFormData({ ...formData, phone: e.target.value })
                          }
                          className="mt-1"
                        />
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <Badge
                        variant="outline"
                        className="h-8 w-8 rounded-full p-1 border-primary"
                      >
                        <GraduationCap className="h-6 w-6 text-primary" />
                      </Badge>
                      <div className="flex-1">
                        <Label
                          htmlFor="skills"
                          className="text-sm font-medium text-gray-500"
                        >
                          Skills
                        </Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {formData.skills && formData.skills.length > 0 ? (
                            formData.skills.map((skill, index) => (
                              <Badge
                                key={index}
                                variant="secondary"
                                className="text-xs group"
                              >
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
                            <span className="text-gray-500 text-sm">
                              No skills specified
                            </span>
                          )}
                        </div>
                        <div className="flex flex-col gap-2 mt-2 relative">
                          <div className="flex gap-2">
                            <Input
                              placeholder="Add new skill"
                              value={newSkill}
                              onChange={handleSkillInputChange}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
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

                          {isSkillsDropdownOpen &&
                            filteredSkills &&
                            filteredSkills.length > 0 && (
                              <div
                                ref={skillsDropdownRef}
                                className="absolute top-full left-0 w-full mt-1 bg-white shadow-lg rounded-md border border-gray-200 z-10 max-h-48 overflow-y-auto"
                              >
                                <ul className="py-1">
                                  {filteredSkills.map((skill) => (
                                    <li
                                      key={skill.id}
                                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                                      onClick={() =>
                                        handleSelectSkill(skill.name)
                                      }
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
                <Label htmlFor="careerAspirations" className="font-medium mb-2">
                  Career Aspirations
                </Label>
                <Textarea
                  id="careerAspirations"
                  placeholder="Describe your career aspirations..."
                  value={formData.careerAspirations}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      careerAspirations: e.target.value,
                    })
                  }
                  className="mt-1 min-h-[100px]"
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Learning Preferences for AI Personalization */}
      {profileId === user?.id && (
        <LearningPreferencesSection 
          userId={user?.id}
          currentPreferences={user?.preferences || {}}
        />
      )}
    </>
  );
};
