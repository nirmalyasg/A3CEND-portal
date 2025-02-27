import { useState, useRef, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Course } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Brain, Settings, Upload, Loader2, Send, ArrowLeft, BookOpen, Clock, BarChart, Edit, File, LinkIcon, Video, Music, Lightbulb } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import DashboardLayout from "@/components/layout/dashboard-layout";
import React from 'react';
import { Badge } from "@/components/ui/badge";


const BEDROCK_MODELS = [
  "anthropic.claude-v2",
  "anthropic.claude-v1",
  "amazon.titan-text-express-v1",
  "ai21.j2-ultra-v1"
] as const;

const BUCKET_NAME = import.meta.env.VITE_S3_BUCKET_NAME?.split('/')[0] || 'a3cend-kb';

// Constants for the knowledge base creation steps
const CREATION_STEPS = ["details", "vector-store", "data-source", "embeddings", "review"] as const;

// Knowledge Base Settings Schema
const knowledgeBaseSchema = z.object({
  name: z
    .string()
    .min(1, "Name is required")
    .max(50, "Maximum 50 characters")
    .regex(/^[a-zA-Z0-9-]+$/, "Only alphanumeric characters and hyphens are allowed"),
  description: z.string().max(200, "Maximum 200 characters").optional(),
  vectorStore: z.object({
    type: z.literal("vector"),
    dimensions: z.number().default(1536),
  }),
  dataSource: z.object({
    type: z.literal("s3"),
    config: z.object({
      bucketName: z.string(),
      prefix: z.string(),
      fileTypes: z.array(z.string())
    })
  }),
  embeddingModel: z.object({
    modelId: z.string().default("amazon.titan-embed-text-v1"),
    maxTokens: z.number().min(1).max(4096),
    chunkSize: z.number().min(1).max(1000),
    overlapSize: z.number().min(0).max(100)
  })
});

type KnowledgeBaseConfig = z.infer<typeof knowledgeBaseSchema>;

