
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, PencilIcon, CheckIcon, XIcon } from "lucide-react";
import { useState } from "react";
import { HrmsProfile, TmsProfile } from "@shared/schema";
import { toast } from "@/components/ui/use-toast";

export default function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  
  const { data: profile, isLoading } = useQuery<HrmsProfile & {
    skills: string[];
    careerAspirations: string;
    performanceRating: number;
    tmsProfile?: TmsProfile;
  }>({
    queryKey: [`/api/employee-profile/${user?.id}`],
    enabled: !!user?.id,
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<TmsProfile>) => {
      const response = await fetch('/api/employee-profile/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error('Failed to update profile');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries([`/api/employee-profile/${user?.id}`]);
      toast({
        title: "Profile Updated",
        description: "Your profile has been successfully updated.",
      });
      setIsEditing(false);
    },
  });

  const [formData, setFormData] = useState({
    skills: profile?.skills?.join(', ') || '',
    careerAspirations: profile?.careerAspirations || '',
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

  const handleSubmit = () => {
    const skills = formData.skills.split(',').map(skill => skill.trim());
    updateMutation.mutate({
      skills,
      careerAspirations: formData.careerAspirations,
    });
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">My Profile</h1>
        {!isEditing ? (
          <Button onClick={() => setIsEditing(true)}>
            <PencilIcon className="h-4 w-4 mr-2" />
            Edit Profile
          </Button>
        ) : (
          <div className="space-x-2">
            <Button variant="outline" onClick={() => setIsEditing(false)}>
              <XIcon className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button onClick={handleSubmit}>
              <CheckIcon className="h-4 w-4 mr-2" />
              Save Changes
            </Button>
          </div>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Full Name</Label>
                <div className="text-lg">{profile.firstName} {profile.lastName}</div>
              </div>
              <div>
                <Label>Employee ID</Label>
                <div className="text-lg">{profile.employeeId}</div>
              </div>
              <div>
                <Label>Email</Label>
                <div className="text-lg">{profile.email}</div>
              </div>
              <div>
                <Label>Phone</Label>
                <div className="text-lg">{profile.phone || 'Not provided'}</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Employment Details</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Job Title</Label>
                <div className="text-lg">{profile.jobTitle}</div>
              </div>
              <div>
                <Label>Department</Label>
                <div className="text-lg">{profile.department}</div>
              </div>
              <div>
                <Label>Employment Status</Label>
                <div className="text-lg">{profile.employmentStatus}</div>
              </div>
              <div>
                <Label>Hire Date</Label>
                <div className="text-lg">
                  {profile.hireDate ? new Date(profile.hireDate).toLocaleDateString() : 'Not specified'}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Skills & Career</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label>Skills</Label>
                {isEditing ? (
                  <Input
                    value={formData.skills}
                    onChange={(e) => setFormData(prev => ({ ...prev, skills: e.target.value }))}
                    placeholder="Enter skills separated by commas"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {profile.skills?.map((skill, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-secondary text-secondary-foreground rounded-full text-sm"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <Label>Career Aspirations</Label>
                {isEditing ? (
                  <Textarea
                    value={formData.careerAspirations}
                    onChange={(e) => setFormData(prev => ({ ...prev, careerAspirations: e.target.value }))}
                    placeholder="Describe your career goals and aspirations"
                    className="mt-2"
                  />
                ) : (
                  <div className="mt-2">{profile.careerAspirations || 'Not specified'}</div>
                )}
              </div>
              {profile.performanceRating && (
                <div>
                  <Label>Performance Rating</Label>
                  <div className="text-lg">{profile.performanceRating}</div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
