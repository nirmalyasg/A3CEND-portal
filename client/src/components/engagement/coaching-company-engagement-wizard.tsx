import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  Building, 
  User, 
  Loader2, 
  Users, 
  CheckCircle, 
  X,
  Edit,
  UserPlus
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Enhanced engagement form schema with coach selection
const engagementWizardSchema = z.object({
  // Step 1: Basic Information
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  type: z.enum(["individual", "group", "corporate_training", "consulting"]).default("individual"),
  
  // Step 2: Client Selection
  clientType: z.enum(["company", "individual"]),
  clientCompanyId: z.number().optional(),
  clientUserId: z.number().optional(),
  
  // Step 3: Coach Selection (NEW for coaching companies)
  coachIds: z.array(z.number()).min(1, "At least one coach must be selected"),
  leadCoachId: z.number(),
  
  // Step 4: Participants/Learners  
  participants: z.array(z.object({
    userId: z.number().optional(), // Optional for new invitees
    name: z.string(),
    email: z.string().email("Valid email required"),
    role: z.enum(["participant", "observer", "stakeholder"]).default("participant"),
    isPlatformUser: z.boolean().default(false), // Track if user exists on platform
    invitationMessage: z.string().optional(), // Custom message for invitation
  })).default([]),
  
  // Step 4b: Invitation settings
  sendInvitations: z.boolean().default(true),
  invitationMessage: z.string().optional(),
  
  // Step 5: Timeline and Pricing
  startDate: z.string(),
  endDate: z.string().optional(),
  status: z.enum(["active", "completed", "paused", "cancelled"]).default("active"),
  
  // Step 6: Contract Details
  rateStructure: z.object({
    hourlyRate: z.number().optional(),
    sessionRate: z.number().optional(),
    packageRate: z.number().optional(),
  }).optional(),
  contractDetails: z.object({
    totalSessions: z.number().min(1).default(1),
    sessionDuration: z.number().min(15).default(60),
    sessionFrequency: z.enum(["weekly", "biweekly", "monthly", "custom"]).default("weekly"),
    totalAmount: z.number().min(0).default(0),
    currency: z.string().default("USD"),
    paymentTerms: z.string().default("Net 30"),
    deliverables: z.array(z.string()).default([]),
    milestones: z.array(z.object({
      name: z.string(),
      description: z.string(),
      dueDate: z.string(),
      amount: z.number(),
      status: z.enum(["pending", "completed", "overdue"]).default("pending"),
    })).default([]),
  }).optional(),
});

type EngagementWizardData = z.infer<typeof engagementWizardSchema>;

// Company creation form schema for new client companies
const companyCreationSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  status: z.enum(["active", "inactive", "pending"]).default("active"),
});

type CompanyCreationData = z.infer<typeof companyCreationSchema>;

// Coach interface for type safety - matches API response structure
interface Coach {
  id: number;
  companyId: number;
  coachId: number;
  coachName: string;
  coachEmail: string;
  coachBio?: string;
  coachLocation?: string;
  coachExpertiseAreas?: string[];
  coachLanguages?: string[];
  coachIsActive: boolean;
  coachProfileImage?: string;
  coachUserId: number;
  status: string;
  invitedById: number;
  invitedAt: string;
  respondedAt?: string;
  createdAt: string;
}

interface CoachingCompanyEngagementWizardProps {
  onSuccess?: () => void;
  onCancel?: () => void;
  onComplete?: () => void;
}