const KnowledgeBaseSettings = ({ course }: { course: Course }) => {
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState<typeof CREATION_STEPS[number]>("details");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const getCourseFolderName = (courseId: number, title: string) => {
    const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '-');
    return `course_${courseId}_${sanitizedTitle}`;
  };

  const form = useForm<KnowledgeBaseConfig>({
    resolver: zodResolver(knowledgeBaseSchema),
    defaultValues: {
      name: `knowledge-base-${getCourseFolderName(course.id, course.title)}`,
      description: `Knowledge base for course: ${course.title}`,
      vectorStore: {
        type: "vector",
        dimensions: 1536
      },
      dataSource: {
        type: "s3",
        config: {
          bucketName: BUCKET_NAME,
          prefix: `courses/${getCourseFolderName(course.id, course.title)}`,
          fileTypes: [".pdf", ".txt", ".doc", ".docx"]
        }
      },
      embeddingModel: {
        modelId: "amazon.titan-embed-text-v1",
        maxTokens: 1000,
        chunkSize: 300,
        overlapSize: 50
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
          credentials: 'include',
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

  const nextStep = () => {
    const currentIndex = CREATION_STEPS.indexOf(currentStep);
    if (currentIndex < CREATION_STEPS.length - 1) {
      setCurrentStep(CREATION_STEPS[currentIndex + 1]);
    }
  };

  const previousStep = () => {
    const currentIndex = CREATION_STEPS.indexOf(currentStep);
    if (currentIndex > 0) {
      setCurrentStep(CREATION_STEPS[currentIndex - 1]);
    }
  };

  const onSubmit = async (data: KnowledgeBaseConfig) => {
    if (currentStep === "review") {
      await createMutation.mutateAsync(data);
    } else {
      nextStep();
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
                Create Knowledge Base
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl">
              <DialogHeader>
                <DialogTitle>Configure AWS Bedrock Knowledge Base</DialogTitle>
                <DialogDescription>
                  Configure the knowledge base settings for this course. The knowledge base will be created in AWS Bedrock.
                </DialogDescription>
              </DialogHeader>

              {/* Steps Navigation */}
              <div className="flex items-center justify-between border-b mb-6">
                {CREATION_STEPS.map((step, index) => (
                  <button
                    key={step}
                    className={`px-4 py-2 text-sm font-medium relative ${
                      currentStep === step
                        ? 'text-primary border-b-2 border-primary'
                        : 'text-muted-foreground'
                    }`}
                    onClick={() => setCurrentStep(step)}
                    disabled={isCreating}
                  >
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                          currentStep === step
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {index + 1}
                      </div>
                      <span>
                        {step.split('-').map(word =>
                          word.charAt(0).toUpperCase() + word.slice(1)
                        ).join(' ')}
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  {/* Step 1: Details */}
                  {currentStep === "details" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Knowledge Base Name</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="Enter knowledge base name" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Only alphanumeric characters and hyphens are allowed. Maximum 50 characters.
                            </p>
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="description"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Description (Optional)</FormLabel>
                            <FormControl>
                              <Textarea {...field} placeholder="Enter description" />
                            </FormControl>
                            <FormMessage />
                            <p className="text-xs text-muted-foreground">
                              Maximum 200 characters.
                            </p>
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 2: Vector Store Configuration */}
                  {currentStep === "vector-store" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="vectorStore.dimensions"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Vector Dimensions</FormLabel>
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
                    </div>
                  )}

                  {/* Step 3: Data Source Configuration */}
                  {currentStep === "data-source" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="dataSource.config.bucketName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>S3 Bucket</FormLabel>
                            <FormControl>
                              <Input {...field} />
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
                            <FormLabel>S3 Prefix</FormLabel>
                            <FormControl>
                              <Input {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  )}

                  {/* Step 4: Embedding Model Configuration */}
                  {currentStep === "embeddings" && (
                    <div className="space-y-4">
                      <FormField
                        control={form.control}
                        name="embeddingModel.modelId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Embedding Model</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="amazon.titan-embed-text-v1">
                                  Amazon Titan Text Embeddings
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="embeddingModel.chunkSize"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Chunk Size</FormLabel>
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
                          name="embeddingModel.overlapSize"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Overlap Size</FormLabel>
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
                      </div>
                    </div>
                  )}

                  {/* Step 5: Review & Create */}
                  {currentStep === "review" && (
                    <div className="space-y-4">
                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Knowledge Base Details</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Name</dt>
                            <dd className="text-sm">{form.watch("name")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Description</dt>
                            <dd className="text-sm">{form.watch("description") || "No description provided"}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Vector Store Configuration</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Dimensions</dt>
                            <dd className="text-sm">{form.watch("vectorStore.dimensions")}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Data Source</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Bucket</dt>
                            <dd className="text-sm">{form.watch("dataSource.config.bucketName")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Prefix</dt>
                            <dd className="text-sm">{form.watch("dataSource.config.prefix")}</dd>
                          </div>
                        </dl>
                      </div>

                      <div className="rounded-lg border p-4">
                        <h4 className="font-medium mb-2">Embedding Model</h4>
                        <dl className="space-y-2">
                          <div>
                            <dt className="text-sm font-medium">Model</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.modelId")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Chunk Size</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.chunkSize")}</dd>
                          </div>
                          <div>
                            <dt className="text-sm font-medium">Overlap Size</dt>
                            <dd className="text-sm">{form.watch("embeddingModel.overlapSize")}</dd>
                          </div>
                        </dl>
                      </div>
                    </div>
                  )}

                  {/* Navigation Buttons */}
                  <div className="flex justify-between pt-6">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={previousStep}
                      disabled={currentStep === "details"}
                    >
                      Previous
                    </Button>
                    <Button
                      type="submit"
                      disabled={isCreating}
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating Knowledge Base...
                        </>
                      ) : currentStep === "review" ? (
                        'Create Knowledge Base'
                      ) : (
                        'Next'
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
        {/* Status display */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Status</p>
              <p className="text-sm text-muted-foreground">
                {course.knowledge_base?.knowledgeBaseId ? 'Created' : 'Not Created'}
              </p>
            </div>
            {course.knowledge_base?.knowledgeBaseId && (
              <div className="text-right">
                <p className="text-sm font-medium">Model</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.modelId}
                </p>
              </div>
            )}
          </div>

          {course.knowledge_base?.knowledgeBaseId && (
            <>
              <div>
                <p className="text-sm font-medium">Knowledge Base ID</p>
                <p className="text-sm text-muted-foreground">
                  {course.knowledge_base.knowledgeBaseId}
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

type Skill = {
  id: number;
  name: string;
};

type CourseContent = {
  id: number;
  title: string;
  description?: string;
  contentType: string;
  url?: string;
  fileKey?: string;
  category?: string;
  isRequired: boolean;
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
  const [chatHistory, setChatHistory] = useState<Array<{
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
    sources?: Array<{ file: string; score: number }>;
  }>>([]);
  const { toast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [debug, setDebug] = useState<string>("");
  const chatContainerRef = useRef<HTMLDivElement>(null);

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch('https://hljr7m0bq6.execute-api.ap-south-1.amazonaws.com/dev/query', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          query: message,
          courseId: course.id,
          courseName: course.title
        })
      });

      const responseText = await response.text();
      console.log('Raw response:', responseText);
      setDebug(`Raw Response:\n${responseText}\n\n`);

      try {
        // Parse the outer response
        const outerData = JSON.parse(responseText);
        console.log('Parsed outer data:', outerData);
        setDebug(prev => prev + `Parsed outer data:\n${JSON.stringify(outerData, null, 2)}\n\n`);

        // Check for error in outer response
        if (outerData.error) {
          throw new Error(outerData.error);
        }

        // Get the body
        const body = outerData.body;
        console.log('Response body:', body);
        setDebug(prev => prev + `Response body:\n${JSON.stringify(body, null, 2)}\n\n`);

        // Parse the inner body if it's a string
        const innerData = typeof body === 'string' ? JSON.parse(body) : body;
        console.log('Parsed inner data:', innerData);
        setDebug(prev => prev + `Parsed inner data:\n${JSON.stringify(innerData, null, 2)}\n\n`);

        // Check for error in inner response
        if (innerData.error) {
          throw new Error(innerData.error);
        }

        // Extract answer and sources
        const answer = innerData.answer || "No answer found";
        const sources = innerData.sources || [];
        console.log('Extracted data:', { answer, sources });
        setDebug(prev => prev + `Final extracted data:\n${JSON.stringify({ answer, sources }, null, 2)}`);

        return { answer, sources };
      } catch (error) {
        console.error('Error parsing response:', error);
        setDebug(prev => prev + `\nError occurred: ${error.message}`);
        throw new Error(`Failed to parse chat response: ${error.message}`);
      }
    },
    onSuccess: (data) => {
      const newMessage = {
        role: 'assistant' as const,
        content: data.answer,
        timestamp: new Date().toISOString(),
        sources: data.sources
      };

      setChatHistory(prev => [...prev, newMessage]);
      setMessage("");
      setError(null);

      // Scroll to bottom after new message
      if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
      }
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

    // Add user message to chat
    const userMessage = {
      role: 'user' as const,
      content: message,
      timestamp: new Date().toISOString()
    };
    setChatHistory(prev => [...prev, userMessage]);

    // Clear debug before new request
    setDebug("");

    // Send to API
    chatMutation.mutate(message);
  };

  useEffect(() => {
    // Scroll to bottom on mount and when chat history changes
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory]);

  if (!course.knowledge_base?.enabled) {
    return null;
  }

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Brain className="h-5 w-5" />
          <CardTitle>Course Assistant</CardTitle>
        </div>
        <CardDescription>
          Ask questions about the course materials
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div
          ref={chatContainerRef}
          className="h-[400px] overflow-y-auto mb-4 space-y-4 pr-4"
        >
          {chatHistory.map((msg, index) => (
            <div
              key={index}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                <div className="mt-2 text-xs opacity-70">
                  <time dateTime={msg.timestamp}>
                    {new Date(msg.timestamp).toLocaleTimeString()}
                  </time>
                </div>
                {'sources' in msg && msg.sources && msg.sources.length > 0 && (
                  <div className="mt-2 text-xs border-t pt-2">
                    <p className="font-medium">Sources:</p>
                    <ul className="list-disc list-inside">
                      {msg.sources.map((source: any, idx: number) => (
                        <li key={idx} className="opacity-70">
                          {source.file} ({Math.round(source.score * 100)}% match)
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
          {chatMutation.isPending && (
            <div className="flex justify-center py-4">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          )}
        </div>
        <form onSubmit={handleSendMessage} className="relative">
          <div className="flex gap-2">
            <Input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask about the course materials..."
              disabled={chatMutation.isPending}
              className="pr-10"
            />
            <Button
              type="submit"
              disabled={chatMutation.isPending || !message.trim()}
              size="icon"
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
        {debug && (
          <div className="mt-4 p-4 bg-muted rounded-lg">
            <p className="font-medium mb-2">Debug Information:</p>
            <pre className="text-xs whitespace-pre-wrap overflow-x-auto">
              {debug}
            </pre>
          </div>
        )}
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
          credentials: 'include',
          body: data,
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.message || "Failed to upload content");
        }

        return response.json();
      } finally {
        setIsUploading(false);
      }
    },
    onSuccess: () => {
      toast({
        title: "Content uploaded successfully",
        variant: "default"
      });
      form.reset();
      onUploadSuccess();
      queryClient.invalidateQueries({ queryKey: [`/api/courses/${courseId}/content`] });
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

      console.log("Uploading file:", {
        name: data.file.name,
        size: data.file.size,
        type: data.file.type
      });

      const formData = new FormData();
      formData.append("document", data.file);
      formData.append("title", data.title.trim());
      formData.append("description", data.description?.trim() || "");
      formData.append("category", data.category.trim());
      formData.append("isRequired", String(data.isRequired));
      formData.append("courseId", courseId.toString());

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
                  <Input{...field} required />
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
                        console.log("File selected:", {
                          name: file.name,
                          size: file.size,
                          type: file.type
                        });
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
          <DialogFooter>
            <Button
              type="submit"
              disabled={isUploading}              className="w-full"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Content
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const CourseDetailsPage = ({ params }: { params: { id: string } }) => {
  const [, navigate] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const courseId = parseInt(params.id);

  const { data: course, isLoading, error } = useQuery<Course>({
    queryKey: [`/api/courses/${courseId}`],
    enabled: !isNaN(courseId),
  });

  const COURSE_FORMATS = ["self-paced", "instructor-led", "hybrid"] as const;
  const DIFFICULTY_LEVELS = ["beginner", "intermediate", "advanced"] as const;

  const form = useForm({
    defaultValues: {
      title: course?.title || "",
      description: course?.description || "",
      format: (course?.format || "self-paced") as typeof COURSE_FORMATS[number],
      difficulty: (course?.difficulty || "beginner") as typeof DIFFICULTY_LEVELS[number],
      estimatedDuration: course?.estimatedDuration || 60,
      skillIds: course?.skillIds || [],
      prerequisites: {
        requiredSkills: course?.prerequisites?.requiredSkills || [],
        requiredCourses: course?.prerequisites?.requiredCourses || [],
        recommendedSkills: course?.prerequisites?.recommendedSkills || []
      },
      learningObjectives: course?.learningObjectives || [],
      isPublished: course?.isPublished || false
    }
  });

  const { data: skills } = useQuery<Skill[]>({
    queryKey: ['/api/skill-framework/skills'],
    enabled: !!course?.skillIds,
  });

  const courseSkills = skills?.filter(skill =>
    course?.skillIds?.includes(skill.id)
  ) || [];

  const updateMutation = useMutation({
    mutationFn: async (data: any) =>{
      const formattedData = {
        title: data.title?.trim(),
        description: data.description?.trim(),
        format: data.format,
        difficulty: data.difficulty,
        estimatedDuration: Math.max(1, parseInt(data.estimatedDuration?.toString() || '0')),
        isActive: data.isActive,
        isPublished: data.isPublished,
        skillIds: data.skillIds,
        prerequisites: data.prerequisites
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


  if (isLoading) {
    return (
      <DashboardLayout><div className="flex justify-center items-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
      </DashboardLayout>
    );
  }

  if (error) {
    return (
      <DashboardLayout>
        <div className="p-6">
          <Button variant="ghost" onClick={() => navigate("/courses")} className="mb-4">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Courses
          </Button>
          <div className="text-center py-8">
            <p className="text-destructive">Error loading course: {error.message}</p>
          </div>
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
                    <FormField
                      control={form.control}
                      name="isPublished"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-center space-x-2">
                          <FormControl><Checkbox
                            checked={field.value}
                            onCheckedChange={field.onChange}
                          />
                          </FormControl>
                          <FormLabel>Is Published</FormLabel>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="skillIds"
                      render={({ field }) => (
                        <FormItem><FormLabel>Skills</FormLabel>
                          <FormControl>
                            <Select
                              multiple
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select skills" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {skills?.map((skill) => (
                                  <SelectItem key={skill.id} value={skill.id}>
                                    {skill.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="prerequisites"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Prerequisites</FormLabel>
                          <div className="grid grid-cols-1 gap-4">
                            <div>
                              <label htmlFor="requiredSkills">Required Skills</label>
                              <Input type="text" {...field} id="requiredSkills" name="prerequisites.requiredSkills" placeholder="Enter required skills (comma-separated)"/>
                            </div>
                            <div>
                              <label htmlFor="requiredCourses">Required Courses</label>
                              <Input type="text" {...field} id="requiredCourses" name="prerequisites.requiredCourses" placeholder="Enter required courses (comma-separated)"/>
                            </div>
                            <div>
                              <label htmlFor="recommendedSkills">Recommended Skills</label>
                              <Input type="text" {...field} id="recommendedSkills" name="prerequisites.recommendedSkills" placeholder="Enter recommended skills (comma-separated)"/>
                            </div>
                          </div>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="learningObjectives"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Learning Objectives</FormLabel>
                          <FormControl>
                            <Textarea {...field} placeholder="Enter learning objectives (comma-separated)"/>
                          </FormControl>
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
};

export default CourseDetailsPage;