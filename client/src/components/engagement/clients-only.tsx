import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useLocation } from "wouter";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  Building2,
  Briefcase,
  FileText,
  Plus,
  Edit,
  Users,
  Eye,
  User,
  Mail,
  Phone,
  Globe,
  MapPin,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import SimpleEngagementForm from "@/components/engagement/simple-engagement-form";
import CoachingCompanyEngagementWizard from "@/components/engagement/coaching-company-engagement-wizard";

// Types
interface Address {
  street?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
}

interface ClientCompany {
  id: number;
  name: string;
  email: string;
  phone?: string;
  website?: string;
  address?: string | Address;
  type: "company" | "individual";
}

export default function ClientsOnly() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [showAddClientDialog, setShowAddClientDialog] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientCompany | null>(
    null,
  );
  const [editClientOpen, setEditClientOpen] = useState(false);
  const [showEngagementWizard, setShowEngagementWizard] = useState(false);

  // Get coaching company profile first
  const { data: coachingCompany } = useQuery({
    queryKey: ["/api/coaching-companies/profile/me"],
    queryFn: () => apiRequest("/api/coaching-companies/profile/me"),
    enabled: !!user && user.userType === "coaching_company",
  });

  // Queries - use coaching company specific endpoints for filtered data
  const { data: companiesResponse, isLoading: companiesLoading } = useQuery<{
    success: boolean;
    data: ClientCompany[];
  }>({
    queryKey: ["/api/coaching-companies/clients", coachingCompany?.id],
    queryFn: () => {
      if (!coachingCompany?.id) return { success: true, data: [] };
      return apiRequest(
        `/api/coaching-companies/${coachingCompany.id}/clients`,
      );
    },
    enabled: !!user && !!coachingCompany?.id,
  });

  const companies = companiesResponse?.data || [];

  const getTypeIcon = (type: string) => {
    return type === "company" ? (
      <Building2 className="h-4 w-4" />
    ) : (
      <User className="h-4 w-4" />
    );
  };

  const getTypeBadge = (type: string) => {
    return type === "company"
      ? "bg-blue-100 text-blue-800"
      : "bg-green-100 text-green-800";
  };

  const formatAddress = (address: string | Address | undefined) => {
    if (!address) return "";

    if (typeof address === "string") {
      return address;
    }

    // If it's an object, format it as a readable string
    const parts = [];
    if (address.street) parts.push(address.street);
    if (address.city) parts.push(address.city);
    if (address.state) parts.push(address.state);
    if (address.zipCode) parts.push(address.zipCode);
    if (address.country) parts.push(address.country);

    return parts.join(", ");
  };

  const handleViewClientDetails = (client: ClientCompany) => {
    setLocation(`/client-details/${client.id}`);
  };

  const handleEditClient = (client: ClientCompany) => {
    setEditingClient(client);
    setEditClientOpen(true);
  };

  const addClientMutation = useMutation({
    mutationFn: async (data: Partial<ClientCompany>) => {
      return apiRequest("/api/engagement/client-companies", {
        method: "POST",
        body: data,
      });
    },
    onSuccess: () => {
      // Invalidate both old and new query keys for consistency
      queryClient.invalidateQueries({
        queryKey: ["/api/engagement/client-companies"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coaching-companies/clients", coachingCompany?.id],
      });
      setEditClientOpen(false);
      setEditingClient(null);
      toast({ title: "Client company added successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error adding client company",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const editClientMutation = useMutation({
    mutationFn: async (data: {
      id: number;
      updates: Partial<ClientCompany>;
    }) => {
      return apiRequest(`/api/engagement/client-companies/${data.id}`, {
        method: "PUT",
        body: data.updates,
      });
    },
    onSuccess: () => {
      // Invalidate both old and new query keys for consistency
      queryClient.invalidateQueries({
        queryKey: ["/api/engagement/client-companies"],
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/coaching-companies/clients", coachingCompany?.id],
      });
      setEditClientOpen(false);
      setEditingClient(null);
      toast({ title: "Client company updated successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error updating client company",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return (
    <div className="space-y-4">
      {/* Header Actions */}
      <div className="flex justify-between items-center">
        <div className="flex gap-4">
          <Button onClick={() => setLocation("/coach-dashboard?tab=engagements")}>
            <Briefcase className="h-4 w-4 mr-2" />
            Manage Engagements
          </Button>
          <Button onClick={() => setLocation("/coach-dashboard?tab=invoices")}>
            <FileText className="h-4 w-4 mr-2" />
            Manage Invoices
          </Button>
        </div>
        <div className="flex gap-2">
          {(user.userType === "coaching_company" ||
            user.userType === "admin" )&& (
              <Button
                variant="outline"
                onClick={() => setShowEngagementWizard(true)}
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Engagement
              </Button>
            )}
           <Button
            onClick={() => {
              console.log("Opening Add Client Dialog");
              setShowAddClientDialog(true);
            }}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </div>
      </div>

      {/* Client Companies List */}
      {companiesLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      ) : (
        <div className="grid gap-4">
          {companies?.map((company) => (
            <Card key={company.id}>
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      {getTypeIcon(company.type)}
                      {company.name}
                    </CardTitle>
                    <CardDescription>{company.email}</CardDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={getTypeBadge(company.type)}>
                      {company.type}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewClientDetails(company)}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditClient(company)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    {company.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-4 w-4" />
                        {company.phone}
                      </span>
                    )}
                    {company.website && (
                      <span className="flex items-center gap-1">
                        <Globe className="h-4 w-4" />
                        {company.website}
                      </span>
                    )}
                  </div>
                  {company.address && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4" />
                      {formatAddress(company.address)}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Engagement Creation Wizard */}
      <Dialog
        open={showEngagementWizard}
        onOpenChange={setShowEngagementWizard}
      >
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Engagement</DialogTitle>
            <DialogDescription>
              Use our guided wizard to create a comprehensive engagement with
              coach assignments
            </DialogDescription>
          </DialogHeader>
          <CoachingCompanyEngagementWizard
            onComplete={() => {
              setShowEngagementWizard(false);
              queryClient.invalidateQueries({
                queryKey: ["/api/engagement/client-companies"],
              });
              queryClient.invalidateQueries({
                queryKey: [
                  "/api/coaching-companies/clients",
                  coachingCompany?.id,
                ],
              });
            }}
            onCancel={() => setShowEngagementWizard(false)}
          />
        </DialogContent>
      </Dialog>

      {/* Add Client Dialog */}
      <Dialog open={showAddClientDialog} onOpenChange={setShowAddClientDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Client</DialogTitle>
            <DialogDescription>
              Add a new client company or individual to your engagement list
            </DialogDescription>
          </DialogHeader>
          {console.log("Rendering SimpleEngagementForm in dialog")}
          <SimpleEngagementForm
            onComplete={() => {
              console.log("SimpleEngagementForm onComplete called");
              setShowAddClientDialog(false);
              queryClient.invalidateQueries({
                queryKey: ["/api/engagement/client-companies"],
              });
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}
