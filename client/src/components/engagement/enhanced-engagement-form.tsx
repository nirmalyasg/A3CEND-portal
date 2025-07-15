import React, { useState, useEffect } from 'react';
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
import { Separator } from '@/components/ui/separator';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Building, User, Mail, Phone } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

// Enhanced engagement form schema
const engagementFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  clientType: z.enum(["company", "individual"]),
  clientCompanyId: z.number().optional(),
  clientUserId: z.number().optional(),
  offeringType: z.enum(["coaching", "mentoring", "consulting", "workshop", "training"]).default("coaching"),
  billingCycle: z.enum(["hourly", "per_session", "monthly", "quarterly", "annually", "project_based"]).default("monthly"),
  invoiceFrequency: z.enum(["per_session", "monthly", "quarterly", "on_completion"]).default("monthly"),
  startDate: z.string(),
  endDate: z.string().optional(),
  rateStructure: z.object({
    sessionRate: z.number().min(0).optional(),
    hourlyRate: z.number().min(0).optional(),
    packageRate: z.number().min(0).optional(),
  }).optional(),
  contractDetails: z.object({
    totalSessions: z.number().min(1),
    sessionDuration: z.number().min(15),
    sessionFrequency: z.enum(["weekly", "biweekly", "monthly", "custom"]),
  }).optional(),
});

type EngagementFormData = z.infer<typeof engagementFormSchema>;

// Company form schema
const companyFormSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().optional(),
  primaryContactName: z.string().min(1, "Primary contact name is required"),
  primaryContactEmail: z.string().email("Valid email is required"),
  primaryContactPhone: z.string().optional(),
  primaryContactTitle: z.string().optional(),
});

type CompanyFormData = z.infer<typeof companyFormSchema>;

