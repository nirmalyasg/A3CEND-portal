import React, { useState, useRef, useEffect } from "react";
import * as z from "zod";
import { useForm, useFieldArray, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";

import { PlusCircle, Trash2, Loader2, Check } from "lucide-react";

import {
  parseCSVText,
  prepare360AssessmentData,
} from "@/tools/assessment-data-processor";

interface CSVImportFormProps {
  onDataPrepared: (data: any) => void;
  isLoading?: boolean;
  assessment?: Record<string, any>;
}

interface LearningPath {
  id: number;
  title: string;
  description: string;
}

export default function CSVImportForm({
  onDataPrepared,
  isLoading = false,
  assessment = {},
}: CSVImportFormProps) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [competencyCount, setCompetencyCount] = useState<number>(0);
  const [questionCount, setQuestionCount] = useState<number>(0);
  const [selectedLearningPaths, setSelectedLearningPaths] = useState<number[]>(
    [],
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  console.log("assessment", assessment, selectedLearningPaths);
  // Fetch learning paths
  const { data: learningPaths = [], isLoading: loadingLearningPaths } =
    useQuery<LearningPath[]>({
      queryKey: ["/api/learning-paths"],
    });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setCompetencyCount(0);
      setQuestionCount(0);
    }
  };

  const toggleLearningPath = (pathId: number) => {
    setSelectedLearningPaths((prevSelected) => {
      if (prevSelected.includes(pathId)) {
        return prevSelected.filter((id) => id !== pathId);
      } else {
        return [...prevSelected, pathId];
      }
    });
  };
  useEffect(() => {
    if (assessment) {
      setSelectedLearningPaths(assessment?.learningPathIds);
    }
  }, [assessment]);
  const handleImport = async () => {
    // if (!file) {
    //   toast({
    //     title: "No file selected",
    //     description: "Please select a CSV file to import.",
    //     variant: "destructive",
    //   });
    //   return;
    // }

    setIsProcessing(true);

    try {
      // const text = await file.text();
      // const parsedData = parseCSVText(text);

      // if (parsedData.length === 0) {
      //   throw new Error("No valid data found in the CSV file.");
      // }

      // // Count unique competencies
      // const competencies = new Set(parsedData.map((row) => row.Competency));
      // setCompetencyCount(competencies.size);
      // setQuestionCount(parsedData.length);

      // // Prepare assessment data with selected learning paths
      // const assessmentData = prepare360AssessmentData(
      //   text,
      //   selectedLearningPaths,
      // );

      // toast({
      //   title: "CSV import successful",
      //   description: `Processed ${parsedData.length} questions across ${competencies.size} competencies.`,
      // });

      // Pass the prepared data to the parent component
      // onDataPrepared(assessmentData);
      onDataPrepared({
        questions,
        learningPathIds: selectedLearningPaths,
        title: assessment?.title,
        description: assessment?.description,
        maxRespondents: 5,
        responseDeadline: new Date(
          Date.now() + 30 * 24 * 60 * 60 * 1000,
        ).toISOString(), //30 days from now
      });
    } catch (error: any) {
      console.error("Error processing CSV:", error);
      toast({
        title: "Import failed",
        description: error.message || "Failed to process the CSV file.",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const clearFile = () => {
    setFile(null);
    setCompetencyCount(0);
    setQuestionCount(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Add Assessment Questions</CardTitle>
        <CardDescription>
          {/* Upload a CSV file containing competencies and assessment questions */}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* CSV File Upload Section */}
          {/* <div className="flex flex-col space-y-2">
            <Label htmlFor="csv-file">CSV File</Label>
            <Input
              ref={fileInputRef}
              id="csv-file"
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              disabled={isProcessing || isLoading}
            />
            <p className="text-sm text-muted-foreground">
              The CSV should have at least two columns: "Competency" and
              "Question"
            </p>
          </div> */}

          {file && (
            <div className="flex flex-wrap gap-2 mt-2">
              <Badge variant="outline">{file.name}</Badge>
              {questionCount > 0 && (
                <>
                  <Badge variant="secondary">{questionCount} questions</Badge>
                  <Badge variant="secondary">
                    {competencyCount} competencies
                  </Badge>
                </>
              )}
            </div>
          )}
          <QuestionBuilder
            setQuestions={setQuestions}
            assessment={assessment}
          />
          {/* Learning Paths Section */}
          <div className="border-t pt-4">
            <Label className="block mb-2">
              Associate with Learning Paths (Optional)
            </Label>
            {loadingLearningPaths ? (
              <div className="flex items-center text-sm text-muted-foreground">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Loading learning paths...
              </div>
            ) : learningPaths.length > 0 ? (
              <div className="space-y-2 max-h-40 overflow-y-auto border rounded-md p-2">
                {learningPaths.map((path) => (
                  <div key={path.id} className="flex items-start space-x-2">
                    <Checkbox
                      id={`path-${path.id}`}
                      checked={selectedLearningPaths.includes(path.id)}
                      onCheckedChange={() => toggleLearningPath(path.id)}
                    />
                    <div>
                      <label
                        htmlFor={`path-${path.id}`}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {path.title}
                      </label>
                      <p className="text-xs text-muted-foreground">
                        {path.description.length > 60
                          ? `${path.description.substring(0, 60)}...`
                          : path.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No learning paths available
              </p>
            )}
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex justify-between">
        <Button
          variant="outline"
          onClick={clearFile}
          disabled={!file || isProcessing || isLoading}
        >
          Clear
        </Button>
        <Button
          onClick={handleImport}
          disabled={!questions.length || isProcessing || isLoading}
        >
          {(isProcessing || isLoading) && (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          )}
          {isProcessing ? "Processing..." : "Save Questions"}
        </Button>
      </CardFooter>
    </Card>
  );
}

// -------------------
// Schema
// -------------------
// Example schema, adjust as needed
const formSchema = z.object({
  questions: z.array(
    z.object({
      id: z.number(),
      type: z.enum(["multiple-choice", "likert-scale", "descriptive"]),
      question: z.string(),
      points: z.number(),
      options: z.array(z.string()).optional(),
      correctAnswer: z.string().optional(),
      competency: z.string().optional(),
      category: z.string().optional(),
      metadata: z.any().optional(),
    }),
  ),
});

type FormValues = z.infer<typeof formSchema>;
export function QuestionBuilder({
  questionType = "multiple-choice",
  setQuestions,
  assessment = {},
}: {
  questionType: "multiple-choice" | "likert-scale" | "descriptive";
  setQuestions: React.Dispatch<React.SetStateAction<FormValues["questions"]>>;
  assessment?: Record<string, any>;
}) {
  const [nextId, setNextId] = useState(1);
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      questions: assessment?.questions?.length
        ? assessment.questions.map((q, index) => ({
            ...q,
          }))
        : [],
    },
  });
  // console.log("assessment?.questions", assessment?.questions);
  // useEffect(() => {
  //   if(assessment?.questions?.length){
  //   form.setValue("questions", assessment.questions.map((q, index) => ({
  //     ...q,
  //   })));
  //     setNextId(assessment.questions.length);
  //   }
  // }, [assessment]);
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "questions",
  });

  // Watch the entire questions array at top level
  const watchedQuestions = useWatch({
    control: form.control,
    name: "questions",
  }) as FormValues["questions"];

  console.log("watchedQuestions", watchedQuestions);
  useEffect(() => {
    setQuestions(watchedQuestions);
  }, [watchedQuestions]);
  const onSubmit = (data: FormValues) => {
    console.log("Questions:", data.questions);
  };
  const addQuestion = () => {
    const newId = nextId + 1;
    setNextId(newId);

    append({
      id: newId,
      type: questionType,
      question: "",
      points: 1,
      options:
        questionType === "multiple-choice"
          ? ["", "", "", ""]
          : questionType === "likert-scale"
            ? ["1", "2", "3", "4", "5"]
            : [],
      correctAnswer: "",
      competency: "",
      category: "",
      metadata: {},
    });
  };
  return (
    <div className="w-full mx-auto space-y-6">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Button
            type="button"
            variant="outline"
            onClick={addQuestion}
            className="flex justify-end"
          >
            <PlusCircle className="h-4 w-4" />
            Add Question
          </Button>

          {fields.map((q, index) => {
            const question = watchedQuestions?.[index];
            const type = question?.type || "multiple-choice";
            const options =
              question?.options ||
              (type === "multiple-choice"
                ? ["", "", "", ""]
                : type === "likert-scale"
                  ? ["1", "2", "3", "4", "5"]
                  : []);
            return (
              <Accordion
                type="single"
                collapsible
                key={q.id}
                className="border rounded-xl bg-card shadow-sm"
                defaultValue={
                  question?.question ? "" : `question-${fields?.length}`
                }
              >
                <AccordionItem value={`question-${index + 1}`}>
                  {/* Header with Question label */}
                  <AccordionTrigger className="px-4 py-2 flex justify-between items-center capitalize">
                    <span>
                      Question {index + 1}{" "}
                      {question?.type ? `: ${question.type}` : ""}
                    </span>
                  </AccordionTrigger>

                  <AccordionContent className="p-4 space-y-4 relative">
                    {/* Delete Button */}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      className="absolute top-2 right-2"
                      onClick={() => remove(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>

                    {/* Type */}
                    <FormField
                      control={form.control}
                      name={`questions.${index}.type`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Type</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="multiple-choice">
                                Multiple Choice
                              </SelectItem>
                              <SelectItem value="likert-scale">
                                Likert Scale
                              </SelectItem>
                              <SelectItem value="descriptive">
                                Descriptive
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Question */}
                    <FormField
                      control={form.control}
                      name={`questions.${index}.question`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Question</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              placeholder="Enter question text"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Points */}
                    <FormField
                      control={form.control}
                      name={`questions.${index}.points`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Points</FormLabel>
                          <FormControl>
                            <Input
                              type="number"
                              {...field}
                              onChange={(e) =>
                                field.onChange(
                                  parseInt(e.target.value, 10) || 0,
                                )
                              }
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Conditional Fields */}
                    {type === "multiple-choice" && (
                      <div className="space-y-3">
                        <FormLabel>Options</FormLabel>
                        {["A", "B", "C", "D"].map((_, optIdx) => (
                          <FormField
                            key={optIdx}
                            control={form.control}
                            name={`questions.${index}.options.${optIdx}`}
                            render={({ field }) => (
                              <FormItem>
                                <FormControl>
                                  <Input
                                    {...field}
                                    placeholder={`Option ${String.fromCharCode(
                                      65 + optIdx,
                                    )}`}
                                  />
                                </FormControl>
                              </FormItem>
                            )}
                          />
                        ))}

                        <FormField
                          control={form.control}
                          name={`questions.${index}.correctAnswer`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Correct Answer</FormLabel>
                              <FormControl>
                                <Select
                                  onValueChange={field.onChange}
                                  value={field.value}
                                >
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select correct option" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {options.map((opt, i) => (
                                      <SelectItem key={i} value={String(i)}>
                                        {opt ||
                                          `Option ${String.fromCharCode(65 + i)}`}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}

                    {type === "likert-scale" && (
                      <div className="space-y-3">
                        <FormField
                          control={form.control}
                          name={`questions.${index}.options`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Scale Options</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder='e.g. ["1","2","3","4","5"]'
                                  value={JSON.stringify(
                                    field.value || ["1", "2", "3", "4", "5"],
                                  )}
                                  onChange={(e) =>
                                    field.onChange(JSON.parse(e.target.value))
                                  }
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={form.control}
                          name={`questions.${index}.competency`}
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Competency</FormLabel>
                              <FormControl>
                                <Input
                                  {...field}
                                  placeholder="e.g. Ensures Accountability"
                                />
                              </FormControl>
                            </FormItem>
                          )}
                        />
                      </div>
                    )}
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            );
          })}
          {/* <Button type="submit">Save Questions</Button> */}
        </form>
      </Form>
    </div>
  );
}
