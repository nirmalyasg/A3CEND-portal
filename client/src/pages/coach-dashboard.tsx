import React, { useEffect, useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import { Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { 
  UserIcon, 
  CalendarIcon, 
  ClipboardListIcon, 
  UsersIcon, 
  Clock, 
  CalendarDays, 
  CalendarClock,
  PencilIcon,
  Plus,
  CheckCircle,
  ArrowRight,
  CheckSquare,
  AlertCircle,
  Home,
  BookOpen,
  GraduationCap,
  HourglassIcon,
  XCircle,
  LifeBuoy,
  Settings,
  Menu,
  LogOut,
  Trash2,
  Eye,
  Video,
  Search,
  SearchX,
  History,
  X,
  FileText,
  MapPin,
  Save,
  Award,
  ExternalLink,
  Globe,
  Compass,
  Linkedin,
  Star,
  Briefcase,
  Mail,
  UserPlus,
  Briefcase,
  Star,
  Globe,
  Loader2,
  User,
  Users,BrainCircuit,BookCheck,Target
} from 'lucide-react';
import ModernDashboardLayout from '@/components/layout/modern-dashboard-layout';
import CoacheesTab from '@/components/coaching/coachees-tab';
import { cn } from '@/lib/utils';
import { CoachingSession } from '@shared/schema';

// Define types for the API responses
interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

interface CoachProfile {
  id: number;
  name: string;
  email: string;
  bio: string;
  briefProfile: string | null;
  linkedinProfile: string | null;
  expertiseAreas: string[] | null;
  languages: string[] | null;
  location: string;
  profileImage: string | null;
  availability: {
    generalAvailability?: string;
    timezone?: string;
    availabilitySlots?: AvailabilitySlot[];
    recurringAvailability?: RecurringAvailability[];
  };
  isActive: boolean;
  userId: number;
}

interface AvailabilitySlot {
  date: string;
  startTime: string;
  endTime: string;
  status: 'available' | 'booked' | 'tentative';
  sessionId?: number;
}

interface RecurringAvailability {
  day: string;
  slots: { startTime: string; endTime: string }[];
  repeatWeekly: boolean;
}

// interface CoachSession {
//   id: number;
//   coachId: number;
//   userId: number;
//   topic: string;
//   description: string;
//   scheduledAt: string;
//   duration: number;
//   status: string;
//   notes: string | null;
//   createdAt: string;
//   updatedAt: string;
//   learner?: {
//     id: number;
//     name: string;
//     email?: string;
//     profileImage?: string;
//   };
//   learnerName?: string;
// }

interface SessionNote {
  id: number;
  sessionId: number;
  authorId: number;
  content: string;
  noteType?: 'note' | 'key_point' | 'action_item';
  timestamp: string;
  isPrivate: boolean;
  isAction?: boolean;
  actionDueDate?: string;
  actionCompleted?: boolean;
  author?: {
    id: number;
    displayName: string;
    profileImage?: string;
  };
  session?: {
    id: number;
    topic?: string;
    scheduledAt: string;
  };
}

// Define the navigation section structure
// We create a function that returns the sections rather than a constant
// This ensures that every time activeTab changes, the sections are updated properly
const createCoachNavSections = (activeTab: string, setTabFn: (tab: string) => void) => {
  // Return the navigation sections with updated active states
  return [
    {
      id: "dashboard",
      label: "Dashboard",
      icon: Home,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('dashboard'), 
          label: "Coach Dashboard", 
          icon: Home,
          active: activeTab === 'dashboard'
        },
      ]
    },
    {
      id: "profile",
      label: "Profile",
      icon: UserIcon,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('profile'), 
          label: "My Profile", 
          icon: UserIcon,
          active: activeTab === 'profile'
        },
      ]
    },
    {
      id: "availability",
      label: "Availability",
      icon: Clock,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('availability'), 
          label: "Manage Availability", 
          icon: CalendarDays,
          active: activeTab === 'availability'
        },
      ]
    },
    {
      id: "learners",
      label: "My Coachees",
      icon: UsersIcon,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('learners'), 
          label: "Assigned Coachees", 
          icon: UsersIcon,
          active: activeTab === 'learners'
        },
      ]
    },
    {
      id: "sessions",
      label: "Sessions",
      icon: CalendarIcon,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('sessions'), 
          label: "Upcoming Sessions", 
          icon: CalendarIcon,
          active: activeTab === 'sessions'
        },
        { 
          to: "#", 
          onClick: () => setTabFn('learners'), 
          label: "My Coachees", 
          icon: UsersIcon,
          active: activeTab === 'learners'
        },
      ]
    },
    {
      id: "notes",
      label: "Notes & Actions",
      icon: ClipboardListIcon,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('notes'), 
          label: "Session Notes", 
          icon: ClipboardListIcon,
          active: activeTab === 'notes'
        },
        { 
          to: "#", 
          onClick: () => setTabFn('actions'), 
          label: "Action Items", 
          icon: Target,
          active: activeTab === 'actions'
        },
      ]
    },
    {
      id: "avatar",
      label: "Practice",
      icon: BrainCircuit,
      items: [
        { 
          to: "#", 
          onClick: () => setTabFn('avatar'), 
          label: "Results", 
          icon: BookCheck,
          active: activeTab === 'avatar'
        },
      ]
    },
  ];
};

// Profile Tab Component type
interface ProfileTabProps {
  coachProfile: CoachProfile | null;
  user: any;
  showEditProfile: boolean;
  setShowEditProfile: (value: boolean) => void;
  handleUpdateCoachProfile: () => void;
}

