import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { 
  UserPlus, 
  Users, 
  Search, 
  Edit,
  Trash2,
  Eye,
  Mail,
  Phone,
  MapPin,
  Calendar,
  User,
  Building,
  Plus,
  UsersIcon,
  Briefcase
} from "lucide-react";

// Schema for inviting coachees
const inviteCoacheeSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
  name: z.string().min(1, "Name is required"),
  role: z.string().min(1, "Please specify a role"),
  engagementId: z.string().min(1, "Please select an engagement"),
});

// Schema for creating cohorts
const createCohortSchema = z.object({
  name: z.string().min(1, "Cohort name is required"),
  description: z.string().min(1, "Description is required"),
  locationPreference: z.string().min(1, "Location preference is required"),
  isActive: z.boolean().optional().default(true),
});

type InviteCoacheeFormData = z.infer<typeof inviteCoacheeSchema>;
type CreateCohortFormData = z.infer<typeof createCohortSchema>;

export default function CoacheesManagement() {
  console.log('CoacheesManagement component is rendering');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showCreateCohortDialog, setShowCreateCohortDialog] = useState(false);
  const [selectedEngagement, setSelectedEngagement] = useState<number | null>(null);
  const [selectedCoachees, setSelectedCoachees] = useState<number[]>([]);
  const [activeTab, setActiveTab] = useState("coachees");

  const inviteCoacheeForm = useForm<InviteCoacheeFormData>({
    resolver: zodResolver(inviteCoacheeSchema),
    defaultValues: {
      email: "",
      name: "",
      role: "",
      engagementId: "",
    },
  });

  const createCohortForm = useForm<CreateCohortFormData>({
    resolver: zodResolver(createCohortSchema),
    defaultValues: {
      name: "",
      description: "",
      locationPreference: "remote",
      isActive: true,
    },
  });

  // Fetch engagements for the coaching company
  const { data: engagements, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements'],
  });

  // Fetch all coachees across all engagements
  const { data: coachees, isLoading: coacheesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coachees'],
  });

  // Fetch cohorts for this coaching company
  const { data: cohorts, isLoading: cohortsLoading } = useQuery({
    queryKey: ['/api/coaching-company/cohorts'],
  });

  // Invite coachee mutation
  const inviteCoacheeMutation = useMutation({
    mutationFn: async (data: InviteCoacheeFormData) => {
      return apiRequest(`/api/coaching-company/engagements/${data.engagementId}/invite-coachee`, {
        method: 'POST',
        body: {
          email: data.email,
          name: data.name,
          role: data.role,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-company/coachees'] });
      setShowAddDialog(false);
      inviteCoacheeForm.reset();
      toast({ title: 'Coachee invitation sent successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error sending invitation', 
        description: error.message || 'Failed to send invitation',
        variant: 'destructive' 
      });
    },
  });

  // Remove coachee mutation
  const removeCoacheeMutation = useMutation({
    mutationFn: async (coacheeId: number) => {
      return apiRequest(`/api/coaching-company/coachees/${coacheeId}`, {
        method: 'DELETE',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-company/coachees'] });
      toast({ title: 'Coachee removed successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error removing coachee', 
        description: error.message || 'Failed to remove coachee',
        variant: 'destructive' 
      });
    },
  });

  // Create cohort mutation
  const createCohortMutation = useMutation({
    mutationFn: async (data: CreateCohortFormData) => {
      return apiRequest('/api/coaching-company/cohorts', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-company/cohorts'] });
      setShowCreateCohortDialog(false);
      createCohortForm.reset();
      toast({ title: 'Cohort created successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error creating cohort', 
        description: error.message || 'Failed to create cohort',
        variant: 'destructive' 
      });
    },
  });

  // Add coachees to cohort mutation
  const addCoacheesToCohortMutation = useMutation({
    mutationFn: async ({ cohortId, coacheeIds }: { cohortId: number; coacheeIds: number[] }) => {
      return apiRequest(`/api/coaching-company/cohorts/${cohortId}/coachees`, {
        method: 'POST',
        body: { coacheeIds },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-company/cohorts'] });
      setSelectedCoachees([]);
      toast({ title: 'Coachees added to cohort successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error adding coachees to cohort', 
        description: error.message || 'Failed to add coachees to cohort',
        variant: 'destructive' 
      });
    },
  });

  const handleInviteCoachee = (data: InviteCoacheeFormData) => {
    inviteCoacheeMutation.mutate(data);
  };

  const handleRemoveCoachee = (coacheeId: number) => {
    if (confirm('Are you sure you want to remove this coachee?')) {
      removeCoacheeMutation.mutate(coacheeId);
    }
  };

  const handleCreateCohort = (data: CreateCohortFormData) => {
    createCohortMutation.mutate(data);
  };

  const handleSelectCoachee = (coacheeId: number, isSelected: boolean) => {
    if (isSelected) {
      setSelectedCoachees(prev => [...prev, coacheeId]);
    } else {
      setSelectedCoachees(prev => prev.filter(id => id !== coacheeId));
    }
  };

  const handleSelectAllCoachees = (isSelected: boolean) => {
    if (isSelected) {
      const allCoacheeIds = filteredCoachees.map((coachee: any) => coachee.id);
      setSelectedCoachees(allCoacheeIds);
    } else {
      setSelectedCoachees([]);
    }
  };

  const handleAddSelectedToNewCohort = () => {
    if (selectedCoachees.length === 0) {
      toast({ 
        title: 'No coachees selected', 
        description: 'Please select coachees to add to cohort',
        variant: 'destructive' 
      });
      return;
    }
    setShowCreateCohortDialog(true);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredCoachees = coachees?.data?.filter((coachee: any) =>
    coachee.user?.displayName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coachee.user?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    coachee.engagement?.title?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  if (coacheesLoading || engagementsLoading || cohortsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Learner Management</h2>
          <p className="text-gray-600">Manage coachees, create cohorts, and assign engagements</p>
        </div>
        <div className="flex gap-2">
          {selectedCoachees.length > 0 && (
            <Button variant="outline" onClick={handleAddSelectedToNewCohort}>
              <UsersIcon className="h-4 w-4 mr-2" />
              Create Cohort ({selectedCoachees.length})
            </Button>
          )}
          
          {/* Create Cohort Dialog */}
          <Dialog open={showCreateCohortDialog} onOpenChange={setShowCreateCohortDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Plus className="h-4 w-4 mr-2" />
                New Cohort
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Cohort</DialogTitle>
                <DialogDescription>
                  Create a cohort to group learners for training programs
                </DialogDescription>
              </DialogHeader>
              <Form {...createCohortForm}>
                <form onSubmit={createCohortForm.handleSubmit(handleCreateCohort)} className="space-y-4">
                  <FormField
                    control={createCohortForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cohort Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter cohort name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createCohortForm.control}
                    name="description"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Description</FormLabel>
                        <FormControl>
                          <Textarea placeholder="Describe the cohort purpose and goals" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={createCohortForm.control}
                    name="locationPreference"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location Preference</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select location preference" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="remote">Remote</SelectItem>
                            <SelectItem value="in-person">In-Person</SelectItem>
                            <SelectItem value="hybrid">Hybrid</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setShowCreateCohortDialog(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={createCohortMutation.isPending}>
                      {createCohortMutation.isPending ? 'Creating...' : 'Create Cohort'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
          
          {/* Invite Learner Dialog */}
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <UserPlus className="h-4 w-4 mr-2" />
                Invite Learner
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Invite New Learner</DialogTitle>
                <DialogDescription>
                  Invite a learner to join one of your engagements as a coachee
                </DialogDescription>
              </DialogHeader>
              <Form {...inviteCoacheeForm}>
                <form onSubmit={inviteCoacheeForm.handleSubmit(handleInviteCoachee)} className="space-y-4">
                  <FormField
                    control={inviteCoacheeForm.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Full Name</FormLabel>
                        <FormControl>
                          <Input placeholder="Enter learner's full name" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={inviteCoacheeForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email Address</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="Enter learner's email address" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={inviteCoacheeForm.control}
                    name="engagementId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Select Engagement</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Choose an engagement" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {engagements?.data?.map((engagement: any) => (
                              <SelectItem key={engagement.id} value={engagement.id.toString()}>
                                {engagement.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={inviteCoacheeForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="participant">Participant</SelectItem>
                            <SelectItem value="lead">Lead</SelectItem>
                            <SelectItem value="sponsor">Sponsor</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex justify-end space-x-2">
                    <Button type="button" variant="outline" onClick={() => setShowAddDialog(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={inviteCoacheeMutation.isPending}>
                      {inviteCoacheeMutation.isPending ? 'Sending Invitation...' : 'Invite Learner'}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Tabbed Interface */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="coachees" className="flex items-center gap-2">
            <UserPlus className="h-4 w-4" />
            Learners ({filteredCoachees.length})
          </TabsTrigger>
          <TabsTrigger value="cohorts" className="flex items-center gap-2">
            <UsersIcon className="h-4 w-4" />
            Cohorts ({cohorts?.data?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="coachees" className="space-y-4">
          {/* Search and filters */}
          <div className="flex gap-4 items-center">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder="Search learners..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            {selectedCoachees.length > 0 && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setSelectedCoachees([])}
              >
                Clear Selection ({selectedCoachees.length})
              </Button>
            )}
          </div>

          {/* Coachees table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserPlus className="h-5 w-5" />
                All Learners ({filteredCoachees.length})
              </CardTitle>
              <CardDescription>
                Manage all learners across your engagements. Select multiple learners to create cohorts.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredCoachees.length === 0 ? (
                <div className="text-center py-8">
                  <UserPlus className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No learners found</p>
                  <p className="text-sm text-gray-400 mt-2">
                    {searchTerm ? 'Try adjusting your search terms' : 'Invite your first learner to get started'}
                  </p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox
                          checked={selectedCoachees.length === filteredCoachees.length && filteredCoachees.length > 0}
                          onCheckedChange={handleSelectAllCoachees}
                        />
                      </TableHead>
                      <TableHead>Learner</TableHead>
                      <TableHead>Engagement</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredCoachees.map((coachee: any) => (
                      <TableRow key={coachee.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedCoachees.includes(coachee.id)}
                            onCheckedChange={(checked) => handleSelectCoachee(coachee.id, !!checked)}
                          />
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                              <User className="h-4 w-4 text-blue-600" />
                            </div>
                            <div>
                              <div className="font-medium">{coachee.user?.displayName || coachee.user?.username}</div>
                              <div className="text-sm text-gray-500">{coachee.user?.email}</div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{coachee.engagement?.title || 'Unknown'}</div>
                          <div className="text-sm text-gray-500">{coachee.engagement?.type || 'N/A'}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{coachee.role || 'participant'}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge className={getStatusColor(coachee.status)}>
                            {coachee.status}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {coachee.joinedAt ? new Date(coachee.joinedAt).toLocaleDateString() : 'N/A'}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => handleRemoveCoachee(coachee.id)}
                              disabled={removeCoacheeMutation.isPending}
                            >
                              <Trash2 className="h-4 w-4 text-red-500" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cohorts" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersIcon className="h-5 w-5" />
                Learner Cohorts ({cohorts?.data?.length || 0})
              </CardTitle>
              <CardDescription>
                Organize learners into cohorts for group training and development programs
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!cohorts?.data || cohorts.data.length === 0 ? (
                <div className="text-center py-8">
                  <UsersIcon className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-500">No cohorts created yet</p>
                  <p className="text-sm text-gray-400 mt-2">
                    Create your first cohort to group learners for training programs
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {cohorts.data.map((cohort: any) => (
                    <Card key={cohort.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-lg">{cohort.name}</CardTitle>
                        <CardDescription className="text-sm">
                          {cohort.description}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <MapPin className="h-4 w-4" />
                          <span className="capitalize">{cohort.locationPreference}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Users className="h-4 w-4" />
                          <span>{(cohort.employeeIds?.length || 0)} learners</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm text-gray-600">
                          <Calendar className="h-4 w-4" />
                          <span>Created {new Date(cohort.createdAt).toLocaleDateString()}</span>
                        </div>
                        <div className="flex gap-2 pt-2">
                          <Button variant="outline" size="sm" className="flex-1">
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm" className="flex-1">
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}