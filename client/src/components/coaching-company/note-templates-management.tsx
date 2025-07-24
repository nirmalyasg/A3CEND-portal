import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { 
  Plus,
  Edit,
  Trash2,
  Eye,
  ClipboardType,
  FileText
} from "lucide-react";

interface NoteTemplate {
  id: number;
  name: string;
  description: string;
  sections: {
    title: string;
    placeholder: string;
    required: boolean;
  }[];
  isActive: boolean;
  createdAt: string;
  source: string;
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

const NoteTemplatesManagement: React.FC = () => {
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
      toast({
        title: "Success",
        description: "Template created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to create template",
        variant: "destructive",
      });
    }
  });

  // Delete template mutation
  const deleteTemplateMutation = useMutation({
    mutationFn: (templateId: number) => 
      fetch(`/api/coaching-company/note-templates/${templateId}`, {
        method: 'DELETE'
      }).then(res => res.json()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coaching-company-templates'] });
      toast({
        title: "Success",
        description: "Template deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete template",
        variant: "destructive",
      });
    }
  });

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

  const templates = templatesResponse?.data || [];
  const engagements = engagementsResponse?.data || [];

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
      templateForm.setValue(
        "sections",
        currentSections.filter((_, i) => i !== index)
      );
    }
  };

  const onCreateTemplate = (data: any) => {
    createTemplateMutation.mutate(data);
  };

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

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardType className="h-5 w-5" />
            Note Templates
          </CardTitle>
          <CardDescription>
            Create and manage templates for session notes to ensure consistency across coaching sessions.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-medium">Available Templates</h3>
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
                                    <Input placeholder="e.g., Session Objectives" {...field} />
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
                                      placeholder="Guidance text for coaches..."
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
                                      className="rounded border border-input"
                                    />
                                  </FormControl>
                                  <FormLabel className="text-sm font-normal">
                                    Required field
                                  </FormLabel>
                                </FormItem>
                              )}
                            />
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setShowTemplateDialog(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createTemplateMutation.isPending}>
                          {createTemplateMutation.isPending ? 'Creating...' : 'Create Template'}
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>

            {templatesLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="text-muted-foreground">Loading templates...</div>
              </div>
            ) : templates.length === 0 ? (
              <div className="text-center py-8">
                <ClipboardType className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium text-muted-foreground">No templates found</h3>
                <p className="text-sm text-muted-foreground">
                  Create your first template to get started
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {templates.map((template: NoteTemplate) => (
                  <Card key={template.id} className="border hover:shadow-md transition-shadow">
                    <CardHeader className="pb-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-base">{template.name}</CardTitle>
                          <CardDescription className="text-xs mt-1">
                            {template.description}
                          </CardDescription>
                        </div>
                        <div className="flex gap-1">
                          <Badge variant={template.source === 'system' ? 'default' : 'secondary'} className="text-xs">
                            {template.source === 'system' ? 'System' : 'Custom'}
                          </Badge>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="pt-0">
                      <div className="space-y-3">
                        <div className="text-sm text-muted-foreground">
                          {template.sections?.length || 0} sections
                        </div>
                        
                        <div className="flex gap-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleViewTemplate(template)}
                            className="flex-1"
                          >
                            <Eye className="h-3 w-3 mr-1" />
                            View
                          </Button>
                          {template.source !== 'system' && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => handleEditTemplate(template)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                          )}
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => handleAssignTemplate(template)}
                          >
                            <ClipboardType className="h-3 w-3" />
                          </Button>
                          {template.source !== 'system' && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => deleteTemplateMutation.mutate(template.id)}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* View Template Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Template: {selectedTemplate?.name}</DialogTitle>
            <DialogDescription>{selectedTemplate?.description}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {selectedTemplate?.sections?.map((section: any, index: number) => (
              <div key={index} className="border rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-medium">{section.title}</h4>
                  {section.required && <Badge variant="secondary">Required</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">{section.placeholder}</p>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Template Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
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
                      <Input {...field} />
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
                      <Textarea {...field} />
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
                            <Input placeholder="e.g., Session Objectives" {...field} />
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
                              placeholder="Guidance text for coaches..."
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
                              className="rounded border border-input"
                            />
                          </FormControl>
                          <FormLabel className="text-sm font-normal">
                            Required field
                          </FormLabel>
                        </FormItem>
                      )}
                    />
                  </div>
                ))}
              </div>

              <div className="flex justify-end space-x-2">
                <Button type="button" variant="outline" onClick={() => setShowEditDialog(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateTemplateMutation.isPending}>
                  {updateTemplateMutation.isPending ? 'Updating...' : 'Update Template'}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Assign Template Dialog */}
      <Dialog open={showAssignDialog} onOpenChange={setShowAssignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Template to Engagement</DialogTitle>
            <DialogDescription>
              Select an engagement to assign this template to
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {engagements.map((engagement: any) => (
              <Button
                key={engagement.id}
                variant="outline"
                className="w-full justify-start"
                onClick={() => onAssignTemplate(engagement.id)}
              >
                {engagement.title || `Engagement #${engagement.id}`}
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default NoteTemplatesManagement;