interface EnhancedEngagementFormProps {
  coachId: number;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export default function EnhancedEngagementForm({ coachId, onSuccess, onCancel }: EnhancedEngagementFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [selectedClientType, setSelectedClientType] = useState<"company" | "individual">("company");

  const form = useForm<EngagementFormData>({
    resolver: zodResolver(engagementFormSchema),
    defaultValues: {
      clientType: "company",
      offeringType: "coaching",
      billingCycle: "monthly",
      invoiceFrequency: "monthly",
      startDate: new Date().toISOString().split('T')[0],
    },
  });

  const companyForm = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
  });

  // Fetch existing clients
  const { data: existingClients = [] } = useQuery({
    queryKey: ['/api/engagement/coaches', coachId, 'existing-clients'],
    queryFn: () => apiRequest(`/api/engagement/coaches/${coachId}/existing-clients`),
    enabled: !!coachId,
  });

  // Fetch companies for dropdown
  const { data: companies = [] } = useQuery({
    queryKey: ['/api/engagement/client-companies'],
    queryFn: () => apiRequest('/api/engagement/client-companies'),
  });

  // Create engagement mutation
  const createEngagementMutation = useMutation({
    mutationFn: (data: EngagementFormData) => apiRequest('/api/engagement/engagements', {
      method: 'POST',
      body: JSON.stringify({ ...data, coachId }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/engagements'] });
      toast({ title: "Success", description: "Engagement created successfully" });
      onSuccess?.();
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create engagement", variant: "destructive" });
    },
  });

  // Create company mutation
  const createCompanyMutation = useMutation({
    mutationFn: (data: CompanyFormData) => {
      const companyData = {
        name: data.name,
        description: data.description,
        industry: data.industry,
        website: data.website,
        contactInfo: {
          primaryContact: {
            name: data.primaryContactName,
            email: data.primaryContactEmail,
            phone: data.primaryContactPhone || "",
            title: data.primaryContactTitle || "",
          },
        },
      };
      return apiRequest('/api/engagement/client-companies', {
        method: 'POST',
        body: JSON.stringify(companyData),
      });
    },
    onSuccess: (newCompany) => {
      queryClient.invalidateQueries({ queryKey: ['/api/engagement/client-companies'] });
      form.setValue('clientCompanyId', newCompany.id);
      setShowCompanyForm(false);
      toast({ title: "Success", description: "Company created successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create company", variant: "destructive" });
    },
  });

  const onSubmit = (data: EngagementFormData) => {
    // Validate client selection based on type
    if (data.clientType === "company" && !data.clientCompanyId) {
      toast({ title: "Error", description: "Please select a company or create a new one", variant: "destructive" });
      return;
    }
    if (data.clientType === "individual" && !data.clientUserId) {
      toast({ title: "Error", description: "Please select an individual client or invite a new one", variant: "destructive" });
      return;
    }

    createEngagementMutation.mutate(data);
  };

  const handleCompanySubmit = (data: CompanyFormData) => {
    createCompanyMutation.mutate(data);
  };

  const clientTypeOptions = [
    { value: "company", label: "Company Client", icon: Building },
    { value: "individual", label: "Individual Client", icon: User },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Create New Engagement</CardTitle>
          <CardDescription>
            Set up a new coaching engagement with comprehensive client and billing options
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Basic Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Engagement Title</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Executive Leadership Program" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="offeringType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Offering Type</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select offering type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="coaching">Coaching</SelectItem>
                          <SelectItem value="mentoring">Mentoring</SelectItem>
                          <SelectItem value="consulting">Consulting</SelectItem>
                          <SelectItem value="workshop">Workshop</SelectItem>
                          <SelectItem value="training">Training</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe the engagement objectives and scope" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Separator />

              {/* Client Type Selection */}
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="clientType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Client Type</FormLabel>
                      <FormControl>
                        <RadioGroup
                          onValueChange={(value) => {
                            field.onChange(value);
                            setSelectedClientType(value as "company" | "individual");
                          }}
                          value={field.value}
                          className="flex flex-col space-y-2"
                        >
                          {clientTypeOptions.map((option) => (
                            <div key={option.value} className="flex items-center space-x-2">
                              <RadioGroupItem value={option.value} id={option.value} />
                              <Label htmlFor={option.value} className="flex items-center space-x-2 cursor-pointer">
                                <option.icon className="h-4 w-4" />
                                <span>{option.label}</span>
                              </Label>
                            </div>
                          ))}
                        </RadioGroup>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Company Client Selection */}
                {selectedClientType === "company" && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="clientCompanyId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Company</FormLabel>
                          <div className="flex space-x-2">
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger className="flex-1">
                                  <SelectValue placeholder="Select existing company" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {companies && companies.length > 0 ? companies.map((company: any) => (
                                  <SelectItem key={company.id} value={company.id.toString()}>
                                    {company.name}
                                  </SelectItem>
                                )) : (
                                  <SelectItem value="no-companies" disabled>No companies available</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                            <Dialog open={showCompanyForm} onOpenChange={setShowCompanyForm}>
                              <DialogTrigger asChild>
                                <Button type="button" variant="outline" size="icon">
                                  <Plus className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-md">
                                <DialogHeader>
                                  <DialogTitle>Add New Company</DialogTitle>
                                </DialogHeader>
                                <Form {...companyForm}>
                                  <form onSubmit={companyForm.handleSubmit(handleCompanySubmit)} className="space-y-4">
                                    <FormField
                                      control={companyForm.control}
                                      name="name"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Company Name</FormLabel>
                                          <FormControl>
                                            <Input {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField
                                      control={companyForm.control}
                                      name="industry"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Industry</FormLabel>
                                          <FormControl>
                                            <Input {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField
                                      control={companyForm.control}
                                      name="primaryContactName"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Primary Contact Name</FormLabel>
                                          <FormControl>
                                            <Input {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <FormField
                                      control={companyForm.control}
                                      name="primaryContactEmail"
                                      render={({ field }) => (
                                        <FormItem>
                                          <FormLabel>Primary Contact Email</FormLabel>
                                          <FormControl>
                                            <Input type="email" {...field} />
                                          </FormControl>
                                          <FormMessage />
                                        </FormItem>
                                      )}
                                    />
                                    <div className="flex justify-end space-x-2">
                                      <Button type="button" variant="outline" onClick={() => setShowCompanyForm(false)}>
                                        Cancel
                                      </Button>
                                      <Button type="submit" disabled={createCompanyMutation.isPending}>
                                        {createCompanyMutation.isPending ? 'Creating...' : 'Create Company'}
                                      </Button>
                                    </div>
                                  </form>
                                </Form>
                              </DialogContent>
                            </Dialog>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}

                {/* Individual Client Selection */}
                {selectedClientType === "individual" && (
                  <div className="space-y-4">
                    <FormField
                      control={form.control}
                      name="clientUserId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Select Individual Client</FormLabel>
                          <div className="flex space-x-2">
                            <Select onValueChange={(value) => field.onChange(parseInt(value))} value={field.value?.toString()}>
                              <FormControl>
                                <SelectTrigger className="flex-1">
                                  <SelectValue placeholder="Select existing client" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {existingClients && existingClients.length > 0 ? existingClients
                                  .filter((client: any) => client.type === "individual")
                                  .map((client: any) => (
                                    <SelectItem key={client.id} value={client.id.toString()}>
                                      {client.name} ({client.contactEmail})
                                    </SelectItem>
                                  )) : (
                                  <SelectItem value="no-individuals" disabled>No individual clients available</SelectItem>
                                )}
                              </SelectContent>
                            </Select>
                            <Button type="button" variant="outline" size="icon" onClick={() => setShowInviteForm(true)}>
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                )}
              </div>

              <Separator />

              {/* Billing and Schedule */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="billingCycle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Billing Cycle</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select billing cycle" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="per_session">Per Session</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="annually">Annually</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="invoiceFrequency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Frequency</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select invoice frequency" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="per_session">After Each Session</SelectItem>
                          <SelectItem value="monthly">Monthly</SelectItem>
                          <SelectItem value="quarterly">Quarterly</SelectItem>
                          <SelectItem value="on_completion">On Completion</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              {/* Rate Structure */}
              <div className="space-y-4">
                <Label>Rate Structure</Label>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="rateStructure.sessionRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Session Rate ($)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value))} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rateStructure.hourlyRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hourly Rate ($)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value))} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rateStructure.packageRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Package Rate ($)</FormLabel>
                        <FormControl>
                          <Input type="number" placeholder="0" {...field} onChange={(e) => field.onChange(parseFloat(e.target.value))} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createEngagementMutation.isPending}>
                  {createEngagementMutation.isPending ? 'Creating...' : 'Create Engagement'}
                </Button>
              </div>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}