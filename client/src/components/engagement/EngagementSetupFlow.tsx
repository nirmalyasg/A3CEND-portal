import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Progress } from '@/components/ui/progress';
import { 
  Check, 
  ChevronRight, 
  ChevronLeft, 
  Building2, 
  Briefcase, 
  Users, 
  FileText, 
  Rocket,
  Plus,
  X,
  User,
  Mail,
  Phone,
  DollarSign,
  Calendar,
  Target
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';

// Types
interface ClientCompany {
  id: number;
  name: string;
  description: string | null;
  industry: string | null;
  website: string | null;
  status: string;
  createdAt: string;
  updatedAt: string | null;
}

interface FlowData {
  // Step 1: Client Selection
  clientType: 'existing' | 'new';
  selectedClient?: ClientCompany;
  newClient?: {
    name: string;
    industry: string;
    website: string;
    description: string;
  };
  
  // Step 2: Engagement Details
  engagement: {
    title: string;
    description: string;
    type: string;
    startDate: string;
    endDate: string;
    coachId?: number;
  };
  
  // Step 3: Participants
  participants: {
    name: string;
    email: string;
    role: string;
  }[];
  
  // Step 4: Invoice Setup
  invoiceSettings: {
    createInvoice: boolean;
    invoiceNumber: string;
    amount: string;
    currency: string;
    issueDate: string;
    dueDate: string;
    description: string;
  };
}

interface EngagementSetupFlowProps {
  coachId: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function EngagementSetupFlow({ coachId, onSuccess, onCancel }: EngagementSetupFlowProps) {
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [flowData, setFlowData] = useState<FlowData>({
    clientType: 'existing',
    engagement: {
      title: '',
      description: '',
      type: 'individual',
      startDate: '',
      endDate: ''
    },
    participants: [],
    invoiceSettings: {
      createInvoice: false,
      invoiceNumber: '',
      amount: '',
      currency: 'USD',
      issueDate: '',
      dueDate: '',
      description: ''
    }
  });

  // Fetch existing client companies
  const { data: companiesResponse } = useQuery<{ success: boolean; data: ClientCompany[] }>({
    queryKey: ['/api/engagement/client-companies'],
  });

  const companies = companiesResponse?.data || [];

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

  const steps = [
    { id: 1, title: 'Client Setup', icon: Building2 },
    { id: 2, title: 'Engagement Details', icon: Briefcase },
    { id: 3, title: 'Add Participants', icon: Users },
    { id: 4, title: 'Invoice Setup', icon: FileText },
    { id: 5, title: 'Review & Launch', icon: Rocket }
  ];

  const updateFlowData = (section: string, data: any) => {
    setFlowData(prev => ({
      ...prev,
      [section]: { ...prev[section as keyof FlowData], ...data }
    }));
  };

  const addParticipant = () => {
    setFlowData(prev => ({
      ...prev,
      participants: [...prev.participants, { name: '', email: '', role: 'participant' }]
    }));
  };

  const removeParticipant = (index: number) => {
    setFlowData(prev => ({
      ...prev,
      participants: prev.participants.filter((_, i) => i !== index)
    }));
  };

  const updateParticipant = (index: number, field: string, value: string) => {
    setFlowData(prev => ({
      ...prev,
      participants: prev.participants.map((p, i) => 
        i === index ? { ...p, [field]: value } : p
      )
    }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Step 1: Create or get client
      let clientId: number;
      
      if (flowData.clientType === 'new' && flowData.newClient) {
        const clientResponse = await apiRequest('/api/engagement/client-companies', {
          method: 'POST',
          body: {
            name: flowData.newClient.name,
            industry: flowData.newClient.industry,
            website: flowData.newClient.website,
            description: flowData.newClient.description,
            status: 'active'
          }
        });
        clientId = clientResponse.data.id;
      } else if (flowData.selectedClient) {
        clientId = flowData.selectedClient.id;
      } else {
        throw new Error('No client selected');
      }

      // Step 2: Create engagement
      const engagementData: any = {
        coachId: isCoachingCompany ? flowData.engagement.coachId : coachId,
        clientType: 'company',
        clientCompanyId: clientId,
        title: flowData.engagement.title,
        description: flowData.engagement.description,
        type: flowData.engagement.type,
        status: 'active'
      };

      // Add dates if provided
      if (flowData.engagement.startDate) {
        engagementData.startDate = flowData.engagement.startDate;
      }
      if (flowData.engagement.endDate) {
        engagementData.endDate = flowData.engagement.endDate;
      }

      const engagementResponse = await apiRequest('/api/engagement/engagements', {
        method: 'POST',
        body: engagementData
      });

      const engagementId = engagementResponse.data.id;

      // Step 3: Create participants (if any)
      for (const participant of flowData.participants) {
        if (participant.name && participant.email) {
          // First, find or create the user
          let userResponse;
          try {
            // Try to find existing user by email
            userResponse = await apiRequest('/api/engagement/users/by-email', {
              method: 'POST',
              body: { email: participant.email }
            });
          } catch (error) {
            // If user doesn't exist, create a new one
            userResponse = await apiRequest('/api/engagement/users', {
              method: 'POST',
              body: {
                email: participant.email,
                displayName: participant.name,
                username: participant.email.split('@')[0],
                userType: 'learner'
              }
            });
          }

          if (userResponse?.data?.id) {
            await apiRequest(`/api/engagement/engagements/${engagementId}/coachees`, {
              method: 'POST',
              body: {
                userId: userResponse.data.id,
                role: participant.role || 'participant'
              }
            });
          }
        }
      }

      // Step 4: Create invoice (if requested)
      if (flowData.invoiceSettings.createInvoice) {
        const clientName = flowData.clientType === 'existing' 
          ? flowData.selectedClient?.name 
          : flowData.newClient?.name || '';
        
        const clientEmail = flowData.clientType === 'existing' 
          ? flowData.selectedClient?.email 
          : flowData.newClient?.email || '';

        await apiRequest(`/api/engagement/engagements/${engagementId}/invoices`, {
          method: 'POST',
          body: {
            invoiceNumber: flowData.invoiceSettings.invoiceNumber,
            description: flowData.invoiceSettings.description || 'Professional development services',
            amount: Math.round(parseFloat(flowData.invoiceSettings.amount) * 100), // Convert to cents
            currency: flowData.invoiceSettings.currency,
            status: 'draft',
            issueDate: flowData.invoiceSettings.issueDate,
            dueDate: flowData.invoiceSettings.dueDate,
            
            // Enhanced invoice fields
            engagementTitle: flowData.engagement.title,
            engagementType: flowData.engagement.type,
            recipientName: clientName,
            recipientEmail: clientEmail,
            recipientType: flowData.clientType === 'existing' ? 'company_contact' : 'individual_client',
            
            // Default business details
            businessName: clientName,
            businessEmail: clientEmail,
            businessAddress: {
              street: '',
              city: '',
              state: '',
              zipCode: '',
              country: 'India'
            },
            
            // Service provider details
            providerName: 'A3cend Learning Management',
            providerEmail: 'invoices@a3cend.com',
            providerAddress: {
              street: '123 Business Street',
              city: 'Mumbai',
              state: 'Maharashtra',
              zipCode: '400001',
              country: 'India'
            },
            
            // Payment and tax defaults
            paymentAccountName: 'A3cend Learning Management',
            paymentAccountNumber: '1234567890',
            paymentBankName: 'State Bank of India',
            taxRate: 18,
            gstNumber: '27ABCDE1234F1Z5',
            
            // Line items
            lineItems: [{
              description: flowData.invoiceSettings.description || 'Professional Development Services',
              quantity: 1,
              rate: parseFloat(flowData.invoiceSettings.amount),
              amount: parseFloat(flowData.invoiceSettings.amount),
              taxable: true
            }],
            
            subtotalAmount: Math.round(parseFloat(flowData.invoiceSettings.amount) * 100),
            taxAmount: Math.round(parseFloat(flowData.invoiceSettings.amount) * 18), // 18% GST
            totalAmount: Math.round(parseFloat(flowData.invoiceSettings.amount) * 118), // Including 18% GST
            
            serviceDescription: 'Professional coaching and development services',
            termsAndConditions: 'Payment is due within 30 days of invoice date. Late payments may incur additional charges.'
          }
        });
      }

      // Success
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/invoices/all'] });
      
      toast({
        title: "Success!",
        description: "Engagement setup completed successfully",
      });

      onSuccess();
    } catch (error: any) {
      console.error('Error submitting engagement flow:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to complete engagement setup",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return flowData.clientType === 'existing' 
          ? !!flowData.selectedClient 
          : !!(flowData.newClient?.name && flowData.newClient?.industry);
      case 2:
        return !!(flowData.engagement.title && flowData.engagement.type) && 
               (!isCoachingCompany || flowData.engagement.coachId);
      case 3:
        return true; // Optional step
      case 4:
        return !flowData.invoiceSettings.createInvoice || 
               !!(flowData.invoiceSettings.invoiceNumber && flowData.invoiceSettings.amount);
      case 5:
        return true;
      default:
        return false;
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div className="flex space-x-4">
                <Button
                  variant={flowData.clientType === 'existing' ? 'default' : 'outline'}
                  onClick={() => setFlowData(prev => ({ ...prev, clientType: 'existing' }))}
                >
                  <Building2 className="h-4 w-4 mr-2" />
                  Existing Client
                </Button>
                <Button
                  variant={flowData.clientType === 'new' ? 'default' : 'outline'}
                  onClick={() => setFlowData(prev => ({ ...prev, clientType: 'new' }))}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Client
                </Button>
              </div>

              {flowData.clientType === 'existing' ? (
                <div className="space-y-4">
                  <Label>Select Client Company</Label>
                  <Select 
                    value={flowData.selectedClient?.id.toString() || ""} 
                    onValueChange={(value) => {
                      const client = companies.find(c => c.id === parseInt(value));
                      setFlowData(prev => ({ ...prev, selectedClient: client }));
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a client company" />
                    </SelectTrigger>
                    <SelectContent>
                      {companies.map(company => (
                        <SelectItem key={company.id} value={company.id.toString()}>
                          {company.name} {company.industry && `(${company.industry})`}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  
                  {flowData.selectedClient && (
                    <Card className="bg-green-50">
                      <CardHeader>
                        <CardTitle className="text-green-700">{flowData.selectedClient.name}</CardTitle>
                        <CardDescription>{flowData.selectedClient.industry}</CardDescription>
                      </CardHeader>
                    </Card>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="clientName">Company Name *</Label>
                      <Input
                        id="clientName"
                        value={flowData.newClient?.name || ''}
                        onChange={(e) => updateFlowData('newClient', { name: e.target.value })}
                        placeholder="Acme Corporation"
                      />
                    </div>
                    <div>
                      <Label htmlFor="clientIndustry">Industry *</Label>
                      <Input
                        id="clientIndustry"
                        value={flowData.newClient?.industry || ''}
                        onChange={(e) => updateFlowData('newClient', { industry: e.target.value })}
                        placeholder="Technology"
                      />
                    </div>
                  </div>
                  
                  <div>
                    <Label htmlFor="clientWebsite">Website</Label>
                    <Input
                      id="clientWebsite"
                      value={flowData.newClient?.website || ''}
                      onChange={(e) => updateFlowData('newClient', { website: e.target.value })}
                      placeholder="https://example.com"
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="clientDescription">Description</Label>
                    <Textarea
                      id="clientDescription"
                      value={flowData.newClient?.description || ''}
                      onChange={(e) => updateFlowData('newClient', { description: e.target.value })}
                      placeholder="Brief description of the client company..."
                      rows={3}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-6">
            <div className="space-y-4">
              <div>
                <Label htmlFor="engagementTitle">Engagement Title *</Label>
                <Input
                  id="engagementTitle"
                  value={flowData.engagement.title}
                  onChange={(e) => updateFlowData('engagement', { title: e.target.value })}
                  placeholder="Leadership Development Program"
                />
              </div>

              <div>
                <Label htmlFor="engagementType">Engagement Type *</Label>
                <Select 
                  value={flowData.engagement.type} 
                  onValueChange={(value) => updateFlowData('engagement', { type: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual Coaching</SelectItem>
                    <SelectItem value="group">Group Coaching</SelectItem>
                    <SelectItem value="corporate_training">Corporate Training</SelectItem>
                    <SelectItem value="consulting">Consulting</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="startDate">Start Date</Label>
                  <Input
                    id="startDate"
                    type="date"
                    value={flowData.engagement.startDate}
                    onChange={(e) => updateFlowData('engagement', { startDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="endDate">End Date</Label>
                  <Input
                    id="endDate"
                    type="date"
                    value={flowData.engagement.endDate}
                    onChange={(e) => updateFlowData('engagement', { endDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="engagementDescription">Description</Label>
                <Textarea
                  id="engagementDescription"
                  value={flowData.engagement.description}
                  onChange={(e) => updateFlowData('engagement', { description: e.target.value })}
                  placeholder="Describe the engagement objectives, scope, and deliverables..."
                  rows={4}
                />
              </div>

              {/* Coach Selection for Coaching Companies */}
              {isCoachingCompany && (
                <div>
                  <Label htmlFor="assignedCoach">Assign Coach *</Label>
                  <Select 
                    value={flowData.engagement.coachId?.toString() || ''} 
                    onValueChange={(value) => updateFlowData('engagement', { coachId: parseInt(value) || null })}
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
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold">Participants</h3>
                <p className="text-sm text-muted-foreground">
                  Add participants who will be involved in this engagement
                </p>
              </div>
              <Button onClick={addParticipant} variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                Add Participant
              </Button>
            </div>

            <div className="space-y-4">
              {flowData.participants.map((participant, index) => (
                <Card key={index} className="p-4">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      <span className="text-sm font-medium">Participant {index + 1}</span>
                    </div>
                    <Button
                      onClick={() => removeParticipant(index)}
                      variant="ghost"
                      size="sm"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <Label>Name</Label>
                      <Input
                        value={participant.name}
                        onChange={(e) => updateParticipant(index, 'name', e.target.value)}
                        placeholder="Full name"
                      />
                    </div>
                    <div>
                      <Label>Email</Label>
                      <Input
                        value={participant.email}
                        onChange={(e) => updateParticipant(index, 'email', e.target.value)}
                        placeholder="email@example.com"
                        type="email"
                      />
                    </div>
                    <div>
                      <Label>Role</Label>
                      <Select
                        value={participant.role}
                        onValueChange={(value) => updateParticipant(index, 'role', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="participant">Participant</SelectItem>
                          <SelectItem value="leader">Team Leader</SelectItem>
                          <SelectItem value="observer">Observer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </Card>
              ))}
              
              {flowData.participants.length === 0 && (
                <Card className="p-8 text-center">
                  <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="text-muted-foreground">No participants added yet</p>
                  <p className="text-sm text-muted-foreground mt-2">
                    You can add participants now or later
                  </p>
                </Card>
              )}
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-6">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="createInvoice"
                checked={flowData.invoiceSettings.createInvoice}
                onChange={(e) => updateFlowData('invoiceSettings', { createInvoice: e.target.checked })}
                className="rounded"
              />
              <Label htmlFor="createInvoice">Create invoice for this engagement</Label>
            </div>

            {flowData.invoiceSettings.createInvoice && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="invoiceNumber">Invoice Number *</Label>
                    <Input
                      id="invoiceNumber"
                      value={flowData.invoiceSettings.invoiceNumber}
                      onChange={(e) => updateFlowData('invoiceSettings', { invoiceNumber: e.target.value })}
                      placeholder="INV-2024-001"
                    />
                  </div>
                  <div>
                    <Label htmlFor="amount">Amount *</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={flowData.invoiceSettings.amount}
                      onChange={(e) => updateFlowData('invoiceSettings', { amount: e.target.value })}
                      placeholder="5000.00"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={flowData.invoiceSettings.currency}
                    onValueChange={(value) => updateFlowData('invoiceSettings', { currency: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="INR">INR</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="issueDate">Issue Date</Label>
                    <Input
                      id="issueDate"
                      type="date"
                      value={flowData.invoiceSettings.issueDate}
                      onChange={(e) => updateFlowData('invoiceSettings', { issueDate: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={flowData.invoiceSettings.dueDate}
                      onChange={(e) => updateFlowData('invoiceSettings', { dueDate: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="invoiceDescription">Description</Label>
                  <Textarea
                    id="invoiceDescription"
                    value={flowData.invoiceSettings.description}
                    onChange={(e) => updateFlowData('invoiceSettings', { description: e.target.value })}
                    placeholder="Services provided..."
                    rows={3}
                  />
                </div>
              </div>
            )}
          </div>
        );

      case 5:
        return (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold mb-2">Review Your Engagement Setup</h3>
              <p className="text-muted-foreground">
                Please review the details before launching your engagement
              </p>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Building2 className="h-5 w-5" />
                    Client Information
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {flowData.clientType === 'existing' && flowData.selectedClient ? (
                    <div>
                      <p className="font-medium">{flowData.selectedClient.name}</p>
                      <p className="text-sm text-muted-foreground">{flowData.selectedClient.industry}</p>
                    </div>
                  ) : (
                    <div>
                      <p className="font-medium">{flowData.newClient?.name}</p>
                      <p className="text-sm text-muted-foreground">{flowData.newClient?.industry}</p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Briefcase className="h-5 w-5" />
                    Engagement Details
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <span className="font-medium">Title:</span> {flowData.engagement.title}
                    </div>
                    <div>
                      <span className="font-medium">Type:</span> {flowData.engagement.type}
                    </div>
                    {flowData.engagement.startDate && (
                      <div>
                        <span className="font-medium">Duration:</span> {flowData.engagement.startDate} to {flowData.engagement.endDate || 'TBD'}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Participants ({flowData.participants.length})
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {flowData.participants.length > 0 ? (
                    <div className="space-y-2">
                      {flowData.participants.map((participant, index) => (
                        <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                          <span>{participant.name}</span>
                          <Badge variant="secondary">{participant.role}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No participants added</p>
                  )}
                </CardContent>
              </Card>

              {flowData.invoiceSettings.createInvoice && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <FileText className="h-5 w-5" />
                      Invoice Information
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div>
                        <span className="font-medium">Invoice Number:</span> {flowData.invoiceSettings.invoiceNumber}
                      </div>
                      <div>
                        <span className="font-medium">Amount:</span> {flowData.invoiceSettings.amount} {flowData.invoiceSettings.currency}
                      </div>
                      {flowData.invoiceSettings.dueDate && (
                        <div>
                          <span className="font-medium">Due Date:</span> {flowData.invoiceSettings.dueDate}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      {/* Progress Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Engagement Setup</h2>
          <div className="text-sm text-muted-foreground">
            Step {currentStep} of {steps.length}
          </div>
        </div>
        
        <Progress value={(currentStep / steps.length) * 100} className="h-2" />
        
        <div className="flex justify-between mt-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            
            return (
              <div key={step.id} className="flex items-center">
                <div className={`
                  flex items-center justify-center w-8 h-8 rounded-full
                  ${isCompleted ? 'bg-green-500 text-white' : 
                    isActive ? 'bg-blue-500 text-white' : 
                    'bg-gray-200 text-gray-500'}
                `}>
                  {isCompleted ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                </div>
                <div className="ml-2 text-sm">
                  <div className={`${isActive ? 'font-semibold' : ''}`}>{step.title}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Step Content */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {React.createElement(steps[currentStep - 1].icon, { className: "h-5 w-5" })}
            {steps[currentStep - 1].title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {renderStep()}
        </CardContent>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button 
          onClick={() => currentStep === 1 ? onCancel() : setCurrentStep(currentStep - 1)}
          variant="outline"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          {currentStep === 1 ? 'Cancel' : 'Previous'}
        </Button>
        
        <div className="flex gap-2">
          {currentStep < steps.length ? (
            <Button 
              onClick={() => setCurrentStep(currentStep + 1)}
              disabled={!canProceed()}
            >
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </Button>
          ) : (
            <Button 
              onClick={handleSubmit}
              disabled={!canProceed() || isSubmitting}
              className="bg-green-600 hover:bg-green-700"
            >
              {isSubmitting ? 'Creating...' : 'Launch Engagement'}
              <Rocket className="h-4 w-4 ml-2" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}