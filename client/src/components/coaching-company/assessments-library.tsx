import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Award, 
  Users,
  Clock,
  Search,
  Filter,
  Eye,
  AlertCircle,
  Loader2,
  Target,
  CheckCircle
} from "lucide-react";

export default function AssessmentsLibrary() {
  const [, setLocation] = useLocation();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedType, setSelectedType] = useState("all");

  // Fetch assessments
  const { data: assessmentsResponse, isLoading, error } = useQuery({
    queryKey: ['/api/assessments'],
  });
  const assessments = assessmentsResponse?.data || [];

  // Filter and search assessments
  const filteredAssessments = assessments.filter((assessment: any) => {
    const matchesSearch = assessment.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         assessment.description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = selectedType === "all" || assessment.type === selectedType;
    return matchesSearch && matchesType;
  });

  // Get unique assessment types
  const assessmentTypes = [...new Set(assessments.map((assessment: any) => assessment.type))];

  const renderStats = () => (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <Award className="h-4 w-4 mr-2" />
            Total Assessments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">{assessments.length}</div>
          <p className="text-xs text-muted-foreground">Available assessments</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <Users className="h-4 w-4 mr-2" />
            360° Assessments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {assessments.filter((a: any) => a.is360Assessment).length}
          </div>
          <p className="text-xs text-muted-foreground">Multi-rater feedback</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <Target className="h-4 w-4 mr-2" />
            Self Assessments
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {assessments.filter((a: any) => !a.is360Assessment).length}
          </div>
          <p className="text-xs text-muted-foreground">Individual assessments</p>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center">
            <CheckCircle className="h-4 w-4 mr-2" />
            Active
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold">
            {assessments.filter((a: any) => a.isActive).length}
          </div>
          <p className="text-xs text-muted-foreground">Ready to use</p>
        </CardContent>
      </Card>
    </div>
  );

  const renderFilters = () => (
    <div className="flex flex-col sm:flex-row gap-4 mb-6">
      <div className="flex-1">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search assessments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>
      
      <Select value={selectedType} onValueChange={setSelectedType}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder="Assessment Type" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Types</SelectItem>
          {assessmentTypes.map((type) => (
            <SelectItem key={type} value={type}>
              {type}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );

  const getAssessmentTypeColor = (type: string, is360: boolean) => {
    if (is360) return 'bg-blue-100 text-blue-800';
    switch (type) {
      case 'skill':
        return 'bg-green-100 text-green-800';
      case 'competency':
        return 'bg-purple-100 text-purple-800';
      case 'personality':
        return 'bg-orange-100 text-orange-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-red-600 mb-2">Error Loading Assessments</h3>
        <p className="text-gray-600">Please try again later.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Assessments Library</h2>
          <p className="text-gray-600">Browse and use available assessments in learning paths</p>
        </div>
      </div>

      {renderStats()}
      {renderFilters()}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredAssessments.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Award className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">No assessments found</h3>
            <p className="text-gray-600 mb-4">
              {searchTerm || selectedType !== "all"
                ? "Try adjusting your filters to see more assessments."
                : "No assessments are available in the library yet."}
            </p>
            {(searchTerm || selectedType !== "all") && (
              <Button 
                variant="outline" 
                onClick={() => {
                  setSearchTerm("");
                  setSelectedType("all");
                }}
              >
                Clear Filters
              </Button>
            )}
          </div>
        ) : (
          filteredAssessments.map((assessment: any) => (
            <Card 
              key={assessment.id} 
              className="hover:shadow-md transition-shadow cursor-pointer" 
              onClick={() => setLocation(`/assessments/${assessment.id}`)}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2">
                    <Award className="h-5 w-5 text-purple-600" />
                    <div>
                      <CardTitle className="text-lg">{assessment.title}</CardTitle>
                      <CardDescription className="mt-1">{assessment.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1">
                    <Badge className={getAssessmentTypeColor(assessment.type, assessment.is360Assessment)}>
                      {assessment.is360Assessment ? '360°' : assessment.type?.toUpperCase()}
                    </Badge>
                    {assessment.isActive && (
                      <Badge variant="outline" className="text-xs">
                        Active
                      </Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-600">
                    <Target className="h-4 w-4 mr-2" />
                    Passing Score: {assessment.passingScore}%
                  </div>
                  
                  {assessment.duration && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Clock className="h-4 w-4 mr-2" />
                      {assessment.duration} minutes
                    </div>
                  )}
                  
                  {assessment.questions && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Filter className="h-4 w-4 mr-2" />
                      {assessment.questions.length} questions
                    </div>
                  )}
                  
                  {assessment.is360Assessment && assessment.maxRespondents && (
                    <div className="flex items-center text-sm text-gray-600">
                      <Users className="h-4 w-4 mr-2" />
                      Max {assessment.maxRespondents} respondents
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between pt-4">
                    <div className="text-sm text-gray-500">
                      {assessment.skillIds?.length > 0 && (
                        <span>{assessment.skillIds.length} skills assessed</span>
                      )}
                    </div>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLocation(`/assessments/${assessment.id}`);
                      }}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      View Details
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}