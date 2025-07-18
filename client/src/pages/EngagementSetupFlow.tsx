import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  CheckCircle, 
  Circle, 
  ArrowRight, 
  ArrowLeft, 
  Building2, 
  Users, 
  Calendar, 
  DollarSign, 
  FileText, 
  Clock, 
  Plus,
  Mail,
  Phone,
  User
} from "lucide-react";

interface ClientCompany {
  id: number;
  name: string;
  industry: string;
  size: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  address?: string;
  website?: string;
  notes?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface Engagement {
  id: number;
  title: string;
  description: string;
  clientCompanyId: number;
  clientUserId?: number;
  clientType: "company" | "individual";
  coachId: number;
  offeringType: string;
  billingCycle: string;
  invoiceFrequency: string;
  startDate: string;
  endDate?: string;
  rateStructure: {
    hourlyRate?: number;
    sessionRate?: number;
    packageRate?: number;
  };
  contractDetails: {
    totalSessions: number;
    sessionDuration: number;
    sessionFrequency: string;
  };
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface FlowState {
  step: number;
  clientId: number | null;
  clientType: "company" | "individual";
  engagementId: number | null;
  coachees: any[];
  invoiceSetup: any;
  isComplete: boolean;
}

const FLOW_STEPS = [
  { 
    step: 1, 
    title: "Client Setup", 
    description: "Choose or create your client",
    icon: Building2 
  },
  { 
    step: 2, 
    title: "Engagement Details", 
    description: "Define the coaching engagement",
    icon: Calendar 
  },
  { 
    step: 3, 
    title: "Add Coachees", 
    description: "Invite participants to the engagement",
    icon: Users 
  },
  { 
    step: 4, 
    title: "Invoice Setup", 
    description: "Configure billing and invoicing",
    icon: DollarSign 
  },
  { 
    step: 5, 
    title: "Review & Launch", 
    description: "Review and activate your engagement",
    icon: CheckCircle 
  }
];

export default function EngagementSetupFlow() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [flowState, setFlowState] = useState<FlowState>({
    step: 1,
    clientId: null,
    clientType: "company",
    engagementId: null,
    coachees: [],
    invoiceSetup: null,
    isComplete: false
  });

  const [coacheeData, setCoacheeData] = useState({
    name: '',
    email: '',
    role: '',
    department: '',
    startDate: '',
    endDate: '',
    hourlyRate: 0,
    totalSessions: 8,
    notes: '',
    status: 'active'
  });

  const [invoiceData, setInvoiceData] = useState({
    invoiceFrequency: 'monthly',
    paymentTerms: 'net30',
    autoGenerate: true,
    includeSessionSummary: true,
    recipientEmail: '',
    notes: ''
  });

  const [newClientData, setNewClientData] = useState({
    name: '',
    industry: '',
    size: '',
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    website: '',
    notes: '',
    status: 'active'
  });

  const [engagementData, setEngagementData] = useState({
    title: '',
    description: '',
    clientType: 'company' as 'company' | 'individual',
    offeringType: 'coaching',
    billingCycle: 'monthly',
    invoiceFrequency: 'monthly',
    startDate: '',
    endDate: '',
    coachId: null as number | null,
    rateStructure: {
      hourlyRate: 0,
      sessionRate: 0,
      packageRate: 0
    },
    contractDetails: {
      totalSessions: 8,
      sessionDuration: 60,
      sessionFrequency: 'weekly'
    }
  });

  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [selectedExistingClient, setSelectedExistingClient] = useState<number | null>(null);

  // Queries
  const { data: clients = [], isLoading: clientsLoading } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    enabled: flowState.step === 1
  });

  const { data: engagements = [] } = useQuery({
    queryKey: ['/api/engagement/engagements'],
    enabled: flowState.step >= 2
  });

  const { data: existingClients = [] } = useQuery({
    queryKey: ['/api/engagement/existing-clients'],
    enabled: flowState.step === 1
  });

  const { data: engagementCoachees = [] } = useQuery({
    queryKey: ['/api/engagement/engagements', flowState.engagementId, 'coachees'],
    enabled: !!flowState.engagementId && flowState.step >= 3
  });

  // User type detection and coach fetching
  const { data: currentUser } = useQuery({
    queryKey: ['/api/user'],
  });

  const { data: coachingCompanyData } = useQuery({
    queryKey: ['/api/coaching-companies/profile/me'],
    enabled: currentUser?.userType === 'coaching_company'
  });

  const { data: coachesResponse } = useQuery({
    queryKey: ['/api/coaching-companies', coachingCompanyData?.id, 'coaches'],
    enabled: !!coachingCompanyData?.id && currentUser?.userType === 'coaching_company'
  });

  const availableCoaches = coachesResponse?.data || [];
  const isCoachingCompany = currentUser?.userType === 'coaching_company';

  // Debug logging
  console.log('EngagementSetupFlow - User type:', currentUser?.userType);
  console.log('EngagementSetupFlow - isCoachingCompany:', isCoachingCompany);
  console.log('EngagementSetupFlow - Available coaches:', availableCoaches);

  // Mutations
  const createClientMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/client-companies`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      setFlowState(prev => ({ ...prev, clientId: result.data.id, clientType: 'company' }));
      toast({ title: "Client created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error creating client", description: error.message, variant: "destructive" });
    }
  });

  const createEngagementMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/engagements`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      setFlowState(prev => ({ ...prev, engagementId: result.data.id }));
      toast({ title: "Engagement created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error creating engagement", description: error.message, variant: "destructive" });
    }
  });

  const createCoacheeMutation = useMutation({
    mutationFn: (data: any) => apiRequest(`/api/engagement/engagements/${flowState.engagementId}/coachees`, {
      method: 'POST',
      body: JSON.stringify(data)
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements', flowState.engagementId, 'coachees'] });
      setFlowState(prev => ({ ...prev, coachees: [...prev.coachees, coacheeData] }));
      setCoacheeData({
        name: '',
        email: '',
        role: '',
        department: '',
        startDate: '',
        endDate: '',
        hourlyRate: 0,
        totalSessions: 8,
        notes: '',
        status: 'active'
      });
      toast({ title: "Coachee added successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error adding coachee", description: error.message, variant: "destructive" });
    }
  });

  const nextStep = () => {
    if (flowState.step < FLOW_STEPS.length) {
      setFlowState(prev => ({ ...prev, step: prev.step + 1 }));
    }
  };

  const prevStep = () => {
    if (flowState.step > 1) {
      setFlowState(prev => ({ ...prev, step: prev.step - 1 }));
    }
  };

  const handleClientCreation = () => {
    createClientMutation.mutate(newClientData);
  };

  const handleExistingClientSelection = (clientId: number, clientType: 'company' | 'individual') => {
    setFlowState(prev => ({ ...prev, clientId, clientType }));
    setSelectedExistingClient(clientId);
  };

  const handleEngagementCreation = () => {
    const payload = {
      ...engagementData,
      clientCompanyId: flowState.clientType === 'company' ? flowState.clientId : null,
      clientUserId: flowState.clientType === 'individual' ? flowState.clientId : null,
      clientType: flowState.clientType,
      coachId: engagementData.coachId
    };
    createEngagementMutation.mutate(payload);
  };

  const renderProgressBar = () => (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        {FLOW_STEPS.map((step, index) => {
          const isActive = flowState.step === step.step;
          const isCompleted = flowState.step > step.step;
          const IconComponent = step.icon;
          
          return (
            <div key={step.step} className="flex items-center">
              <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                isCompleted 
                  ? 'bg-green-500 border-green-500 text-white' 
                  : isActive 
                    ? 'bg-blue-500 border-blue-500 text-white' 
                    : 'bg-gray-100 border-gray-300 text-gray-400'
              }`}>
                {isCompleted ? (
                  <CheckCircle className="w-5 h-5" />
                ) : (
                  <IconComponent className="w-5 h-5" />
                )}
              </div>
              <div className="ml-3">
                <div className={`text-sm font-medium ${isActive ? 'text-blue-600' : isCompleted ? 'text-green-600' : 'text-gray-400'}`}>
                  {step.title}
                </div>
                <div className="text-xs text-gray-500">{step.description}</div>
              </div>
              {index < FLOW_STEPS.length - 1 && (
                <ArrowRight className="w-5 h-5 mx-4 text-gray-300" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const renderStep1 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Building2 className="w-5 h-5" />
          Client Setup
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Existing Clients */}
          <div>
            <h3 className="text-lg font-medium mb-4">Select Existing Client</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {existingClients.map((client: any) => (
                <div 
                  key={client.id} 
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedExistingClient === client.id 
                      ? 'border-blue-500 bg-blue-50' 
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  onClick={() => handleExistingClientSelection(client.id, client.type)}
                >
                  <div className="flex items-center gap-2">
                    {client.type === 'company' ? (
                      <Building2 className="w-4 h-4 text-gray-500" />
                    ) : (
                      <User className="w-4 h-4 text-gray-500" />
                    )}
                    <span className="font-medium">{client.name}</span>
                    <Badge variant="outline" className="ml-auto">
                      {client.type}
                    </Badge>
                  </div>
                  {client.contactEmail && (
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-500">
                      <Mail className="w-3 h-3" />
                      <span>{client.contactEmail}</span>
                    </div>
                  )}
                </div>
              ))}
              {existingClients.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  No existing clients found
                </div>
              )}
            </div>
          </div>

          {/* Create New Client */}
          <div>
            <h3 className="text-lg font-medium mb-4">Create New Client</h3>
            <Button 
              variant="outline" 
              onClick={() => setShowNewClientForm(!showNewClientForm)}
              className="w-full"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create New Client Company
            </Button>
            
            {showNewClientForm && (
              <div className="mt-4 space-y-4">
                <div>
                  <Label htmlFor="name">Company Name</Label>
                  <Input
                    id="name"
                    value={newClientData.name}
                    onChange={(e) => setNewClientData({...newClientData, name: e.target.value})}
                    placeholder="Enter company name"
                  />
                </div>
                <div>
                  <Label htmlFor="industry">Industry</Label>
                  <Input
                    id="industry"
                    value={newClientData.industry}
                    onChange={(e) => setNewClientData({...newClientData, industry: e.target.value})}
                    placeholder="Enter industry"
                  />
                </div>
                <div>
                  <Label htmlFor="contactName">Contact Name</Label>
                  <Input
                    id="contactName"
                    value={newClientData.contactName}
                    onChange={(e) => setNewClientData({...newClientData, contactName: e.target.value})}
                    placeholder="Enter contact name"
                  />
                </div>
                <div>
                  <Label htmlFor="contactEmail">Contact Email</Label>
                  <Input
                    id="contactEmail"
                    type="email"
                    value={newClientData.contactEmail}
                    onChange={(e) => setNewClientData({...newClientData, contactEmail: e.target.value})}
                    placeholder="Enter contact email"
                  />
                </div>
                <Button 
                  onClick={handleClientCreation}
                  disabled={!newClientData.name || !newClientData.contactEmail || createClientMutation.isPending}
                  className="w-full"
                >
                  {createClientMutation.isPending ? 'Creating...' : 'Create Client'}
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep2 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Engagement Details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="title">Engagement Title</Label>
            <Input
              id="title"
              value={engagementData.title}
              onChange={(e) => setEngagementData({...engagementData, title: e.target.value})}
              placeholder="Enter engagement title"
            />
          </div>
          <div>
            <Label htmlFor="offeringType">Offering Type</Label>
            <Select value={engagementData.offeringType} onValueChange={(value) => setEngagementData({...engagementData, offeringType: value})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="coaching">Coaching</SelectItem>
                <SelectItem value="mentoring">Mentoring</SelectItem>
                <SelectItem value="consulting">Consulting</SelectItem>
                <SelectItem value="workshop">Workshop</SelectItem>
                <SelectItem value="training">Training</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={engagementData.description}
            onChange={(e) => setEngagementData({...engagementData, description: e.target.value})}
            placeholder="Describe the engagement objectives and approach"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="date"
              value={engagementData.startDate}
              onChange={(e) => setEngagementData({...engagementData, startDate: e.target.value})}
            />
          </div>
          <div>
            <Label htmlFor="endDate">End Date (Optional)</Label>
            <Input
              id="endDate"
              type="date"
              value={engagementData.endDate}
              onChange={(e) => setEngagementData({...engagementData, endDate: e.target.value})}
            />
          </div>
        </div>

        {/* Coach Selection for Coaching Companies */}
        {isCoachingCompany && (
          <div>
            <Label htmlFor="assignedCoach">Assign Coach *</Label>
            <Select 
              value={engagementData.coachId?.toString() || ''} 
              onValueChange={(value) => setEngagementData({...engagementData, coachId: parseInt(value) || null})}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a coach for this engagement" />
              </SelectTrigger>
              <SelectContent>
                {availableCoaches.map((coach: any) => (
                  <SelectItem key={coach.coachId} value={coach.coachId.toString()}>
                    {coach.coachName} - {coach.coachEmail}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {availableCoaches.length === 0 && (
              <p className="text-sm text-muted-foreground mt-1">
                No coaches available. Please add coaches to your company first.
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Label htmlFor="totalSessions">Total Sessions</Label>
            <Input
              id="totalSessions"
              type="number"
              value={engagementData.contractDetails.totalSessions}
              onChange={(e) => setEngagementData({
                ...engagementData,
                contractDetails: {
                  ...engagementData.contractDetails,
                  totalSessions: parseInt(e.target.value) || 0
                }
              })}
            />
          </div>
          <div>
            <Label htmlFor="sessionDuration">Session Duration (minutes)</Label>
            <Input
              id="sessionDuration"
              type="number"
              value={engagementData.contractDetails.sessionDuration}
              onChange={(e) => setEngagementData({
                ...engagementData,
                contractDetails: {
                  ...engagementData.contractDetails,
                  sessionDuration: parseInt(e.target.value) || 60
                }
              })}
            />
          </div>
          <div>
            <Label htmlFor="sessionFrequency">Session Frequency</Label>
            <Select 
              value={engagementData.contractDetails.sessionFrequency} 
              onValueChange={(value) => setEngagementData({
                ...engagementData,
                contractDetails: {
                  ...engagementData.contractDetails,
                  sessionFrequency: value
                }
              })}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Weekly</SelectItem>
                <SelectItem value="biweekly">Bi-weekly</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="custom">Custom</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="sessionRate">Session Rate ($)</Label>
            <Input
              id="sessionRate"
              type="number"
              value={engagementData.rateStructure.sessionRate}
              onChange={(e) => setEngagementData({
                ...engagementData,
                rateStructure: {
                  ...engagementData.rateStructure,
                  sessionRate: parseFloat(e.target.value) || 0
                }
              })}
            />
          </div>
          <div>
            <Label htmlFor="billingCycle">Billing Cycle</Label>
            <Select value={engagementData.billingCycle} onValueChange={(value) => setEngagementData({...engagementData, billingCycle: value})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="per_session">Per Session</SelectItem>
                <SelectItem value="monthly">Monthly</SelectItem>
                <SelectItem value="quarterly">Quarterly</SelectItem>
                <SelectItem value="project_based">Project Based</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep3 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="w-5 h-5" />
          Add Coachees
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Existing Coachees */}
        {engagementCoachees.length > 0 && (
          <div>
            <h3 className="text-lg font-medium mb-4">Current Participants ({engagementCoachees.length})</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {engagementCoachees.map((coachee: any) => (
                <div key={coachee.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{coachee.name}</span>
                    <Badge variant="outline">{coachee.status}</Badge>
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <Mail className="w-3 h-3" />
                      <span>{coachee.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-3 h-3" />
                      <span>{coachee.role} • {coachee.department}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Add New Coachee Form */}
        <div>
          <h3 className="text-lg font-medium mb-4">Add New Participant</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="coacheeName">Name</Label>
              <Input
                id="coacheeName"
                value={coacheeData.name}
                onChange={(e) => setCoacheeData({...coacheeData, name: e.target.value})}
                placeholder="Enter participant name"
              />
            </div>
            <div>
              <Label htmlFor="coacheeEmail">Email</Label>
              <Input
                id="coacheeEmail"
                type="email"
                value={coacheeData.email}
                onChange={(e) => setCoacheeData({...coacheeData, email: e.target.value})}
                placeholder="Enter participant email"
              />
            </div>
            <div>
              <Label htmlFor="coacheeRole">Role</Label>
              <Input
                id="coacheeRole"
                value={coacheeData.role}
                onChange={(e) => setCoacheeData({...coacheeData, role: e.target.value})}
                placeholder="Enter job role"
              />
            </div>
            <div>
              <Label htmlFor="coacheeDepartment">Department</Label>
              <Input
                id="coacheeDepartment"
                value={coacheeData.department}
                onChange={(e) => setCoacheeData({...coacheeData, department: e.target.value})}
                placeholder="Enter department"
              />
            </div>
            <div>
              <Label htmlFor="coacheeStartDate">Start Date</Label>
              <Input
                id="coacheeStartDate"
                type="date"
                value={coacheeData.startDate}
                onChange={(e) => setCoacheeData({...coacheeData, startDate: e.target.value})}
              />
            </div>
            <div>
              <Label htmlFor="coacheeTotalSessions">Total Sessions</Label>
              <Input
                id="coacheeTotalSessions"
                type="number"
                value={coacheeData.totalSessions}
                onChange={(e) => setCoacheeData({...coacheeData, totalSessions: parseInt(e.target.value) || 0})}
              />
            </div>
          </div>
          <div className="mt-4">
            <Label htmlFor="coacheeNotes">Notes (Optional)</Label>
            <Textarea
              id="coacheeNotes"
              value={coacheeData.notes}
              onChange={(e) => setCoacheeData({...coacheeData, notes: e.target.value})}
              placeholder="Any additional notes about this participant"
              rows={3}
            />
          </div>
          <div className="mt-4 flex justify-end">
            <Button 
              onClick={() => createCoacheeMutation.mutate(coacheeData)}
              disabled={!coacheeData.name || !coacheeData.email || createCoacheeMutation.isPending}
            >
              {createCoacheeMutation.isPending ? 'Adding...' : 'Add Participant'}
            </Button>
          </div>
        </div>

        {engagementCoachees.length === 0 && (
          <div className="text-center py-6 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
            <p>No participants added yet. Add your first participant above.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );

  const renderStep4 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <DollarSign className="w-5 h-5" />
          Invoice Setup
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <h3 className="text-lg font-medium mb-4">Invoice Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="invoiceFrequency">Invoice Frequency</Label>
              <Select value={invoiceData.invoiceFrequency} onValueChange={(value) => setInvoiceData({...invoiceData, invoiceFrequency: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="per_session">Per Session</SelectItem>
                  <SelectItem value="monthly">Monthly</SelectItem>
                  <SelectItem value="quarterly">Quarterly</SelectItem>
                  <SelectItem value="on_completion">On Completion</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="paymentTerms">Payment Terms</Label>
              <Select value={invoiceData.paymentTerms} onValueChange={(value) => setInvoiceData({...invoiceData, paymentTerms: value})}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="net15">Net 15</SelectItem>
                  <SelectItem value="net30">Net 30</SelectItem>
                  <SelectItem value="net45">Net 45</SelectItem>
                  <SelectItem value="net60">Net 60</SelectItem>
                  <SelectItem value="due_on_receipt">Due on Receipt</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium mb-4">Invoice Preferences</h3>
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="autoGenerate"
                checked={invoiceData.autoGenerate}
                onChange={(e) => setInvoiceData({...invoiceData, autoGenerate: e.target.checked})}
                className="rounded border-gray-300"
              />
              <Label htmlFor="autoGenerate">Auto-generate invoices</Label>
            </div>
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="includeSessionSummary"
                checked={invoiceData.includeSessionSummary}
                onChange={(e) => setInvoiceData({...invoiceData, includeSessionSummary: e.target.checked})}
                className="rounded border-gray-300"
              />
              <Label htmlFor="includeSessionSummary">Include session summaries in invoice</Label>
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="recipientEmail">Invoice Recipient Email</Label>
          <Input
            id="recipientEmail"
            type="email"
            value={invoiceData.recipientEmail}
            onChange={(e) => setInvoiceData({...invoiceData, recipientEmail: e.target.value})}
            placeholder="Enter recipient email address"
          />
        </div>

        <div>
          <Label htmlFor="invoiceNotes">Invoice Notes (Optional)</Label>
          <Textarea
            id="invoiceNotes"
            value={invoiceData.notes}
            onChange={(e) => setInvoiceData({...invoiceData, notes: e.target.value})}
            placeholder="Any additional notes for invoices"
            rows={3}
          />
        </div>

        <div className="bg-gray-50 p-4 rounded-lg">
          <h4 className="font-medium mb-2">Invoice Preview</h4>
          <div className="text-sm text-gray-600 space-y-1">
            <p>• Frequency: {invoiceData.invoiceFrequency.replace('_', ' ')}</p>
            <p>• Payment Terms: {invoiceData.paymentTerms.replace('_', ' ')}</p>
            <p>• Auto-generate: {invoiceData.autoGenerate ? 'Yes' : 'No'}</p>
            <p>• Include session summaries: {invoiceData.includeSessionSummary ? 'Yes' : 'No'}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep5 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CheckCircle className="w-5 h-5" />
          Review & Launch
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center py-8">
          <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-4" />
          <h3 className="text-lg font-medium mb-2">Ready to Launch!</h3>
          <p className="text-gray-500 mb-4">
            Your engagement is ready to go live
          </p>
          <Button className="bg-green-600 hover:bg-green-700">
            Launch Engagement
          </Button>
        </div>
      </CardContent>
    </Card>
  );

  const canProceedToNextStep = () => {
    switch (flowState.step) {
      case 1:
        return flowState.clientId !== null;
      case 2:
        return engagementData.title && engagementData.startDate && engagementData.contractDetails.totalSessions > 0 && 
               (!isCoachingCompany || engagementData.coachId !== null);
      case 3:
        return true; // Can skip coachee setup initially
      case 4:
        return true; // Can skip invoice setup initially
      default:
        return false;
    }
  };

  const renderCurrentStep = () => {
    switch (flowState.step) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      case 5:
        return renderStep5();
      default:
        return renderStep1();
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Set Up New Engagement</h1>
        <p className="text-muted-foreground">
          Follow these steps to create and launch your coaching engagement
        </p>
      </div>

      {renderProgressBar()}

      <div className="mb-8">
        {renderCurrentStep()}
      </div>

      <div className="flex justify-between">
        <Button 
          variant="outline" 
          onClick={prevStep}
          disabled={flowState.step === 1}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Previous
        </Button>
        
        <div className="flex gap-2">
          {flowState.step === 2 && (
            <Button 
              onClick={handleEngagementCreation}
              disabled={!canProceedToNextStep() || createEngagementMutation.isPending}
            >
              {createEngagementMutation.isPending ? 'Creating...' : 'Create Engagement'}
            </Button>
          )}
          
          {flowState.step !== 5 && flowState.step !== 2 && (
            <Button 
              onClick={nextStep}
              disabled={!canProceedToNextStep()}
            >
              Next
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}