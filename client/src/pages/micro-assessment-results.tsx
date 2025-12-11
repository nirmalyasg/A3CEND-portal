import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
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
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Brain,
  Target,
  TrendingUp,
  Users,
  ArrowLeft,
  FileText,
  Calendar,
  CheckCircle,
  BarChart3,
  ClipboardList,
  PieChart,
  Lightbulb,
  RefreshCw,
  Printer,
} from "lucide-react";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
} from "recharts";

interface ResponseData {
  questionIndex: number;
  response: string | number;
  dimensionId?: number;
  scoreValue?: number;
}

interface DimensionScore {
  dimensionId: number;
  dimensionName: string;
  rawScore: number;
  normalizedScore: number;
  interpretation: "low" | "medium" | "high";
  questionsAnswered: number;
}

interface DimensionResult {
  dimensionScores: DimensionScore[];
  overallScore: number;
  completedAt: string;
  responseData?: ResponseData[];
}

interface AssessmentQuestion {
  id: number;
  question: string;
  type: string;
  options?: string[];
}

interface MicroAssessmentResults {
  assessment: {
    id: number;
    title: string;
    description: string;
    questions?: AssessmentQuestion[];
  };
  config: {
    id: number;
    title: string;
    selectedFrameworks: number[];
    autoAnalyze: boolean;
    evaluationModel?: {
      scoringMode?: string;
      frameworkId?: number;
    } | null;
  };
  analysis: {
    id: number;
    analysisResult: any;
    insightsSummary: string | null;
    llmModel: string | null;
    confidenceScore: number | null;
    processingStatus: string;
    createdAt: string;
    strengths: any;
    growthAreas: any;
    recommendations: any;
  };
  dimensionResult: DimensionResult | null;
  questions: AssessmentQuestion[];
  generatedAt: string;
}

const COLORS = ['#0d9488', '#6366f1', '#f59e0b', '#10b981', '#ec4899', '#8b5cf6', '#06b6d4', '#f97316'];

