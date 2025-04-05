import React from "react";
import DashboardLayout from "@/components/layout/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { BookMarked, BookOpen, Video } from "lucide-react";

export default function LearningPage() {
  return (
    <DashboardLayout>
      <div className="p-6">
        <h1 className="text-3xl font-bold mb-6">Learning</h1>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BookOpen className="mr-2 h-5 w-5" />
                Content
              </CardTitle>
              <CardDescription>
                Access all learning content
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Browse through our comprehensive catalog of learning content designed to enhance your skills.
              </p>
              <Button asChild>
                <Link href="/courses">View Content</Link>
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <BookMarked className="mr-2 h-5 w-5" />
                Learning Paths
              </CardTitle>
              <CardDescription>
                Structured learning journeys
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Follow guided learning paths designed to build your expertise in specific areas.
              </p>
              <Button asChild>
                <Link href="/learning-paths">View Learning Paths</Link>
              </Button>
            </CardContent>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Video className="mr-2 h-5 w-5" />
                Webinars
              </CardTitle>
              <CardDescription>
                Live and recorded webinars
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="mb-4">
                Participate in interactive webinars led by industry experts and thought leaders.
              </p>
              <Button asChild>
                <Link href="/webinars">View Webinars</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}