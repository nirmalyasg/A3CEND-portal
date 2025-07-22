import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, Building, User, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Simplified engagement form schema - focus on basic engagement setup
const engagementFormSchema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  clientType: z.enum(["company", "individual"]),
  clientCompanyId: z.number().optional(),
  clientUserId: z.number().optional(),
  coachId: z.number().optional(),
  type: z
    .enum(["individual", "group", "corporate_training", "consulting"])
    .default("individual"),
  startDate: z.string(),
  endDate: z.string().optional(),
  status: z
    .enum(["active", "completed", "paused", "cancelled"])
    .default("active"),
});

type EngagementFormData = z.infer<typeof engagementFormSchema>;

// Company form schema
const companyFormSchema = z.object({
  name: z.string().min(1, "Company name is required"),
  description: z.string().optional(),
  industry: z.string().optional(),
  website: z.string().optional(),
  status: z.enum(["active", "inactive", "pending"]).default("active"),
});

type CompanyFormData = z.infer<typeof companyFormSchema>;

// Client invite form schema
const clientInviteFormSchema = z.object({
  email: z.string().email("Valid email is required"),
  displayName: z.string().min(1, "Full name is required"),
});

type ClientInviteFormData = z.infer<typeof clientInviteFormSchema>;

interface SimpleEngagementFormProps {
  coachId?: number;
  onSuccess?: () => void;
  onCancel?: () => void;
  onComplete?: () => void; // For compatibility with clients-only component
}

