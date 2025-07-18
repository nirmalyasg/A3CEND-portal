import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  Building
} from "lucide-react";

// Schema for adding coachees
const addCoacheeSchema = z.object({
  userId: z.string().min(1, "Please select a user"),
  role: z.string().min(1, "Please specify a role"),
  engagementId: z.string().min(1, "Please select an engagement"),
});

type AddCoacheeFormData = z.infer<typeof addCoacheeSchema>;

export default function CoacheesManagement() {
  console.log('CoacheesManagement component is rendering');
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [selectedEngagement, setSelectedEngagement] = useState<number | null>(null);

  const addCoacheeForm = useForm<AddCoacheeFormData>({
    resolver: zodResolver(addCoacheeSchema),
    defaultValues: {
      userId: "",
      role: "",
      engagementId: "",
    },
  });

  // Fetch all users that can be coachees
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['/api/coaching-company/users'],
  });

  // Fetch engagements for this coaching company
  const { data: engagements, isLoading: engagementsLoading } = useQuery({
    queryKey: ['/api/coaching-company/engagements'],
  });

  // Fetch all coachees across all engagements
  const { data: coachees, isLoading: coacheesLoading } = useQuery({
    queryKey: ['/api/coaching-company/coachees'],
  });

  // Add coachee mutation
  const addCoacheeMutation = useMutation({
    mutationFn: async (data: AddCoacheeFormData) => {
      return apiRequest(`/api/coaching-company/engagements/${data.engagementId}/coachees`, {
        method: 'POST',
        body: {
          userId: parseInt(data.userId),
          role: data.role,
          status: 'active',
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/coaching-company/coachees'] });
      setShowAddDialog(false);
      addCoacheeForm.reset();
      toast({ title: 'Coachee added successfully' });
    },
    onError: (error: any) => {
      toast({ 
        title: 'Error adding coachee', 
        description: error.message || 'Failed to add coachee',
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

  const handleAddCoachee = (data: AddCoacheeFormData) => {
    addCoacheeMutation.mutate(data);
  };

  const handleRemoveCoachee = (coacheeId: number) => {
    if (confirm('Are you sure you want to remove this coachee?')) {
      removeCoacheeMutation.mutate(coacheeId);
    }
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

  if (coacheesLoading || usersLoading || engagementsLoading) {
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
          <h2 className="text-2xl font-bold">Coachees Management</h2>
          <p className="text-gray-600">Manage and assign coachees to your engagements</p>
        </div>
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <Button>
              <UserPlus className="h-4 w-4 mr-2" />
              Add Coachee
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Coachee</DialogTitle>
              <DialogDescription>
                Add a user as a coachee to one of your engagements
              </DialogDescription>
            </DialogHeader>
            <Form {...addCoacheeForm}>
              <form onSubmit={addCoacheeForm.handleSubmit(handleAddCoachee)} className="space-y-4">
                <FormField
                  control={addCoacheeForm.control}
                  name="userId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Select User</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a user" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {users?.data?.map((user: any) => (
                            <SelectItem key={user.id} value={user.id.toString()}>
                              {user.displayName || user.username} ({user.email})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={addCoacheeForm.control}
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
                  control={addCoacheeForm.control}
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
                  <Button type="submit" disabled={addCoacheeMutation.isPending}>
                    {addCoacheeMutation.isPending ? 'Adding...' : 'Add Coachee'}
                  </Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search and filters */}
      <div className="flex gap-4 items-center">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <Input
            placeholder="Search coachees..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Coachees table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            All Coachees ({filteredCoachees.length})
          </CardTitle>
          <CardDescription>
            Manage all coachees across your engagements
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredCoachees.length === 0 ? (
            <div className="text-center py-8">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No coachees found</p>
              <p className="text-sm text-gray-400 mt-2">
                {searchTerm ? 'Try adjusting your search terms' : 'Add your first coachee to get started'}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Coachee</TableHead>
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
    </div>
  );
}