export default function MicroAssessmentResults() {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const radarChartRef = useRef<HTMLDivElement>(null);
  const barChartRef = useRef<HTMLDivElement>(null);
  const dimensionDetailsRef = useRef<HTMLDivElement>(null);

  const { data: resultsResponse, isLoading, error } = useQuery<{
    success: boolean;
    data: MicroAssessmentResults;
  }>({
    queryKey: [`/api/micro-assessment/results/${assessmentId}`],
    enabled: !!assessmentId && !!user,
  });

  const resultsData = resultsResponse?.data;

  const parseAnalysisContent = (content: string) => {
    const sections = {
      summary: "",
      strengths: [] as string[],
      developmentAreas: [] as string[],
      recommendations: [] as string[],
      frameworks: [] as string[],
    };

    if (!content) return sections;

    const lines = content.split('\n').filter(line => line.trim());
    let currentSection = '';
    
    lines.forEach(line => {
      const lowerLine = line.toLowerCase().trim();
      const cleanLine = line.replace(/^[#*\s]+/, '').trim();
      
      if (lowerLine.includes('summary') || lowerLine.includes('overall assessment') || lowerLine.includes('overview')) {
        currentSection = 'summary';
        return;
      } else if (lowerLine.includes('strength') || lowerLine.includes('positive') || lowerLine.includes('excels') || lowerLine.includes('high-performing')) {
        currentSection = 'strengths';
        return;
      } else if (lowerLine.includes('development') || lowerLine.includes('growth') || lowerLine.includes('improvement') || lowerLine.includes('challenge') || lowerLine.includes('area for') || lowerLine.includes('weakness') || lowerLine.includes('low-scoring')) {
        currentSection = 'developmentAreas';
        return;
      } else if (lowerLine.includes('recommendation') || lowerLine.includes('suggestion') || lowerLine.includes('action') || lowerLine.includes('next step')) {
        currentSection = 'recommendations';
        return;
      } else if (lowerLine.includes('framework') || lowerLine.includes('methodology')) {
        currentSection = 'frameworks';
        return;
      }

      const isBulletPoint = /^[\•\-\*\d\.]+\s/.test(line.trim()) || line.trim().startsWith('- ') || line.trim().startsWith('* ');
      const bulletContent = line.replace(/^[\•\-\*\d\.\s]+/, '').trim();
      
      if (currentSection === 'summary' && cleanLine && !sections.summary) {
        sections.summary = cleanLine;
      } else if (currentSection === 'strengths' && (isBulletPoint || cleanLine) && bulletContent) {
        sections.strengths.push(bulletContent);
      } else if (currentSection === 'developmentAreas' && (isBulletPoint || cleanLine) && bulletContent) {
        sections.developmentAreas.push(bulletContent);
      } else if (currentSection === 'recommendations' && (isBulletPoint || cleanLine) && bulletContent) {
        sections.recommendations.push(bulletContent);
      } else if (currentSection === 'frameworks' && cleanLine) {
        sections.frameworks.push(cleanLine);
      }
    });

    if (!sections.summary && !sections.strengths.length && !sections.developmentAreas.length) {
      sections.summary = content.substring(0, 500) + (content.length > 500 ? '...' : '');
    }

    return sections;
  };
  
  const getBackendParsedContent = () => {
    const analysis = resultsData?.analysis;
    if (!analysis) return null;
    
    const strengths: string[] = [];
    const developmentAreas: string[] = [];
    const recommendations: string[] = [];
    
    if (analysis.strengths) {
      if (Array.isArray(analysis.strengths)) {
        strengths.push(...analysis.strengths);
      } else if (typeof analysis.strengths === 'string') {
        strengths.push(...analysis.strengths.split('\n').filter(s => s.trim()));
      }
    }
    
    if (analysis.growthAreas) {
      if (Array.isArray(analysis.growthAreas)) {
        developmentAreas.push(...analysis.growthAreas);
      } else if (typeof analysis.growthAreas === 'string') {
        developmentAreas.push(...analysis.growthAreas.split('\n').filter(s => s.trim()));
      }
    }
    
    if (analysis.recommendations) {
      if (Array.isArray(analysis.recommendations)) {
        recommendations.push(...analysis.recommendations);
      } else if (typeof analysis.recommendations === 'string') {
        recommendations.push(...analysis.recommendations.split('\n').filter(s => s.trim()));
      }
    }
    
    return { strengths, developmentAreas, recommendations };
  };

  if (isLoading) {
    return (
      <ModernDashboardLayout>
        <div className="flex justify-center items-center min-h-screen">
          <LoadingSpinner size="lg" />
          <span className="ml-2 text-lg">Loading analysis results...</span>
        </div>
      </ModernDashboardLayout>
    );
  }

  if (error || !resultsData) {
    return (
      <ModernDashboardLayout>
        <div className="p-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">Results Not Found</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">
                The analysis results for this assessment could not be found or are still being processed.
              </p>
              <div className="space-x-4">
                <Button onClick={() => navigate("/assessments")}>
                  Back to Assessments
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => window.location.reload()}
                >
                  Refresh Results
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </ModernDashboardLayout>
    );
  }

  const getAnalysisText = () => {
    const result = resultsData.analysis.analysisResult;
    if (!result) return resultsData.analysis.insightsSummary || "";
    if (typeof result === "string") return result;
    if (typeof result === "object") {
      if (result.overallProfile) return result.overallProfile;
      return JSON.stringify(result, null, 2);
    }
    return "";
  };
  
  const parsedContent = parseAnalysisContent(getAnalysisText());
  const backendContent = getBackendParsedContent();
  const dimensionScoresData = resultsData.dimensionResult?.dimensionScores || [];
  
  const replacePlaceholders = (text: string): string => {
    if (!text) return text;
    
    const userName = user?.firstName || user?.fullName || user?.email?.split('@')[0] || 'the user';
    
    let result = text;
    
    result = result.replace(/\{\{userName\}\}/gi, userName);
    result = result.replace(/\{userName\}/gi, userName);
    result = result.replace(/\{\{username\}\}/gi, userName);
    result = result.replace(/\{username\}/gi, userName);
    
    const highScores = dimensionScoresData.filter(d => d.interpretation === 'high' || d.normalizedScore >= 70);
    const lowScores = dimensionScoresData.filter(d => d.interpretation === 'low' || d.normalizedScore < 50);
    const allDimensions = dimensionScoresData.map(d => d.dimensionName);
    
    let strengthIndex = 0;
    let developmentIndex = 0;
    let generalIndex = 0;
    
    const lines = result.split('\n');
    const processedLines = lines.map(line => {
      const isStrengthLine = /strength|high|strong|excels|positive/i.test(line);
      const isDevelopmentLine = /development|growth|improvement|challenge|weakness|low|below/i.test(line);
      
      return line.replace(/\[Trait Name\]\*?\*?:?/gi, () => {
        let dimensionName = 'This dimension';
        
        if (isStrengthLine && highScores.length > 0) {
          dimensionName = highScores[strengthIndex % highScores.length]?.dimensionName || 'This dimension';
          strengthIndex++;
        } else if (isDevelopmentLine && lowScores.length > 0) {
          dimensionName = lowScores[developmentIndex % lowScores.length]?.dimensionName || 'This dimension';
          developmentIndex++;
        } else if (allDimensions.length > 0) {
          dimensionName = allDimensions[generalIndex % allDimensions.length] || 'This dimension';
          generalIndex++;
        }
        
        return dimensionName + ':';
      });
    });
    
    result = processedLines.join('\n');
    result = result.replace(/\[trait-specific behavior\]/gi, 'performance in this area');
    
    return result;
  };

  const getDevelopmentAreasFromDimensions = () => {
    const lowScoreDimensions = dimensionScoresData
      .filter(d => d.interpretation === 'low' || d.normalizedScore < 50)
      .sort((a, b) => a.normalizedScore - b.normalizedScore)
      .slice(0, 3);
    
    if (lowScoreDimensions.length === 0 && dimensionScoresData.length > 0) {
      const sorted = [...dimensionScoresData].sort((a, b) => a.normalizedScore - b.normalizedScore);
      return sorted.slice(0, 2).map(d => 
        `${d.dimensionName} (${Math.round(d.normalizedScore)}%) - Focus on improving this area to strengthen overall performance.`
      );
    }
    
    return lowScoreDimensions.map(d => 
      `${d.dimensionName} (${Math.round(d.normalizedScore)}%) - This dimension shows room for significant improvement.`
    );
  };

  const getStrengthsFromDimensions = () => {
    const highScoreDimensions = dimensionScoresData
      .filter(d => d.interpretation === 'high' || d.normalizedScore >= 70)
      .sort((a, b) => b.normalizedScore - a.normalizedScore)
      .slice(0, 3);
    
    return highScoreDimensions.map(d => 
      `${d.dimensionName} (${Math.round(d.normalizedScore)}%) - Strong performance in this area.`
    );
  };
  
  const mergedStrengths = backendContent?.strengths.length 
    ? backendContent.strengths 
    : parsedContent.strengths.length 
      ? parsedContent.strengths 
      : getStrengthsFromDimensions();
  
  const mergedDevelopmentAreas = backendContent?.developmentAreas.length 
    ? backendContent.developmentAreas 
    : parsedContent.developmentAreas.length 
      ? parsedContent.developmentAreas 
      : getDevelopmentAreasFromDimensions();
  
  const analysisContent = {
    summary: replacePlaceholders(parsedContent.summary),
    strengths: mergedStrengths.map(s => replacePlaceholders(s)),
    developmentAreas: mergedDevelopmentAreas.map(s => replacePlaceholders(s)),
    recommendations: (backendContent?.recommendations.length ? backendContent.recommendations : parsedContent.recommendations).map(s => replacePlaceholders(s)),
    frameworks: parsedContent.frameworks,
  };

  const getInterpretationStyle = (interpretation: "low" | "medium" | "high") => {
    switch (interpretation) {
      case "high":
        return { bg: "bg-green-100", text: "text-green-700", bar: "bg-green-500", color: "#10b981" };
      case "medium":
        return { bg: "bg-yellow-100", text: "text-yellow-700", bar: "bg-yellow-500", color: "#f59e0b" };
      case "low":
        return { bg: "bg-red-100", text: "text-red-700", bar: "bg-red-500", color: "#ef4444" };
    }
  };

  const dimensionScores = resultsData.dimensionResult?.dimensionScores || [];
  const responseData = resultsData.dimensionResult?.responseData || [];
  const questions = resultsData.questions || resultsData.assessment.questions || [];

  const radarData = dimensionScores.map(score => ({
    dimension: score.dimensionName.length > 15 
      ? score.dimensionName.substring(0, 12) + '...' 
      : score.dimensionName,
    fullName: score.dimensionName,
    score: Math.round(score.normalizedScore),
    fullMark: 100,
  }));

  const barData = dimensionScores.map(score => ({
    name: score.dimensionName.length > 20 
      ? score.dimensionName.substring(0, 17) + '...' 
      : score.dimensionName,
    fullName: score.dimensionName,
    score: Math.round(score.normalizedScore),
    interpretation: score.interpretation,
  }));

  const handleGeneratePDF = async () => {
    setIsGeneratingPDF(true);
    
    await new Promise(resolve => setTimeout(resolve, 500));
    
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - 2 * margin;
      let yPosition = margin;

      const checkPageBreak = (neededHeight: number) => {
        if (yPosition + neededHeight > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
          return true;
        }
        return false;
      };

      const drawSectionHeader = (title: string, color: [number, number, number] = [0, 0, 0]) => {
        checkPageBreak(15);
        pdf.setFontSize(14);
        pdf.setTextColor(...color);
        pdf.text(title, margin, yPosition);
        yPosition += 2;
        pdf.setDrawColor(...color);
        pdf.setLineWidth(0.5);
        pdf.line(margin, yPosition, margin + 50, yPosition);
        yPosition += 8;
      };

      pdf.setFillColor(13, 148, 136);
      pdf.rect(0, 0, pageWidth, 35, 'F');
      
      pdf.setFontSize(22);
      pdf.setTextColor(255, 255, 255);
      pdf.text(resultsData.assessment.title, margin, 20);
      
      pdf.setFontSize(10);
      pdf.text(`Assessment Results Report`, margin, 28);
      
      yPosition = 45;

      pdf.setFontSize(9);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, margin, yPosition);
      pdf.text(`User: ${resultsData.config.title}`, pageWidth - margin - 60, yPosition);
      yPosition += 12;

      if (dimensionScores.length > 0 && resultsData.dimensionResult && (resultsData.dimensionResult.overallScore ?? 0) > 0) {
        pdf.setFillColor(240, 253, 250);
        pdf.roundedRect(margin, yPosition, contentWidth, 25, 3, 3, 'F');
        
        pdf.setFontSize(11);
        pdf.setTextColor(100, 100, 100);
        pdf.text('Overall Score', margin + 5, yPosition + 10);
        
        pdf.setFontSize(28);
        pdf.setTextColor(13, 148, 136);
        pdf.text(`${Math.round(resultsData.dimensionResult.overallScore ?? 0)}%`, margin + 5, yPosition + 22);
        
        pdf.setFontSize(9);
        pdf.setTextColor(100, 100, 100);
        pdf.text(`Based on ${dimensionScores.length} dimensions`, margin + 45, yPosition + 22);
        
        yPosition += 32;
      }

      if (dimensionScores.length > 0) {
        drawSectionHeader('Dimension Scores', [13, 148, 136]);
        
        for (const dimension of dimensionScores) {
          checkPageBreak(18);
          
          pdf.setFontSize(10);
          pdf.setTextColor(40, 40, 40);
          const truncatedName = dimension.dimensionName.length > 35 
            ? dimension.dimensionName.substring(0, 32) + '...' 
            : dimension.dimensionName;
          pdf.text(truncatedName, margin, yPosition);
          
          if (dimension.interpretation === 'high') {
            pdf.setTextColor(16, 185, 129);
          } else if (dimension.interpretation === 'medium') {
            pdf.setTextColor(245, 158, 11);
          } else {
            pdf.setTextColor(239, 68, 68);
          }
          pdf.text(`${Math.round(dimension.normalizedScore)}%`, pageWidth - margin - 15, yPosition);
          
          yPosition += 5;
          
          const barWidth = contentWidth - 20;
          pdf.setFillColor(229, 231, 235);
          pdf.roundedRect(margin, yPosition, barWidth, 4, 2, 2, 'F');
          
          if (dimension.interpretation === 'high') {
            pdf.setFillColor(16, 185, 129);
          } else if (dimension.interpretation === 'medium') {
            pdf.setFillColor(245, 158, 11);
          } else {
            pdf.setFillColor(239, 68, 68);
          }
          const fillWidth = (dimension.normalizedScore / 100) * barWidth;
          if (fillWidth > 0) {
            pdf.roundedRect(margin, yPosition, fillWidth, 4, 2, 2, 'F');
          }
          
          yPosition += 10;
        }
        yPosition += 5;
      }

      if (analysisContent.strengths.length > 0 || analysisContent.developmentAreas.length > 0) {
        checkPageBreak(50);
        
        const colWidth = (contentWidth - 10) / 2;
        const startY = yPosition;
        
        if (analysisContent.strengths.length > 0) {
          pdf.setFontSize(11);
          pdf.setTextColor(22, 163, 74);
          pdf.text('Key Strengths', margin, yPosition);
          yPosition += 7;
          
          pdf.setFontSize(9);
          pdf.setTextColor(60, 60, 60);
          for (const strength of analysisContent.strengths.slice(0, 4)) {
            const lines = pdf.splitTextToSize(`• ${strength}`, colWidth - 5);
            for (const line of lines.slice(0, 2)) {
              pdf.text(line, margin, yPosition);
              yPosition += 4;
            }
          }
        }
        
        const strengthEndY = yPosition;
        yPosition = startY;
        
        if (analysisContent.developmentAreas.length > 0) {
          pdf.setFontSize(11);
          pdf.setTextColor(234, 88, 12);
          pdf.text('Development Areas', margin + colWidth + 10, yPosition);
          yPosition += 7;
          
          pdf.setFontSize(9);
          pdf.setTextColor(60, 60, 60);
          for (const area of analysisContent.developmentAreas.slice(0, 4)) {
            const lines = pdf.splitTextToSize(`• ${area}`, colWidth - 5);
            for (const line of lines.slice(0, 2)) {
              pdf.text(line, margin + colWidth + 10, yPosition);
              yPosition += 4;
            }
          }
        }
        
        yPosition = Math.max(strengthEndY, yPosition) + 10;
      }

      if (dimensionScores.length > 0 && radarChartRef.current) {
        pdf.addPage();
        yPosition = margin;
        
        pdf.setFillColor(99, 102, 241);
        pdf.rect(0, 0, pageWidth, 25, 'F');
        pdf.setFontSize(16);
        pdf.setTextColor(255, 255, 255);
        pdf.text('Charts & Visual Analysis', margin, 16);
        yPosition = 35;

        try {
          const radarCanvas = await html2canvas(radarChartRef.current, {
            backgroundColor: '#ffffff',
            scale: 2,
            logging: false,
            useCORS: true,
          });
          const radarImgData = radarCanvas.toDataURL('image/png');
          const imgWidth = contentWidth;
          const imgHeight = (radarCanvas.height / radarCanvas.width) * imgWidth;
          
          pdf.addImage(radarImgData, 'PNG', margin, yPosition, imgWidth, Math.min(imgHeight, 85));
          yPosition += Math.min(imgHeight, 85) + 10;

          if (barChartRef.current) {
            checkPageBreak(90);
            
            const barCanvas = await html2canvas(barChartRef.current, {
              backgroundColor: '#ffffff',
              scale: 2,
              logging: false,
              useCORS: true,
            });
            const barImgData = barCanvas.toDataURL('image/png');
            const barImgHeight = (barCanvas.height / barCanvas.width) * imgWidth;
            
            pdf.addImage(barImgData, 'PNG', margin, yPosition, imgWidth, Math.min(barImgHeight, 85));
            yPosition += Math.min(barImgHeight, 85) + 10;
          }

          if (dimensionDetailsRef.current) {
            pdf.addPage();
            yPosition = margin;
            
            pdf.setFillColor(124, 58, 237);
            pdf.rect(0, 0, pageWidth, 25, 'F');
            pdf.setFontSize(16);
            pdf.setTextColor(255, 255, 255);
            pdf.text('Detailed Dimension Analysis', margin, 16);
            yPosition = 35;

            const detailsCanvas = await html2canvas(dimensionDetailsRef.current, {
              backgroundColor: '#ffffff',
              scale: 2,
              logging: false,
              useCORS: true,
            });
            const detailsImgData = detailsCanvas.toDataURL('image/png');
            const detailsImgHeight = (detailsCanvas.height / detailsCanvas.width) * imgWidth;
            
            pdf.addImage(detailsImgData, 'PNG', margin, yPosition, imgWidth, Math.min(detailsImgHeight, 230));
            yPosition += Math.min(detailsImgHeight, 230) + 10;
          }
        } catch (chartError) {
          console.error('Error capturing charts:', chartError);
        }
      }

      if (getAnalysisText()) {
        pdf.addPage();
        yPosition = margin;
        
        pdf.setFillColor(13, 148, 136);
        pdf.rect(0, 0, pageWidth, 25, 'F');
        pdf.setFontSize(16);
        pdf.setTextColor(255, 255, 255);
        pdf.text('Detailed AI Analysis', margin, 16);
        yPosition = 35;
        
        pdf.setFontSize(10);
        pdf.setTextColor(50, 50, 50);
        const analysisText = replacePlaceholders(getAnalysisText()).replace(/[#*]/g, '').trim();
        const splitAnalysis = pdf.splitTextToSize(analysisText, contentWidth);
        
        for (const line of splitAnalysis) {
          checkPageBreak(6);
          pdf.text(line, margin, yPosition);
          yPosition += 5;
        }
      }

      if (analysisContent.recommendations.length > 0) {
        checkPageBreak(40);
        yPosition += 10;
        
        drawSectionHeader('Recommendations', [124, 58, 237]);
        
        pdf.setFontSize(10);
        pdf.setTextColor(60, 60, 60);
        analysisContent.recommendations.slice(0, 5).forEach((rec, idx) => {
          checkPageBreak(15);
          const recLines = pdf.splitTextToSize(`${idx + 1}. ${rec}`, contentWidth);
          for (const line of recLines) {
            pdf.text(line, margin, yPosition);
            yPosition += 5;
          }
          yPosition += 3;
        });
      }

      const pageCount = pdf.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(8);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`Page ${i} of ${pageCount}`, pageWidth - margin - 20, pageHeight - 10);
        pdf.text('A3cend Assessment Platform', margin, pageHeight - 10);
      }

      const fileName = `${resultsData.assessment.title.replace(/[^a-zA-Z0-9]/g, '_')}_Results.pdf`;
      pdf.save(fileName);
    } catch (error) {
      console.error('Error generating PDF:', error);
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  return (
    <ModernDashboardLayout>
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6">
            <Button 
              variant="ghost" 
              onClick={() => navigate("/assessments")}
              className="mb-4"
              data-testid="button-back-assessments"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Assessments
            </Button>
            
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                  <Brain className="h-8 w-8 text-teal-600" />
                  Analysis Results
                </h1>
                <p className="text-gray-600 mt-2">
                  AI-powered psychological assessment analysis for "{resultsData.assessment.title}"
                </p>
              </div>
              <div className="text-right">
                <Badge className="bg-green-100 text-green-800" data-testid="badge-status">
                  <CheckCircle className="mr-1 h-3 w-3" />
                  {resultsData.analysis.processingStatus}
                </Badge>
                <p className="text-sm text-gray-500 mt-2">
                  <Calendar className="inline mr-1 h-3 w-3" />
                  {new Date(resultsData.analysis.createdAt).toLocaleDateString()} at{' '}
                  {new Date(resultsData.analysis.createdAt).toLocaleTimeString()}
                </p>
              </div>
            </div>
          </div>

          <Tabs defaultValue="overview" className="w-full">
            <TabsList className="grid w-full grid-cols-3 mb-6">
              <TabsTrigger value="overview" className="flex items-center gap-2" data-testid="tab-overview">
                <PieChart className="h-4 w-4" />
                Overview
              </TabsTrigger>
              <TabsTrigger value="charts" className="flex items-center gap-2" data-testid="tab-charts">
                <BarChart3 className="h-4 w-4" />
                Charts & Analysis
              </TabsTrigger>
              <TabsTrigger value="responses" className="flex items-center gap-2" data-testid="tab-responses">
                <ClipboardList className="h-4 w-4" />
                Your Responses
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                  {/* Only show Overall Score when we have valid dimension data */}
                  {dimensionScores.length > 0 && 
                   resultsData.dimensionResult && 
                   resultsData.config?.evaluationModel?.scoringMode !== 'style_preference' &&
                   (resultsData.dimensionResult.overallScore ?? 0) > 0 && (
                    <Card className="bg-gradient-to-br from-teal-50 to-purple-50" data-testid="card-overall-score">
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium text-gray-600 mb-1">Overall Score</p>
                            <p className="text-5xl font-bold text-teal-700" data-testid="text-overall-score">
                              {Math.round(resultsData.dimensionResult.overallScore ?? 0)}%
                            </p>
                            <p className="text-sm text-gray-500 mt-2">
                              Based on {dimensionScores.length} dimension{dimensionScores.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                          <div className="w-32 h-32 relative" data-testid="chart-circular-progress">
                            <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                stroke="#e5e7eb"
                                strokeWidth="10"
                                fill="none"
                              />
                              <circle
                                cx="50"
                                cy="50"
                                r="40"
                                stroke="#0d9488"
                                strokeWidth="10"
                                fill="none"
                                strokeLinecap="round"
                                strokeDasharray={`${(resultsData.dimensionResult.overallScore ?? 0) * 2.51} 251`}
                              />
                            </svg>
                            <span className="absolute inset-0 flex items-center justify-center text-2xl font-bold text-teal-700">
                              {Math.round(resultsData.dimensionResult.overallScore ?? 0)}%
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {analysisContent.summary && (
                    <Card data-testid="card-summary">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-5 w-5 text-teal-600" />
                          Overall Assessment Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="prose prose-sm max-w-none text-gray-700 leading-relaxed">
                          <ReactMarkdown>{analysisContent.summary}</ReactMarkdown>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {analysisContent.strengths.length > 0 && (
                      <Card className="border-l-4 border-l-green-500" data-testid="card-strengths">
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-green-700 text-lg">
                            <TrendingUp className="h-5 w-5" />
                            Key Strengths
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisContent.strengths.slice(0, 3).map((strength, index) => (
                              <li key={index} className="flex items-start gap-2 text-sm">
                                <CheckCircle className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{strength}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}

                    {analysisContent.developmentAreas.length > 0 && (
                      <Card className="border-l-4 border-l-orange-500" data-testid="card-development-areas">
                        <CardHeader className="pb-3">
                          <CardTitle className="flex items-center gap-2 text-orange-700 text-lg">
                            <Target className="h-5 w-5" />
                            Development Areas
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <ul className="space-y-2">
                            {analysisContent.developmentAreas.slice(0, 3).map((area, index) => (
                              <li key={index} className="flex items-start gap-2 text-sm">
                                <Lightbulb className="h-4 w-4 text-orange-500 mt-0.5 flex-shrink-0" />
                                <span className="text-gray-700">{area}</span>
                              </li>
                            ))}
                          </ul>
                        </CardContent>
                      </Card>
                    )}
                  </div>

                  {analysisContent.recommendations.length > 0 && (
                    <Card data-testid="card-recommendations">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-purple-700">
                          <Users className="h-5 w-5" />
                          Actionable Recommendations
                        </CardTitle>
                        <CardDescription>
                          Specific steps for development and growth
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <ul className="space-y-3">
                          {analysisContent.recommendations.map((recommendation, index) => (
                            <li key={index} className="flex items-start gap-3">
                              <div className="w-6 h-6 bg-purple-100 rounded-full flex items-center justify-center flex-shrink-0">
                                <span className="text-xs font-semibold text-purple-700">{index + 1}</span>
                              </div>
                              <span className="text-gray-700">{recommendation}</span>
                            </li>
                          ))}
                        </ul>
                      </CardContent>
                    </Card>
                  )}

                  {!analysisContent.summary && analysisContent.strengths.length === 0 && (
                    <Card data-testid="card-raw-analysis">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <Brain className="h-5 w-5 text-teal-600" />
                          Complete Analysis
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="prose prose-sm max-w-none text-gray-700">
                          <ReactMarkdown>{replacePlaceholders(getAnalysisText())}</ReactMarkdown>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>

                <div className="space-y-6">
                  <Card data-testid="card-assessment-details">
                    <CardHeader>
                      <CardTitle className="text-lg">Assessment Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <p className="text-sm font-medium text-gray-600">Assessment</p>
                        <p className="text-sm text-gray-900">{resultsData.assessment.title}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-600">Configuration</p>
                        <p className="text-sm text-gray-900">{resultsData.config.title}</p>
                      </div>
                      <Separator />
                      {resultsData.analysis.llmModel && (
                        <div>
                          <p className="text-sm font-medium text-gray-600">AI Model</p>
                          <p className="text-sm text-gray-900">{resultsData.analysis.llmModel}</p>
                        </div>
                      )}
                      {resultsData.analysis.confidenceScore != null && (
                        <div>
                          <p className="text-sm font-medium text-gray-600">Confidence Score</p>
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-teal-600 h-2 rounded-full" 
                                style={{ width: `${(resultsData.analysis.confidenceScore ?? 0) * 100}%` }}
                              />
                            </div>
                            <span className="text-sm text-gray-900">
                              {Math.round((resultsData.analysis.confidenceScore ?? 0) * 100)}%
                            </span>
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card data-testid="card-actions">
                    <CardHeader>
                      <CardTitle className="text-lg">Actions</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <Button 
                        onClick={() => navigate(`/micro-assessment/take/${assessmentId}?retake=true`)} 
                        variant="outline" 
                        className="w-full"
                        data-testid="button-retake"
                      >
                        <RefreshCw className="mr-2 h-4 w-4" />
                        Retake Assessment
                      </Button>
                      <Button 
                        onClick={handleGeneratePDF} 
                        variant="outline" 
                        className="w-full"
                        disabled={isGeneratingPDF}
                        data-testid="button-print"
                      >
                        {isGeneratingPDF ? (
                          <>
                            <LoadingSpinner size="sm" className="mr-2" />
                            Generating PDF...
                          </>
                        ) : (
                          <>
                            <Printer className="mr-2 h-4 w-4" />
                            Download PDF Report
                          </>
                        )}
                      </Button>
                      <Button 
                        onClick={() => navigate("/assessments")} 
                        className="w-full bg-teal-600 hover:bg-teal-700"
                        data-testid="button-view-all"
                      >
                        View All Assessments
                      </Button>
                    </CardContent>
                  </Card>

                  {analysisContent.frameworks.length > 0 && (
                    <Card data-testid="card-frameworks">
                      <CardHeader>
                        <CardTitle className="text-lg">Analysis Frameworks</CardTitle>
                        <CardDescription>
                          Psychological frameworks used in this analysis
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {analysisContent.frameworks.map((framework, index) => (
                            <Badge key={index} variant="outline" className="text-xs">
                              {framework}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="charts">
              <div className="space-y-6">
                {dimensionScores.length > 0 && (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Card data-testid="card-radar-chart">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <PieChart className="h-5 w-5 text-purple-600" />
                            Dimension Radar
                          </CardTitle>
                          <CardDescription>
                            Visual representation of your scores across all dimensions
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                <PolarGrid />
                                <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11 }} />
                                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                                <Radar
                                  name="Score"
                                  dataKey="score"
                                  stroke="#0d9488"
                                  fill="#0d9488"
                                  fillOpacity={0.5}
                                />
                                <Tooltip 
                                  formatter={(value: number, name: string, props: any) => [
                                    `${value}%`, 
                                    props.payload.fullName
                                  ]}
                                />
                              </RadarChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>

                      <Card data-testid="card-bar-chart">
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <BarChart3 className="h-5 w-5 text-teal-600" />
                            Score Distribution
                          </CardTitle>
                          <CardDescription>
                            Compare your performance across dimensions
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart data={barData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" />
                                <XAxis type="number" domain={[0, 100]} />
                                <YAxis 
                                  dataKey="name" 
                                  type="category" 
                                  width={100}
                                  tick={{ fontSize: 11 }}
                                />
                                <Tooltip 
                                  formatter={(value: number, name: string, props: any) => [
                                    `${value}%`, 
                                    props.payload.fullName
                                  ]}
                                />
                                <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                                  {barData.map((entry, index) => (
                                    <Cell 
                                      key={`cell-${index}`} 
                                      fill={getInterpretationStyle(entry.interpretation as any).color}
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    <Card data-testid="card-dimension-details">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <BarChart3 className="h-5 w-5 text-purple-600" />
                          Detailed Dimension Scores
                        </CardTitle>
                        <CardDescription>
                          Your performance across key psychological dimensions
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                          {dimensionScores.map((dimension, index) => {
                            const style = getInterpretationStyle(dimension.interpretation);
                            const normalizedScore = dimension.normalizedScore ?? 0;
                            return (
                              <div
                                key={dimension.dimensionId}
                                className={`p-4 rounded-lg border-2 ${style.bg} border-opacity-50`}
                                style={{ borderColor: style.color }}
                                data-testid={`card-dimension-${dimension.dimensionId}`}
                              >
                                <div className="flex items-center justify-between mb-3">
                                  <h4 className="font-semibold text-gray-900 text-sm" data-testid={`text-dimension-name-${dimension.dimensionId}`}>
                                    {dimension.dimensionName}
                                  </h4>
                                  <Badge className={`${style.bg} ${style.text} capitalize text-xs`} data-testid={`badge-interpretation-${dimension.dimensionId}`}>
                                    {dimension.interpretation}
                                  </Badge>
                                </div>
                                <div className="space-y-2">
                                  <div className="flex items-center gap-2">
                                    <div className="flex-1 h-3 bg-gray-200 rounded-full overflow-hidden">
                                      <div
                                        className={`h-full ${style.bar} transition-all duration-500`}
                                        style={{ width: `${normalizedScore}%` }}
                                      />
                                    </div>
                                    <span className="text-lg font-bold min-w-[3.5rem] text-right" style={{ color: style.color }} data-testid={`text-normalized-score-${dimension.dimensionId}`}>
                                      {normalizedScore.toFixed(0)}%
                                    </span>
                                  </div>
                                  <div className="flex justify-between text-xs text-gray-500">
                                    <span data-testid={`text-raw-score-${dimension.dimensionId}`}>Raw: {dimension.rawScore?.toFixed(2) || 'N/A'}</span>
                                    <span data-testid={`text-questions-count-${dimension.dimensionId}`}>{dimension.questionsAnswered ?? 0} questions</span>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}

                {dimensionScores.length === 0 && (
                  <Card>
                    <CardContent className="py-12 text-center">
                      <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">Charts Not Available</h3>
                      <p className="text-gray-600 max-w-md mx-auto">
                        This assessment uses AI-powered analysis without dimension scoring. 
                        View the <span className="text-teal-600 font-medium">Overview</span> tab to see your personalized insights and recommendations.
                      </p>
                      <Button 
                        variant="outline" 
                        className="mt-4"
                        onClick={() => {
                          const overviewTab = document.querySelector('[value="overview"]') as HTMLElement;
                          if (overviewTab) overviewTab.click();
                        }}
                      >
                        Go to Overview
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="responses">
              <Card data-testid="card-responses">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-teal-600" />
                    Your Assessment Responses
                  </CardTitle>
                  <CardDescription>
                    Review all your answers from this assessment
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {responseData.length > 0 ? (
                    <div className="space-y-4">
                      {responseData.map((response, index) => {
                        const questionText = questions[response.questionIndex]?.question || 
                                           questions[index]?.question || 
                                           null;
                        
                        return (
                          <div 
                            key={index} 
                            className="border rounded-lg p-4 bg-gray-50 hover:bg-gray-100 transition-colors"
                            data-testid={`response-item-${index}`}
                          >
                            <p className="font-medium text-gray-900 mb-2">
                              <span className="text-teal-600 mr-2">Q{response.questionIndex + 1}.</span>
                              {questionText || "Assessment question"}
                            </p>
                            <div className="mt-2 pl-6">
                              <div className="flex items-center gap-2">
                                <CheckCircle className="h-4 w-4 text-teal-600 flex-shrink-0" />
                                <span className="text-teal-700 font-medium">
                                  {response.response ?? "No response recorded"}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : questions.length > 0 ? (
                    <div className="space-y-4">
                      {questions.map((question, index) => (
                        <div 
                          key={question.id || index} 
                          className="border rounded-lg p-4 bg-gray-50"
                          data-testid={`response-item-${index}`}
                        >
                          <p className="font-medium text-gray-900 mb-2">
                            <span className="text-teal-600 mr-2">Q{index + 1}.</span>
                            {question.question}
                          </p>
                          <div className="mt-2 pl-6 text-gray-500 italic">
                            Response not recorded
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="py-12 text-center">
                      <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No Response Data Available</h3>
                      <p className="text-gray-600">
                        Your individual responses are not available for this assessment. 
                        This may be because the assessment was completed before response tracking was enabled.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      {/* Hidden section for PDF capture - always rendered */}
      {dimensionScores.length > 0 && (
        <div className="fixed left-[-9999px] top-0 bg-white" style={{ width: '800px' }}>
          <div ref={radarChartRef} className="p-4 bg-white">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Dimension Radar</h3>
            <div style={{ width: '100%', height: '350px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11 }} />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fontSize: 10 }} />
                  <Radar
                    name="Score"
                    dataKey="score"
                    stroke="#0d9488"
                    fill="#0d9488"
                    fillOpacity={0.5}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div ref={barChartRef} className="p-4 bg-white mt-4">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Score Distribution</h3>
            <div style={{ width: '100%', height: '300px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" domain={[0, 100]} />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={120}
                    tick={{ fontSize: 11 }}
                  />
                  <Bar dataKey="score" radius={[0, 4, 4, 0]}>
                    {barData.map((entry, index) => (
                      <Cell 
                        key={`cell-pdf-${index}`} 
                        fill={getInterpretationStyle(entry.interpretation as any).color}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div ref={dimensionDetailsRef} className="p-4 bg-white mt-4">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Detailed Dimension Scores</h3>
            <div className="grid grid-cols-2 gap-4">
              {dimensionScores.map((dimension) => {
                const style = getInterpretationStyle(dimension.interpretation);
                const normalizedScore = dimension.normalizedScore ?? 0;
                return (
                  <div
                    key={`pdf-dim-${dimension.dimensionId}`}
                    className="p-3 rounded-lg border-2"
                    style={{ 
                      backgroundColor: dimension.interpretation === 'high' ? '#dcfce7' : dimension.interpretation === 'medium' ? '#fef3c7' : '#fee2e2',
                      borderColor: style.color 
                    }}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-semibold text-gray-900 text-sm">
                        {dimension.dimensionName}
                      </h4>
                      <span 
                        className="px-2 py-0.5 rounded text-xs font-medium capitalize"
                        style={{ 
                          backgroundColor: style.color,
                          color: 'white'
                        }}
                      >
                        {dimension.interpretation}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div
                          className="h-full transition-all duration-500"
                          style={{ 
                            width: `${normalizedScore}%`,
                            backgroundColor: style.color 
                          }}
                        />
                      </div>
                      <span className="text-sm font-bold" style={{ color: style.color }}>
                        {normalizedScore.toFixed(0)}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </ModernDashboardLayout>
  );
}
