import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { 
  FileText, 
  ClipboardList, 
  MessageSquare, 
  Star,
  Search,
  X,
  Check
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface NoteTemplate {
  id: number;
  title: string;
  description: string;
  category: string;
  templateType: 'structured' | 'freeform' | 'checklist';
  content: {
    sections?: {
      id: string;
      title: string;
      placeholder: string;
      required: boolean;
      type: 'text' | 'textarea' | 'checkbox' | 'select' | 'date';
      options?: string[];
    }[];
    freeformContent?: string;
    checklistItems?: {
      id: string;
      text: string;
      checked: boolean;
    }[];
    variables?: Record<string, any>;
  };
  isActive: boolean;
  isDefault: boolean;
  usageCount: number;
  tags: string[];
}

interface NoteTemplateSelectorProps {
  onSelectTemplate: (template: NoteTemplate, filledData: any) => void;
  onCancel: () => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export const NoteTemplateSelector: React.FC<NoteTemplateSelectorProps> = ({
  onSelectTemplate,
  onCancel,
  isOpen,
  setIsOpen
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTemplate, setSelectedTemplate] = useState<NoteTemplate | null>(null);
  const [filledData, setFilledData] = useState<any>({});
  const [activeTab, setActiveTab] = useState('templates');

  const { data: templatesData, isLoading } = useQuery({
    queryKey: ['/api/note-templates'],
    queryFn: async () => {
      const response = await fetch('/api/note-templates');
      if (!response.ok) throw new Error('Failed to fetch templates');
      return response.json();
    },
  });

  const templates = templatesData?.data || [];

  const filteredTemplates = templates.filter((template: NoteTemplate) => {
    const matchesSearch = template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         template.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || template.category === selectedCategory;
    return matchesSearch && matchesCategory && template.isActive;
  });

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'coaching_summary': return <MessageSquare className="h-4 w-4" />;
      case 'feedback_report': return <Star className="h-4 w-4" />;
      case 'action_plan': return <ClipboardList className="h-4 w-4" />;
      case 'progress_review': return <FileText className="h-4 w-4" />;
      default: return <FileText className="h-4 w-4" />;
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'coaching_summary': return 'Coaching Summary';
      case 'feedback_report': return 'Feedback Report';
      case 'action_plan': return 'Action Plan';
      case 'progress_review': return 'Progress Review';
      case 'custom': return 'Custom';
      default: return category;
    }
  };

  const handleTemplateSelect = (template: NoteTemplate) => {
    setSelectedTemplate(template);
    setFilledData({});
    setActiveTab('fill'); // Automatically switch to fill tab when template is selected
  };

  const handleFieldChange = (fieldId: string, value: any) => {
    setFilledData((prev: any) => ({
      ...prev,
      [fieldId]: value
    }));
  };

  const handleUseTemplate = async () => {
    if (!selectedTemplate) return;

    try {
      // Track template usage
      await fetch(`/api/note-templates/${selectedTemplate.id}/use`, {
        method: 'POST',
      });

      onSelectTemplate(selectedTemplate, filledData);
      setIsOpen(false);
      setSelectedTemplate(null);
      setFilledData({});
      setActiveTab('templates'); // Reset to templates tab
    } catch (error) {
      console.error('Error tracking template usage:', error);
      // Still use the template even if tracking fails
      onSelectTemplate(selectedTemplate, filledData);
      setIsOpen(false);
      setSelectedTemplate(null);
      setFilledData({});
      setActiveTab('templates'); // Reset to templates tab
    }
  };

  const renderTemplateForm = (template: NoteTemplate) => {
    if (template.templateType === 'structured' && template.content.sections) {
      return (
        <div className="space-y-4">
          {template.content.sections.map((section) => (
            <div key={section.id} className="space-y-2">
              <Label htmlFor={section.id} className="flex items-center gap-2">
                {section.title}
                {section.required && <span className="text-red-500">*</span>}
              </Label>
              {section.type === 'textarea' ? (
                <Textarea
                  id={section.id}
                  placeholder={section.placeholder}
                  value={filledData[section.id] || ''}
                  onChange={(e) => handleFieldChange(section.id, e.target.value)}
                  className="min-h-[100px]"
                />
              ) : section.type === 'text' ? (
                <Input
                  id={section.id}
                  placeholder={section.placeholder}
                  value={filledData[section.id] || ''}
                  onChange={(e) => handleFieldChange(section.id, e.target.value)}
                />
              ) : section.type === 'checkbox' ? (
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id={section.id}
                    checked={filledData[section.id] || false}
                    onCheckedChange={(checked) => handleFieldChange(section.id, checked)}
                  />
                  <Label htmlFor={section.id}>{section.placeholder}</Label>
                </div>
              ) : section.type === 'date' ? (
                <Input
                  id={section.id}
                  type="date"
                  value={filledData[section.id] || ''}
                  onChange={(e) => handleFieldChange(section.id, e.target.value)}
                />
              ) : null}
            </div>
          ))}
        </div>
      );
    }

    if (template.templateType === 'checklist' && template.content.checklistItems) {
      return (
        <div className="space-y-3">
          {template.content.checklistItems.map((item) => (
            <div key={item.id} className="flex items-center space-x-2">
              <Checkbox
                id={item.id}
                checked={filledData[item.id] || item.checked}
                onCheckedChange={(checked) => handleFieldChange(item.id, checked)}
              />
              <Label htmlFor={item.id} className="flex-1">{item.text}</Label>
            </div>
          ))}
        </div>
      );
    }

    if (template.templateType === 'freeform') {
      return (
        <div className="space-y-2">
          <Label htmlFor="freeform-content">Content</Label>
          <Textarea
            id="freeform-content"
            placeholder={template.content.freeformContent || "Enter your content here..."}
            value={filledData.freeformContent || ''}
            onChange={(e) => handleFieldChange('freeformContent', e.target.value)}
            className="min-h-[200px]"
          />
        </div>
      );
    }

    return null;
  };

  // Reset state when dialog closes
  const handleDialogClose = (open: boolean) => {
    if (!open) {
      setSelectedTemplate(null);
      setFilledData({});
      setActiveTab('templates');
      setSearchTerm('');
      setSelectedCategory('all');
    }
    setIsOpen(open);
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleDialogClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Note Templates
          </DialogTitle>
        </DialogHeader>
        
        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="templates">Browse Templates</TabsTrigger>
              <TabsTrigger value="fill" disabled={!selectedTemplate}>
                Fill Template
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="templates" className="space-y-4 mt-4">
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <div className="relative">
                      <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search templates..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant={selectedCategory === 'all' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('all')}
                    >
                      All
                    </Button>
                    <Button
                      variant={selectedCategory === 'coaching_summary' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('coaching_summary')}
                    >
                      Summary
                    </Button>
                    <Button
                      variant={selectedCategory === 'feedback_report' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('feedback_report')}
                    >
                      Feedback
                    </Button>
                    <Button
                      variant={selectedCategory === 'action_plan' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('action_plan')}
                    >
                      Action Plan
                    </Button>
                    <Button
                      variant={selectedCategory === 'progress_review' ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setSelectedCategory('progress_review')}
                    >
                      Progress
                    </Button>
                  </div>
                </div>
                
                <ScrollArea className="h-[400px]">
                  <div className="grid gap-4">
                    {isLoading ? (
                      <div className="text-center py-8">Loading templates...</div>
                    ) : filteredTemplates.length === 0 ? (
                      <div className="text-center py-8 text-gray-500">
                        No templates found matching your criteria.
                      </div>
                    ) : (
                      filteredTemplates.map((template: NoteTemplate) => (
                        <Card 
                          key={template.id} 
                          className={`cursor-pointer transition-all ${
                            selectedTemplate?.id === template.id ? 'ring-2 ring-blue-500' : ''
                          }`}
                          onClick={() => handleTemplateSelect(template)}
                        >
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex items-center gap-2">
                                {getCategoryIcon(template.category)}
                                <CardTitle className="text-lg">{template.title}</CardTitle>
                                {template.isDefault && (
                                  <Badge variant="secondary">Default</Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-2 text-sm text-gray-500">
                                <span>Used {template.usageCount} times</span>
                              </div>
                            </div>
                            <CardDescription>{template.description}</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="flex items-center justify-between">
                              <div className="flex gap-2">
                                <Badge variant="outline">
                                  {getCategoryLabel(template.category)}
                                </Badge>
                                <Badge variant="outline" className="capitalize">
                                  {template.templateType}
                                </Badge>
                              </div>
                              <div className="flex gap-1">
                                {template.tags.map((tag, index) => (
                                  <Badge key={index} variant="secondary" className="text-xs">
                                    {tag}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </div>
            </TabsContent>
            
            <TabsContent value="fill" className="space-y-4 mt-4">
              {selectedTemplate && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2">
                    {getCategoryIcon(selectedTemplate.category)}
                    <h3 className="text-lg font-semibold">{selectedTemplate.title}</h3>
                  </div>
                  
                  <ScrollArea className="h-[400px]">
                    {renderTemplateForm(selectedTemplate)}
                  </ScrollArea>
                  
                  <div className="flex justify-end gap-2">
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setSelectedTemplate(null);
                        setFilledData({});
                        setActiveTab('templates');
                      }}
                    >
                      Back
                    </Button>
                    <Button onClick={handleUseTemplate}>
                      Use Template
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
};