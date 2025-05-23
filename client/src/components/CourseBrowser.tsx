import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { TabsList, TabsTrigger, Tabs, TabsContent } from "@/components/ui/tabs";
import {
  Search,
  Loader2,
  FileText,
  Link as LinkIcon,
  Video,
  Image,
  File,
  Check,
  Table,
  FileCode,
  FileX,
} from "lucide-react";
import { SelectedResource } from "@/pages/coaching-session";
import { Course } from "@shared/schema";

interface CourseContent {
  id: number;
  courseId: number;
  title: string;
  description?: string;
  contentType: string;
  category: string;
  url?: string;
  fileKey?: string;
  summary?: string;
  status?: string;
  isRequired: boolean;
  metadata?: {
    fileSize?: number;
    mimeType?: string;
    fileName?: string;
  };
}

// interface Course {
//   id: number;
//   title: string;
//   description: string;
//   content?: CourseContent[];
// }

interface CourseBrowserProps {
  onSelectResource: (resource: SelectedResource|null) => void;
  buttonLabel?: string;
  selectedResource:SelectedResource|null
}

export default function CourseBrowser({
  onSelectResource,
  selectedResource,
  buttonLabel = "Browse Content",
}: CourseBrowserProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTab, setSelectedTab] = useState<string>("all");
  const [selectedCourse, setSelectedCourse] = useState<number | null>(null);

  // Fetch all courses - always fetch to ensure data is available when dialog opens
  // For coaches, this API will return all courses as implemented in the backend
  const { data: coursesData, isLoading: loadingCourses } = useQuery<{
    success: boolean;
    data: Course[];
  }>({
    queryKey: ["/api/courses"],
  });

  // Fetch content for a selected course - fetch as soon as a course is selected
  const { data: courseContentData, isLoading: loadingCourseContent } = useQuery<
    CourseContent[] | { success: boolean; data: CourseContent[] }
  >({
    queryKey: [`/api/courses/${selectedCourse}/content`],
    enabled: !!selectedCourse, // Fetch whenever a course is selected, regardless of dialog state
  });

  console.log("course data ",coursesData)
  console.log("selected course content data ",courseContentData)
  const courses = coursesData?.data || [];

  // Handle both response formats (array or {success, data})
  const courseContent = Array.isArray(courseContentData)
    ? courseContentData
    : courseContentData?.data || [];

  // Filter courses based on search query
  const filteredCourses = courses.filter(
    (course) =>
      course.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.description.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  // Filter course content based on search query
  const filteredContent = courseContent.filter(
    (content) =>
      content.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (content.description?.toLowerCase().includes(searchQuery.toLowerCase()) ??
        false),
  );

  // Helper function to get file icon based on mime type
  const getFileIcon = (content: CourseContent) => {
    const mimeType = content.metadata?.mimeType?.toLowerCase() || "";

    if (mimeType.includes("pdf")) {
      return <FileText className="h-5 w-5 text-red-500" />;
    } else if (mimeType.includes("video")) {
      return <Video className="h-5 w-5 text-blue-500" />;
    } else if (mimeType.includes("image")) {
      return <Image className="h-5 w-5 text-green-500" />;
    } else if (mimeType.includes("word") || mimeType.includes("office")) {
      return <FileText className="h-5 w-5 text-blue-700" />;
    } else if (mimeType.includes("excel") || mimeType.includes("spreadsheet")) {
      return <Table className="h-5 w-5 text-green-700" />;
    } else if (mimeType.includes("audio")) {
      return <FileX className="h-5 w-5 text-purple-500" />;
    } else if (
      mimeType.includes("code") ||
      mimeType.includes("json") ||
      mimeType.includes("xml")
    ) {
      return <FileCode className="h-5 w-5 text-yellow-600" />;
    }

    return <File className="h-5 w-5 text-slate-500" />;
  };

  // Handle resource selection
  const handleSelectResource = (content: CourseContent) => {
    const course = courses.find((c) => c.id === content.courseId);
    if (!course) return;

    // Determine the URL to use
    const resourceUrl =
      content.url ||
      (content.fileKey ? `/api/content/${content.id}/download` : undefined);

    if (!resourceUrl) {
      console.error("No URL available for this resource");
      return;
    }

    onSelectResource({
      id: content.id,
      title: content.title,
      url: resourceUrl,
      courseId: content.courseId,
      courseName: course.title,
    });

    setOpen(false);
  };

  console.log("filteredCourses ",filteredCourses)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center"
          type="button"
        >
          <FileText className="mr-1 h-4 w-4" />
          {buttonLabel}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Browse Course Resources</DialogTitle>
        </DialogHeader>

        <div className="mb-4">
          <div className="relative">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search courses or content..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        <Tabs
          defaultValue="all"
          value={selectedTab}
          onValueChange={setSelectedTab}
          className="flex-1 flex flex-col"
        >
          <TabsList className="grid grid-cols-2">
            <TabsTrigger value="all">All Courses</TabsTrigger>
            <TabsTrigger value="content" disabled={!selectedCourse}>
              {selectedCourse ? "Course Content" : "Select a Course"}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="flex-1 overflow-hidden">
            <ScrollArea className="h-[50vh]">
              {loadingCourses ? (
                <div className="flex justify-center items-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No courses found</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 p-1">
                  {filteredCourses.map((course) => (
                    <Card
                      key={course.id}
                      className={`cursor-pointer hover:border-primary ${selectedCourse === course.id ? "border-primary border-2" : ""}`}
                      onClick={() => {
                        console.log("course",course)
                        setSelectedCourse(course.id);
                        setSelectedTab("content");
                      }}
                    >
                      <CardHeader className="p-4 pb-2">
                        <CardTitle className="text-base flex justify-between">
                          {course.title}
                          {selectedCourse === course.id && (
                            <Check className="h-5 w-5 text-primary" />
                          )}
                        </CardTitle>
                        <CardDescription className="text-xs line-clamp-2">
                          {course.description}
                        </CardDescription>
                      </CardHeader>
                      <CardFooter className="p-4 pt-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="w-full"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedCourse(course.id);
                            setSelectedTab("content");
                          }}
                        >
                          View Content
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>

          <TabsContent value="content" className="flex-1 overflow-hidden">
            <div className="mb-3 flex justify-between items-center">
              <div>
                {selectedCourse && (
                  <span className="text-sm font-medium">
                    Viewing:{" "}
                    {courses.find((c) => c.id === selectedCourse)?.title}
                  </span>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedTab("all")}
              >
                Back to Courses
              </Button>
            </div>

            <ScrollArea className="h-[46vh]">
              {loadingCourseContent ? (
                <div className="flex justify-center items-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : filteredContent.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">
                    No content found in this course
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 p-1">
                  {filteredContent.map((content) => (
                    <Card key={content.id} className="hover:bg-muted/20">
                      <CardHeader className="p-4 pb-2">
                        <div className="flex items-center gap-2">
                          {getFileIcon(content)}
                          <CardTitle className="text-sm">
                            {content.title}
                          </CardTitle>
                        </div>
                        {content.description && (
                          <CardDescription className="text-xs">
                            {content.description}
                          </CardDescription>
                        )}
                      </CardHeader>
                      <CardFooter className="p-4 pt-2">
                        <Button
                          size="sm"
                          variant="default"
                          className="w-full"
                          onClick={() => handleSelectResource(content)}
                        >
                          <LinkIcon className="mr-2 h-4 w-4" />
                          Select Resource
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              )}
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
