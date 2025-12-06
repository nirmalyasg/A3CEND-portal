import { useState, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import ModernDashboardLayout from "@/components/layout/modern-dashboard-layout";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Download,
  Upload,
  FileSpreadsheet,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Loader2,
  Brain,
  Target,
  ListChecks,
  Users,
  MessageSquare,
  Eye,
} from "lucide-react";
import { useLocation } from "wouter";

interface ParsedTemplateData {
  assessmentInfo: {
    title: string;
    description: string;
    frameworkName: string;
    category: string;
    referenceSource: string;
  };
  dimensions: {
    id: string;
    name: string;
    description: string;
    weight: number;
  }[];
  questions: {
    id: number;
    question: string;
    type: string;
    dimensionId: string;
    options?: string[];
    reverseScored: boolean;
  }[];
  scoringLogic: {
    dimensionId: string;
    scoreRange: { min: number; max: number };
    level: string;
    interpretation: string;
  }[];
  profileArchetypes: {
    name: string;
    condition: string;
    description: string;
    icon?: string;
  }[];
  aiPromptTemplate: string;
  validation: {
    hasTitle: boolean;
    hasFramework: boolean;
    dimensionCount: number;
    questionCount: number;
    scoringRulesCount: number;
    profileCount: number;
    hasAiPrompt: boolean;
  };
}