export default function SimpleEngagementForm({
  coachId,
  onSuccess,
  onCancel,
  onComplete,
}: SimpleEngagementFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showClientInviteForm, setShowClientInviteForm] = useState(false);
  const [selectedClientType, setSelectedClientType] = useState<
    "company" | "individual"
  >("company");
  const [isCoachingCompany, setIsCoachingCompany] = useState(false);

  // Check if the current user is a coaching company
  const { data: currentUser } = useQuery({
    queryKey: ["/api/user"],
    queryFn: () => apiRequest("/api/user"),
  });

  const { data: coachingCompany } = useQuery({
    queryKey: ["/api/coaching-companies/profile/me"],
    queryFn: () => apiRequest("/api/coaching-companies/profile/me"),
    enabled: !!currentUser, // Always try to fetch if user is authenticated
  });

  // Fetch coaches for coaching companies
  const { data: companyCoaches } = useQuery({
    queryKey: ["/api/coaching-companies", coachingCompany?.data?.id, "coaches"],
    queryFn: () =>
      apiRequest(
        `/api/coaching-companies/${coachingCompany?.data?.id}/coaches`,
      ),
    enabled: !!coachingCompany?.data?.id,
  });

  // Update isCoachingCompany state when user data is loaded
  React.useEffect(() => {
    console.log(
      "useEffect - currentUser:",
      JSON.stringify(currentUser, null, 2),
    );
    console.log("useEffect - currentUser?.userType:", currentUser?.userType);
    console.log(
      "useEffect - All user keys:",
      currentUser ? Object.keys(currentUser) : "No user",
    );
    console.log("useEffect - coachingCompany data:", coachingCompany);

    // If we have coaching company data with success=true, then this is a coaching company user
    if (coachingCompany?.data) {
      console.log(
        "Setting isCoachingCompany to true - coaching company data found",
      );
      setIsCoachingCompany(true);
    } else if (currentUser?.userType === "coaching_company") {
      console.log(
        "Setting isCoachingCompany to true - userType is coaching_company",
      );
      setIsCoachingCompany(true);
    } else {
      console.log(
        "Not a coaching company, setting to false. UserType was:",
        currentUser?.userType,
      );
      setIsCoachingCompany(false);
    }
  }, [currentUser, coachingCompany]);

  // Debug logging
  console.log("Current render - isCoachingCompany:", isCoachingCompany);
  console.log("Current render - currentUser:", currentUser);
  console.log("Current render - coachingCompany:", coachingCompany);
  console.log("Current render - companyCoaches:", companyCoaches);
  console.log("Current render - coachingCompany?.data:", coachingCompany?.data);

  const form = useForm<EngagementFormData>({
    resolver: zodResolver(engagementFormSchema),
    defaultValues: {
      clientType: "company",
      type: "individual",
      status: "active",
    },
  });

  const companyForm = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    defaultValues: {
      status: "active",
    },
  });

  const clientInviteForm = useForm<ClientInviteFormData>({
    resolver: zodResolver(clientInviteFormSchema),
    defaultValues: {
      email: "",
      displayName: "",
    },
  });

  // Fetch existing companies
  const { data: companies, isLoading: companiesLoading } = useQuery({
    queryKey: ["/api/engagement/client-companies"],
    queryFn: () => apiRequest("/api/engagement/client-companies"),
  });

  // Fetch existing individual clients (only for individual coaches)
  const {
    data: existingClients,
    isLoading: clientsLoading,
    error: clientsError,
  } = useQuery({
    queryKey: ["/api/engagement/coaches", coachId, "existing-clients"],
    queryFn: () =>
      apiRequest(`/api/engagement/coaches/${coachId}/existing-clients`),
    enabled: !!coachId && !isCoachingCompany,
  });

  // Create engagement mutation
  const createEngagementMutation = useMutation({
    mutationFn: async(data: EngagementFormData) => {
      // For coaching companies, use the coachId from form data; for individual coaches, use the coachId prop
      const finalCoachId = isCoachingCompany ? data.coachId : coachId;
      // return await apiRequest("/api/engagement/engagements", {
      //   method: "POST",
      //   body: { ...data, coachId: finalCoachId },
      // });
      const response = await fetch("/api/engagement/engagements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ ...data, coachId: finalCoachId })
      });

      const result = await response.json();
      return result;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Engagement created successfully",
      });
      form.reset();
      onSuccess?.();
      onComplete?.();
    },
    onError: (error: any) => {
      console.error("Error creating engagement:", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Create company mutation
  const createCompanyMutation = useMutation({
    mutationFn: (data: CompanyFormData) => {
      return apiRequest("/api/engagement/client-companies", {
        method: "POST",
        body: data,
      });
    },
    onSuccess: (newCompany) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/engagement/client-companies"],
      });
      form.setValue("clientCompanyId", newCompany.id);
      setShowCompanyForm(false);
      companyForm.reset();
      toast({ title: "Success", description: "Company created successfully" });
    },
    onError: (error: any) => {
      console.error("Error creating company: ", error);
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EngagementFormData) => {
    // Validate client selection based on type
    if (data.clientType === "company" && !data.clientCompanyId) {
      toast({
        title: "Error",
        description: "Please select a company",
        variant: "destructive",
      });
      return;
    }
    if (data.clientType === "individual" && !data.clientUserId) {
      toast({
        title: "Error",
        description: "Please select an individual client",
        variant: "destructive",
      });
      return;
    }

    // For coaching companies, validate coach selection
    if (isCoachingCompany && !data.coachId) {
      toast({
        title: "Error",
        description: "Please select a coach for this engagement",
        variant: "destructive",
      });
      return;
    }

    createEngagementMutation.mutate(data);
  };

  const handleCompanySubmit = (data: CompanyFormData) => {
    createCompanyMutation.mutate(data);
  };

  // Invite client mutation
  const inviteClientMutation = useMutation({
    mutationFn: (data: ClientInviteFormData) => {
      // For coaching companies, we might need a different endpoint or disable individual client invitations
      // For now, only allow for individual coaches
      if (!coachId) {
        throw new Error(
          "Individual client invitations are not supported for coaching companies",
        );
      }
      return apiRequest(`/api/engagement/coaches/${coachId}/invite-client`, {
        method: "POST",
        body: data,
      });
    },
    onSuccess: (newClient) => {
      queryClient.invalidateQueries({
        queryKey: ["/api/engagement/coaches", coachId, "existing-clients"],
      });
      form.setValue("clientUserId", newClient.id);
      setShowClientInviteForm(false);
      clientInviteForm.reset();
      toast({ title: "Success", description: "Client invited successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleClientInvite = (data: ClientInviteFormData) => {
    inviteClientMutation.mutate(data);
  };

  const clientTypeOptions = [
    { value: "company", label: "Company Client", icon: Building },
    { value: "individual", label: "Individual Client", icon: User },
  ];

  const getFilteredIndividualClients = () => {
    // Handle the API response format
    const clientsData = existingClients?.data || existingClients;
    if (!clientsData || !Array.isArray(clientsData)) return [];
    return clientsData.filter((client: any) => client.type === "individual");
  };

  return (
    <Card className="w-full max-w-2xl mx-auto max-h-[80vh] overflow-scroll">
      <CardHeader>
        <CardTitle>Create New Engagement</CardTitle>
        <CardDescription>
          Set up a new coaching engagement with your client
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Basic Information</h3>

              <FormField
                control={form.control}
                name="title"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Engagement Title</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Executive Coaching Program"
                        {...field}
                      />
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
                        <SelectItem value="individual">
                          Individual Coaching
                        </SelectItem>
                        <SelectItem value="group">Group Coaching</SelectItem>
                        <SelectItem value="corporate_training">
                          Corporate Training
                        </SelectItem>
                        <SelectItem value="consulting">Consulting</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Coach Selection for Coaching Companies */}
              {isCoachingCompany && (
                <FormField
                  control={form.control}
                  name="coachId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Assign Coach *</FormLabel>
                      <Select
                        onValueChange={(value) =>
                          field.onChange(parseInt(value))
                        }
                        value={field.value?.toString() || ""}
                      >
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a coach for this engagement" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {companyCoaches?.data?.map((coach: any) => (
                            <SelectItem
                              key={coach.coachId}
                              value={coach.coachId.toString()}
                            >
                              {coach.coachName} - {coach.coachEmail}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              )}

              {/* Debug info */}
              <div className="bg-gray-100 p-2 rounded text-xs">
                <p>Debug: isCoachingCompany = {isCoachingCompany.toString()}</p>
                <p>Debug: userType = {currentUser?.userType}</p>
                <p>
                  Debug: coachingCompany = {coachingCompany ? "exists" : "null"}
                </p>
                <p>
                  Debug: companyCoaches = {companyCoaches ? "exists" : "null"}
                </p>
              </div>
            </div>

            {/* Client Selection */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Client Information</h3>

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
                          setSelectedClientType(
                            value as "company" | "individual",
                          );
                          // Clear the other client field
                          if (value === "company") {
                            form.setValue("clientUserId", undefined);
                          } else {
                            form.setValue("clientCompanyId", undefined);
                          }
                        }}
                        value={field.value}
                        className="flex flex-col space-y-2"
                      >
                        {clientTypeOptions.map((option) => (
                          <div
                            key={option.value}
                            className="flex items-center space-x-2"
                          >
                            <RadioGroupItem
                              value={option.value}
                              id={option.value}
                            />
                            <Label
                              htmlFor={option.value}
                              className="flex items-center space-x-2 cursor-pointer"
                            >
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
                <FormField
                  control={form.control}
                  name="clientCompanyId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Company</FormLabel>
                      <div className="flex space-x-2">
                        <Select
                          onValueChange={(value) =>
                            field.onChange(parseInt(value))
                          }
                          value={field.value?.toString() || ""}
                        >
                          <FormControl>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Select existing company" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {companiesLoading ? (
                              <SelectItem value="loading" disabled>
                                Loading companies...
                              </SelectItem>
                            ) : (
                              (() => {
                                const companiesData =
                                  companies?.data || companies;
                                return companiesData &&
                                  Array.isArray(companiesData) &&
                                  companiesData.length > 0 ? (
                                  companiesData.map((company: any) => (
                                    <SelectItem
                                      key={company.id}
                                      value={company.id.toString()}
                                    >
                                      {company.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="no-companies" disabled>
                                    No companies available
                                  </SelectItem>
                                );
                              })()
                            )}
                          </SelectContent>
                        </Select>
                        <Dialog
                          open={showCompanyForm}
                          onOpenChange={setShowCompanyForm}
                        >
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
                              <form
                                onSubmit={companyForm.handleSubmit(
                                  handleCompanySubmit,
                                )}
                                className="space-y-4"
                              >
                                <FormField
                                  control={companyForm.control}
                                  name="name"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Company Name</FormLabel>
                                      <FormControl>
                                        <Input
                                          placeholder="Acme Corporation"
                                          {...field}
                                        />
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
                                        <Input
                                          placeholder="Technology"
                                          {...field}
                                        />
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
                                        <Input
                                          placeholder="https://company.com"
                                          {...field}
                                        />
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
                                          placeholder="Brief description of the company..."
                                          rows={2}
                                          {...field}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <div className="flex justify-end space-x-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setShowCompanyForm(false)}
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="submit"
                                    disabled={createCompanyMutation.isPending}
                                  >
                                    {createCompanyMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      "Create Company"
                                    )}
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
              )}

              {/* Individual Client Selection */}
              {selectedClientType === "individual" && (
                <FormField
                  control={form.control}
                  name="clientUserId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select Individual Client</FormLabel>
                      <div className="flex space-x-2">
                        <Select
                          onValueChange={(value) =>
                            field.onChange(parseInt(value))
                          }
                          value={field.value?.toString() || ""}
                        >
                          <FormControl>
                            <SelectTrigger className="flex-1">
                              <SelectValue placeholder="Select existing client" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {clientsLoading ? (
                              <SelectItem value="loading" disabled>
                                Loading clients...
                              </SelectItem>
                            ) : getFilteredIndividualClients().length > 0 ? (
                              getFilteredIndividualClients().map(
                                (client: any) => (
                                  <SelectItem
                                    key={client.id}
                                    value={client.id.toString()}
                                  >
                                    {client.name} ({client.contactEmail})
                                  </SelectItem>
                                ),
                              )
                            ) : (
                              <SelectItem value="no-individuals" disabled>
                                No individual clients available
                              </SelectItem>
                            )}
                          </SelectContent>
                        </Select>
                        <Dialog
                          open={showClientInviteForm}
                          onOpenChange={setShowClientInviteForm}
                        >
                          <DialogTrigger asChild>
                            <Button type="button" variant="outline" size="icon">
                              <Plus className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-md">
                            <DialogHeader>
                              <DialogTitle>Invite New Client</DialogTitle>
                            </DialogHeader>
                            <Form {...clientInviteForm}>
                              <form
                                onSubmit={clientInviteForm.handleSubmit(
                                  handleClientInvite,
                                )}
                                className="space-y-4"
                              >
                                <FormField
                                  control={clientInviteForm.control}
                                  name="email"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Email Address</FormLabel>
                                      <FormControl>
                                        <Input
                                          placeholder="client@example.com"
                                          {...field}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <FormField
                                  control={clientInviteForm.control}
                                  name="displayName"
                                  render={({ field }) => (
                                    <FormItem>
                                      <FormLabel>Full Name</FormLabel>
                                      <FormControl>
                                        <Input
                                          placeholder="John Doe"
                                          {...field}
                                        />
                                      </FormControl>
                                      <FormMessage />
                                    </FormItem>
                                  )}
                                />
                                <div className="flex justify-end space-x-2">
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                      setShowClientInviteForm(false)
                                    }
                                  >
                                    Cancel
                                  </Button>
                                  <Button
                                    type="submit"
                                    disabled={inviteClientMutation.isPending}
                                  >
                                    {inviteClientMutation.isPending ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      "Send Invitation"
                                    )}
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
              )}
            </div>

            {/* Timeline */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Timeline</h3>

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
            </div>

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createEngagementMutation.isPending}
              >
                {createEngagementMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Create Engagement"
                )}
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
