import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Course, type Skill, type CourseContent } from "@shared/schema";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Settings, Upload, Loader2, Send } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import React from 'react';
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, BookOpen, Clock, BarChart, Edit, File, LinkIcon, Video, Music, Lightbulb } from "lucide-react";


const BEDROCK_MODELS = [
  "anthropic.claude-v2",
  "anthropic.claude-v1",
  "anthropic.claude-instant-v1",
  "amazon.titan-text-express-v1",
  "ai21.j2-ultra-v1"
] as const;

const BUCKET_NAME = import.meta.env.VITE_S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';

// Knowledge Base Settings Schema
const knowledgeBaseSchema = z.object({
  enabled: z.boolean(),
  name: z.string().min(1).max(50),
  description: z.string().max(200).optional(),
  modelId: z.enum(BEDROCK_MODELS),
  maxTokens: z.number().min(1).max(4096),
  temperature: z.number().min(0).max(1),
  contextInstructions: z.array(z.string()).min(1),
  dataSource: z.object({
    type: z.literal("s3"),
    config: z.object({
      bucketName: z.string(),
      prefix: z.string(),
      fileTypes: z.array(z.string())
    })
  }),
  vectorConfiguration: z.object({
    embeddingModel: z.string().default("amazon.titan-embed-text-v1"),
    embeddingDimensions: z.number().default(1536)
  })
});

type KnowledgeBaseConfig = z.infer<typeof knowledgeBaseSchema>;