export default function AdminMicroAssessmentTemplateUpload() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedData, setParsedData] = useState<ParsedTemplateData | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const downloadTemplate = () => {
    window.location.href = "/api/micro-assessment-template/download";
    toast({
      title: "Downloading Template",
      description: "Your blank template is being downloaded.",
    });
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
      toast({
        title: "Invalid File",
        description: "Please upload an Excel file (.xlsx or .xls)",
        variant: "destructive",
      });
      return;
    }

    setIsUploading(true);
    try {
      const buffer = await file.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(buffer).reduce((data, byte) => data + String.fromCharCode(byte), "")
      );

      const response = await apiRequest("/api/micro-assessment-template/parse", {
        method: "POST",
        body: JSON.stringify({ fileData: base64 }),
      });

      if (response.success) {
        setParsedData(response.data);
        toast({
          title: "Template Parsed",
          description: "Review the parsed data below before creating the assessment.",
        });
      } else {
        throw new Error(response.error || "Failed to parse template");
      }
    } catch (error: any) {
      toast({
        title: "Parse Error",
        description: error.message || "Failed to parse the template file",
        variant: "destructive",
      });
      setParsedData(null);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const createMutation = useMutation({
    mutationFn: (data: any) =>
      apiRequest("/api/micro-assessment-template/create", {
        method: "POST",
        body: JSON.stringify(data),
      }),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/frameworks"] });
      queryClient.invalidateQueries({ queryKey: ["/api/micro-assessment/templates"] });
      queryClient.invalidateQueries({ queryKey: ["/api/assessments"] });
      toast({
        title: "Assessment Created",
        description: `Successfully created "${response.data.assessment.title}" with framework, questions, and configuration.`,
      });
      setParsedData(null);
      setLocation("/admin/micro-assessment/configs");
    },
    onError: (error: any) => {
      toast({
        title: "Creation Failed",
        description: error.message || "Failed to create assessment from template",
        variant: "destructive",
      });
    },
  });

  const handleCreate = () => {
    if (!parsedData) return;

    const { validation, ...dataToSend } = parsedData;
    createMutation.mutate(dataToSend);
  };

  const isValid =
    parsedData?.validation.hasTitle &&
    parsedData?.validation.hasFramework &&
    parsedData?.validation.dimensionCount > 0 &&
    parsedData?.validation.questionCount > 0;

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Self-Assessment Template Upload
              </h1>
              <p className="text-muted-foreground mt-2">
                Create self-assessments by downloading the template, filling it out, and uploading it here.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Download className="h-5 w-5" />
                  Step 1: Download Template
                </CardTitle>
                <CardDescription>
                  Download the Excel template with all required sheets for defining your self-assessment.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button onClick={downloadTemplate} className="w-full" data-testid="button-download-template">
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Download Blank Template
                </Button>
                <div className="mt-4 text-sm text-muted-foreground">
                  <p className="font-medium mb-2">Template includes:</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Assessment Info (title, description, category)</li>
                    <li>Dimensions (e.g., Hope, Efficacy, Resilience)</li>
                    <li>Questions/Scenarios with dimension mapping</li>
                    <li>Scoring Logic (score ranges and interpretations)</li>
                    <li>Profile Archetypes (conditions for profile matching)</li>
                    <li>AI Prompt Template (for OpenAI analysis)</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5" />
                  Step 2: Upload Completed Template
                </CardTitle>
                <CardDescription>
                  Upload your filled-out template to preview and create the assessment.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  ref={fileInputRef}
                  className="hidden"
                  data-testid="input-file-upload"
                />
                <Button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full"
                  variant="outline"
                  disabled={isUploading}
                  data-testid="button-upload-template"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Parsing Template...
                    </>
                  ) : (
                    <>
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Filled Template
                    </>
                  )}
                </Button>
                <p className="text-sm text-muted-foreground mt-2">
                  Supported formats: .xlsx, .xls
                </p>
              </CardContent>
            </Card>
          </div>

          {parsedData && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Step 3: Review Parsed Data
                </CardTitle>
                <CardDescription>
                  Review the extracted data before creating the assessment.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex flex-wrap gap-2" data-testid="validation-badges">
                  <Badge variant={parsedData.validation.hasTitle ? "default" : "destructive"} data-testid="badge-title">
                    {parsedData.validation.hasTitle ? <CheckCircle className="h-3 w-3 mr-1" /> : <XCircle className="h-3 w-3 mr-1" />}
                    Title
                  </Badge>
                  <Badge variant={parsedData.validation.hasFramework ? "default" : "destructive"} data-testid="badge-framework">
                    {parsedData.validation.hasFramework ? <CheckCircle className="h-3 w-3 mr-1" /> : <XCircle className="h-3 w-3 mr-1" />}
                    Framework
                  </Badge>
                  <Badge variant={parsedData.validation.dimensionCount > 0 ? "default" : "secondary"} data-testid="badge-dimensions">
                    {parsedData.validation.dimensionCount} Dimensions
                  </Badge>
                  <Badge variant={parsedData.validation.questionCount > 0 ? "default" : "secondary"} data-testid="badge-questions">
                    {parsedData.validation.questionCount} Questions
                  </Badge>
                  <Badge variant={parsedData.validation.scoringRulesCount > 0 ? "default" : "secondary"} data-testid="badge-scoring">
                    {parsedData.validation.scoringRulesCount} Scoring Rules
                  </Badge>
                  <Badge variant={parsedData.validation.profileCount > 0 ? "default" : "secondary"} data-testid="badge-profiles">
                    {parsedData.validation.profileCount} Profiles
                  </Badge>
                </div>

                <Separator />

                <Accordion type="multiple" defaultValue={["info", "dimensions"]} className="w-full">
                  <AccordionItem value="info">
                    <AccordionTrigger data-testid="accordion-trigger-info">
                      <div className="flex items-center gap-2">
                        <Brain className="h-4 w-4" />
                        Assessment Info
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 text-sm">
                        <div data-testid="text-assessment-title"><strong>Title:</strong> {parsedData.assessmentInfo.title || <span className="text-red-500">Missing</span>}</div>
                        <div data-testid="text-assessment-description"><strong>Description:</strong> {parsedData.assessmentInfo.description || "N/A"}</div>
                        <div data-testid="text-assessment-framework"><strong>Framework:</strong> {parsedData.assessmentInfo.frameworkName || <span className="text-red-500">Missing</span>}</div>
                        <div data-testid="text-assessment-category"><strong>Category:</strong> {parsedData.assessmentInfo.category || "N/A"}</div>
                        <div data-testid="text-assessment-reference"><strong>Reference:</strong> {parsedData.assessmentInfo.referenceSource || "N/A"}</div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="dimensions">
                    <AccordionTrigger data-testid="accordion-trigger-dimensions">
                      <div className="flex items-center gap-2">
                        <Target className="h-4 w-4" />
                        Dimensions ({parsedData.dimensions.length})
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>ID</TableHead>
                            <TableHead>Name</TableHead>
                            <TableHead>Description</TableHead>
                            <TableHead>Weight</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {parsedData.dimensions.map((dim) => (
                            <TableRow key={dim.id} data-testid={`row-dimension-${dim.id}`}>
                              <TableCell className="font-mono">{dim.id}</TableCell>
                              <TableCell className="font-medium">{dim.name}</TableCell>
                              <TableCell className="text-sm text-muted-foreground">{dim.description}</TableCell>
                              <TableCell>{(dim.weight * 100).toFixed(0)}%</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="questions">
                    <AccordionTrigger data-testid="accordion-trigger-questions">
                      <div className="flex items-center gap-2">
                        <ListChecks className="h-4 w-4" />
                        Questions ({parsedData.questions.length})
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Q#</TableHead>
                            <TableHead>Question</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Dimension</TableHead>
                            <TableHead>Reverse</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {parsedData.questions.slice(0, 10).map((q) => (
                            <TableRow key={q.id} data-testid={`row-question-${q.id}`}>
                              <TableCell>{q.id}</TableCell>
                              <TableCell className="max-w-md truncate">{q.question}</TableCell>
                              <TableCell><Badge variant="outline">{q.type}</Badge></TableCell>
                              <TableCell className="font-mono">{q.dimensionId}</TableCell>
                              <TableCell>{q.reverseScored ? "Yes" : "No"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                      {parsedData.questions.length > 10 && (
                        <p className="text-sm text-muted-foreground mt-2">
                          ... and {parsedData.questions.length - 10} more questions
                        </p>
                      )}
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="profiles">
                    <AccordionTrigger data-testid="accordion-trigger-profiles">
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Profile Archetypes ({parsedData.profileArchetypes.length})
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid gap-4">
                        {parsedData.profileArchetypes.map((profile, idx) => (
                          <div key={idx} className="border rounded-lg p-4" data-testid={`card-profile-${idx}`}>
                            <div className="font-medium" data-testid={`text-profile-name-${idx}`}>{profile.name}</div>
                            <div className="text-sm text-muted-foreground" data-testid={`text-profile-desc-${idx}`}>{profile.description}</div>
                            <div className="mt-2">
                              <Badge variant="secondary" className="font-mono text-xs">
                                {profile.condition}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="prompt">
                    <AccordionTrigger data-testid="accordion-trigger-prompt">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-4 w-4" />
                        AI Prompt Template
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="bg-muted p-4 rounded-lg text-sm font-mono whitespace-pre-wrap max-h-60 overflow-y-auto" data-testid="text-ai-prompt">
                        {parsedData.aiPromptTemplate || "No AI prompt template defined"}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>

                <Separator />

                <div className="flex justify-end gap-4">
                  <Button variant="outline" onClick={() => setParsedData(null)} data-testid="button-cancel">
                    Cancel
                  </Button>
                  <Button
                    onClick={handleCreate}
                    disabled={!isValid || createMutation.isPending}
                    data-testid="button-create-assessment"
                  >
                    {createMutation.isPending ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Create Self-Assessment
                      </>
                    )}
                  </Button>
                </div>

                {!isValid && (
                  <div className="flex items-center gap-2 text-amber-600 bg-amber-50 p-3 rounded-lg">
                    <AlertTriangle className="h-4 w-4" />
                    <span className="text-sm">
                      Please ensure the template has a title, framework name, at least one dimension, and at least one question.
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ModernDashboardLayout>
  );
}