// Tab Components
const ProfileTab: React.FC<ProfileTabProps> = ({ coachProfile, user, showEditProfile, setShowEditProfile, handleUpdateCoachProfile }) => {
  // Reference for file input
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [profileTab, setProfileTab] = useState("professional");
  
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-md shadow-sm border">
        {/* Coach profile header - similar to the admin view */}
        <div className="flex flex-col md:flex-row md:items-start p-4 md:p-6 gap-6 relative">
          <div className="md:w-1/4 flex flex-col items-center md:items-start">
            <div className="relative">
              <Avatar className="h-28 w-28 mb-2">
                <AvatarImage src={coachProfile?.profileImage || ''} alt={coachProfile?.name} />
                <AvatarFallback className="text-3xl bg-primary/10 text-primary">{coachProfile?.name?.charAt(0) || user?.username?.charAt(0)}</AvatarFallback>
              </Avatar>
              {showEditProfile && (
                <div className="absolute bottom-2 right-0 bg-primary text-white p-1 rounded-full cursor-pointer"
                    onClick={() => fileInputRef.current?.click()}>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                  />
                  <PencilIcon className="h-4 w-4" />
                </div>
              )}
            </div>
            
            <div className="mt-2 text-center md:text-left">
              <h2 className="text-xl font-bold">{coachProfile?.name}</h2>
              <div className="flex items-center mt-1 justify-center md:justify-start">
                <Badge 
                  variant="outline" 
                  className={`${coachProfile?.isActive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200'} rounded-full`}
                >
                  {coachProfile?.isActive ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="md:w-2/4 space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-primary/80 shrink-0" />
              <span className="text-sm">{coachProfile?.location || 'Location not specified'}</span>
            </div>
            
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-primary/80 shrink-0" />
              <span className="text-sm">{coachProfile?.email}</span>
            </div>
            
            {coachProfile?.expertiseAreas && coachProfile.expertiseAreas.length > 0 && (
              <div className="flex items-start gap-2">
                <Compass className="h-4 w-4 text-primary/80 shrink-0 mt-1" />
                <div>
                  <span className="text-sm font-medium">Areas of Expertise:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {coachProfile.expertiseAreas.map((area: string, index: number) => (
                      <Badge key={index} variant="outline" className="bg-primary/5 hover:bg-primary/5 text-primary border-primary/20">
                        {area}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
            
            {coachProfile?.languages && coachProfile.languages.length > 0 && (
              <div className="flex items-start gap-2">
                <Globe className="h-4 w-4 text-primary/80 shrink-0 mt-1" />
                <div>
                  <span className="text-sm font-medium">Languages:</span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {coachProfile.languages.map((language: string, index: number) => (
                      <Badge key={index} variant="outline" className="bg-blue-50 hover:bg-blue-50 text-blue-700 border-blue-200">
                        {language}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {/* Action buttons */}
          <div className="md:w-1/4 flex md:justify-end mt-4 md:mt-0">
            <Button 
              variant="outline" 
              onClick={() => setShowEditProfile(!showEditProfile)}
              className="flex items-center gap-1"
            >
              <PencilIcon className="h-3.5 w-3.5" />
              {showEditProfile ? 'Cancel Edit' : 'Edit Profile'}
            </Button>
          </div>
        </div>
        
        {/* Tabs for different profile sections - similar to admin view */}
        <div className="border-t">
          <div className="flex border-b overflow-x-auto">
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === 'professional' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setProfileTab('professional')}
            >
              <FileText className="h-4 w-4 inline mr-1" />
              Professional Profile
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === 'expertise' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setProfileTab('expertise')}
            >
              <Star className="h-4 w-4 inline mr-1" />
              Areas of Expertise
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === 'languages' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setProfileTab('languages')}
            >
              <Globe className="h-4 w-4 inline mr-1" />
              Languages
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === 'certifications' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setProfileTab('certifications')}
            >
              <Award className="h-4 w-4 inline mr-1" />
              Certifications
            </button>
            <button
              className={`px-4 py-2 font-medium text-sm transition-colors relative whitespace-nowrap ${profileTab === 'education' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
              onClick={() => setProfileTab('education')}
            >
              <GraduationCap className="h-4 w-4 inline mr-1" />
              Education
            </button>
          </div>
        </div>
        
        {/* Tab content */}
        <div className="p-6">
          {profileTab === 'professional' && (
            <div className="space-y-6">
              {/* Professional Profile */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Professional Bio</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <Textarea 
                      className="min-h-[150px]"
                      placeholder="Enter your professional bio"
                      defaultValue={coachProfile?.bio || ''}
                      id="coach-bio"
                    />
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <p>{coachProfile?.bio || 'No professional bio available.'}</p>
                  </div>
                )}
              </div>
              
              {/* Brief Profile */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Brief Profile</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <Textarea 
                      className="min-h-[100px]"
                      placeholder="Enter a brief profile description"
                      defaultValue={coachProfile?.briefProfile || ''}
                      id="coach-brief-profile"
                    />
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    <p>{coachProfile?.briefProfile || 'No brief profile available.'}</p>
                  </div>
                )}
              </div>
              
              {/* LinkedIn Profile */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Linkedin className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">LinkedIn Profile</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <Input 
                      placeholder="Enter your LinkedIn profile URL"
                      defaultValue={coachProfile?.linkedinProfile || ''}
                      id="coach-linkedin"
                    />
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="prose prose-sm max-w-none">
                    {coachProfile?.linkedinProfile ? (
                      <a href={coachProfile.linkedinProfile} target="_blank" rel="noopener noreferrer" className="text-primary flex items-center gap-1">
                        <ExternalLink className="h-4 w-4" />
                        {coachProfile.linkedinProfile}
                      </a>
                    ) : (
                      <p>No LinkedIn profile available.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {profileTab === 'expertise' && (
            <div className="space-y-6">
              {/* Areas of Expertise */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Star className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Areas of Expertise</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {['Leadership', 'Management', 'Strategy', 'Communication', 'Personal Development', 'Team Building', 'Career Growth', 'Executive Coaching'].map((area, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`expertise-${index}`} 
                            checked={coachProfile?.expertiseAreas?.includes(area)} 
                          />
                          <label
                            htmlFor={`expertise-${index}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {area}
                          </label>
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t">
                      <label className="text-sm font-medium">Add Custom Expertise Area</label>
                      <div className="flex gap-2 mt-2">
                        <Input placeholder="Enter expertise area" />
                        <Button variant="outline" size="sm">Add</Button>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {coachProfile?.expertiseAreas?.length > 0 ? (
                      coachProfile.expertiseAreas.map((area, index) => (
                        <Badge key={index} variant="outline" className="bg-primary/5 hover:bg-primary/5 text-primary border-primary/20">
                          {area}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No areas of expertise specified.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {profileTab === 'languages' && (
            <div className="space-y-6">
              {/* Languages */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Globe className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Languages</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {['English', 'Spanish', 'French', 'German', 'Chinese', 'Japanese', 'Portuguese', 'Russian', 'Hindi', 'Bengali'].map((language, index) => (
                        <div key={index} className="flex items-center space-x-2">
                          <Checkbox 
                            id={`language-${index}`} 
                            checked={coachProfile?.languages?.includes(language)} 
                          />
                          <label
                            htmlFor={`language-${index}`}
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                          >
                            {language}
                          </label>
                        </div>
                      ))}
                    </div>
                    <div className="pt-4 border-t">
                      <label className="text-sm font-medium">Add Custom Language</label>
                      <div className="flex gap-2 mt-2">
                        <Input placeholder="Enter language" />
                        <Button variant="outline" size="sm">Add</Button>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {coachProfile?.languages?.length > 0 ? (
                      coachProfile.languages.map((language, index) => (
                        <Badge key={index} variant="outline" className="bg-blue-50 hover:bg-blue-50 text-blue-700 border-blue-200">
                          {language}
                        </Badge>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No languages specified.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {profileTab === 'certifications' && (
            <div className="space-y-6">
              {/* Certifications */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Award className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Certifications</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      {(coachProfile?.certifications?.length > 0 ? coachProfile.certifications : ['']).map((cert, index) => (
                        <div key={index} className="flex gap-2">
                          <Input 
                            placeholder="Enter certification" 
                            defaultValue={cert} 
                            className="flex-1"
                          />
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button variant="outline" size="sm" className="flex items-center gap-1">
                      <Plus className="h-4 w-4" />
                      Add Certification
                    </Button>
                    <div className="flex justify-end pt-4">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {coachProfile?.certifications?.length > 0 ? (
                      coachProfile.certifications.map((cert, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <Award className="h-4 w-4 text-yellow-500" />
                          <span>{cert}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No certifications specified.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
          
          {profileTab === 'education' && (
            <div className="space-y-6">
              {/* Education */}
              <div className="rounded-md bg-slate-50 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <GraduationCap className="h-5 w-5 text-primary" />
                  <h3 className="font-medium">Education</h3>
                </div>
                
                {showEditProfile ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      {(coachProfile?.education?.length > 0 ? coachProfile.education : ['']).map((edu, index) => (
                        <div key={index} className="flex gap-2">
                          <Input 
                            placeholder="Enter education details" 
                            defaultValue={edu} 
                            className="flex-1"
                          />
                          <Button variant="outline" size="sm">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button variant="outline" size="sm" className="flex items-center gap-1">
                      <Plus className="h-4 w-4" />
                      Add Education
                    </Button>
                    <div className="flex justify-end pt-4">
                      <Button 
                        onClick={handleUpdateCoachProfile}
                        className="flex items-center gap-1"
                      >
                        <Save className="h-4 w-4" />
                        Save Changes
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {coachProfile?.education?.length > 0 ? (
                      coachProfile.education.map((edu, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <GraduationCap className="h-4 w-4 text-blue-500" />
                          <span>{edu}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No education details specified.</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
        <CardContent className="pt-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-muted-foreground">Total Sessions</h3>
              <p className="text-2xl font-bold">{coachSessions?.length || 0}</p>
            </div>
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-muted-foreground">Upcoming Sessions</h3>
              <p className="text-2xl font-bold">
                {coachSessions?.filter(s => new Date(s.scheduledAt) > new Date() && s.status !== 'cancelled').length || 0}
              </p>
            </div>
            <div className="bg-muted/30 p-4 rounded-lg">
              <h3 className="text-sm font-medium text-muted-foreground">Average Rating</h3>
              <div className="flex items-center">
                <span className="text-2xl font-bold mr-1">4.8</span>
                <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default function CoachDashboard() {
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // Get the tab from URL query parameters if exists
  const searchParams = new URLSearchParams(location.search);
  const tabFromUrl = searchParams.get('tab');
  
  // State for tabs and forms
  const [activeTab, setActiveTab] = useState(tabFromUrl || "dashboard");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [generalAvailability, setGeneralAvailability] = useState("");
  const [timezone, setTimezone] = useState("UTC");
  const [showEditProfile, setShowEditProfile] = useState(false);
  
  // Determine if user is authenticated
  const isAuthenticated = !!user;
  
  // Handle user type checking with useEffect (must be before any conditional rendering)
  useEffect(() => {
    if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
      toast({
        title: "Access Denied",
        description: "You don't have permission to access the coach dashboard.",
        variant: "destructive"
      });
    }
  }, [isLoading, user, toast]);

  // Fetch the coach profile with type
  const {
    data: coachProfileResponse,
    isLoading: profileLoading,
    error: profileError,
    refetch: refetchProfile
  } = useQuery<ApiResponse<CoachProfile>>({
    queryKey: ['/api/coach/profile'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });

  // Fetch the coach's sessions with type
  const {
    data: coachSessionsResponse,
    isLoading: sessionsLoading,
    error: sessionsError
  } = useQuery<ApiResponse<CoachingSession[]>>({
    queryKey: ['/api/coach/sessions'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Fetch the coach's session notes
  const {
    data: coachNotesResponse,
    isLoading: notesLoading,
    error: notesError
  } = useQuery<ApiResponse<SessionNote[]>>({
    queryKey: ['/api/coach/notes'],
    enabled: isAuthenticated && (user?.userType === 'coach' || user?.isAdmin)
  });
  
  // Extract the data from the responses
  const coachProfile = coachProfileResponse?.success ? coachProfileResponse.data : null;
  const CoachingSession = coachSessionsResponse?.success ? coachSessionsResponse.data : null;
  const sessionNotes = coachNotesResponse?.success ? coachNotesResponse.data : null;
  
  // Handle errors with useEffect to avoid re-renders
  useEffect(() => {
    if (profileError) {
      toast({
        title: "Error",
        description: "Failed to load coach profile. Please try again later.",
        variant: "destructive"
      });
    }
  }, [profileError, toast]);
  
  useEffect(() => {
    if (sessionsError) {
      toast({
        title: "Error",
        description: "Failed to load coaching sessions. Please try again later.",
        variant: "destructive"
      });
    }
  }, [sessionsError, toast]);
  
  useEffect(() => {
    if (notesError) {
      toast({
        title: "Error",
        description: "Failed to load session notes. Please try again later.",
        variant: "destructive"
      });
    }
  }, [notesError, toast]);

  // Set up mutation for updating coach profile
  const updateCoachMutation = useMutation({
    mutationFn: async (updatedProfile: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedProfile),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update coach profile');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Your profile has been updated',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
      setShowEditProfile(false);
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });
  
  // Set up mutation for toggling action item completion status
  const toggleActionCompleteMutation = useMutation({
    mutationFn: async ({ id, completed }: { id: number, completed: boolean }) => {
      const response = await fetch(`/api/notes/${id}/complete`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ completed }),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update action item status');
      }
      
      return response.json();
    },
    onSuccess: () => {
      // Refetch notes data after successful update
      queryClient.invalidateQueries({ queryKey: ['/api/coach/notes'] });
      toast({
        title: "Action item updated",
        description: "The status has been updated successfully",
      });
    },
    onError: (error) => {
      console.error("Error updating action item:", error);
      toast({
        title: "Update failed",
        description: "There was a problem updating the action item",
        variant: "destructive",
      });
    },
  });

  // Set up mutation for adding availability slot
  const addAvailabilityMutation = useMutation({
    mutationFn: async (newAvailability: Partial<CoachProfile>) => {
      const response = await fetch(`/api/coaches/${coachProfile?.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newAvailability),
      });
      
      if (!response.ok) {
        throw new Error('Failed to update availability');
      }
      
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Availability updated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/coach/profile'] });
      
      // Reset form inputs
      setSelectedDate(undefined);
      setStartTime("09:00");
      setEndTime("17:00");
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: `Failed to update availability: ${error instanceof Error ? error.message : 'Unknown error'}`,
        variant: 'destructive',
      });
    },
  });

  // Set initial values for availability form when profile loads
  useEffect(() => {
    if (coachProfile?.availability) {
      setGeneralAvailability(coachProfile.availability.generalAvailability || "");
      setTimezone(coachProfile.availability.timezone || "UTC");
    }
  }, [coachProfile]);

  // Create the coach navigation sections with activeTab and setActiveTab using useMemo for proper re-rendering
  const coachNavSections = useMemo(() => createCoachNavSections(activeTab, setActiveTab), [activeTab]);
  console.log("coach nav section", coachNavSections, "activeTab:", activeTab)
  
  // When a top menu item is clicked, select that section and update all UI components accordingly
  const handleTopMenuClick = (tab: string) => {
    console.log(`Top menu clicked: ${tab}`);
    
    // Update the URL query parameter to include the tab
    const searchParams = new URLSearchParams(location.search);
    searchParams.set('tab', tab);
    
    // Update the browser URL without reloading the page
    navigate(`${location.pathname}?${searchParams.toString()}`);
    
    // Set the active tab - this will be passed to DashboardLayout via initialActiveSection
    // and will synchronize the top menu with the sidebar navigation
    setActiveTab(tab);
    
    // Re-initialize coachNavSections to ensure navigation is updated properly
    // This is important to ensure that the sidebar and top menu stay synchronized
    const updatedNavSections = createCoachNavSections(tab, setActiveTab);
  };

  // Show loading state
  if (isLoading || profileLoading) {
    return (
      <ModernDashboardLayout 
        navSections={coachNavSections}
        initialActiveSection={activeTab}
      >
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-lg">Loading coach dashboard...</p>
          </div>
        </div>
      </ModernDashboardLayout>
    );
  }

  // Redirect if not authenticated or not a coach
  if (!isLoading && !user) {
    return <Navigate to="/auth" />;
  }

  // Handle coach access redirection
  if (!isLoading && user && user?.userType !== 'coach' && !user?.isAdmin) {
    return <Navigate to="/" />;
  }

  // Format dates for display
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString() + ' at ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Handle adding new availability slot
  const handleAddAvailabilitySlot = () => {
    if (!selectedDate || !startTime || !endTime) {
      toast({
        title: "Error",
        description: "Please select a date and time range.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate that end time is after start time
    if (startTime >= endTime) {
      toast({
        title: "Error",
        description: "End time must be after start time.",
        variant: "destructive"
      });
      return;
    }
    
    // Validate that the slot is not in the past
    const now = new Date();
    const slotDateTime = new Date(`${format(selectedDate, 'yyyy-MM-dd')}T${startTime}`);
    
    if (slotDateTime < now) {
      toast({
        title: "Error",
        description: "Cannot create availability slots in the past.",
        variant: "destructive"
      });
      return;
    }
    
    // Prepare the update data
    const availabilitySlots = [...(coachProfile?.availability?.availabilitySlots || [])];
    
    // Add the new slot
    availabilitySlots.push({
      date: format(selectedDate, 'yyyy-MM-dd'),
      startTime,
      endTime,
      status: 'available'
    });
    
    // Update the coach profile
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        availabilitySlots
      }
    });
  };

  // Handle removing an availability slot
  const handleRemoveAvailabilitySlot = (index: number) => {
    if (!coachProfile?.availability?.availabilitySlots) return;
    
    // Create a copy of the availability slots array
    const availabilitySlots = [...coachProfile.availability.availabilitySlots];
    
    // Remove the slot at the specified index
    availabilitySlots.splice(index, 1);
    
    // Update the coach profile with the new array
    addAvailabilityMutation.mutate({
      availability: {
        ...coachProfile.availability,
        availabilitySlots
      }
    });
    
    toast({
      title: 'Removing...',
      description: 'Removing availability slot',
    });
  };

  // Handle updating general availability settings
  const handleUpdateGeneralAvailability = () => {
    updateCoachMutation.mutate({
      availability: {
        ...coachProfile?.availability,
        generalAvailability,
        timezone
      }
    });
  };

  // Improved session organization with better categorization
  const now = new Date();
  
  // Get today's date with time set to start of day for date comparisons
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get tomorrow's date for grouping
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  
  // Get next week's date for grouping
  const nextWeek = new Date(today);
  nextWeek.setDate(nextWeek.getDate() + 7);
  
  // Get last week's date for grouping past sessions
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 7);
  
  // Get last month's date for grouping past sessions
  const lastMonth = new Date(today);
  lastMonth.setMonth(lastMonth.getMonth() - 1);
  
  // Categorize upcoming sessions
  const todaySessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      return sessionDate >= now && sessionDate.getDate() === today.getDate() && 
        sessionDate.getMonth() === today.getMonth() && 
        sessionDate.getFullYear() === today.getFullYear();
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const tomorrowSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate.getTime() === tomorrow.getTime();
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const thisWeekSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate > tomorrow && sessionDate < nextWeek;
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  const laterSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0); // Compare only the date part
      return sessionDate >= nextWeek;
    }
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  // All upcoming sessions
  const upcomingSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) >= now
  ).sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  
  // Categorize past sessions
  const recentSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < today && sessionDate >= lastWeek;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const olderSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < lastWeek && sessionDate >= lastMonth;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const archivedSessions = coachSessions?.filter(
    session => {
      const sessionDate = new Date(session.scheduledAt);
      sessionDate.setHours(0, 0, 0, 0);
      return sessionDate < lastMonth;
    }
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  // All past sessions  
  const pastSessions = coachSessions?.filter(
    session => new Date(session.scheduledAt) < now
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  // Filter by status
  const completedSessions = coachSessions?.filter(
    session => session.status === 'completed'
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());
  
  const cancelledSessions = coachSessions?.filter(
    session => session.status === 'cancelled'
  ).sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime());

  // Handle updating coach profile
  const handleUpdateCoachProfile = () => {
    const bioElement = document.getElementById('bio') as HTMLTextAreaElement;
    const expertiseElement = document.getElementById('expertiseAreas') as HTMLInputElement;
    const languagesElement = document.getElementById('languages') as HTMLInputElement;
    
    if (!bioElement || !expertiseElement || !languagesElement) {
      toast({
        title: "Error",
        description: "Could not find all form fields",
        variant: "destructive"
      });
      return;
    }
    
    const bio = bioElement.value;
    const expertiseAreas = expertiseElement.value.split(',').map(area => area.trim()).filter(Boolean);
    const languages = languagesElement.value.split(',').map(lang => lang.trim()).filter(Boolean);
    
    updateCoachMutation.mutate({
      bio,
      expertiseAreas,
      languages
    });
  };

  // Create summary cards for dashboard view
  const DashboardSummary = () => {
    return (
      <div className="space-y-8">
        {/* Welcome Section */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={coachProfile?.profileImage} />
              <AvatarFallback className="bg-[#fa6793] text-white text-xl">
                {coachProfile?.name?.split(' ').map(n => n[0]).join('') || 'C'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Welcome, {coachProfile?.name || user?.firstName}
              </h1>
              <p className="text-gray-600 mt-1">
                Here's an overview of your coaching activities
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-blue-500">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <CalendarIcon className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Upcoming Sessions</p>
                  <p className="text-2xl font-bold text-gray-900">{upcomingSessions?.length || 0}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-orange-500">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-100 rounded-lg">
                  <ClipboardListIcon className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Action Items</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {sessionNotes?.filter(note => (note.noteType === 'action_item' || note.isAction) && !note.actionCompleted).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="hover:shadow-md transition-shadow border-l-4 border-l-green-500">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <CalendarDays className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Available Slots</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {coachProfile?.availability?.availabilitySlots?.filter(slot => 
                      new Date(`${slot.date}T${slot.endTime}`) > new Date() && 
                      slot.status === 'available'
                    ).length || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="bg-white rounded-lg border p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Target className="h-5 w-5 text-[#fa6793]" />
            Quick Actions
          </h3>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab('coachees')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-teal-100 rounded-lg">
                    <UserPlus className="h-5 w-5 text-teal-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Invite Learner</p>
                    <p className="text-sm text-gray-600">Invite to your coaching sessions</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab('availability')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <Calendar className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Manage Availability</p>
                    <p className="text-sm text-gray-600">Update your coaching slots</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab('sessions')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Video className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">View Sessions</p>
                    <p className="text-sm text-gray-600">Manage upcoming sessions</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveTab('notes')}>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-green-100 rounded-lg">
                    <FileText className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Notes & Actions</p>
                    <p className="text-sm text-gray-600">Review session notes</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
  };

  // Sessions tab component
  const SessionsTab = () => {
    // State for filtering sessions
    const [sessionView, setSessionView] = useState("upcoming");
    const [statusFilter, setStatusFilter] = useState("all_statuses");
    const [timeFilter, setTimeFilter] = useState("recent");
    const [searchTerm, setSearchTerm] = useState("");
    const navigate = useNavigate();
    
    // Function to format the date in a user-friendly way
    const formatDate = (dateString: string) => {
      const date = new Date(dateString);
      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);
      
      // Check if it's today or tomorrow
      if (date.toDateString() === today.toDateString()) {
        return `Today, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      } else if (date.toDateString() === tomorrow.toDateString()) {
        return `Tomorrow, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      } else {
        return `${date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}, ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
      }
    };
    
    // Session card renderer for consistent UI
    const renderSessionCard = (session: CoachingSession, showJoin: boolean = false) => {
      const sessionDate = new Date(session.scheduledAt);
      const now = new Date();
      const isToday = sessionDate.toDateString() === now.toDateString();
      
      // Check if session is within 15 minutes of start time or is in progress
      const fifteenMinBefore = new Date(sessionDate.getTime() - 15 * 60000);
      const thirtyMinAfter = new Date(sessionDate.getTime() + session.duration * 60000 + 30 * 60000);
      const canJoin = showJoin && now >= fifteenMinBefore && now <= thirtyMinAfter;
      
      // Check if session is upcoming (scheduled for future)
      const isUpcoming = sessionDate >= now;
      
      // Find the associated notes for this session
      const sessionHasNotes = sessionNotes?.some(note => note.sessionId === session.id);
      
      // Calculate time remaining for upcoming sessions
      const getTimeRemaining = () => {
        if (!isUpcoming) return null;
        
        const diffMs = sessionDate.getTime() - now.getTime();
        const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
        const diffHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const diffMinutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
        
        if (diffDays > 0) {
          return `${diffDays} day${diffDays > 1 ? 's' : ''} ${diffHours} hr${diffHours > 1 ? 's' : ''} remaining`;
        } else if (diffHours > 0) {
          return `${diffHours} hr${diffHours > 1 ? 's' : ''} ${diffMinutes} min remaining`;
        } else if (diffMinutes > 0) {
          return `${diffMinutes} min remaining`;
        } else {
          return "Starting now";
        }
      };
      
      // Status badge styling
      const getStatusBadge = () => {
        switch(session.status) {
          case 'scheduled':
            return <Badge className="bg-primary text-primary-foreground">Scheduled</Badge>;
          case 'completed':
            return <Badge variant="outline" className="bg-green-100 text-green-800 border-green-300">Completed</Badge>;
          case 'cancelled':
            return <Badge variant="outline" className="bg-red-100 text-red-800 border-red-300">Cancelled</Badge>;
          case 'rescheduled':
            return <Badge variant="outline" className="bg-yellow-100 text-yellow-800 border-yellow-300">Rescheduled</Badge>;
          default:
            return <Badge variant="outline">{session.status}</Badge>;
        }
      };
      
      // Format time from session.scheduledAt
      const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      };
      
      return (
        <div className="bg-white rounded-md border border-border overflow-hidden shadow-sm hover:shadow transition-all duration-200 mb-4">
          <div className={`${isUpcoming ? 'border-l-4 border-primary' : session.status === 'completed' ? 'border-l-4 border-green-500' : session.status === 'cancelled' ? 'border-l-4 border-red-500' : 'border-l-4 border-muted'}`}>
            <div className="p-4">
              <div className="flex justify-between items-start gap-4">
                <div className="flex-1">
                  <div className="flex justify-between items-center mb-1">
                    <h3 className="font-medium text-lg">{session.topic}</h3>
                    {getStatusBadge()}
                  </div>
                  
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground mb-3">
                    <div className="flex items-center">
                      <CalendarIcon className="h-3.5 w-3.5 mr-1" />
                      <span className="font-medium text-foreground">{formatDate(session.scheduledAt)}</span>
                    </div>
                    <div className="flex items-center">
                      <Clock className="h-3.5 w-3.5 mr-1" />
                      <span>{formatTime(session.scheduledAt)}</span>
                    </div>
                    <div className="flex items-center">
                      <HourglassIcon className="h-3.5 w-3.5 mr-1" />
                      <span>({session.duration} min)</span>
                    </div>
                  </div>
                  
                  {/* Enhanced learner information with improved styling */}
                  <div className="flex items-center mt-2 mb-3 bg-slate-50 p-2.5 rounded-md">
                    {session.user?.profileImage ? (
                      <img 
                        src={session.user?.profileImage} 
                        alt={session.user?.name || 'Learner'} 
                        className="h-8 w-8 rounded-full mr-2 object-cover"
                      />
                    ) : (
                      <div className="h-8 w-8 rounded-full bg-primary/10 text-primary flex items-center justify-center mr-2">
                        <UserIcon className="h-4 w-4" />
                      </div>
                    )}
                    <div>
                      <div className="text-sm font-medium">
                      {/* {session?.user?.displayName || 'Unknown Learner'} */}
                      </div>
                      {session.user?.email && (
                        <div className="text-xs text-muted-foreground">
                          {session.user.email}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Session status information - removed as requested */}
                  
                  {session.status === 'completed' && (
                    <div className="flex items-center mt-2 mb-3 bg-green-50 p-2.5 rounded-md">
                      <CheckCircle className="h-4 w-4 text-green-600 mr-2.5" />
                      <div className="text-xs text-green-700">
                        <span className="font-medium">
                          Session completed on {formatDate(session.scheduledAt)}
                        </span>
                        {sessionHasNotes && (
                          <div className="text-xs text-green-600 mt-0.5">
                            Session notes available
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                  
                  {session.status === 'cancelled' && (
                    <div className="flex items-center mt-2 mb-3 bg-red-50 p-2.5 rounded-md">
                      <XCircle className="h-4 w-4 text-red-600 mr-2.5" />
                      <div className="text-xs text-red-700">
                        <span className="font-medium">
                          Session cancelled
                        </span>
                        {sessionHasNotes && (
                          <div className="text-xs text-red-600 mt-0.5">
                            Session notes available
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="flex justify-end gap-2 mt-4">
                {/* Show view notes button for completed or cancelled sessions that have notes */}
                {(session.status === 'completed' || session.status === 'cancelled') && sessionHasNotes && (
                  <Button variant="outline" size="sm" asChild className="h-8 px-3 py-1 text-xs">
                    <Link to={`/coach-dashboard?tab=notes&session=${session.id}`}>
                      <span className="flex items-center gap-1">
                        <ClipboardListIcon className="h-3.5 w-3.5" />
                        View Notes
                      </span>
                    </Link>
                  </Button>
                )}
                
                <Button variant="outline" size="sm" asChild className="h-8 px-3 py-1 text-xs">
                  <Link to={`/coaching/sessions/${session.id}`}>
                    <span className="flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </span>
                  </Link>
                </Button>
                
                {canJoin && (
                  <Button size="sm" asChild className="h-8 px-3 py-1 text-xs bg-primary hover:bg-primary/90">
                    <Link to={`/coaching/sessions/${session.id}`}>
                      <span className="flex items-center gap-1">
                        <Video className="h-3.5 w-3.5" />
                        Join Session
                      </span>
                    </Link>
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      );
    };
    
    // Render section with title and sessions list
    const renderSessionSection = (title: string, sessions: CoachingSession[] | undefined, showJoin: boolean = false) => {
      if (!sessions || sessions.length === 0) return null;
      
      // Filter sessions by search term if there is one
      const filteredSessions = searchTerm 
        ? sessions.filter(session => session.topic.toLowerCase().includes(searchTerm.toLowerCase()))
        : sessions;
        
      if (filteredSessions.length === 0) return null;
      
      return (
        <div className="mb-8">
          <div className="flex justify-between items-center mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-medium">{title}</h3>
              <Badge variant="outline" className="rounded-full px-2 py-0.5 text-xs font-normal">
                {filteredSessions.length}
              </Badge>
            </div>
          </div>
          <div>
            {filteredSessions.map((session) => renderSessionCard(session, showJoin))}
          </div>
        </div>
      );
    };
    
    // If loading
    if (sessionsLoading) {
      return (
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="p-4 border rounded-md animate-pulse">
              <div className="h-5 bg-muted rounded w-1/3 mb-4"></div>
              <div className="h-4 bg-muted rounded w-1/2 mb-2"></div>
              <div className="h-4 bg-muted rounded w-1/4"></div>
              <div className="flex justify-end mt-4">
                <div className="h-8 bg-muted rounded w-24"></div>
              </div>
            </div>
          ))}
        </div>
      );
    }
    
    // Filter sessions based on search term and other filters
    const filterSessions = (sessions: CoachingSession[] | undefined) => {
      if (!sessions) return [];
      
      let filtered = sessions;
      
      // Apply search filter
      if (searchTerm) {
        filtered = filtered.filter(session => 
          session.topic.toLowerCase().includes(searchTerm.toLowerCase())
        );
      }
      
      // Apply status filter for all and past views
      if (statusFilter !== "all_statuses" && (sessionView === "past" || sessionView === "all")) {
        filtered = filtered.filter(session => session.status === statusFilter);
      }
      
      return filtered;
    };
    
    // If no sessions at all
    if (!coachSessions || coachSessions.length === 0) {
      return (
        <div className="bg-white rounded-lg border p-8 text-center">
          <div className="flex flex-col items-center justify-center max-w-md mx-auto">
            <CalendarClock className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-xl font-medium mb-2">No coaching sessions found</h3>
            <p className="text-muted-foreground mb-6">You don't have any coaching sessions yet. Get started by scheduling your first session.</p>
            <Button asChild>
              <Link to="/coaching">Schedule a Session</Link>
            </Button>
          </div>
        </div>
      );
    }
    
    return (
      <div className="space-y-6">
        {/* Header with title and tabs */}
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
          <h2 className="text-2xl font-semibold">Coaching Sessions</h2>
          <Tabs value={sessionView} onValueChange={setSessionView} className="w-auto">
            <TabsList className="grid grid-cols-3">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="past">Past</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        
        {/* Search bar for all views */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search sessions by topic..." 
            className="pl-10 w-full md:max-w-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        {/* Upcoming Sessions View */}
        {sessionView === 'upcoming' && (
          <>
            {filterSessions(upcomingSessions).length > 0 ? (
              <div>
                {renderSessionSection("Today", filterSessions(todaySessions), true)}
                {renderSessionSection("Tomorrow", filterSessions(tomorrowSessions), false)}
                {renderSessionSection("This Week", filterSessions(thisWeekSessions), false)}
                {renderSessionSection("Later", filterSessions(laterSessions), false)}
                
                {filterSessions(upcomingSessions).length === 0 && searchTerm && (
                  <div className="text-center p-8 border rounded-md bg-white">
                    <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                    <p className="text-muted-foreground mb-4">No sessions found matching "{searchTerm}"</p>
                    <Button variant="outline" onClick={() => setSearchTerm("")}>
                      Clear Search
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-8 border rounded-md bg-white">
                <CalendarClock className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-medium mb-1">No upcoming sessions</h3>
                <p className="text-muted-foreground mb-4">You don't have any upcoming coaching sessions scheduled.</p>
                <Button asChild>
                  <Link to="/coaching">Schedule a Session</Link>
                </Button>
              </div>
            )}
          </>
        )}
        
        {/* Past Sessions View */}
        {sessionView === 'past' && (
          <>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_statuses">All Statuses</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                </SelectContent>
              </Select>
              
              <Select value={timeFilter} onValueChange={setTimeFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by time" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Last Week</SelectItem>
                  <SelectItem value="last_month">Last Month</SelectItem>
                  <SelectItem value="all_past">All Past Sessions</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            {filterSessions(pastSessions).length > 0 ? (
              <div className="mt-6">
                {timeFilter === 'recent' && renderSessionSection("Last Week", filterSessions(recentSessions))}
                {timeFilter === 'last_month' && renderSessionSection("Last Month", filterSessions(olderSessions))}
                {timeFilter === 'all_past' && renderSessionSection("All Past Sessions", filterSessions(pastSessions))}
                
                {filterSessions(pastSessions).length === 0 && (
                  <div className="text-center p-8 border rounded-md bg-white">
                    <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                    <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                    <p className="text-muted-foreground mb-4">
                      {searchTerm 
                        ? `No sessions found matching "${searchTerm}"`
                        : "No sessions found with the selected filters"}
                    </p>
                    <Button variant="outline" onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("all_statuses");
                    }}>
                      Clear Filters
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-8 border rounded-md bg-white mt-6">
                <History className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                <h3 className="text-lg font-medium mb-1">No past sessions</h3>
                <p className="text-muted-foreground mb-4">You don't have any past coaching sessions.</p>
                <Button asChild>
                  <Link to="/coaching">Schedule Your First Session</Link>
                </Button>
              </div>
            )}
          </>
        )}
        
        {/* All Sessions View */}
        {sessionView === 'all' && (
          <>
            <div className="flex flex-col sm:flex-row gap-4 sm:items-center sm:justify-between">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all_statuses">All Statuses</SelectItem>
                  <SelectItem value="scheduled">Scheduled</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
              
              <Button 
                variant="outline" 
                size="sm" 
                className={cn(
                  "flex items-center gap-1",
                  !(searchTerm || statusFilter !== "all_statuses") && "invisible"
                )}
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("all_statuses");
                }}
              >
                <X className="h-3.5 w-3.5" />
                Clear Filters
              </Button>
            </div>
            
            <div className="mt-6">
              {filterSessions(coachSessions).length > 0 ? (
                <div>
                  {filterSessions(coachSessions)
                    .sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())
                    .map(session => renderSessionCard(session, new Date(session.scheduledAt) >= new Date()))}
                </div>
              ) : (
                <div className="text-center p-8 border rounded-md bg-white">
                  <SearchX className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                  <h3 className="text-lg font-medium mb-1">No matching sessions</h3>
                  <p className="text-muted-foreground mb-4">
                    {searchTerm 
                      ? `No sessions found matching "${searchTerm}"`
                      : "No sessions found with the selected filters"}
                  </p>
                  <Button variant="outline" onClick={() => {
                    setSearchTerm("");
                    setStatusFilter("all_statuses");
                  }}>
                    Clear Filters
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    );
  };

  // Notes tab component
  const NotesTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Session Notes & Action Items</h2>
        </div>
        
        {notesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-muted rounded"></div>
            ))}
          </div>
        ) : sessionNotes && sessionNotes.length > 0 ? (
          <Tabs defaultValue="all" className="w-full">
            <TabsList className="grid grid-cols-3 mb-4">
              <TabsTrigger value="all">All Notes</TabsTrigger>
              <TabsTrigger value="actions">Action Items</TabsTrigger>
              <TabsTrigger value="key_points">Key Points</TabsTrigger>
            </TabsList>
            
            <TabsContent value="all" className="space-y-4">
              {sessionNotes.map((note) => (
                <Card key={note.id} className={`overflow-hidden ${note.noteType === 'action_item' || note.isAction ? 'border-l-4 border-primary' : ''}`}>
                  <CardHeader className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          {note.session && (
                            <Badge variant="outline" className="font-normal">
                              {note.session.topic || `Session ${note.sessionId}`}
                            </Badge>
                          )}
                          {note.noteType === 'action_item' || note.isAction ? (
                            <Badge>Action Item</Badge>
                          ) : note.noteType === 'key_point' ? (
                            <Badge variant="secondary">Key Point</Badge>
                          ) : (
                            <Badge variant="outline">Note</Badge>
                          )}
                        </div>
                        <CardTitle className="text-base font-medium">
                          {note.content.length > 100 ? note.content.substring(0, 100) + '...' : note.content}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                          {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                        </CardDescription>
                      </div>
                      {(note.noteType === 'action_item' || note.isAction) && (
                        <Checkbox 
                          id={`action-${note.id}`}
                          checked={note.actionCompleted || false}
                          onCheckedChange={(checked) => 
                            toggleActionCompleteMutation.mutate({ 
                              id: note.id, 
                              completed: checked === true 
                            })
                          }
                          disabled={toggleActionCompleteMutation.isPending}
                        />
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </TabsContent>
            
            <TabsContent value="actions" className="space-y-4">
              {sessionNotes.filter(note => note.noteType === 'action_item' || note.isAction).length > 0 ? (
                sessionNotes
                  .filter(note => note.noteType === 'action_item' || note.isAction)
                  .map((note) => (
                    <Card key={note.id} className="overflow-hidden border-l-4 border-primary">
                      <CardHeader className="p-4">
                        <div className="flex justify-between items-start">
                          <div>
                            <div className="flex items-center gap-2 mb-1">
                              {note.session && (
                                <Badge variant="outline" className="font-normal">
                                  {note.session.topic || `Session ${note.sessionId}`}
                                </Badge>
                              )}
                              <Badge>Action Item</Badge>
                            </div>
                            <CardTitle className="text-base font-medium">{note.content}</CardTitle>
                            <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                              {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                              {note.actionDueDate && (
                                <span className="ml-2 text-destructive">Due: {new Date(note.actionDueDate).toLocaleDateString()}</span>
                              )}
                            </CardDescription>
                          </div>
                          <Checkbox 
                            id={`action-${note.id}`} 
                            checked={note.actionCompleted || false}
                            onCheckedChange={(checked) => 
                              toggleActionCompleteMutation.mutate({ 
                                id: note.id, 
                                completed: checked === true 
                              })
                            }
                            disabled={toggleActionCompleteMutation.isPending}
                          />
                        </div>
                      </CardHeader>
                    </Card>
                  ))
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <p className="text-muted-foreground">No action items found</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
            
            <TabsContent value="key_points" className="space-y-4">
              {sessionNotes.filter(note => note.noteType === 'key_point').length > 0 ? (
                sessionNotes
                  .filter(note => note.noteType === 'key_point')
                  .map((note) => (
                    <Card key={note.id} className="overflow-hidden">
                      <CardHeader className="p-4">
                        <div className="flex items-center gap-2 mb-1">
                          {note.session && (
                            <Badge variant="outline" className="font-normal">
                              {note.session.topic || `Session ${note.sessionId}`}
                            </Badge>
                          )}
                          <Badge variant="secondary">Key Point</Badge>
                        </div>
                        <CardTitle className="text-base font-medium">{note.content}</CardTitle>
                        <CardDescription className="flex items-center gap-1 mt-1 text-xs">
                          {note.session && note.session.scheduledAt && formatDate(note.session.scheduledAt)}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  ))
              ) : (
                <Card>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <p className="text-muted-foreground">No key points found</p>
                    </div>
                  </CardContent>
                </Card>
              )}
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="p-6">
              <div className="text-center">
                <p className="text-muted-foreground mb-4">No session notes found</p>
                <Button variant="outline" asChild>
                  <Link to="/coaching/sessions">Go to Sessions</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // Actions tab component
  const ActionsTab = () => {
    // Filter session notes to only show action items
    const actionItems = sessionNotes?.filter(note => note.noteType === 'action_item' || note.isAction) || [];
    
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Action Items</h2>
          <Badge variant="outline" className="text-sm">
            {actionItems.length} {actionItems.length === 1 ? 'item' : 'items'}
          </Badge>
        </div>
        
        {notesLoading ? (
          <div className="animate-pulse space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-16 bg-muted rounded"></div>
            ))}
          </div>
        ) : actionItems.length > 0 ? (
          <div className="space-y-4">
            {actionItems.map((note) => (
              <Card key={note.id} className="overflow-hidden border-l-4 border-[#fa6793]">
                <CardHeader className="p-4">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className="bg-[#fa6793] hover:bg-[#fa6793]/90">
                          Action Item
                        </Badge>
                        {note.session && (
                          <Badge variant="outline" className="font-normal">
                            {note.session.topic || `Session ${note.sessionId}`}
                          </Badge>
                        )}
                        {note.actionCompleted && (
                          <Badge variant="secondary" className="bg-green-100 text-green-800">
                            ✓ Completed
                          </Badge>
                        )}
                      </div>
                      <CardTitle className="text-base font-medium mb-2">
                        {note.content}
                      </CardTitle>
                      <CardDescription className="flex items-center gap-4 text-xs">
                        {note.session && note.session.scheduledAt && (
                          <span>Session: {formatDate(note.session.scheduledAt)}</span>
                        )}
                        {note.actionDueDate && (
                          <span className="text-destructive font-medium">
                            Due: {new Date(note.actionDueDate).toLocaleDateString()}
                          </span>
                        )}
                        {note.author && (
                          <span>By: {note.author.displayName}</span>
                        )}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Checkbox 
                        id={`action-${note.id}`} 
                        checked={note.actionCompleted || false}
                        onCheckedChange={(checked) => 
                          toggleActionCompleteMutation.mutate({ 
                            id: note.id, 
                            completed: checked === true 
                          })
                        }
                        disabled={toggleActionCompleteMutation.isPending}
                      />
                      <label 
                        htmlFor={`action-${note.id}`} 
                        className="text-sm font-medium cursor-pointer"
                      >
                        {note.actionCompleted ? 'Completed' : 'Mark Complete'}
                      </label>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="p-8">
              <div className="text-center">
                <Target className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Action Items</h3>
                <p className="text-muted-foreground mb-4">
                  No action items have been created yet. Action items are created during coaching sessions.
                </p>
                <Button variant="outline" asChild>
                  <Link to="/coaching/sessions">Go to Sessions</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    );
  };

  // Availability tab component
  const AvailabilityTab = () => {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-semibold">Manage Availability</h2>
        </div>
        
        <Tabs defaultValue="general" className="w-full">
          <TabsList className="grid grid-cols-2 mb-4">
            <TabsTrigger value="general">General Settings</TabsTrigger>
            <TabsTrigger value="specific">Specific Time Slots</TabsTrigger>
          </TabsList>
          
          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>General Availability Settings</CardTitle>
                <CardDescription>Set your general working hours and timezone</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select value={timezone} onValueChange={setTimezone}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UTC">UTC</SelectItem>
                      <SelectItem value="America/New_York">Eastern Time (ET)</SelectItem>
                      <SelectItem value="America/Chicago">Central Time (CT)</SelectItem>
                      <SelectItem value="America/Denver">Mountain Time (MT)</SelectItem>
                      <SelectItem value="America/Los_Angeles">Pacific Time (PT)</SelectItem>
                      <SelectItem value="Europe/London">London (GMT)</SelectItem>
                      <SelectItem value="Europe/Paris">Central European Time (CET)</SelectItem>
                      <SelectItem value="Asia/Tokyo">Japan (JST)</SelectItem>
                      <SelectItem value="Asia/Shanghai">China (CST)</SelectItem>
                      <SelectItem value="Asia/Kolkata">India (IST)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div>
                  <Label htmlFor="generalAvailability">General Availability Description</Label>
                  <Textarea 
                    id="generalAvailability" 
                    placeholder="E.g. Available Monday-Friday, 9 AM - 5 PM" 
                    value={generalAvailability}
                    onChange={(e) => setGeneralAvailability(e.target.value)}
                    className="min-h-[100px]"
                  />
                </div>
                
                <Button onClick={handleUpdateGeneralAvailability}>
                  Save General Availability
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Recurring Availability</CardTitle>
                <CardDescription>Set specific recurring days and times when you're available for coaching</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {coachProfile?.availability?.recurringAvailability && coachProfile.availability.recurringAvailability.length > 0 ? (
                  <div className="space-y-4">
                    {coachProfile.availability.recurringAvailability.map((recur, index) => (
                      <div key={index} className="flex justify-between items-center p-3 border rounded-md">
                        <div>
                          <p className="font-medium">{recur.day}</p>
                          <div className="text-sm text-muted-foreground">
                            {recur.slots.map((slot, slotIndex) => (
                              <span key={slotIndex}>
                                {slot.startTime} - {slot.endTime}
                                {slotIndex < recur.slots.length - 1 ? ', ' : ''}
                              </span>
                            ))}
                          </div>
                          <div className="text-xs mt-1">
                            {recur.repeatWeekly ? "Repeats weekly" : "One-time only"}
                          </div>
                        </div>
                        <Button variant="outline" size="sm">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center p-4 border border-dashed rounded-md">
                    <p className="text-muted-foreground">No recurring availability set up yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="specific" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Add Specific Time Slot</CardTitle>
                <CardDescription>Add a specific date and time when you're available for coaching</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="date">Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full justify-start text-left font-normal"
                        >
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {selectedDate ? format(selectedDate, 'PPP') : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0">
                        <CalendarComponent
                          mode="single"
                          selected={selectedDate}
                          onSelect={setSelectedDate}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="startTime">Start Time</Label>
                      <Select value={startTime} onValueChange={setStartTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="Start time" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({length: 24}, (_, i) => {
                            const hour = i.toString().padStart(2, '0');
                            return (
                              <React.Fragment key={hour}>
                                <SelectItem value={`${hour}:00`}>{`${hour}:00`}</SelectItem>
                                <SelectItem value={`${hour}:30`}>{`${hour}:30`}</SelectItem>
                              </React.Fragment>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="endTime">End Time</Label>
                      <Select value={endTime} onValueChange={setEndTime}>
                        <SelectTrigger>
                          <SelectValue placeholder="End time" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({length: 24}, (_, i) => {
                            const hour = i.toString().padStart(2, '0');
                            return (
                              <React.Fragment key={hour}>
                                <SelectItem value={`${hour}:00`}>{`${hour}:00`}</SelectItem>
                                <SelectItem value={`${hour}:30`}>{`${hour}:30`}</SelectItem>
                              </React.Fragment>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={handleAddAvailabilitySlot}
                  disabled={!selectedDate || addAvailabilityMutation.isPending}
                  className="w-full mt-4"
                >
                  {addAvailabilityMutation.isPending ? (
                    <>
                      <span className="animate-spin mr-2">⟳</span>
                      Adding...
                    </>
                  ) : (
                    "Add Availability Slot"
                  )}
                </Button>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Your Availability Slots</CardTitle>
                <CardDescription>Manage your specific availability time slots</CardDescription>
              </CardHeader>
              <CardContent>
                {console.log("[DASHBOARD DEBUG] Showing coach availability slots:", coachProfile?.availability?.availabilitySlots)}
                
                {coachProfile?.availability?.availabilitySlots && coachProfile.availability.availabilitySlots.length > 0 ? (
                  <div className="space-y-4">
                    {/* Availability Summary Statistics */}
                    <div className="p-4 bg-slate-50 rounded-lg mb-3 border">
                      <h3 className="text-base font-medium mb-2">Availability Summary</h3>
                      <div className="grid grid-cols-4 gap-2">
                        <div className="bg-white p-3 rounded border text-center">
                          <div className="text-2xl font-bold">{coachProfile.availability.availabilitySlots.length}</div>
                          <div className="text-xs text-muted-foreground">Total Slots</div>
                        </div>
                        <div className="bg-green-50 p-3 rounded border border-green-200 text-center">
                          <div className="text-2xl font-bold text-green-700">
                            {coachProfile.availability.availabilitySlots.filter(s => s.status === 'available').length}
                          </div>
                          <div className="text-xs text-green-700 font-medium">Available</div>
                        </div>
                        <div className="bg-blue-50 p-3 rounded border border-blue-200 text-center">
                          <div className="text-2xl font-bold text-blue-700">
                            {coachProfile.availability.availabilitySlots.filter(s => s.status === 'booked').length}
                          </div>
                          <div className="text-xs text-blue-700 font-medium">Booked</div>
                        </div>
                        <div className="bg-amber-50 p-3 rounded border border-amber-200 text-center">
                          <div className="text-2xl font-bold text-amber-700">
                            {coachProfile.availability.availabilitySlots.filter(s => s.status === 'tentative').length}
                          </div>
                          <div className="text-xs text-amber-700 font-medium">Tentative</div>
                        </div>
                      </div>
                      
                      {coachProfile.availability.availabilitySlots.filter(s => s.status === 'booked').length > 0 && (
                        <div className="mt-3 p-2 bg-blue-100 border border-blue-300 rounded-md text-sm text-blue-800">
                          <span className="font-medium">Important:</span> You have {coachProfile.availability.availabilitySlots.filter(s => s.status === 'booked').length} booked slots that are no longer available for booking by other learners.
                        </div>
                      )}
                    </div>
                    
                    {/* Filter buttons for availability types */}
                    <div className="flex flex-wrap gap-2 mb-4">
                      <Button variant="outline" size="sm" className="bg-white">
                        All Slots
                      </Button>
                      <Button variant="outline" size="sm" className="bg-green-50 text-green-700 border-green-200">
                        Available Only
                      </Button>
                      <Button variant="outline" size="sm" className="bg-blue-50 text-blue-700 border-blue-200">
                        Booked Only
                      </Button>
                    </div>
                    
                    {coachProfile.availability.availabilitySlots
                      // Important: Sort by date+time for clear presentation
                      .sort((a, b) => {
                        // Sort by date first
                        const dateA = new Date(a.date);
                        const dateB = new Date(b.date);
                        if (dateA.getTime() !== dateB.getTime()) {
                          return dateA.getTime() - dateB.getTime();
                        }
                        
                        // Then by start time
                        const [hoursA, minutesA] = a.startTime.split(':').map(Number);
                        const [hoursB, minutesB] = b.startTime.split(':').map(Number);
                        return (hoursA * 60 + minutesA) - (hoursB * 60 + minutesB);
                      })
                      .map((slot, index) => {
                        // Check if the slot is in the past
                        const now = new Date();
                        const slotEndTime = new Date(`${slot.date}T${slot.endTime}`);
                        const isPastSlot = slotEndTime < now;
                        
                        // Clearly identify booked and tentative slots for visual distinction
                        const isBooked = slot.status === 'booked';
                        const isTentative = slot.status === 'tentative';
                        const isAvailable = slot.status === 'available';
                        
                        // Create a unique key to help React track items properly
                        // Include the status in the key to ensure proper tracking when status changes
                        const slotKey = `slot-${slot.date}-${slot.startTime}-${slot.status}-${index}`;
                        
                        return (
                          <div 
                            key={slotKey} 
                            className={`flex justify-between items-center p-3 border rounded-md ${
                              isBooked ? 'bg-blue-50 border-blue-200' : 
                              isPastSlot ? 'bg-gray-100 opacity-70' : 
                              isTentative ? 'bg-amber-50 border-amber-200' : ''
                            }`}
                          >
                            <div>
                              <p className="font-medium">
                                {new Date(slot.date).toLocaleDateString()}
                              </p>
                              <div className="text-sm text-muted-foreground">
                                {slot.startTime} - {slot.endTime}
                              </div>
                              <div className="flex space-x-2 mt-1">
                                {slot.status === 'available' ? (
                                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 flex items-center gap-1">
                                    <Clock className="h-3 w-3" /> Available
                                  </Badge>
                                ) : slot.status === 'booked' ? (
                                  <Badge variant="default" className="bg-primary/20 text-primary border-primary/20 flex items-center gap-1">
                                    <CheckSquare className="h-3 w-3" /> Booked
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200 flex items-center gap-1">
                                    <HourglassIcon className="h-3 w-3" /> {slot.status}
                                  </Badge>
                                )}
                                {isPastSlot && (
                                  <Badge variant="outline" className="bg-gray-100 text-gray-500 border-gray-300 flex items-center gap-1">
                                    <History className="h-3 w-3" /> Past
                                  </Badge>
                                )}
                                {slot.status === 'booked' && slot.sessionId && (
                                  <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">
                                    Session #{slot.sessionId}
                                  </Badge>
                                )}
                              </div>
                            </div>
                            {/* Only allow removing available (not booked) slots that aren't in the past */}
                            {isAvailable && !isPastSlot && (
                              <Button 
                                variant="outline" 
                                size="sm"
                                onClick={() => handleRemoveAvailabilitySlot(index)}
                                disabled={addAvailabilityMutation.isPending}
                              >
                                {addAvailabilityMutation.isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                  <Trash2 className="h-4 w-4" />
                                )}
                              </Button>
                            )}
                            {/* For booked slots, show session information instead of delete button */}
                            {isBooked && !isPastSlot && (
                              <div className="flex items-center">
                                <span className="px-2 py-1 rounded-md text-xs bg-blue-100 text-blue-700 font-medium">
                                  Booked Session #{slot.sessionId || ''}
                                </span>
                              </div>
                            )}
                            {isPastSlot && (
                              <span className="text-xs text-gray-500 italic">Expired</span>
                            )}
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="text-center p-4 border border-dashed rounded-md">
                    <p className="text-muted-foreground">No availability slots added yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    );
  };

  // Render based on active tab
  const renderActiveTabContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-semibold">My Profile</h2>
              {!showEditProfile && (
                <Button variant="outline" size="sm" onClick={() => setShowEditProfile(true)}>
                  <PencilIcon className="h-4 w-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
            
            {profileLoading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-12 bg-muted rounded"></div>
                <div className="h-24 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded"></div>
              </div>
            ) : coachProfile ? (
              <ProfileTab 
                coachProfile={coachProfile}
                user={user}
                showEditProfile={showEditProfile}
                setShowEditProfile={setShowEditProfile}
                handleUpdateCoachProfile={handleUpdateCoachProfile}
              />
            ) : (
              <div className="text-center py-8">
                <p className="text-xl">Failed to load coach profile</p>
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => refetchProfile()}
                >
                  Retry
                </Button>
              </div>
            )}
          </div>
        );
      case 'sessions':
        return <SessionsTab />;
      case 'notes':
        return <NotesTab />;
      case 'actions':
        return <ActionsTab />;
      case 'availability':
        return <AvailabilityTab />;
      case 'learners':
        return <CoacheesTab coachProfile={coachProfile} coachSessions={coachSessions} />;
      default:
        // Dashboard is the default view
        return (
          <div className="space-y-8">
            <DashboardSummary />
            
            <section>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-semibold text-gray-900">Upcoming Sessions</h2>
                <Button variant="outline" size="sm" onClick={() => setActiveTab('sessions')} className="text-[#04aac4] border-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                  View All
                </Button>
              </div>
              
              {sessionsLoading ? (
                <div className="animate-pulse space-y-4">
                  {[1, 2].map(i => (
                    <div key={i} className="h-20 bg-gray-200 rounded-lg"></div>
                  ))}
                </div>
              ) : upcomingSessions && upcomingSessions.length > 0 ? (
                <div className="space-y-4">
                  {upcomingSessions.slice(0, 3).map((session) => (
                    <Card key={session.id} className="hover:shadow-md transition-shadow border-l-4 border-l-[#04aac4]">
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <h3 className="font-semibold text-gray-900 text-lg">{session.topic}</h3>
                              <Badge className="bg-[#04aac4] text-white">{session.status}</Badge>
                            </div>
                            <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                              <div className="flex items-center gap-1">
                                <Clock className="h-4 w-4" />
                                {formatDate(session.scheduledAt)}
                              </div>
                              <div className="flex items-center gap-1">
                                <HourglassIcon className="h-4 w-4" />
                                {session.duration} minutes
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" asChild>
                                <Link to={`/coaching/sessions/${session.id}`}>View Details</Link>
                              </Button>
                              <Button size="sm" className="bg-[#fa6793] hover:bg-[#e85885] text-white" asChild>
                                <Link to={`/coaching/sessions/${session.id}`}>Join Session</Link>
                              </Button>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : (
                <Card className="border-2 border-dashed border-gray-200">
                  <CardContent className="p-8">
                    <div className="text-center">
                      <div className="mx-auto w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                        <CalendarIcon className="h-8 w-8 text-gray-400" />
                      </div>
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No upcoming sessions</h3>
                      <p className="text-gray-600 mb-4">You don't have any coaching sessions scheduled yet.</p>
                      <Button variant="outline" asChild className="text-[#04aac4] border-[#04aac4] hover:bg-[#04aac4] hover:text-white">
                        <Link to="/coaching">Schedule a Session</Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </section>
          </div>
        );
    }
  };

  return (
    <ModernDashboardLayout 
      navSections={coachNavSections}
      initialActiveSection={activeTab}
      hideTopMenu={true}
    >
      {/* Top navigation bar consistent with image */}
      <div className="border-b">
        <div className="container mx-auto flex">
          <Link 
            to="/coach-dashboard?tab=dashboard" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'dashboard' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('dashboard')}
          >
            Dashboard
          </Link>
          <Link 
            to="/coach-dashboard?tab=profile" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'profile' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('profile')}
          >
            Profile
          </Link>
          <Link 
            to="/coach-dashboard?tab=availability" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'availability' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('availability')}
          >
            Availability
          </Link>
          <Link 
            to="/coach-dashboard?tab=learners" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'learners' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('learners')}
          >
            My Coachees
          </Link>
          <Link 
            to="/coach-dashboard?tab=sessions" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'sessions' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('sessions')}
          >
            Sessions
          </Link>
          <Link 
            to="/coach-dashboard?tab=notes" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'notes' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('notes')}
          >
            Notes & Actions
          </Link>
          <Link 
            to="/coach-dashboard?tab=avatar" 
            className={`px-4 py-2 font-medium text-sm transition-colors relative ${activeTab === 'avatar' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}
            onClick={() => handleTopMenuClick('avatar')}
          >
            Practice
          </Link>
        </div>
      </div>

      <div className="container py-6 px-4 max-w-6xl">
        {activeTab !== 'dashboard' && (
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-3xl font-bold">
              {activeTab === 'profile' && 'My Profile'}
              {activeTab === 'learners' && 'My Coachees'}
              {activeTab === 'sessions' && 'Coaching Sessions'}
              {activeTab === 'notes' && 'Session Notes & Actions'}
              {activeTab === 'actions' && 'Action Items'}
              {activeTab === 'availability' && 'Manage Availability'}
              {activeTab === 'avatar' && 'Results'}
            </h1>
          </div>
        )}
        
        {/* Main content area */}
        <div>
          {renderActiveTabContent()}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}