const KnowledgeBaseSettings = ({ course }: { course: Course }) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const getCourseFolderName = (courseId: number, title: string) => {
    const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `course_${courseId}_${sanitizedTitle}`;
  };

  const form = useForm<KnowledgeBaseConfig>({
    resolver: zodResolver(knowledgeBaseSchema),
    defaultValues: {
      enabled: course.knowledge_base?.enabled || false,
      name: course.knowledge_base?.name || `Course ${course.id} - ${course.title}`,
      description: course.knowledge_base?.description || `Knowledge base for course: ${course.title}`,
      modelId: course.knowledge_base?.modelId || "anthropic.claude-v2",
      maxTokens: course.knowledge_base?.maxTokens || 1000,
      temperature: course.knowledge_base?.temperature || 0.7,
      contextInstructions: course.knowledge_base?.contextInstructions || [
        "You are a helpful course assistant that has access to all course materials.",
        "When answering questions, reference specific documents or sections from the course materials.",
        "If you're not sure about something, admit it and suggest consulting the course instructor."
      ],
      dataSource: {
        type: "s3",
        config: {
          bucketName: BUCKET_NAME,
          prefix: `courses/${getCourseFolderName(course.id, course.title)}`,
          fileTypes: [".pdf", ".txt", ".doc", ".docx", ".md"]
        }
      },
      vectorConfiguration: {
        embeddingModel: "amazon.titan-embed-text-v1",
        embeddingDimensions: 1536
      }
    }
  });

  const createMutation = useMutation({
    mutationFn: async (data: KnowledgeBaseConfig) => {
      setIsCreating(true);
      try {
        const response = await fetch(`/api/courses/${course.id}/knowledge-base/create`, {
          method: "POST",
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(data)
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to create knowledge base");
        }

        return response.json();
      } finally {
        setIsCreating(false);
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}`] });
      setIsDialogOpen(false);
      toast({ 
        title: "Knowledge base created successfully",
        description: `Knowledge Base ID: ${data.knowledgeBaseId}`
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to create knowledge base",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async () => {
      setIsDeleting(true);
      try {
        const response = await fetch(`/api/courses/${course.id}/knowledge-base`, {
          method: "DELETE",
          headers: {
            'Content-Type': 'application/json'
          }
        });

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to delete knowledge base");
        }

        return response.json();
      } finally {
        setIsDeleting(false);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}`] });
      toast({ title: "Knowledge base deleted successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to delete knowledge base",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: KnowledgeBaseConfig) => {
      const response = await fetch(`/api/courses/${course.id}`, {
        method: "PATCH",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ knowledge_base: data })
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update knowledge base settings");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}`] });
      setIsDialogOpen(false);
      toast({ title: "Knowledge base settings updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update knowledge base settings",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = async (data: KnowledgeBaseConfig) => {
    if (data.enabled && !course.knowledge_base?.knowledgeBaseId) {
      // Create new knowledge base
      await createMutation.mutateAsync(data);
    } else if (!data.enabled && course.knowledge_base?.knowledgeBaseId) {
      // Delete existing knowledge base
      await deleteMutation.mutateAsync();
    } else {
      // Just update settings
      await updateMutation.mutateAsync(data);
    }
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Brain className="h-5 w-5" />
            <CardTitle>Course Knowledge Base</CardTitle>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings className="mr-2 h-4 w-4" />
                Configure
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-3xl">
              <DialogHeader>
                <DialogTitle>AWS Bedrock Knowledge Base Settings</DialogTitle>
                <DialogDescription>
                  Configure the AWS Bedrock AI knowledge base for course materials using vector embeddings
                </DialogDescription>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                  <Tabs defaultValue="general" className="w-full">
                    <TabsList>
                      <TabsTrigger value="general">General</TabsTrigger>
                      <TabsTrigger value="vector">Vector Store</TabsTrigger>
                      <TabsTrigger value="data">Data Source</TabsTrigger>
                      <TabsTrigger value="instructions">Instructions</TabsTrigger>
                    </TabsList>

                    <TabsContent value="general">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="enabled"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center space-x-2">
                              <FormControl>
                                <Checkbox
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormLabel>Enable Course Knowledge Base</FormLabel>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="name"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Knowledge Base Name</FormLabel>
                              <FormControl>
                                <Input {...field} maxLength={50} />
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
                                <Textarea {...field} maxLength={200} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="vector">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="vectorConfiguration.embeddingModel"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Embedding Model</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select embedding model" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="amazon.titan-embed-text-v1">
                                    Amazon Titan Embeddings
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="vectorConfiguration.embeddingDimensions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Embedding Dimensions</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  {...field}
                                  onChange={(e) => field.onChange(parseInt(e.target.value))}
                                  disabled
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="data">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="dataSource.config.bucketName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>S3 Bucket Name</FormLabel>
                              <FormControl>
                                <Input {...field} disabled />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name="dataSource.config.prefix"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Course Materials Prefix</FormLabel>
                              <FormControl>
                                <Input {...field} disabled />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <div className="pt-4">
                          <h4 className="text-sm font-medium mb-2">Supported File Types</h4>
                          <div className="flex flex-wrap gap-2">
                            {form.watch("dataSource.config.fileTypes").map((type) => (
                              <Badge key={type} variant="secondary">
                                {type}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      </div>
                    </TabsContent>

                    <TabsContent value="instructions">
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="contextInstructions"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Context Instructions</FormLabel>
                              <FormControl>
                                <Textarea
                                  {...field}
                                  placeholder="Enter instructions for the AI assistant, one per line"
                                  onChange={(e) => field.onChange(e.target.value.split('\n'))}
                                  value={field.value?.join('\n') || ''}
                                  className="min-h-[200px]"
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </TabsContent>
                  </Tabs>

                  <div className="flex justify-end space-x-2">
                    {course.knowledge_base?.knowledgeBaseId && (
                      <Button 
                        type="button" 
                        variant="destructive"
                        disabled={isDeleting}
                        onClick={() => deleteMutation.mutate()}
                      >
                        {isDeleting ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Deleting...
                          </>
                        ) : (
                          'Delete Knowledge Base'
                        )}
                      </Button>
                    )}
                    <Button 
                      type="submit" 
                      disabled={isCreating || isDeleting}
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Knowledge Base...
                        </>
                      ) : (
                        'Save Settings'
                      )}
                    </Button>
                  </div>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Status</p>
              <p className="text-sm text-muted-foreground">
                {course.knowledge_base?.enabled ? 'Enabled' : 'Disabled'}
              </p>
            </div>
            {course.knowledge_base?.enabled && (
              <div className="text-right">
                <p className="text-sm font-medium">Model</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.modelId}
                </p>
              </div>
            )}
          </div>
          {course.knowledge_base?.enabled && (
            <>
              <div>
                <p className="text-sm font-medium">Knowledge Base ID</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.knowledgeBaseId || 'Not created yet'}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium">Course Materials Location</p>
                <p className="text-sm text-muted-foreground">
                  s3://{BUCKET_NAME}/courses/{getCourseFolderName(course.id, course.title)}/
                </p>
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

const ContentItem = ({ content }: { content: CourseContent }) => {
  const getIcon = () => {
    switch (content.contentType) {
      case 'video':
        return <Video className="h-4 w-4" />;
      case 'document':
        return <File className="h-4 w-4" />;
      case 'audio':
        return <Music className="h-4 w-4" />;
      case 'link':
        return <LinkIcon className="h-4 w-4" />;
      default:
        return <File className="h-4 w-4" />;
    }
  };

  return (
    <div className="flex items-start space-x-4 p-4 rounded-lg border">
      <div className="flex-shrink-0">
        {getIcon()}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-gray-900">{content.title}</h4>
        {content.description && (
          <p className="mt-1 text-sm text-gray-500">{content.description}</p>
        )}
        {content.url ? (
          <a
            href={content.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
          >
            Access Content
            <LinkIcon className="ml-1 h-3 w-3" />
          </a>
        ) : content.fileKey && (
          <a
            href={`/api/content/${content.fileKey}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center text-sm text-blue-600 hover:text-blue-800"
          >
            Download Content
            <File className="ml-1 h-3 w-3" />
          </a>
        )}
      </div>
      {content.isRequired && (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
          Required
        </span>
      )}
    </div>
  );
};

const CourseChat = ({ course }: { course: Course }) => {
  const [message, setMessage] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch(`/api/courses/${course.id}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          message,
          modelId: course.knowledge_base?.modelId || 'anthropic.claude-v2',
          maxTokens: course.knowledge_base?.maxTokens || 1000,
          temperature: course.knowledge_base?.temperature || 0.7,
          s3Path: `courses/${course.id}_${course.title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
        }),
        credentials: 'include'
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to send message");
      }

      return response.json();
    },
    onSuccess: (data) => {
      setMessage("");
      setError(null);
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${course.id}/chat`] });
    },
    onError: (error: Error) => {
      setError(error.message);
      toast({
        title: "Failed to send message",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    chatMutation.mutate(message);
  };

  if (!course.knowledge_base?.enabled) {
    return null;
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <CardTitle>Course Knowledge Base</CardTitle>
        <CardDescription>
          Chat with course materials using {course.knowledge_base.modelId}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {course.chatHistory?.messages?.map((msg, index) => (
            <div
              key={index}
              className={`mb-4 ${
                msg.role === "user" ? "text-right" : "text-left"
              }`}
            >
              <div
                className={`inline-block max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                <span className="text-xs mt-1 opacity-70">
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          ))}
          {chatMutation.isPending && (
            <div className="flex items-center justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
        </ScrollArea>
        <form onSubmit={handleSendMessage} className="mt-4">
          <div className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about any content in the course materials..."
              disabled={chatMutation.isPending}
            />
            <Button
              type="submit"
              disabled={chatMutation.isPending || !message.trim()}
            >
              {chatMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </div>
          {error && (
            <p className="text-sm text-destructive mt-2">{error}</p>
          )}
        </form>
      </CardContent>
    </Card>
  );
};

const UploadContentDialog = ({ courseId, onUploadSuccess }: { courseId: number; onUploadSuccess: () => void }) => {
  const { toast } = useToast();
  const [isUploading, setIsUploading] = useState(false);

  const allowedFileTypes = [
    '.pdf',
    '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx',
    '.odt', '.odp', '.ods',
    '.mp4', '.webm',
    '.mp3', '.wav', '.ogg',
    '.txt', '.csv', '.json', '.xml'
  ];

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      category: "",
      file: null as File | null,
      isRequired: false
    }
  });

  const uploadMutation = useMutation({
    mutationFn: async (data: FormData) => {
      setIsUploading(true);
      try {
        const response = await fetch(`/api/courses/${courseId}/content`, {
          method: "POST",
          body: data,
        });

        const responseData = await response.json();

        if (!response.ok) {
          throw new Error(responseData.message || "Failed to upload content");
        }

        return responseData;
      } finally {
        setIsUploading(false);
      }
    },
    onSuccess: () => {
      toast({ title: "Content uploaded successfully" });
      form.reset();
      onUploadSuccess();
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to upload content",
        description: error.message,
        variant: "destructive"
      });
    }
  });

  const onSubmit = async (data: any) => {
    try {
      if (!data.file) {
        toast({
          title: "Please select a file",
          variant: "destructive"
        });
        return;
      }

      const fileExtension = data.file.name.toLowerCase().split('.').pop();
      if (!allowedFileTypes.includes(`.${fileExtension}`)) {
        toast({
          title: "File type not supported",
          description: `Supported file types: ${allowedFileTypes.join(', ')}`,
          variant: "destructive"
        });
        return;
      }

      if (!data.title.trim()) {
        toast({
          title: "Please enter a title",
          variant: "destructive"
        });
        return;
      }

      if (!data.category.trim()) {
        toast({
          title: "Please enter a category",
          variant: "destructive"
        });
        return;
      }

      const formData = new FormData();
      formData.append("file", data.file);
      formData.append("title", data.title.trim());
      formData.append("description", data.description?.trim() || "");
      formData.append("category", data.category.trim());
      formData.append("isRequired", String(data.isRequired));

      await uploadMutation.mutateAsync(formData);
    } catch (error) {
      console.error("Error in form submission:", error);
    }
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <Upload className="mr-2 h-4 w-4" />
          Upload Content
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload Course Content</DialogTitle>
          <DialogDescription>
            Add new content to this course. Supported file types: PDF, Word, PowerPoint, Excel, and media files.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Title</FormLabel>
                <FormControl>
                  <Input {...field} required />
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
                  <Textarea {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="e.g., Introduction, Advanced Topics" required />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="file"
            render={({ field: { onChange, value, ...field } }) => (
              <FormItem>
                <FormLabel>File</FormLabel>
                <FormControl>
                  <Input
                    type="file"
                    accept={allowedFileTypes.join(',')}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        onChange(file);
                      }
                    }}
                    {...field}
                    required
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="isRequired"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center space-x-2">
                <FormControl>
                  <Checkbox
                    checked={field.value}
                    onCheckedChange={field.onChange}
                  />
                </FormControl>
                <FormLabel>Required Content</FormLabel>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button
            type="submit"
            disabled={isUploading || uploadMutation.isPending}
          >
            {(isUploading || uploadMutation.isPending) && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            )}
            Upload Content
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
};

function CourseDetailsPage({ params }: { params: { id: string } }) {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const courseId = parseInt(params.id);
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !isNaN(courseId),
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!course?.skillIds,
  });

  const courseSkills = skills?.filter(skill =>
    course?.skillIds?.includes(skill.id)
  ) || [];

  const form = useForm({
    defaultValues: {
      title: "",
      description: "",
      format: "self-paced" as typeof COURSE_FORMATS[number],
      difficulty: "beginner" as typeof DIFFICULTY_LEVELS[number],
      estimatedDuration: 60,
      skillIds: [] as number[],
      prerequisites: {
        requiredSkills: [] as string[],
        requiredCourses: [] as number[],
        recommendedSkills: [] as string[]
      },
      learningObjectives: [] as string[],
      isActive: true
    }
  });

  React.useEffect(() => {
    if (course) {
      form.reset({
        title: course.title,
        description: course.description || "",
        format: course.format as typeof COURSE_FORMATS[number],
        difficulty: course.difficulty as typeof DIFFICULTY_LEVELS[number],
        estimatedDuration: course.estimatedDuration || 60,
        skillIds: course.skillIds || [],
        prerequisites: course.prerequisites || {
          requiredSkills: [] as string[],
          requiredCourses: [] as number[],
          recommendedSkills: [] as string[]
        },
        learningObjectives: course.learningObjectives || [],
        isActive: course.isActive,
      });
    }
  }, [course, form]);

  const updateMutation = useMutation({
    mutationFn: async (data: any) => {
      const formattedData = {
        title: data.title?.trim(),
        description: data.description?.trim(),
        format: data.format,
        difficulty: data.difficulty,
        estimatedDuration: Math.max(1, parseInt(data.estimatedDuration?.toString() || '0')),
        isActive: data.isActive,
      };

      const response = await fetch(`/api/courses/${courseId}`, {
        method: "PATCH",
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formattedData)
      });

      const contentType = response.headers.get("content-type");
      if (contentType && contentType.indexOf("application/json") !== -1) {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.message || "Failed to update course");
        }
        return data;
      } else {
        const text = await response.text();
        if (!response.ok) {
          throw new Error(text || "Failed to update course");
        }
        return { success: true };
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}`] });
      setEditDialogOpen(false);
      toast({ title: "Course updated successfully" });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to update course",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    updateMutation.mutate(data);
  };

  const { data: courseContent, isLoading: isLoadingContent } = useQuery<CourseContent[]>({
    queryKey: [`/api/courses/${courseId}/content`],
    enabled: !isNaN(courseId),
  });

  const COURSE_FORMATS = ["self-paced", "instructor-led", "hybrid"] as const;
  const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;

  if (isLoading) {
    return (
      <DashboardLayout><div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    </DashboardLayout>
    );
  }

  if (!course) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => navigate("/courses")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          <div className="text-center py-8">
            <p className="text-muted-foreground">Course not found</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        <div className="flex justify-between items-center mb-6">
          <Button variant="ghost" onClick={() => navigate("/courses")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>

          {user?.isAdmin && (
            <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Edit className="mr-2 h-4 w-4" />
                  Edit Course
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Edit Course</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input {...field} />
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
                            <Textarea {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="format"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Format</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select format" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {COURSE_FORMATS.map((format) => (
                                  <SelectItem key={format} value={format}>
                                    {format.charAt(0).toUpperCase() + format.slice(1)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="difficulty"
                        render={({ field }) => (
                          <FormItem><FormLabel>Difficulty</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select difficulty" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {DIFFICULTY_LEVELS.map((level) => (
                                <SelectItem key={level} value={level}>
                                  {level.charAt(0).toUpperCase() + level.slice(1)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="estimatedDuration"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Duration (minutes)</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="isActive"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-2">
                          <FormControl><Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                          </FormControl>
                          <FormLabel>Is Active</FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" disabled={updateMutation.isPending}>
                      {updateMutation.isPending && (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      )}
                      Update Course
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          )}
        </div>

        <div className="space-y-6">
          <div>
            <h1 className="text-3xl font-bold">{course.title}</h1>
            <p className="text-muted-foreground mt-2">{course.description}</p>
            {courseSkills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {courseSkills.map((skill) => (
                  <Badge key={skill.id} variant="secondary">
                    {skill.name}                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Course Content</h2>
              {user?.isAdmin && (
                <UploadContentDialog
                  courseId={courseId}
                  onUploadSuccess={() => {
                    queryClient.invalidateQueries({
                      queryKey: [`/api/courses/${courseId}/content`]
                    });
                  }}
                />
              )}
            </div>

            {isLoadingContent ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : courseContent?.length === 0 ? (
              <p className="text-center py-8 text-muted-foreground">
                No content available
              </p>
            ) : (
              <div className="space-y-4">
                {courseContent?.map((content) => (
                  <ContentItem key={content.id} content={content} />
                ))}
              </div>
            )}
          </div>

          {user?.isAdmin && <KnowledgeBaseSettings course={course} />}

          <CourseChat course={course} />

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <BookOpen className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Format</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {course.format.charAt(0).toUpperCase() + course.format.slice(1)}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <Clock className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Duration</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {course.estimatedDuration} minutes
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center space-y-0 pb-2">
                <BarChart className="mr-2 h-4 w-4" />
                <CardTitle className="text-sm font-medium">Difficulty</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {course.difficulty.charAt(0).toUpperCase() + course.difficulty.slice(1)}
                </div>
              </CardContent>
            </Card>
          </div>

          {courseSkills.length > 0 && (
            <Card>
              <CardHeader>
                <div className="flex items-center">
                  <Lightbulb className="mr-2 h-5 w-5" />
                  <CardTitle>Related Skills</CardTitle>
                </div>
                <CardDescription>
                  Skills you'll develop in this course
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {courseSkills.map((skill) => (
                    <Badge key={skill.id} variant="secondary" className="text-sm">
                      {skill.name}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}


          {course.prerequisites?.requiredSkills && course.prerequisites.requiredSkills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Prerequisites</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium mb-2">Required Skills</h3>
                    <ul className="list-disc pl-5">
                      {course.prerequisites.requiredSkills.map((skill, index) => (
                        <li key={index}>{skill}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}


          {course.prerequisites?.recommendedSkills && course.prerequisites.recommendedSkills.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Prerequisites</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <h3 className="font-medium mb-2">Recommended Skills</h3>
                    <ul className="list-disc pl-5">
                      {course.prerequisites.recommendedSkills.map((skill, index) => (
                        <li key={index}>{skill}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {course.learningObjectives && course.learningObjectives.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Learning Objectives</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="list-disc pl-5 space-y-2">
                  {course.learningObjectives.map((objective, index) => (
                    <li key={index}>{objective}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {user?.isAdmin && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Course Content</CardTitle>
                  <UploadContentDialog
                    courseId={courseId}
                    onUploadSuccess={() => {
                      queryClient.invalidateQueries({
                        queryKey: [`/api/courses/${courseId}/content`]
                      });
                    }}
                  />
                </div>
              </CardHeader>
              <CardContent>
                {isLoadingContent ? (
                  <div className="flex justify-center">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : courseContent && courseContent.length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(
                      courseContent.reduce((acc, content) => {
                        const category = content.category || 'Uncategorized';
                        if (!acc[category]) {
                          acc[category] = [];
                        }
                        acc[category].push(content);
                        return acc;
                      }, {} as Record<string, CourseContent[]>)
                    ).map(([category, contents]) => (
                      <Card key={category}>
                        <CardHeader>
                          <CardTitle>{category}</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-4">
                            {contents.map((content) => (
                              <ContentItem key={content.id} content={content} />
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No content available for this course</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default CourseDetailsPage;