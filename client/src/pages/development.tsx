import React from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { BarChart, FileCheck, GraduationCap } from "lucide-react";

export default function DevelopmentPage() {
  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Development</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileCheck className="mr-2 h-5 w-5" />
                Assessments
              </CardTitle>
              <CardDescription>
                Track your skills and competencies
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Take assessments to identify your strengths and areas for improvement.
              </p>
              <Button asChild>
                <Link to="/assessments">View Assessments</Link>
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <GraduationCap className="mr-2 h-5 w-5" />
                Development Plan
              </CardTitle>
              <CardDescription>
                Your personalized growth roadmap
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Access your personalized development plan with targeted growth opportunities.
              </p>
              <Button asChild>
                <Link to="/development-plan">View Development Plan</Link>
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart className="mr-2 h-5 w-5" />
                Assessment Analysis
              </CardTitle>
              <CardDescription>
                Insights from your assessments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Explore detailed analytics and insights from your completed assessments.
              </p>
              <Button asChild>
                <Link to="/development/assessment-analysis">View Analysis</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}