import React, { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { format, parseISO } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { 
  FileText,
  Plus,
  Search,
  Filter,
  Settings,
  Edit,
  Trash2,
  Users,
  Calendar,
  ClipboardType,
  Eye
} from "lucide-react";

interface CoachingCompanyNotesManagementProps {
  engagementId?: string | null;
  coacheeId?: string | null;
}

interface SessionNote {
  id: number;
  sessionId: number;
  userId: number;
  noteType: string;
  content: string;
  templateId?: number;
  createdAt: string;
  updatedAt?: string;
  userName?: string;
  sessionDate?: string;
  coachName?: string;
  learnerName?: string;
  engagementId?: number;
}

interface NoteTemplate {
  id: number;
  companyId: number;
  name: string;
  description: string;
  sections: {
    title: string;
    placeholder: string;
    required: boolean;
  }[];
  isActive: boolean;
  createdAt: string;
}

const templateSchema = z.object({
  name: z.string().min(1, "Template name is required"),
  description: z.string().min(1, "Description is required"),
  sections: z.array(z.object({
    title: z.string().min(1, "Section title is required"),
    placeholder: z.string().min(1, "Placeholder text is required"),
    required: z.boolean().default(false)
  })).min(1, "At least one section is required")
});

const CoachingCompanyNotesManagement: React.FC<CoachingCompanyNotesManagementProps> = ({
  engagementId,
  coacheeId
}) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [noteTypeFilter, setNoteTypeFilter] = useState("all");
  const [showTemplateDialog, setShowTemplateDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showViewDialog, setShowViewDialog] = useState(false);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const templateForm = useForm({
    resolver: zodResolver(templateSchema),
    defaultValues: {
      name: "",
      description: "",
      sections: [{ title: "", placeholder: "", required: false }]
    }
  });

  // Query for session notes
  const { data: notesResponse, isLoading: notesLoading } = useQuery({
    queryKey: ['coaching-company-notes', engagementId, coacheeId],
    queryFn: () => {
      let url = '/api/coaching-company/session-notes';
      const params = new URLSearchParams();
      if (engagementId) params.append('engagement', engagementId);
      if (coacheeId) params.append('coachee', coacheeId);
      if (params.toString()) url += '?' + params.toString();
      return fetch(url).then(res => res.json());
    }
  });

  // Query for note templates
  const { data: templatesResponse, isLoading: templatesLoading } = useQuery({
    queryKey: ['coaching-company-templates'],
    queryFn: () => fetch('/api/coaching-company/note-templates').then(res => res.json())
  });

  // Query for engagements (for assignment)
  const { data: engagementsResponse } = useQuery({
    queryKey: ['coaching-company-engagements'],
    queryFn: () => fetch('/api/engagement/engagements').then(res => res.json())
  });

  // Create template mutation
  const createTemplateMutation = useMutation({
    mutationFn: (templateData: any) => 
      fetch('/api/coaching-company/note-templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templateData)
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coaching-company-templates'] });
      setShowTemplateDialog(false);
      templateForm.reset();
      toast({ title: "Template created successfully" });
    }
  });

  const notes: SessionNote[] = notesResponse?.data || [];
  const templates: NoteTemplate[] = templatesResponse?.data || [];

  const filteredNotes = notes.filter(note => {
    const matchesSearch = !searchTerm || 
      note.content?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.userName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.coachName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      note.learnerName?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesType = noteTypeFilter === "all" || note.noteType === noteTypeFilter;
    
    return matchesSearch && matchesType;
  });

  const addTemplateSection = () => {
    const currentSections = templateForm.getValues("sections");
    templateForm.setValue("sections", [
      ...currentSections,
      { title: "", placeholder: "", required: false }
    ]);
  };

  const removeTemplateSection = (index: number) => {
    const currentSections = templateForm.getValues("sections");
    if (currentSections.length > 1) {
      templateForm.setValue("sections", currentSections.filter((_, i) => i !== index));
    }
  };

  const onCreateTemplate = (data: any) => {
    createTemplateMutation.mutate(data);
  };

  // Update template mutation
  const updateTemplateMutation = useMutation({
    mutationFn: ({ id, ...templateData }: any) => 
      fetch(`/api/coaching-company/note-templates/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(templateData)
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coaching-company-templates'] });
      setShowEditDialog(false);
      setSelectedTemplate(null);
      toast({
        title: "Success",
        description: "Template updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update template",
        variant: "destructive",
      });
    }
  });

  // Assign template mutation
  const assignTemplateMutation = useMutation({
    mutationFn: ({ templateId, engagementId }: any) => 
      fetch(`/api/coaching-company/templates/${templateId}/assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ engagementId })
      }).then(res => res.json()),
    onSuccess: () => {
      setShowAssignDialog(false);
      setSelectedTemplate(null);
      toast({
        title: "Success",
        description: "Template assigned to engagement successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to assign template to engagement",
        variant: "destructive",
      });
    }
  });

  // Handle template actions
  const handleEditTemplate = (template: any) => {
    setSelectedTemplate(template);
    templateForm.reset({
      name: template.name,
      description: template.description,
      sections: template.sections
    });
    setShowEditDialog(true);
  };

  const handleViewTemplate = (template: any) => {
    setSelectedTemplate(template);
    setShowViewDialog(true);
  };

  const handleAssignTemplate = (template: any) => {
    setSelectedTemplate(template);
    setShowAssignDialog(true);
  };

  const onUpdateTemplate = (data: any) => {
    if (selectedTemplate) {
      updateTemplateMutation.mutate({ id: selectedTemplate.id, ...data });
    }
  };

  const onAssignTemplate = (engagementId: number) => {
    if (selectedTemplate) {
      assignTemplateMutation.mutate({ templateId: selectedTemplate.id, engagementId });
    }
  };

  const title = engagementId ? `Session Notes for Engagement ${engagementId}` : 
               coacheeId ? `Session Notes for Coachee ${coacheeId}` : 
               'Session Notes Management';

  const description = engagementId ? `View session notes for engagement #${engagementId}` :
                     coacheeId ? `View session notes for coachee #${coacheeId}` :
                     'View and manage session notes from all coaching sessions';

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            {title}
          </CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="notes" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="notes">Session Notes</TabsTrigger>
              <TabsTrigger value="templates">Note Templates</TabsTrigger>
            </TabsList>

            <TabsContent value="notes" className="space-y-4">
              {/* Filters */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search notes, participants, or content..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
                <select
                  value={noteTypeFilter}
                  onChange={(e) => setNoteTypeFilter(e.target.value)}
                  className="rounded-md border border-input bg-background px-3 py-2"
                >
                  <option value="all">All Types</option>
                  <option value="session_notes">Session Notes</option>
                  <option value="action_items">Action Items</option>
                  <option value="progress_notes">Progress Notes</option>
                  <option value="feedback">Feedback</option>
                </select>
              </div>

              {/* Notes List */}
              {notesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-muted-foreground">Loading notes...</div>
                </div>
              ) : filteredNotes.length === 0 ? (
                <div className="text-center py-8">
                  <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground">No notes found</h3>
                  <p className="text-sm text-muted-foreground">
                    {searchTerm || noteTypeFilter !== "all" 
                      ? "Try adjusting your filters"
                      : "No session notes have been created yet"}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredNotes.map((note) => (
                    <Card key={note.id} className="border-l-4 border-l-primary">
                      <CardContent className="p-4">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <Badge variant="outline">{note.noteType}</Badge>
                                {note.templateId && (
                                  <Badge variant="secondary">
                                    <Template className="h-3 w-3 mr-1" />
                                    Template
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Users className="h-4 w-4" />
                                  {note.coachName && note.learnerName ? 
                                    `${note.coachName} → ${note.learnerName}` : 
                                    note.userName}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-4 w-4" />
                                  {note.sessionDate ? 
                                    format(parseISO(note.sessionDate), 'MMM dd, yyyy') :
                                    format(parseISO(note.createdAt), 'MMM dd, yyyy')}
                                </div>
                              </div>
                            </div>
                          </div>
                          
                          <div className="prose prose-sm max-w-none">
                            <p className="text-sm whitespace-pre-wrap">{note.content}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="templates" className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-medium">Note Templates</h3>
                <Dialog open={showTemplateDialog} onOpenChange={setShowTemplateDialog}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Template
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Create Note Template</DialogTitle>
                      <DialogDescription>
                        Create a structured template for coaches to use when taking session notes
                      </DialogDescription>
                    </DialogHeader>
                    <Form {...templateForm}>
                      <form onSubmit={templateForm.handleSubmit(onCreateTemplate)} className="space-y-4">
                        <FormField
                          control={templateForm.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Template Name</FormLabel>
                              <FormControl>
                                <Input placeholder="e.g., Executive Coaching Session Notes" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        
                        <FormField
                          control={templateForm.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description</FormLabel>
                              <FormControl>
                                <Textarea 
                                  placeholder="Describe when and how this template should be used"
                                  {...field} 
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="space-y-3">
                          <div className="flex justify-between items-center">
                            <label className="text-sm font-medium">Template Sections</label>
                            <Button type="button" variant="outline" size="sm" onClick={addTemplateSection}>
                              <Plus className="h-4 w-4 mr-1" />
                              Add Section
                            </Button>
                          </div>
                          
                          {templateForm.watch("sections").map((section, index) => (
                            <div key={index} className="border rounded-lg p-4 space-y-3">
                              <div className="flex justify-between items-center">
                                <h4 className="font-medium">Section {index + 1}</h4>
                                {templateForm.watch("sections").length > 1 && (
                                  <Button 
                                    type="button" 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => removeTemplateSection(index)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                              
                              <FormField
                                control={templateForm.control}
                                name={`sections.${index}.title`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Section Title</FormLabel>
                                    <FormControl>
                                      <Input placeholder="e.g., Goals Discussed" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              
                              <FormField
                                control={templateForm.control}
                                name={`sections.${index}.placeholder`}
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>Placeholder Text</FormLabel>
                                    <FormControl>
                                      <Textarea 
                                        placeholder="Guide text for coaches filling out this section"
                                        {...field} 
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                              
                              <FormField
                                control={templateForm.control}
                                name={`sections.${index}.required`}
                                render={({ field }) => (
                                  <FormItem className="flex flex-row items-center space-x-3 space-y-0">
                                    <FormControl>
                                      <input
                                        type="checkbox"
                                        checked={field.value}
                                        onChange={field.onChange}
                                        className="rounded"
                                      />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                      <FormLabel>Required Section</FormLabel>
                                    </div>
                                  </FormItem>
                                )}
                              />
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-end gap-2">
                          <Button type="button" variant="outline" onClick={() => setShowTemplateDialog(false)}>
                            Cancel
                          </Button>
                          <Button type="submit" disabled={createTemplateMutation.isPending}>
                            {createTemplateMutation.isPending ? "Creating..." : "Create Template"}
                          </Button>
                        </div>
                      </form>
                    </Form>
                  </DialogContent>
                </Dialog>
              </div>

              {/* Templates List */}
              {templatesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="text-muted-foreground">Loading templates...</div>
                </div>
              ) : templates.length === 0 ? (
                <div className="text-center py-8">
                  <ClipboardType className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-muted-foreground">No templates found</h3>
                  <p className="text-sm text-muted-foreground">
                    Create your first note template to help coaches structure their session notes
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {templates.map((template) => (
                    <Card key={template.id}>
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          {template.name}
                          <div className="flex gap-2">
                            {template.source && (
                              <Badge variant={template.source === 'system' ? "outline" : "default"} className="text-xs">
                                {template.source === 'system' ? 'System' : 'Custom'}
                              </Badge>
                            )}
                            <Badge variant={template.isActive ? "default" : "secondary"}>
                              {template.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                        </CardTitle>
                        <CardDescription>{template.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <h4 className="font-medium text-sm">Sections ({template.sections.length}):</h4>
                          <ul className="text-sm text-muted-foreground space-y-1">
                            {template.sections.map((section, index) => (
                              <li key={index} className="flex items-center gap-2">
                                <span>• {section.title}</span>
                                {section.required && (
                                  <Badge variant="outline" className="text-xs">Required</Badge>
                                )}
                              </li>
                            ))}
                          </ul>
                        </div>
                        <div className="flex gap-2 mt-4">
                          <Button variant="outline" size="sm" onClick={() => handleViewTemplate(template)}>
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleEditTemplate(template)}>
                            <Edit className="h-4 w-4 mr-1" />
                            Edit
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleAssignTemplate(template)}>
                            <Users className="h-4 w-4 mr-1" />
                            Assign to Engagement
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      {/* Edit Template Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
            <DialogDescription>Update template details and sections</DialogDescription>
          </DialogHeader>
          <Form {...templateForm}>
            <form onSubmit={templateForm.handleSubmit(onUpdateTemplate)} className="space-y-4">
              <FormField
                control={templateForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Template Name</FormLabel>
                    <FormControl>
                      <Input {...field} placeholder="Enter template name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={templateForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} placeholder="Enter template description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Template Sections</h4>
                  <Button type="button" variant="outline" size="sm" onClick={addTemplateSection}>
                    <Plus className="h-4 w-4 mr-1" />
                    Add Section
                  </Button>
                </div>
                
                {templateForm.watch("sections").map((section, index) => (
                  <div key={index} className="border rounded-lg p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h5 className="font-medium text-sm">Section {index + 1}</h5>
                      {templateForm.watch("sections").length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeTemplateSection(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    
                    <FormField
                      control={templateForm.control}
                      name={`sections.${index}.title`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Section Title</FormLabel>
                          <FormControl>
                            <Input {...field} placeholder="Enter section title" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={templateForm.control}
                      name={`sections.${index}.placeholder`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Placeholder Text</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Enter placeholder text" />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>
              
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setShowEditDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateTemplateMutation.isPending}>
                  {updateTemplateMutation.isPending ? "Updating..." : "Update Template"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* View Template Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Template Preview</DialogTitle>
            <DialogDescription>View template structure and sections</DialogDescription>
          </DialogHeader>
          {selectedTemplate && (
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold text-lg">{selectedTemplate.name}</h3>
                <p className="text-muted-foreground">{selectedTemplate.description}</p>
                <div className="flex gap-2 mt-2">
                  <Badge variant={selectedTemplate.source === 'system' ? "outline" : "default"}>
                    {selectedTemplate.source === 'system' ? 'System Template' : 'Custom Template'}
                  </Badge>
                  <Badge variant={selectedTemplate.isActive ? "default" : "secondary"}>
                    {selectedTemplate.isActive ? "Active" : "Inactive"}
                  </Badge>
                </div>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium">Template Sections ({selectedTemplate.sections?.length || 0})</h4>
                {selectedTemplate.sections?.map((section, index) => (
                  <div key={index} className="border rounded-lg p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h5 className="font-medium">{section.title}</h5>
                      {section.required && (
                        <Badge variant="outline" className="text-xs">Required</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{section.placeholder}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Assign Template Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Template to Engagement</DialogTitle>
            <DialogDescription>Select an engagement to assign this template to</DialogDescription>
          </DialogHeader>
          {selectedTemplate && (
            <div className="space-y-4">
              <div className="p-4 border rounded-lg">
                <h4 className="font-medium">{selectedTemplate.name}</h4>
                <p className="text-sm text-muted-foreground">{selectedTemplate.description}</p>
              </div>
              
              <div className="space-y-3">
                <h4 className="font-medium">Select Engagement</h4>
                {engagementsResponse?.data?.map((engagement: any) => (
                  <div key={engagement.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <h5 className="font-medium">{engagement.title}</h5>
                      <p className="text-sm text-muted-foreground">{engagement.description}</p>
                    </div>
                    <Button 
                      onClick={() => onAssignTemplate(engagement.id)}
                      disabled={assignTemplateMutation.isPending}
                    >
                      {assignTemplateMutation.isPending ? "Assigning..." : "Assign"}
                    </Button>
                  </div>
                ))}
                
                {(!engagementsResponse?.data || engagementsResponse.data.length === 0) && (
                  <p className="text-center text-muted-foreground py-4">No engagements available</p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CoachingCompanyNotesManagement;