export default function CoachingCompanyEngagementWizard({ 
  onSuccess, 
  onCancel, 
  onComplete 
}: CoachingCompanyEngagementWizardProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(1);
  const [selectedCoaches, setSelectedCoaches] = useState<number[]>([]);
  const [leadCoach, setLeadCoach] = useState<number | null>(null);
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [newParticipantEmail, setNewParticipantEmail] = useState('');
  const [newParticipantName, setNewParticipantName] = useState('');
  const [newParticipantRole, setNewParticipantRole] = useState<"participant" | "observer" | "stakeholder">("participant");
  const [sendInvitations, setSendInvitations] = useState(true);
  const [invitationMessage, setInvitationMessage] = useState('');

  // Company creation form state
  const companyForm = useForm<CompanyCreationData>({
    resolver: zodResolver(companyCreationSchema),
    defaultValues: {
      name: '',
      description: '',
      industry: '',
      website: '',
      status: 'active',
    },
  });

  const totalSteps = 6;

  const form = useForm<EngagementWizardData>({
    resolver: zodResolver(engagementWizardSchema),
    defaultValues: {
      clientType: "company",
      type: "individual",
      status: "active",
      coachIds: [],
      participants: [],
      sendInvitations: true,
      invitationMessage: "",
      contractDetails: {
        totalSessions: 1,
        sessionDuration: 60,
        sessionFrequency: "weekly",
        totalAmount: 0,
        currency: "USD",
        paymentTerms: "Net 30",
        deliverables: [],
        milestones: [],
      },
    },
  });

  // Get coaching company profile
  const { data: coachingCompanyResponse } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    queryFn: () => apiRequest('/api/coaching-companies/profile/me'),
  });

  const coachingCompany = coachingCompanyResponse?.data;

  // Fetch company coaches
  const { data: companyCoachesResponse, isLoading: coachesLoading } = useQuery({
    queryKey: ['/api/coaching-companies', coachingCompany?.id, 'coaches'],
    queryFn: () => apiRequest(`/api/coaching-companies/${coachingCompany?.id}/coaches`),
    enabled: !!coachingCompany?.id,
  });

  // Filter active and accepted coaches only
  const allCompanyCoaches: Coach[] = companyCoachesResponse?.data || [];
  const companyCoaches = allCompanyCoaches.filter(coach => 
    coach.status === 'accepted' && coach.coachIsActive
  );

  // Enhanced debug logging for coaches
  console.log('Debug: CoachingCompanyEngagementWizard');
  console.log('Debug: coachingCompany =', coachingCompany);
  console.log('Debug: companyCoachesResponse =', companyCoachesResponse);
  console.log('Debug: allCompanyCoaches =', allCompanyCoaches);
  console.log('Debug: filteredCompanyCoaches =', companyCoaches);
  console.log('Debug: coachesLoading =', coachesLoading);
  console.log('Debug: coachingCompany?.id =', coachingCompany?.id);

  // Fetch existing companies
  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    queryFn: () => apiRequest('/api/engagement/client-companies'),
  });

  // Company creation mutation
  const createCompanyMutation = useMutation({
    mutationFn: async (data: CompanyCreationData) => {
      return apiRequest('/api/engagement/client-companies', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: (response) => {
      if (response.success) {
        toast({ title: "Success", description: "Company created successfully" });
        
        // Update the form with the new company ID
        form.setValue('clientCompanyId', response.data.id);
        
        // Reset company creation form and close modal
        companyForm.reset();
        setShowCompanyForm(false);
        
        // Refresh companies list
        queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      }
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create company", variant: "destructive" });
    },
  });

  // Create engagement mutation
  const createEngagementMutation = useMutation({
    mutationFn: async (data: EngagementWizardData) => {
      // Transform the data to match the API expectations
      const { coachIds, leadCoachId, participants, sendInvitations, invitationMessage, ...engagementData } = data;
      
      const requestData = {
        ...engagementData,
        coaches: coachIds, // Send coaches array to the API
        coachId: leadCoachId, // Set the lead coach as the primary coach for legacy compatibility
      };
      
      // Create the engagement first
      const engagementResponse = await apiRequest('/api/engagement/engagements', {
        method: 'POST',
        body: requestData,
      });
      
      // If engagement created successfully and we need to send invitations
      if (engagementResponse.success && sendInvitations && participants.length > 0) {
        const engagementId = engagementResponse.data.id;
        
        // Send invitations for non-platform participants
        const invitationPromises = participants
          .filter(participant => !participant.isPlatformUser)
          .map(participant => 
            apiRequest(`/api/engagement/engagements/${engagementId}/invitations`, {
              method: 'POST',
              body: {
                email: participant.email,
                name: participant.name,
                role: participant.role,
                message: participant.invitationMessage || invitationMessage,
              },
            })
          );
        
        // Wait for all invitations to be sent
        await Promise.all(invitationPromises);
      }
      
      return engagementResponse;
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Engagement created successfully" });
      // Invalidate engagements cache to refresh the list
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      
      form.reset();
      setCurrentStep(1);
      setSelectedCoaches([]);
      setLeadCoach(null);
      setNewParticipantEmail('');
      
      // Don't call onComplete here to prevent closing the dialog
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleNextStep = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePreviousStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  // Add participant function
  const addParticipant = () => {
    if (!newParticipantEmail || !newParticipantName) {
      toast({
        title: "Missing Information",
        description: "Please provide both name and email for the participant.",
        variant: "destructive",
      });
      return;
    }

    const currentParticipants = form.getValues("participants");
    
    // Check if email already exists
    if (currentParticipants.some(p => p.email === newParticipantEmail)) {
      toast({
        title: "Duplicate Participant",
        description: "A participant with this email already exists.",
        variant: "destructive",
      });
      return;
    }

    const newParticipant = {
      name: newParticipantName,
      email: newParticipantEmail,
      role: newParticipantRole,
      isPlatformUser: false, // Assume new participants are not platform users
      invitationMessage: invitationMessage,
    };

    form.setValue("participants", [...currentParticipants, newParticipant]);
    
    // Reset form fields
    setNewParticipantName('');
    setNewParticipantEmail('');
    setNewParticipantRole("participant");
    
    toast({
      title: "Participant Added",
      description: `${newParticipantName} has been added to the engagement.`,
    });
  };

  // Remove participant function
  const removeParticipant = (index: number) => {
    const currentParticipants = form.getValues("participants");
    const updatedParticipants = currentParticipants.filter((_, i) => i !== index);
    form.setValue("participants", updatedParticipants);
    
    toast({
      title: "Participant Removed",
      description: "Participant has been removed from the engagement.",
    });
  };

  const handleCoachSelection = (coachId: number) => {
    setSelectedCoaches(prev => {
      const newSelection = prev.includes(coachId) 
        ? prev.filter(id => id !== coachId)
        : [...prev, coachId];
      
      // Update form data
      form.setValue('coachIds', newSelection);
      
      // If removing a coach and it was the lead coach, reset lead coach
      if (!newSelection.includes(coachId) && leadCoach === coachId) {
        setLeadCoach(null);
        form.setValue('leadCoachId', 0);
      }
      
      return newSelection;
    });
  };

  const handleLeadCoachSelection = (coachId: number) => {
    setLeadCoach(coachId);
    form.setValue('leadCoachId', coachId);
  };

  // Participant management functions
  const handleAddParticipant = async () => {
    if (!newParticipantEmail.trim()) return;
    
    try {
      // Try to find existing user by email
      const response = await apiRequest('/api/engagement/users/by-email', {
        method: 'POST',
        body: { email: newParticipantEmail }
      });
      
      const currentParticipants = form.watch('participants') || [];
      const existingParticipant = currentParticipants.find(p => p.email === newParticipantEmail);
      
      if (existingParticipant) {
        toast({ title: 'Participant already added', variant: 'destructive' });
        return;
      }
      
      const newParticipant = {
        userId: response.data.id,
        name: response.data.displayName || response.data.email,
        email: response.data.email,
        role: 'participant' as const
      };
      
      form.setValue('participants', [...currentParticipants, newParticipant]);
      setNewParticipantEmail('');
      
    } catch (error) {
      // User not found, show option to create
      toast({ 
        title: 'User not found', 
        description: 'Creating new user with this email',
        variant: 'default'
      });
      
      const currentParticipants = form.watch('participants') || [];
      const newParticipant = {
        userId: 0, // Will be created later
        name: newParticipantEmail.split('@')[0],
        email: newParticipantEmail,
        role: 'participant' as const
      };
      
      form.setValue('participants', [...currentParticipants, newParticipant]);
      setNewParticipantEmail('');
    }
  };

  const handleParticipantRoleChange = (index: number, role: string) => {
    const participants = form.watch('participants') || [];
    participants[index].role = role as 'participant' | 'observer' | 'stakeholder';
    form.setValue('participants', participants);
  };

  const handleRemoveParticipant = (index: number) => {
    const participants = form.watch('participants') || [];
    participants.splice(index, 1);
    form.setValue('participants', participants);
  };

  const onSubmit = (data: EngagementWizardData) => {
    createEngagementMutation.mutate(data);
  };

  const onCompanySubmit = (data: CompanyCreationData) => {
    createCompanyMutation.mutate(data);
  };

  const getStepTitle = (step: number) => {
    switch (step) {
      case 1: return "Basic Information";
      case 2: return "Select Client";
      case 3: return "Assign Coaches";
      case 4: return "Add Participants";
      case 5: return "Timeline & Pricing";
      case 6: return "Review & Create";
      default: return "";
    }
  };

  const isStepValid = (step: number) => {
    switch (step) {
      case 1:
        return form.watch('title') && form.watch('type');
      case 2:
        const clientType = form.watch('clientType');
        return clientType === 'company' 
          ? !!form.watch('clientCompanyId') 
          : !!form.watch('clientUserId');
      case 3:
        return selectedCoaches.length > 0 && leadCoach;
      case 4:
        return true; // Participants step is optional
      case 5:
        return form.watch('startDate');
      case 6:
        return true;
      default:
        return false;
    }
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Engagement Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Executive Coaching Program" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Describe the engagement objectives and scope..."
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Engagement Type</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select engagement type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="individual">Individual Coaching</SelectItem>
                      <SelectItem value="group">Group Coaching</SelectItem>
                      <SelectItem value="corporate_training">Corporate Training</SelectItem>
                      <SelectItem value="consulting">Consulting</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <FormField
              control={form.control}
              name="clientType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Client Type</FormLabel>
                  <FormControl>
                    <RadioGroup
                      onValueChange={field.onChange}
                      value={field.value}
                      className="flex space-x-6"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="company" id="company" />
                        <Label htmlFor="company" className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          Company Client
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="individual" id="individual" />
                        <Label htmlFor="individual" className="flex items-center gap-2">
                          <User className="h-4 w-4" />
                          Individual Client
                        </Label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.watch('clientType') === 'company' && (
              <FormField
                control={form.control}
                name="clientCompanyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Select Company</FormLabel>
                    <div className="flex gap-2">
                      <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                        <FormControl>
                          <SelectTrigger className="flex-1">
                            <SelectValue placeholder="Select company" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {companies?.data?.map((company: any) => (
                            <SelectItem key={company.id} value={company.id.toString()}>
                              {company.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={() => setShowCompanyForm(true)}
                      >
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Select Coaches for this Engagement</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Choose one or more coaches to work on this engagement. You'll need to designate a lead coach.
              </p>
            </div>

            {coachesLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : companyCoaches.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No coaches available. Please add coaches to your company first.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {companyCoaches.map((coach) => (
                  <Card 
                    key={coach.id} 
                    className={`cursor-pointer transition-all ${
                      selectedCoaches.includes(coach.coachId) 
                        ? 'ring-2 ring-blue-500 bg-blue-50' 
                        : 'hover:bg-gray-50'
                    }`}
                    onClick={() => handleCoachSelection(coach.coachId)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center">
                            <Users className="h-6 w-6 text-gray-600" />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold">{coach.coachName}</h4>
                            <p className="text-sm text-muted-foreground">{coach.coachEmail}</p>
                            {coach.coachBio && (
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">{coach.coachBio}</p>
                            )}
                            {coach.coachExpertiseAreas && coach.coachExpertiseAreas.length > 0 && (
                              <div className="flex flex-wrap gap-1 mt-2">
                                {coach.coachExpertiseAreas.slice(0, 3).map((area, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {area}
                                  </Badge>
                                ))}
                                {coach.coachExpertiseAreas.length > 3 && (
                                  <Badge variant="secondary" className="text-xs">
                                    +{coach.coachExpertiseAreas.length - 3} more
                                  </Badge>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {selectedCoaches.includes(coach.coachId) && (
                            <CheckCircle className="h-5 w-5 text-blue-500" />
                          )}
                          {selectedCoaches.includes(coach.coachId) && (
                            <Button
                              type="button"
                              size="sm"
                              variant={leadCoach === coach.coachId ? "default" : "outline"}
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLeadCoachSelection(coach.coachId);
                              }}
                            >
                              {leadCoach === coach.coachId ? "Lead Coach" : "Set as Lead"}
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}



            {selectedCoaches.length > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">Selected Coaches ({selectedCoaches.length})</h4>
                <div className="space-y-2">
                  {selectedCoaches.map(coachId => {
                    const coach = companyCoaches.find(c => c.coachId === coachId);
                    return coach ? (
                      <div key={coachId} className="flex items-center justify-between bg-white p-2 rounded">
                        <span className="text-sm">{coach.coachName}</span>
                        <div className="flex items-center gap-2">
                          {leadCoach === coachId && (
                            <Badge variant="default" className="text-xs">Lead</Badge>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => handleCoachSelection(coachId)}
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ) : null;
                  })}
                </div>
              </div>
            )}
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-semibold mb-2">Add Participants & Send Invitations</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Add participants who will be involved in this engagement. Participants will receive email invitations to join the platform.
              </p>
            </div>

            {/* Add Participant Form */}
            <div className="bg-gray-50 p-4 rounded-lg space-y-4">
              <h4 className="font-semibold">Add New Participant</h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="participant-name">Name</Label>
                  <Input
                    id="participant-name"
                    placeholder="Participant's full name"
                    value={newParticipantName}
                    onChange={(e) => setNewParticipantName(e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="participant-email">Email</Label>
                  <Input
                    id="participant-email"
                    type="email"
                    placeholder="participant@company.com"
                    value={newParticipantEmail}
                    onChange={(e) => setNewParticipantEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="participant-role">Role</Label>
                <Select value={newParticipantRole} onValueChange={(value: any) => setNewParticipantRole(value)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="participant">Participant</SelectItem>
                    <SelectItem value="observer">Observer</SelectItem>
                    <SelectItem value="stakeholder">Stakeholder</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="button"
                onClick={addParticipant}
                disabled={!newParticipantEmail.trim() || !newParticipantName.trim()}
              >
                <UserPlus className="h-4 w-4 mr-2" />
                Add Participant
              </Button>
            </div>

            {/* Invitation Settings */}
            <div className="bg-blue-50 p-4 rounded-lg space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-semibold">Invitation Settings</h4>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="send-invitations"
                    checked={sendInvitations}
                    onChange={(e) => setSendInvitations(e.target.checked)}
                    className="rounded"
                  />
                  <Label htmlFor="send-invitations">Send invitations automatically</Label>
                </div>
              </div>
              
              {sendInvitations && (
                <div>
                  <Label htmlFor="invitation-message">Custom invitation message (optional)</Label>
                  <Textarea
                    id="invitation-message"
                    placeholder="Add a personal message to the invitation email..."
                    rows={3}
                    value={invitationMessage}
                    onChange={(e) => setInvitationMessage(e.target.value)}
                  />
                </div>
              )}
            </div>

            {/* Participants List */}
            {form.watch('participants')?.length > 0 && (
              <div className="space-y-4">
                <h4 className="font-semibold">Added Participants ({form.watch('participants')?.length})</h4>
                <div className="space-y-2">
                  {form.watch('participants')?.map((participant, index) => (
                    <Card key={index}>
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gray-100 rounded-full flex items-center justify-center">
                              <User className="h-5 w-5 text-gray-600" />
                            </div>
                            <div>
                              <h5 className="font-semibold">{participant.name}</h5>
                              <p className="text-sm text-muted-foreground">{participant.email}</p>
                              <Badge variant="secondary" className="text-xs mt-1">
                                {participant.role}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {!participant.isPlatformUser && (
                              <Badge variant="outline" className="text-xs">
                                Will receive invitation
                              </Badge>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => removeParticipant(index)}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {form.watch('participants')?.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No participants added yet</p>
                <p className="text-sm">Add participants above to get started</p>
              </div>
            )}
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date (Optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-semibold mb-4">Pricing Structure</h3>
              
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="rateStructure.hourlyRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Hourly Rate ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="150"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="rateStructure.sessionRate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Per Session Rate ($)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="200"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-3 gap-4 mt-4">
                <FormField
                  control={form.control}
                  name="contractDetails.totalSessions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Sessions</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="12"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="contractDetails.sessionDuration"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Session Duration (min)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="60"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="contractDetails.sessionFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Frequency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="weekly">Weekly</SelectItem>
                          <SelectItem value="biweekly">Bi-weekly</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="custom">Custom</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>
          </div>
        );

      case 6:
        return (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Review Engagement Details</h3>
            
            <div className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Basic Information</h4>
                <p><strong>Title:</strong> {form.watch('title')}</p>
                <p><strong>Type:</strong> {form.watch('type')}</p>
                {form.watch('description') && (
                  <p><strong>Description:</strong> {form.watch('description')}</p>
                )}
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Client</h4>
                <p><strong>Type:</strong> {form.watch('clientType')}</p>
                {form.watch('clientType') === 'company' && (
                  <p><strong>Company:</strong> {companies?.data?.find((c: any) => c.id === form.watch('clientCompanyId'))?.name}</p>
                )}
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Coaches ({selectedCoaches.length})</h4>
                {selectedCoaches.map(coachId => {
                  const coach = companyCoaches.find(c => c.coachId === coachId);
                  return coach ? (
                    <div key={coachId} className="flex items-center justify-between py-1">
                      <span>{coach.coachName}</span>
                      {leadCoach === coachId && (
                        <Badge variant="default" className="text-xs">Lead Coach</Badge>
                      )}
                    </div>
                  ) : null;
                })}
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Timeline</h4>
                <p><strong>Start Date:</strong> {form.watch('startDate')}</p>
                {form.watch('endDate') && (
                  <p><strong>End Date:</strong> {form.watch('endDate')}</p>
                )}
              </div>

              {(form.watch('rateStructure.hourlyRate') || form.watch('rateStructure.sessionRate')) && (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-semibold mb-2">Pricing</h4>
                  {form.watch('rateStructure.hourlyRate') && (
                    <p><strong>Hourly Rate:</strong> ${form.watch('rateStructure.hourlyRate')}</p>
                  )}
                  {form.watch('rateStructure.sessionRate') && (
                    <p><strong>Session Rate:</strong> ${form.watch('rateStructure.sessionRate')}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <>
      <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Create New Engagement</CardTitle>
            <CardDescription>Step {currentStep} of {totalSteps}: {getStepTitle(currentStep)}</CardDescription>
          </div>
          <div className="flex space-x-1">
            {Array.from({ length: totalSteps }, (_, i) => (
              <div
                key={i}
                className={`w-3 h-3 rounded-full ${
                  i + 1 === currentStep 
                    ? 'bg-blue-500' 
                    : i + 1 < currentStep 
                      ? 'bg-green-500' 
                      : 'bg-gray-200'
                }`}
              />
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {renderStepContent()}

            <div className="flex justify-between pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={handlePreviousStep}
                disabled={currentStep === 1}
              >
                <ChevronLeft className="h-4 w-4 mr-2" />
                Previous
              </Button>

              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={onCancel}
                >
                  Cancel
                </Button>

                {currentStep < totalSteps ? (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    disabled={!isStepValid(currentStep)}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-2" />
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={!isStepValid(currentStep) || createEngagementMutation.isPending}
                  >
                    {createEngagementMutation.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      'Create Engagement'
                    )}
                  </Button>
                )}
              </div>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>

    {/* Company Creation Modal */}
    <Dialog open={showCompanyForm} onOpenChange={setShowCompanyForm}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Add New Client Company</DialogTitle>
        </DialogHeader>
        
        <Form {...companyForm}>
          <form onSubmit={companyForm.handleSubmit(onCompanySubmit)} className="space-y-4">
            <FormField
              control={companyForm.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name <span className="text-red-500">*</span></FormLabel>
                  <FormControl>
                    <Input placeholder="Enter company name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={companyForm.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea 
                      placeholder="Brief description of the company"
                      rows={3}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={companyForm.control}
                name="industry"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Industry</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., Technology, Finance" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={companyForm.control}
                name="website"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Website</FormLabel>
                    <FormControl>
                      <Input placeholder="https://company.com" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={companyForm.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select status" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCompanyForm(false)}
                disabled={createCompanyMutation.isPending}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createCompanyMutation.isPending}
              >
                {createCompanyMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4 mr-2" />
                    Create Company
                  </>
                )}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
    </>
  );
}